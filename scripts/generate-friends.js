const fs = require("fs");
const path = require("path");

require("dotenv").config({ path: ".env.local", quiet: true });
require("dotenv").config({ quiet: true });

const outputFile = path.join(process.cwd(), "public", "friends.json");
const isDev = process.argv.includes("--dev");
const fetchTimeoutMs = isDev ? 5000 : 10000;
const fetchAttempts = isDev ? 1 : 3;
const retryDelayMs = 1000;

function isHttpUrl(value) {
  if (typeof value !== "string") return false;

  try {
    const url = new URL(value.trim());
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function isFriendLike(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }

  const name = typeof value.name === "string" ? value.name.trim() : "";
  if (!name) return false;

  if (typeof value.link === "string") {
    return isHttpUrl(value.link);
  }

  return Array.isArray(value.link) && value.link.some(isHttpUrl);
}

function getEntries(payload) {
  if (Array.isArray(payload)) return payload;
  if (payload && typeof payload === "object") return [payload];
  return null;
}

function isValidSnapshot(payload) {
  const entries = getEntries(payload);
  if (!entries) return false;

  return entries.length === 0 || entries.some(isFriendLike);
}

function readExistingSnapshot() {
  try {
    if (!fs.existsSync(outputFile)) return null;

    const raw = fs.readFileSync(outputFile, "utf8").replace(/^\uFEFF/, "");
    if (!raw.trim()) return null;

    const payload = JSON.parse(raw);
    return isValidSnapshot(payload) ? payload : null;
  } catch {
    return null;
  }
}

function writeSnapshot(payload) {
  fs.mkdirSync(path.dirname(outputFile), { recursive: true });
  fs.writeFileSync(
    outputFile,
    `${JSON.stringify(payload, null, 2)}\n`,
    "utf8",
  );
}

async function fetchFriendsOnce(url) {
  if (typeof fetch !== "function") {
    throw new Error("global fetch is not available in this Node.js version");
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), fetchTimeoutMs);

  try {
    const response = await fetch(url, {
      redirect: "follow",
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status} ${response.statusText}`);
    }

    const text = (await response.text()).replace(/^\uFEFF/, "");
    if (!text.trim()) {
      throw new Error("empty response body");
    }

    return JSON.parse(text);
  } finally {
    clearTimeout(timer);
  }
}

async function fetchFriends(url) {
  let lastError;

  for (let attempt = 1; attempt <= fetchAttempts; attempt++) {
    try {
      return await fetchFriendsOnce(url);
    } catch (error) {
      lastError = error;

      if (attempt < fetchAttempts) {
        console.warn(
          `[friends] Attempt ${attempt}/${fetchAttempts} failed: ${
            error instanceof Error ? error.message : String(error)
          }; retrying...`,
        );
        await new Promise((resolve) =>
          setTimeout(resolve, retryDelayMs * attempt),
        );
      }
    }
  }

  throw lastError;
}

async function main() {
  const existingSnapshot = readExistingSnapshot();

  // Dev only: a valid snapshot is enough for the first paint. The browser
  // refreshes the remote data after hydration, so avoid slowing down dev
  // startup when the remote source is temporarily unreachable.
  if (isDev && existingSnapshot !== null) {
    console.log(
      "[friends] Dev mode: using existing public/friends.json (run npm run friends:sync to refresh)",
    );
    return;
  }

  const sourceUrl = process.env.NEXT_PUBLIC_FRIENDS_JSON_URL;

  if (!sourceUrl) {
    console.warn("[friends] NEXT_PUBLIC_FRIENDS_JSON_URL is not set");
  } else {
    try {
      const payload = await fetchFriends(sourceUrl);

      if (!isValidSnapshot(payload)) {
        throw new Error("payload does not contain valid friend data");
      }

      const entries = getEntries(payload) || [];
      writeSnapshot(payload);
      console.log(
        `[friends] Saved ${entries.length} entries from remote to public/friends.json`,
      );
      return;
    } catch (error) {
      console.warn(
        `[friends] Failed to fetch remote data: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }

  if (existingSnapshot !== null) {
    console.warn("[friends] Keeping existing public/friends.json");
    return;
  }

  writeSnapshot([]);
  console.warn("[friends] Wrote an empty friends snapshot");
}

main().catch((error) => {
  console.warn(
    `[friends] Unexpected error: ${
      error instanceof Error ? error.message : String(error)
    }`,
  );
});
