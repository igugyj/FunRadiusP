import fs from "node:fs/promises";
import path from "node:path";
import {
  normalizeGitHubRepoResponse,
  type RepoCardData,
} from "./repo-card-shared";

export interface GithubRepoRef {
  owner: string;
  repo: string;
  /** Lowercase `owner/repo`, used for caching and deduplication. */
  key: string;
  canonicalUrl: string;
}

// Top-level GitHub routes that look like `owner/repo` but are never repositories.
const RESERVED_OWNERS = new Set([
  "about",
  "account",
  "apps",
  "business",
  "codespaces",
  "collections",
  "copilot",
  "customer-stories",
  "dashboard",
  "discussions",
  "education",
  "enterprise",
  "events",
  "explore",
  "features",
  "gist",
  "issues",
  "join",
  "login",
  "marketplace",
  "mobile",
  "new",
  "nonprofit",
  "notifications",
  "organizations",
  "orgs",
  "pricing",
  "pulls",
  "search",
  "security",
  "sessions",
  "settings",
  "signup",
  "sponsors",
  "stars",
  "team",
  "topics",
  "trending",
]);

const OWNER_PATTERN = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/;
const REPO_PATTERN = /^[A-Za-z0-9._-]+$/;
const GITHUB_HOSTS = new Set(["github.com", "www.github.com"]);

/**
 * Only a repository root URL becomes a card. Files, directories, issues,
 * query strings, fragments and non-GitHub hosts all return null.
 */
export function parseGithubRepoUrl(input: string): GithubRepoRef | null {
  if (typeof input !== "string") return null;
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return null;
  }

  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  if (!GITHUB_HOSTS.has(url.hostname.toLowerCase())) return null;
  if (url.port || url.username || url.password) return null;
  // A fragment/query means the link points at something more specific than the repo root.
  if (url.search || url.hash) return null;

  const match = /^\/([^/]+)\/([^/]+)\/?$/.exec(url.pathname);
  if (!match) return null;

  const owner = match[1];
  const repo = match[2];
  if (RESERVED_OWNERS.has(owner.toLowerCase())) return null;
  if (!OWNER_PATTERN.test(owner) || !REPO_PATTERN.test(repo)) return null;
  if (repo === "." || repo === ".." || repo.toLowerCase().endsWith(".git")) return null;

  return {
    owner,
    repo,
    key: `${owner}/${repo}`.toLowerCase(),
    canonicalUrl: `https://github.com/${owner}/${repo}`,
  };
}

interface RepoCacheEntry {
  version: 1;
  etag: string | null;
  fetchedAt: number;
  data: RepoCardData;
}

const CACHE_DIRECTORY = path.join(process.cwd(), ".cache", "github-repo-cards");
const CACHE_VERSION = 1 as const;
const REQUEST_TIMEOUT_MS = 8000;
const MAX_CONCURRENT_REQUESTS = 4;
const MEMORY_TTL_MS =
  process.env.NODE_ENV === "development" ? 5 * 60 * 1000 : Number.POSITIVE_INFINITY;

const memoryCache = new Map<string, { data: RepoCardData; expiresAt: number }>();
const inFlight = new Map<string, Promise<RepoCardData | null>>();
const warned = new Set<string>();

let activeRequests = 0;
const requestQueue: Array<() => void> = [];

function warnOnce(key: string, message: string) {
  if (warned.has(key)) return;
  warned.add(key);
  console.warn(`[github-repo-card] ${message}`);
}

function cacheFilePath(ref: GithubRepoRef): string {
  return path.join(CACHE_DIRECTORY, `${ref.owner.toLowerCase()}__${ref.repo.toLowerCase()}.json`);
}

async function readCache(ref: GithubRepoRef): Promise<RepoCacheEntry | null> {
  try {
    const raw = await fs.readFile(cacheFilePath(ref), "utf8");
    const parsed = JSON.parse(raw) as Partial<RepoCacheEntry>;
    if (
      parsed.version === CACHE_VERSION &&
      parsed.data &&
      typeof parsed.data.fullName === "string" &&
      typeof parsed.data.htmlUrl === "string"
    ) {
      return {
        version: CACHE_VERSION,
        etag: typeof parsed.etag === "string" ? parsed.etag : null,
        fetchedAt: typeof parsed.fetchedAt === "number" ? parsed.fetchedAt : 0,
        data: parsed.data as RepoCardData,
      };
    }
  } catch {
    // Missing or corrupt cache is equivalent to no cache.
  }
  return null;
}

async function writeCache(ref: GithubRepoRef, etag: string | null, data: RepoCardData) {
  const entry: RepoCacheEntry = {
    version: CACHE_VERSION,
    etag,
    fetchedAt: Date.now(),
    data,
  };
  try {
    await fs.mkdir(CACHE_DIRECTORY, { recursive: true });
    await fs.writeFile(cacheFilePath(ref), JSON.stringify(entry, null, 2), "utf8");
  } catch {
    // A read-only build filesystem must not break the build.
  }
}

/** Run a metadata request through the shared concurrency gate. */
async function withRequestSlot<T>(task: () => Promise<T>): Promise<T> {
  if (activeRequests >= MAX_CONCURRENT_REQUESTS) {
    await new Promise<void>((resolve) => requestQueue.push(resolve));
  } else {
    activeRequests += 1;
  }
  try {
    return await task();
  } finally {
    const next = requestQueue.shift();
    if (next) next();
    else activeRequests -= 1;
  }
}

function isRateLimitedResponse(response: Response): boolean {
  if (response.status === 429) return true;
  if (response.status !== 403) return false;
  return (
    response.headers.get("x-ratelimit-remaining") === "0" ||
    response.headers.has("retry-after")
  );
}

async function requestRepoData(ref: GithubRepoRef): Promise<RepoCardData | null> {
  return withRequestSlot(async () => {
    const cached = await readCache(ref);
    const headers: Record<string, string> = {
      Accept: "application/vnd.github+json",
      "User-Agent": "FunRadiusP-GitHub-Repo-Card",
    };
    const token = process.env.GITHUB_TOKEN?.trim();
    if (token) headers.Authorization = `Bearer ${token}`;
    if (cached?.etag) headers["If-None-Match"] = cached.etag;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    const apiUrl = `https://api.github.com/repos/${encodeURIComponent(ref.owner)}/${encodeURIComponent(ref.repo)}`;

    try {
      // Do not pass `cache: "no-store"` here: in a statically exported route
      // Next marks the page dynamic and aborts the build. Freshness is handled
      // by this module's own cache, ETag validation and the runtime refresh.
      const response = await fetch(apiUrl, {
        headers,
        signal: controller.signal,
      });

      if (response.status === 304) {
        return cached?.data ?? null;
      }

      if (response.ok) {
        let payload: unknown;
        try {
          payload = await response.json();
        } catch {
          payload = null;
        }
        const data = normalizeGitHubRepoResponse(payload);
        if (!data) {
          warnOnce(`invalid:${ref.key}`, `${ref.key}: unexpected GitHub API response; using cache when available.`);
          return cached?.data ?? null;
        }
        await writeCache(ref, response.headers.get("etag"), data);
        return data;
      }

      if (isRateLimitedResponse(response)) {
        if (cached) {
          warnOnce(`rate:${ref.key}`, `${ref.key}: GitHub API rate limit reached; using cached metadata.`);
          return cached.data;
        }
        warnOnce("rate:all", "GitHub API rate limit reached; some repository links stay as plain links. Set GITHUB_TOKEN to raise the build limit.");
        return null;
      }

      if (response.status >= 500) {
        if (cached) {
          warnOnce(`server:${ref.key}`, `${ref.key}: GitHub API returned ${response.status}; using cached metadata.`);
          return cached.data;
        }
        return null;
      }

      if (response.status === 401) {
        warnOnce("auth", "GitHub API rejected GITHUB_TOKEN (401); check the token. Repository links without cached metadata stay as plain links.");
      } else if (response.status !== 404 && response.status !== 410 && response.status !== 451) {
        warnOnce(`http:${ref.key}`, `${ref.key}: GitHub API returned ${response.status}; leaving it as a plain link.`);
      }
      // 404/410/451 mean the repository is unavailable; never show stale data for it.
      return null;
    } catch (error) {
      if (process.env.DEBUG_GITHUB_REPO_CARD === "1") {
        console.warn(`[github-repo-card] ${ref.key}: request failed`, error);
      }
      if (cached) {
        warnOnce(`network:${ref.key}`, `${ref.key}: GitHub API unreachable; using cached metadata.`);
        return cached.data;
      }
      warnOnce("network:all", "GitHub API unreachable and no cached metadata exists; repository links stay as plain links.");
      return null;
    } finally {
      clearTimeout(timeout);
    }
  });
}

/**
 * Fetch repository metadata for a card. Never throws: unavailable repos return
 * null and the caller keeps the original Markdown link.
 */
export async function getGithubRepoCardData(ref: GithubRepoRef): Promise<RepoCardData | null> {
  const memory = memoryCache.get(ref.key);
  if (memory && Date.now() < memory.expiresAt) return memory.data;

  const pending = inFlight.get(ref.key);
  if (pending) return pending;

  const request = requestRepoData(ref)
    .then((data) => {
      if (data) {
        memoryCache.set(ref.key, { data, expiresAt: Date.now() + MEMORY_TTL_MS });
      }
      return data;
    })
    .catch(() => null)
    .finally(() => {
      inFlight.delete(ref.key);
    });

  inFlight.set(ref.key, request);
  return request;
}
