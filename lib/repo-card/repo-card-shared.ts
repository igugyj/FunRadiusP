/**
 * Shared by the build-time repo-card renderer and the browser-side refresh.
 * Keep this module free of Node.js APIs: it is imported by a client component.
 */

export interface RepoLicense {
  spdxId: string | null;
  name: string | null;
}

export interface RepoCardData {
  fullName: string;
  htmlUrl: string;
  description: string | null;
  language: string | null;
  license: RepoLicense | null;
  stars: number;
  forks: number;
}

export const UNKNOWN_LANGUAGE = "Unknown";
export const UNKNOWN_LANGUAGE_COLOR = "#8b949e";
export const NO_DESCRIPTION = "No description provided.";

// GitHub Linguist language colors. Unknown languages fall back to neutral gray.
const LANGUAGE_COLORS: Record<string, string> = {
  "1C Enterprise": "#814CCC",
  "ASP.NET": "#9400ff",
  "Astro": "#ff5a03",
  "C": "#555555",
  "C#": "#178600",
  "C++": "#f34b7d",
  "CMake": "#DA3434",
  "CSS": "#663399",
  "Dart": "#00B4AB",
  "Dockerfile": "#384d54",
  "Elixir": "#6e4a7e",
  "Elm": "#60B5CC",
  "Erlang": "#B83998",
  "F#": "#b845fc",
  "Go": "#00ADD8",
  "Groovy": "#4298b8",
  "HTML": "#e34c26",
  "Haskell": "#5e5086",
  "Java": "#b07219",
  "JavaScript": "#f1e05a",
  "Julia": "#a270ba",
  "Jupyter Notebook": "#DA5B0B",
  "Kotlin": "#A97BFF",
  "Lua": "#000080",
  "MATLAB": "#e16737",
  "MDX": "#fcb32c",
  "Makefile": "#427819",
  "Markdown": "#083fa1",
  "Nim": "#ffc200",
  "Nix": "#7e7eff",
  "OCaml": "#ef7a08",
  "Objective-C": "#438eff",
  "Objective-C++": "#6866fb",
  "PHP": "#4F5D95",
  "Perl": "#0298c3",
  "PowerShell": "#012456",
  "Python": "#3572A5",
  "R": "#198CE7",
  "Ruby": "#701516",
  "Rust": "#dea584",
  "SCSS": "#c6538c",
  "SQL": "#e38c00",
  "Scala": "#c22d40",
  "Shell": "#89e051",
  "Solidity": "#AA6746",
  "Stylus": "#1a1a1a",
  "Svelte": "#ff3e00",
  "Swift": "#F05138",
  "TeX": "#3D6117",
  "TypeScript": "#3178c6",
  "Vim Script": "#199f4b",
  "Vue": "#41b883",
  "Zig": "#ec915c",
};

export function getLanguageColor(language: string | null | undefined): string {
  if (!language) return UNKNOWN_LANGUAGE_COLOR;
  return LANGUAGE_COLORS[language] ?? UNKNOWN_LANGUAGE_COLOR;
}

export function formatRepoDescription(description: string | null | undefined): string {
  const value = typeof description === "string" ? description.trim() : "";
  return value || NO_DESCRIPTION;
}

export function formatLicenseLabel(license: RepoLicense | null | undefined): string {
  if (!license) return "No license";
  const spdxId = license.spdxId?.trim();
  if (spdxId && spdxId.toUpperCase() !== "NOASSERTION") return spdxId;
  const name = license.name?.trim();
  if (name && name.toLowerCase() !== "other") return name;
  return "Other license";
}

export function formatCompactCount(count: number): string {
  if (!Number.isFinite(count) || count <= 0) return "0";
  if (count < 1000) return String(Math.floor(count));
  const format = (value: number) => {
    const rounded = value >= 100 ? Math.round(value) : Math.round(value * 10) / 10;
    return String(rounded);
  };
  if (count < 999_500) return `${format(count / 1000)}k`;
  if (count < 999_500_000) return `${format(count / 1_000_000)}m`;
  return `${format(count / 1_000_000_000)}b`;
}

function asString(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value : null;
}

function asNumber(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
}

/** Normalize a `GET /repos/{owner}/{repo}` JSON payload. */
export function normalizeGitHubRepoResponse(payload: unknown): RepoCardData | null {
  if (!payload || typeof payload !== "object") return null;
  const raw = payload as Record<string, unknown>;
  const fullName = asString(raw.full_name);
  if (!fullName || !/^[^/\s]+\/[^/\s]+$/.test(fullName)) return null;

  const rawHtmlUrl = asString(raw.html_url);
  const htmlUrl = rawHtmlUrl && /^https:\/\/github\.com\//i.test(rawHtmlUrl)
    ? rawHtmlUrl
    : `https://github.com/${fullName}`;

  let license: RepoLicense | null = null;
  if (raw.license && typeof raw.license === "object") {
    const rawLicense = raw.license as Record<string, unknown>;
    license = {
      spdxId: asString(rawLicense.spdx_id),
      name: asString(rawLicense.name),
    };
  }

  return {
    fullName,
    htmlUrl,
    description: asString(raw.description),
    language: asString(raw.language),
    license,
    stars: asNumber(raw.stargazers_count),
    forks: asNumber(raw.forks_count),
  };
}
