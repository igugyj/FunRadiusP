"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import {
  UNKNOWN_LANGUAGE,
  formatCompactCount,
  formatLicenseLabel,
  formatRepoDescription,
  getLanguageColor,
  normalizeGitHubRepoResponse,
  type RepoCardData,
} from "@/lib/repo-card/repo-card-shared";

const LIVE_ENABLED = process.env.NEXT_PUBLIC_GITHUB_CARD_LIVE !== "false";
const CACHE_PREFIX = "gh-repo-card-live:v1:";
const CACHE_TTL_MS = 30 * 60 * 1000;
const RATE_LIMIT_KEY = "gh-repo-card-live:blocked-until";
const REQUEST_TIMEOUT_MS = 8000;
const MAX_CONCURRENT_REQUESTS = 2;

function readSession(key: string): string | null {
  try {
    return window.sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeSession(key: string, value: string) {
  try {
    window.sessionStorage.setItem(key, value);
  } catch {
    // Private mode or full storage: live refresh simply won't be cached.
  }
}

let blockedUntil = 0;

function isRateLimited(): boolean {
  const now = Date.now();
  if (blockedUntil > now) return true;
  const stored = Number(readSession(RATE_LIMIT_KEY));
  if (Number.isFinite(stored) && stored > now) {
    blockedUntil = stored;
    return true;
  }
  return false;
}

function recordRateLimit(response: Response) {
  const resetHeader = Number(response.headers.get("x-ratelimit-reset"));
  const retryAfterHeader = Number(response.headers.get("retry-after"));
  let until = Date.now() + 15 * 60 * 1000;
  if (Number.isFinite(resetHeader) && resetHeader * 1000 > Date.now()) {
    until = resetHeader * 1000;
  } else if (Number.isFinite(retryAfterHeader) && retryAfterHeader > 0) {
    until = Date.now() + retryAfterHeader * 1000;
  }
  blockedUntil = until;
  writeSession(RATE_LIMIT_KEY, String(until));
}

function parseCachedRepo(raw: string | null): RepoCardData | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as { fetchedAt?: unknown; data?: unknown };
    if (typeof parsed.fetchedAt !== "number" || Date.now() - parsed.fetchedAt > CACHE_TTL_MS) {
      return null;
    }
    const data = parsed.data as Partial<RepoCardData> | null;
    if (
      !data ||
      typeof data.fullName !== "string" ||
      typeof data.htmlUrl !== "string" ||
      !/^https:\/\/github\.com\//i.test(data.htmlUrl)
    ) {
      return null;
    }
    return {
      fullName: data.fullName,
      htmlUrl: data.htmlUrl,
      description: typeof data.description === "string" ? data.description : null,
      language: typeof data.language === "string" ? data.language : null,
      license:
        data.license && typeof data.license === "object"
          ? {
              spdxId: typeof data.license.spdxId === "string" ? data.license.spdxId : null,
              name: typeof data.license.name === "string" ? data.license.name : null,
            }
          : null,
      stars: typeof data.stars === "number" && Number.isFinite(data.stars) ? data.stars : 0,
      forks: typeof data.forks === "number" && Number.isFinite(data.forks) ? data.forks : 0,
    };
  } catch {
    return null;
  }
}

function readLiveCache(repoKey: string): RepoCardData | null {
  return parseCachedRepo(readSession(CACHE_PREFIX + repoKey.toLowerCase()));
}

function writeLiveCache(repoKey: string, data: RepoCardData) {
  writeSession(
    CACHE_PREFIX + repoKey.toLowerCase(),
    JSON.stringify({ fetchedAt: Date.now(), data }),
  );
}

let activeRequests = 0;
const requestQueue: Array<() => void> = [];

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

const inFlight = new Map<string, Promise<RepoCardData | null>>();

function fetchLiveRepo(repoKey: string): Promise<RepoCardData | null> {
  const existing = inFlight.get(repoKey);
  if (existing) return existing;

  const request = (async (): Promise<RepoCardData | null> => {
    if (isRateLimited()) return null;
    const [owner, repo] = repoKey.split("/");
    if (!owner || !repo) return null;

    return withRequestSlot(async () => {
      if (isRateLimited()) return null;
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
      try {
        const response = await fetch(
          `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
          {
            headers: { Accept: "application/vnd.github+json" },
            signal: controller.signal,
            cache: "no-store",
          },
        );
        if (!response.ok) {
          if (response.status === 403 || response.status === 429) {
            const remaining = response.headers.get("x-ratelimit-remaining");
            if (
              response.status === 429 ||
              remaining === "0" ||
              response.headers.has("retry-after")
            ) {
              recordRateLimit(response);
            }
          }
          return null;
        }
        const data = normalizeGitHubRepoResponse(await response.json());
        if (data) {
          writeLiveCache(repoKey, data);
          if (data.fullName.toLowerCase() !== repoKey.toLowerCase()) {
            writeLiveCache(data.fullName, data);
          }
        }
        return data;
      } catch {
        return null;
      } finally {
        window.clearTimeout(timeout);
      }
    });
  })();

  inFlight.set(repoKey, request);
  request
    .catch(() => null)
    .finally(() => {
      if (inFlight.get(repoKey) === request) inFlight.delete(repoKey);
    });
  return request;
}

function updateField(card: HTMLElement, field: string, value: string): HTMLElement | null {
  const element = card.querySelector<HTMLElement>(`[data-gh-repo-field="${field}"]`);
  if (element) element.textContent = value;
  return element;
}

function applyRepoData(card: HTMLElement, data: RepoCardData) {
  const description = typeof data.description === "string" ? data.description.trim() : "";
  if (data.htmlUrl && /^https:\/\/github\.com\//i.test(data.htmlUrl)) {
    card.setAttribute("href", data.htmlUrl);
  }
  card.setAttribute("data-gh-repo", data.fullName);

  updateField(card, "name", data.fullName);

  const descriptionElement = updateField(card, "description", formatRepoDescription(description));
  if (description) descriptionElement?.setAttribute("title", description);
  else descriptionElement?.removeAttribute("title");

  updateField(card, "language", data.language || UNKNOWN_LANGUAGE);
  const dot = card.querySelector<HTMLElement>('[data-gh-repo-field="language-dot"]');
  dot?.style.setProperty("--gh-lang-color", getLanguageColor(data.language));

  updateField(card, "license", formatLicenseLabel(data.license));
  updateField(card, "stars", formatCompactCount(data.stars));
  updateField(card, "forks", formatCompactCount(data.forks));
}

/**
 * Progressive enhancement for repo cards rendered at build time.
 * Refreshes visible cards from GitHub's public API, caches per tab, and leaves
 * the static snapshot untouched on failure or anonymous rate limiting.
 */
export default function GithubRepoCardRefresh() {
  const pathname = usePathname();

  useEffect(() => {
    if (!LIVE_ENABLED) return;

    const cards = Array.from(
      document.querySelectorAll<HTMLElement>("[data-gh-repo-card]"),
    );
    if (cards.length === 0) return;

    const uncached: HTMLElement[] = [];
    for (const card of cards) {
      const repoKey = card.getAttribute("data-gh-repo");
      if (!repoKey) continue;
      const cached = readLiveCache(repoKey);
      if (cached) applyRepoData(card, cached);
      else uncached.push(card);
    }
    if (uncached.length === 0 || isRateLimited()) return;

    let disposed = false;
    const load = (card: HTMLElement) => {
      const repoKey = card.getAttribute("data-gh-repo");
      if (!repoKey) return;
      void fetchLiveRepo(repoKey).then((data) => {
        if (!disposed && data) applyRepoData(card, data);
      });
    };

    if (typeof IntersectionObserver === "undefined") {
      uncached.forEach(load);
      return () => {
        disposed = true;
      };
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          observer.unobserve(entry.target);
          load(entry.target as HTMLElement);
        }
      },
      { rootMargin: "200px 0px" },
    );
    uncached.forEach((card) => observer.observe(card));

    return () => {
      disposed = true;
      observer.disconnect();
    };
  }, [pathname]);

  return null;
}
