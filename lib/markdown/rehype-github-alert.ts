import { h } from "hastscript";
import { SKIP, visit } from "unist-util-visit";

interface AlertIcon {
  /** Octicon name, also used as the `octicon-*` class. */
  name: string;
  paths: string[];
}

// Octicon geometry (24px grid, rendered at 16px like GitHub's markdown alerts).
const ICONS: Record<string, AlertIcon> = {
  info: {
    name: "info",
    paths: [
      "M13 7.5a1 1 0 1 1-2 0 1 1 0 0 1 2 0Zm-3 3.75a.75.75 0 0 1 .75-.75h1.5a.75.75 0 0 1 .75.75v4.25h.75a.75.75 0 0 1 0 1.5h-3a.75.75 0 0 1 0-1.5h.75V12h-.75a.75.75 0 0 1-.75-.75Z",
      "M12 1c6.075 0 11 4.925 11 11s-4.925 11-11 11S1 18.075 1 12 5.925 1 12 1ZM2.5 12a9.5 9.5 0 0 0 9.5 9.5 9.5 9.5 0 0 0 9.5-9.5A9.5 9.5 0 0 0 12 2.5 9.5 9.5 0 0 0 2.5 12Z",
    ],
  },
  "light-bulb": {
    name: "light-bulb",
    paths: [
      "M12 2.5c-3.81 0-6.5 2.743-6.5 6.119 0 1.536.632 2.572 1.425 3.56.172.215.347.422.527.635l.096.112c.21.25.427.508.63.774.404.531.783 1.128.995 1.834a.75.75 0 0 1-1.436.432c-.138-.46-.397-.89-.753-1.357a18.111 18.111 0 0 0-.582-.714l-.092-.11c-.18-.212-.37-.436-.555-.667C4.87 12.016 4 10.651 4 8.618 4 4.363 7.415 1 12 1s8 3.362 8 7.619c0 2.032-.87 3.397-1.755 4.5-.185.23-.375.454-.555.667l-.092.109c-.21.248-.405.481-.582.714-.356.467-.615.898-.753 1.357a.751.751 0 0 1-1.437-.432c.213-.706.592-1.303.997-1.834.202-.266.419-.524.63-.774l.095-.112c.18-.213.355-.42.527-.634.793-.99 1.425-2.025 1.425-3.561C18.5 5.243 15.81 2.5 12 2.5ZM8.75 18h6.5a.75.75 0 0 1 0 1.5h-6.5a.75.75 0 0 1 0-1.5Zm.75 3.75a.75.75 0 0 1 .75-.75h3.5a.75.75 0 0 1 0 1.5h-3.5a.75.75 0 0 1-.75-.75Z",
    ],
  },
  report: {
    name: "report",
    paths: [
      "M1.5 4.25c0-.966.784-1.75 1.75-1.75h17.5c.966 0 1.75.784 1.75 1.75v12.5a1.75 1.75 0 0 1-1.75 1.75h-9.586a.25.25 0 0 0-.177.073l-3.5 3.5A1.458 1.458 0 0 1 5 21.043V18.5H3.25a1.75 1.75 0 0 1-1.75-1.75ZM3.25 4a.25.25 0 0 0-.25.25v12.5c0 .138.112.25.25.25h2.5a.75.75 0 0 1 .75.75v3.19l3.427-3.427A1.75 1.75 0 0 1 11.164 17h9.586a.25.25 0 0 0 .25-.25V4.25a.25.25 0 0 0-.25-.25ZM12 6a.75.75 0 0 1 .75.75v4a.75.75 0 0 1-1.5 0v-4A.75.75 0 0 1 12 6Zm0 9a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z",
    ],
  },
  alert: {
    name: "alert",
    paths: [
      "M13 17.5a1 1 0 1 1-2 0 1 1 0 0 1 2 0Zm-.25-8.25a.75.75 0 0 0-1.5 0v4.5a.75.75 0 0 0 1.5 0v-4.5Z",
      "M9.836 3.244c.963-1.665 3.365-1.665 4.328 0l8.967 15.504c.963 1.667-.24 3.752-2.165 3.752H3.034c-1.926 0-3.128-2.085-2.165-3.752Zm3.03.751a1.002 1.002 0 0 0-1.732 0L2.168 19.499A1.002 1.002 0 0 0 3.034 21h17.932a1.002 1.002 0 0 0 .866-1.5L12.866 3.994Z",
    ],
  },
  stop: {
    name: "stop",
    paths: [
      "M12 7a.75.75 0 0 1 .75.75v4.5a.75.75 0 0 1-1.5 0v-4.5A.75.75 0 0 1 12 7Zm0 10a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z",
      "M7.328 1.47a.749.749 0 0 1 .53-.22h8.284c.199 0 .389.079.53.22l5.858 5.858c.141.14.22.33.22.53v8.284a.749.749 0 0 1-.22.53l-5.858 5.858a.749.749 0 0 1-.53.22H7.858a.749.749 0 0 1-.53-.22L1.47 16.672a.749.749 0 0 1-.22-.53V7.858c0-.199.079-.389.22-.53Z",
    ],
  },
  quote: {
    name: "quote",
    paths: [
      "M3 6.25a.75.75 0 0 1 .75-.75h13.5a.75.75 0 0 1 0 1.5H3.75A.75.75 0 0 1 3 6.25Zm5 6.063a.75.75 0 0 1 .75-.75h11.5a.75.75 0 0 1 0 1.5H8.75a.75.75 0 0 1-.75-.75Zm0 5.937a.75.75 0 0 1 .75-.75h11.5a.75.75 0 0 1 0 1.5H8.75a.75.75 0 0 1-.75-.75ZM3.75 11a.75.75 0 0 1 .75.75v7a.75.75 0 0 1-1.5 0v-7a.75.75 0 0 1 .75-.75Z",
    ],
  },
  check: {
    name: "check",
    paths: [
      "M21.03 5.72a.75.75 0 0 1 0 1.06l-11.5 11.5a.747.747 0 0 1-1.072-.012l-5.5-5.75a.75.75 0 1 1 1.084-1.036l4.97 5.195L19.97 5.72a.75.75 0 0 1 1.06 0Z",
    ],
  },
  x: {
    name: "x",
    paths: [
      "M5.72 5.72a.75.75 0 0 1 1.06 0L12 10.94l5.22-5.22a.749.749 0 0 1 1.275.326.749.749 0 0 1-.215.734L13.06 12l5.22 5.22a.749.749 0 0 1-.326 1.275.749.749 0 0 1-.734-.215L12 13.06l-5.22 5.22a.751.751 0 0 1-1.042-.018.751.751 0 0 1-.018-1.042L10.94 12 5.72 6.78a.75.75 0 0 1 0-1.06Z",
    ],
  },
  book: {
    name: "book",
    paths: [
      "M0 3.75A.75.75 0 0 1 .75 3h7.497c1.566 0 2.945.8 3.751 2.014A4.495 4.495 0 0 1 15.75 3h7.5a.75.75 0 0 1 .75.75v15.063a.752.752 0 0 1-.755.75l-7.682-.052a3 3 0 0 0-2.142.878l-.89.891a.75.75 0 0 1-1.061 0l-.902-.901a2.996 2.996 0 0 0-2.121-.879H.75a.75.75 0 0 1-.75-.75Zm12.75 15.232a4.503 4.503 0 0 1 2.823-.971l6.927.047V4.5h-6.75a3 3 0 0 0-3 3ZM11.247 7.497a3 3 0 0 0-3-2.997H1.5V18h6.947c1.018 0 2.006.346 2.803.98Z",
    ],
  },
};

interface AlertConfig {
  /** CSS suffix, e.g. `markdown-alert-note`. */
  cssType: string;
  /** Visible title. Official GitHub alerts use title case; extensions keep their old titles. */
  title: string;
  icon: AlertIcon;
}

const ALERT_CONFIGS: Record<string, AlertConfig> = {
  // GitHub's five official alert types.
  NOTE: { cssType: "note", title: "Note", icon: ICONS.info },
  TIP: { cssType: "tip", title: "Tip", icon: ICONS["light-bulb"] },
  IMPORTANT: { cssType: "important", title: "Important", icon: ICONS.report },
  WARNING: { cssType: "warning", title: "Warning", icon: ICONS.alert },
  CAUTION: { cssType: "caution", title: "Caution", icon: ICONS.stop },

  // Project extensions that predate GitHub parity; kept for existing content.
  QUOTE: { cssType: "quote", title: "QUOTE", icon: ICONS.quote },
  SUCCESS: { cssType: "success", title: "SUCCESS", icon: ICONS.check },
  FAILURE: { cssType: "failure", title: "FAILURE", icon: ICONS.x },
  REFERENCES: { cssType: "references", title: "REFERENCES", icon: ICONS.book },
};

const ALERT_ALIASES: Record<string, string> = {
  CITE: "QUOTE",
  REFERENCE: "QUOTE",
};

const MARKER_PATTERN =
  /^\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION|QUOTE|CITE|REFERENCE|REFERENCES|SUCCESS|FAILURE)\](?=[ \t]|\r?\n|$)/i;

function createAlertIcon(icon: AlertIcon) {
  return h(
    "svg",
    {
      className: ["octicon", `octicon-${icon.name}`],
      viewBox: "0 0 24 24",
      width: 16,
      height: 16,
      "aria-hidden": "true",
      focusable: "false",
      fill: "currentColor",
    },
    icon.paths.map((d) => h("path", { d })),
  );
}

function isWhitespaceText(node: any): boolean {
  return node?.type === "text" && /^\s*$/.test(node.value ?? "");
}

/**
 * Convert GitHub-style blockquote alerts into GitHub's actual DOM structure:
 * div.markdown-alert > p.markdown-alert-title + content.
 *
 * This runs on HAST (after remark-rehype) and builds real nodes instead of
 * splicing raw HTML strings, so nested Markdown and closing tags stay valid.
 */
export function rehypeGithubAlert() {
  return (tree: any) => {
    visit(tree, "element", (node: any, index: number | undefined, parent: any) => {
      if (node.tagName !== "blockquote" || !parent || index === undefined) return;

      const firstContentIndex = (node.children as any[]).findIndex(
        (child) => !isWhitespaceText(child),
      );
      if (firstContentIndex === -1) return;

      const firstParagraph = node.children[firstContentIndex];
      if (firstParagraph?.type !== "element" || firstParagraph.tagName !== "p") return;

      const markerChildIndex = (firstParagraph.children as any[]).findIndex(
        (child: any) => !(child.type === "text" && child.value === ""),
      );
      if (markerChildIndex === -1) return;

      const markerChild = firstParagraph.children[markerChildIndex];
      if (markerChild?.type !== "text") return;

      const match = MARKER_PATTERN.exec(markerChild.value);
      if (!match) return;

      const rawType = match[1].toUpperCase();
      const resolvedType = ALERT_ALIASES[rawType] ?? rawType;
      const config = ALERT_CONFIGS[resolvedType];
      if (!config) return;

      // Remove the marker and the line break directly after it, keeping any
      // inline Markdown that followed on the same line or on following lines.
      let rest: string = markerChild.value.slice(match[0].length);
      rest = rest.replace(/^[ \t]+/, "");
      if (rest.startsWith("\r\n")) rest = rest.slice(2);
      else if (rest.startsWith("\n")) rest = rest.slice(1);
      rest = rest.replace(/^[ \t]+/, "");

      if (rest) {
        markerChild.value = rest;
      } else {
        firstParagraph.children.splice(markerChildIndex, 1);
      }

      const paragraphIsEmpty = (firstParagraph.children as any[]).every(
        (child: any) =>
          (child.type === "text" && /^\s*$/.test(child.value ?? "")) ||
          (child.type === "element" &&
            child.children?.length === 0 &&
            child.tagName !== "img" &&
            child.tagName !== "br") ||
          false,
      );
      if (paragraphIsEmpty) {
        node.children.splice(firstContentIndex, 1);
      }

      const title = h("p", { className: ["markdown-alert-title"] }, [
        createAlertIcon(config.icon),
        config.title,
      ]);
      const alert = h(
        "div",
        { className: ["markdown-alert", `markdown-alert-${config.cssType}`] },
        [title, ...node.children],
      );

      parent.children[index] = alert;
      return SKIP;
    });
  };
}
