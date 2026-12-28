import { h } from "hastscript";
import {
  getGithubRepoCardData,
  parseGithubRepoUrl,
  type GithubRepoRef,
} from "../repo-card/repo-metadata";
import {
  UNKNOWN_LANGUAGE,
  formatCompactCount,
  formatLicenseLabel,
  formatRepoDescription,
  getLanguageColor,
  type RepoCardData,
} from "../repo-card/repo-card-shared";

const GITHUB_LOGO_PATH =
  "M165.9 397.4c0 2-2.3 3.6-5.2 3.6-3.3.3-5.6-1.3-5.6-3.6 0-2 2.3-3.6 5.2-3.6 3-.3 5.6 1.3 5.6 3.6zm-31.1-4.5c-.7 2 1.3 4.3 4.3 4.9 2.6 1 5.6 0 6.2-2s-1.3-4.3-4.3-5.2c-2.6-.7-5.5.3-6.2 2.3zm44.2-1.7c-2.9.7-4.9 2.6-4.6 4.9.3 2 2.9 3.3 5.9 2.6 2.9-.7 4.9-2.6 4.6-4.6-.3-1.9-3-3.2-5.9-2.9zM244.8 8C106.1 8 0 113.3 0 252c0 110.9 69.8 205.8 169.5 239.2 12.8 2.3 17.3-5.6 17.3-12.1 0-6.2-.3-40.4-.3-61.4 0 0-70 15-84.7-29.8 0 0-11.4-29.1-27.8-36.6 0 0-22.9-15.7 1.6-15.4 0 0 24.9 2 38.6 25.8 21.9 38.6 58.6 27.5 72.9 20.9 2.3-16 8.8-27.1 16-33.7-55.9-6.2-112.3-14.3-112.3-110.5 0-27.5 7.6-41.3 23.6-58.9-2.6-6.5-11.1-33.3 2.6-67.9 20.9-6.5 69 27 69 27 20-5.6 41.5-8.5 62.8-8.5s42.8 2.9 62.8 8.5c0 0 48.1-33.6 69-27 13.7 34.7 5.2 61.4 2.6 67.9 16 17.7 25.8 31.5 25.8 58.9 0 96.5-58.9 104.2-114.8 110.5 9.2 7.9 17 22.9 17 46.4 0 33.7-.3 75.4-.3 83.6 0 6.5 4.6 14.4 17.3 12.1C428.2 457.8 496 362.9 496 252 496 113.3 383.5 8 244.8 8zM97.2 352.9c-1.3 1-1 3.3.7 5.2 1.6 1.6 3.9 2.3 5.2 1 1.3-1 1-3.3-.7-5.2-1.6-1.6-3.9-2.3-5.2-1zm-10.8-8.1c-.7 1.3.3 2.9 2.3 3.9 1.6 1 3.6.7 4.3-.7.7-1.3-.3-2.9-2.3-3.9-2-.6-3.6-.3-4.3.7zm32.4 35.6c-1.6 1.3-1 4.3 1.3 6.2 2.3 2.3 5.2 2.6 6.5 1 1.3-1.3.7-4.3-1.3-6.2-2.2-2.3-5.2-2.6-6.5-1zm-11.4-14.7c-1.6 1-1.6 3.6 0 5.9 1.6 2.3 4.3 3.3 5.6 2.3 1.6-1.3 1.6-3.9 0-6.2-1.4-2.3-4-3.3-5.6-2z";

const STAR_PATH =
  "M12 .25a.75.75 0 0 1 .673.418l3.058 6.197 6.839.994a.75.75 0 0 1 .415 1.279l-4.948 4.823 1.168 6.811a.751.751 0 0 1-1.088.791L12 18.347l-6.117 3.216a.75.75 0 0 1-1.088-.79l1.168-6.812-4.948-4.823a.75.75 0 0 1 .416-1.28l6.838-.993L11.328.668A.75.75 0 0 1 12 .25Zm0 2.445L9.44 7.882a.75.75 0 0 1-.565.41l-5.725.832 4.143 4.038a.748.748 0 0 1 .215.664l-.978 5.702 5.121-2.692a.75.75 0 0 1 .698 0l5.12 2.692-.977-5.702a.748.748 0 0 1 .215-.664l4.143-4.038-5.725-.831a.75.75 0 0 1-.565-.41L12 2.694Z";

const FORK_PATHS = [
  "M8.75 19.25a3.25 3.25 0 1 1 6.5 0 3.25 3.25 0 0 1-6.5 0ZM15 4.75a3.25 3.25 0 1 1 6.5 0 3.25 3.25 0 0 1-6.5 0Zm-12.5 0a3.25 3.25 0 1 1 6.5 0 3.25 3.25 0 0 1-6.5 0ZM5.75 6.5a1.75 1.75 0 1 0-.001-3.501A1.75 1.75 0 0 0 5.75 6.5ZM12 21a1.75 1.75 0 1 0-.001-3.501A1.75 1.75 0 0 0 12 21Zm6.25-14.5a1.75 1.75 0 1 0-.001-3.501A1.75 1.75 0 0 0 18.25 6.5Z",
  "M6.5 7.75v1A2.25 2.25 0 0 0 8.75 11h6.5a2.25 2.25 0 0 0 2.25-2.25v-1H19v1a3.75 3.75 0 0 1-3.75 3.75h-6.5A3.75 3.75 0 0 1 5 8.75v-1Z",
  "M11.25 16.25v-5h1.5v5h-1.5Z",
];

const LAW_PATH =
  "M12.75 2.75V4.5h1.975c.351 0 .694.106.984.303l1.697 1.154c.041.028.09.043.14.043h4.102a.75.75 0 0 1 0 1.5H20.07l3.366 7.68a.749.749 0 0 1-.23.896c-.1.074-.203.143-.31.206a6.296 6.296 0 0 1-.79.399 7.349 7.349 0 0 1-2.856.569 7.343 7.343 0 0 1-2.855-.568 6.205 6.205 0 0 1-.79-.4 3.205 3.205 0 0 1-.307-.202l-.005-.004a.749.749 0 0 1-.23-.896l3.368-7.68h-.886c-.351 0-.694-.106-.984-.303l-1.697-1.154a.246.246 0 0 0-.14-.043H12.75v14.5h4.487a.75.75 0 0 1 0 1.5H6.763a.75.75 0 0 1 0-1.5h4.487V6H9.275a.249.249 0 0 0-.14.043L7.439 7.197c-.29.197-.633.303-.984.303h-.886l3.368 7.68a.75.75 0 0 1-.209.878c-.08.065-.16.126-.31.223a6.077 6.077 0 0 1-.792.433 6.924 6.924 0 0 1-2.876.62 6.913 6.913 0 0 1-2.876-.62 6.077 6.077 0 0 1-.792-.433 3.483 3.483 0 0 1-.309-.221.762.762 0 0 1-.21-.88L3.93 7.5H2.353a.75.75 0 0 1 0-1.5h4.102c.05 0 .099-.015.141-.043l1.695-1.154c.29-.198.634-.303.985-.303h1.974V2.75a.75.75 0 0 1 1.5 0ZM2.193 15.198a5.414 5.414 0 0 0 2.557.635 5.414 5.414 0 0 0 2.557-.635L4.75 9.368Zm14.51-.024c.082.04.174.083.275.126.53.223 1.305.45 2.272.45a5.847 5.847 0 0 0 2.547-.576L19.25 9.367Z";

function icon(paths: string[], className: string[]) {
  return h(
    "svg",
    {
      className,
      viewBox: "0 0 24 24",
      width: 14,
      height: 14,
      "aria-hidden": "true",
      focusable: "false",
      fill: "currentColor",
    },
    paths.map((d) => h("path", { d })),
  );
}

function createGithubLogo() {
  return h(
    "svg",
    {
      className: ["gh-repo-card__logo"],
      viewBox: "0 0 496 512",
      width: 24,
      height: 24,
      "aria-hidden": "true",
      focusable: "false",
      fill: "currentColor",
    },
    h("path", { d: GITHUB_LOGO_PATH }),
  );
}

/**
 * A card is only generated when the paragraph's sole meaningful content is
 * one link. The link label is deliberately ignored (it may be text, inline
 * markup, an image, etc.); only the href decides whether it becomes a card.
 */
function getStandaloneLinkHref(paragraph: any): string | null {
  if (paragraph?.type !== "element" || paragraph.tagName !== "p") return null;

  const meaningful = (paragraph.children ?? []).filter(
    (child: any) => !(child.type === "text" && !child.value.trim()),
  );
  if (meaningful.length !== 1) return null;

  const anchor = meaningful[0];
  if (anchor?.type !== "element" || anchor.tagName !== "a") return null;

  const href = anchor.properties?.href;
  return typeof href === "string" ? href : null;
}

function createRepoCard(data: RepoCardData) {
  const { fullName } = data;
  const description = typeof data.description === "string" ? data.description.trim() : "";
  const displayDescription = formatRepoDescription(description);
  const language = data.language || UNKNOWN_LANGUAGE;
  const languageColor = getLanguageColor(data.language);
  const licenseLabel = formatLicenseLabel(data.license);

  return h(
    "a",
    {
      className: ["gh-repo-card"],
      href: data.htmlUrl,
      target: "_blank",
      rel: ["noopener", "noreferrer"],
      "data-gh-repo-card": "",
      "data-gh-repo": fullName,
    },
    [
      h(
        "span",
        { className: ["gh-repo-card__name"], "data-gh-repo-field": "name" },
        fullName,
      ),
      createGithubLogo(),
      h(
        "span",
        {
          className: ["gh-repo-card__desc"],
          "data-gh-repo-field": "description",
          title: description || undefined,
        },
        displayDescription,
      ),
      h("span", { className: ["gh-repo-card__meta"] }, [
        h("span", { className: ["gh-repo-card__meta-item", "gh-repo-card__language"] }, [
          h("span", {
            className: ["gh-repo-card__lang-dot"],
            "data-gh-repo-field": "language-dot",
            style: `--gh-lang-color:${languageColor}`,
            "aria-hidden": "true",
          }),
          h("span", { "data-gh-repo-field": "language" }, language),
        ]),
        h("span", { className: ["gh-repo-card__meta-item"] }, [
          icon([LAW_PATH], ["gh-repo-card__meta-icon"]),
          h("span", { "data-gh-repo-field": "license" }, licenseLabel),
        ]),
        h("span", { className: ["gh-repo-card__stats"] }, [
          h("span", { className: ["gh-repo-card__meta-item"] }, [
            icon([STAR_PATH], ["gh-repo-card__meta-icon"]),
            h("span", { className: ["gh-repo-card__sr-only"] }, "Stars: "),
            h("span", { "data-gh-repo-field": "stars" }, formatCompactCount(data.stars)),
          ]),
          h("span", { className: ["gh-repo-card__meta-item"] }, [
            icon(FORK_PATHS, ["gh-repo-card__meta-icon"]),
            h("span", { className: ["gh-repo-card__sr-only"] }, "Forks: "),
            h("span", { "data-gh-repo-field": "forks" }, formatCompactCount(data.forks)),
          ]),
        ]),
      ]),
    ],
  );
}

interface CardCandidate {
  index: number;
  ref: GithubRepoRef;
}

/**
 * Turn standalone top-level GitHub repository links into self-rendered share
 * cards. Links to files, subpaths, or unavailable repositories stay untouched.
 * Metadata requests are deduplicated and bounded by the metadata module.
 */
export function rehypeGithubRepoCard() {
  return async (tree: any) => {
    if (tree?.type !== "root" || !Array.isArray(tree.children)) return;

    const candidates: CardCandidate[] = [];
    tree.children.forEach((node: any, index: number) => {
      const href = getStandaloneLinkHref(node);
      if (!href) return;
      const ref = parseGithubRepoUrl(href);
      if (ref) candidates.push({ index, ref });
    });
    if (candidates.length === 0) return;

    await Promise.all(
      candidates.map(async ({ index, ref }) => {
        const data = await getGithubRepoCardData(ref);
        if (!data) return;
        tree.children[index] = createRepoCard(data);
      }),
    );
  };
}
