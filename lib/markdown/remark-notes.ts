import { h } from "hastscript";
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";

const TOKEN_PREFIX = "\uE000PBLOG_NOTE_";
const TOKEN_SUFFIX = "\uE001";
const TOKEN_PATTERN = new RegExp(`${TOKEN_PREFIX}(\\d+)${TOKEN_SUFFIX}`, "g");

export interface ExtractedInlineNotes {
  markdown: string;
  notes: string[];
}

function findClosingBackticks(
  input: string,
  from: number,
  length: number,
  stopAtLineEnd: boolean,
): number {
  let i = from;
  while (i < input.length) {
    const char = input[i];
    if (stopAtLineEnd && (char === "\n" || char === "\r")) return -1;
    if (char === "`") {
      let run = 1;
      while (input[i + run] === "`") run++;
      if (run === length) return i;
      i += run;
      continue;
    }
    i++;
  }
  return -1;
}

function scanNoteContent(
  input: string,
  start: number,
): { content: string; end: number } | null {
  let i = start;
  let depth = 0;
  let content = "";

  while (i < input.length) {
    const char = input[i];

    if (char === "\n" || char === "\r") return null;

    if (char === "\\") {
      if (i + 1 >= input.length || input[i + 1] === "\n" || input[i + 1] === "\r") {
        return null;
      }
      content += input.slice(i, i + 2);
      i += 2;
      continue;
    }

    if (char === "`") {
      let run = 1;
      while (input[i + run] === "`") run++;
      const close = findClosingBackticks(input, i + run, run, true);
      if (close !== -1) {
        content += input.slice(i, close + run);
        i = close + run;
        continue;
      }
      content += input.slice(i, i + run);
      i += run;
      continue;
    }

    if (char === "[") {
      depth++;
      content += char;
      i++;
      continue;
    }

    if (char === "]") {
      if (depth === 0) {
        return { content: content.trim(), end: i + 1 };
      }
      depth--;
      content += char;
      i++;
      continue;
    }

    content += char;
    i++;
  }

  return null;
}

/**
 * 把正文中的行内注释 `^[内容]` 提取为占位符，避免内部的行内 Markdown
 * 在第一次解析时被拆散。代码块、行内代码和 `\^[` 转义保持原样。
 */
export function extractInlineNotes(markdown: string): ExtractedInlineNotes {
  const notes: string[] = [];
  let output = "";
  let i = 0;
  let atLineStart = true;
  let fence: { char: string; length: number } | null = null;

  while (i < markdown.length) {
    if (atLineStart) {
      const newlineIndex = markdown.indexOf("\n", i);
      const lineEnd = newlineIndex === -1 ? markdown.length : newlineIndex;
      const nextLineStart = newlineIndex === -1 ? markdown.length : newlineIndex + 1;
      const line = markdown.slice(i, lineEnd);

      if (fence) {
        const closeMatch = /^ {0,3}(`{3,}|~{3,})[ \t]*\r?$/.exec(line);
        if (
          closeMatch &&
          closeMatch[1][0] === fence.char &&
          closeMatch[1].length >= fence.length
        ) {
          fence = null;
        }
        output += markdown.slice(i, nextLineStart);
        i = nextLineStart;
        continue;
      }

      const openMatch = /^ {0,3}(`{3,}|~{3,})/.exec(line);
      if (openMatch) {
        const marker = openMatch[1];
        if (marker[0] === "`" && line.slice(openMatch[0].length).includes("`")) {
          // 反引号围栏的信息字符串里不能再出现反引号，按普通文本处理。
        } else {
          fence = { char: marker[0], length: marker.length };
          output += markdown.slice(i, nextLineStart);
          i = nextLineStart;
          continue;
        }
      }

      atLineStart = false;
    }

    const char = markdown[i];

    if (char === "\\") {
      const end = Math.min(i + 2, markdown.length);
      output += markdown.slice(i, end);
      i = end;
      atLineStart = markdown[end - 1] === "\n";
      continue;
    }

    if (char === "`") {
      let run = 1;
      while (markdown[i + run] === "`") run++;
      const close = findClosingBackticks(markdown, i + run, run, false);
      const end = close === -1 ? i + run : close + run;
      const chunk = markdown.slice(i, end);
      output += chunk;
      i = end;
      atLineStart = chunk.endsWith("\n");
      continue;
    }

    if (char === "^" && markdown[i + 1] === "[") {
      const note = scanNoteContent(markdown, i + 2);
      if (note && note.content) {
        const token = `${TOKEN_PREFIX}${notes.length}${TOKEN_SUFFIX}`;
        notes.push(note.content);
        output += token;
        i = note.end;
        atLineStart = false;
        continue;
      }
    }

    output += char;
    i++;
    atLineStart = char === "\n";
  }

  return { markdown: output, notes };
}

/** 移除正文中的行内注释（保留代码区域原样，供后续 Markdown 清理处理）。 */
export function stripInlineNotes(markdown: string): string {
  const { markdown: withTokens } = extractInlineNotes(markdown);
  return withTokens.replace(new RegExp(TOKEN_PATTERN.source, "g"), " ");
}

interface NoteOptions {
  notes?: string[];
}

const inlineParser = unified().use(remarkParse).use(remarkGfm).use(remarkMath);

function parseNoteChildren(content: string): any[] {
  const tree = inlineParser.parse(content) as any;
  const paragraph = tree.children?.find(
    (child: any) => child.type === "paragraph",
  );
  return paragraph?.children ?? [{ type: "text", value: content }];
}

function replaceNoteTokens(node: any, notes: string[]): void {
  if (!Array.isArray(node.children)) return;

  const nextChildren: any[] = [];

  for (const child of node.children) {
    if (
      child.type === "text" &&
      typeof child.value === "string" &&
      child.value.includes(TOKEN_PREFIX)
    ) {
      const value: string = child.value;
      const regex = new RegExp(TOKEN_PATTERN.source, "g");
      let lastIndex = 0;
      let match: RegExpExecArray | null;

      while ((match = regex.exec(value)) !== null) {
        if (match.index > lastIndex) {
          nextChildren.push({
            type: "text",
            value: value.slice(lastIndex, match.index),
          });
        }

        const noteIndex = Number(match[1]);
        const content = notes[noteIndex];
        if (typeof content === "string") {
          nextChildren.push({
            type: "note",
            children: parseNoteChildren(content),
          });
        } else {
          nextChildren.push({ type: "text", value: match[0] });
        }

        lastIndex = regex.lastIndex;
      }

      if (lastIndex < value.length) {
        nextChildren.push({ type: "text", value: value.slice(lastIndex) });
      }
      continue;
    }

    if (child.type !== "note" && Array.isArray(child.children)) {
      replaceNoteTokens(child, notes);
    }
    nextChildren.push(child);
  }

  node.children = nextChildren;
}

/**
 * remark 插件：把占位符替换成自定义 note 节点，内部行内 Markdown 已解析为
 * mdast 子节点，后续由 noteRehypeHandlers 渲染成徽章 + 隐藏模板。
 */
export function remarkInlineNotes(options: NoteOptions = {}) {
  const notes = options.notes ?? [];
  return (tree: any) => {
    if (notes.length > 0) {
      replaceNoteTokens(tree, notes);
    }
  };
}

/**
 * remark-rehype 自定义节点处理器。
 * 注释内容放在 <template> 中，默认不可见，由客户端浮层按需读取。
 */
export const noteRehypeHandlers: Record<
  string,
  (state: any, node: any) => any
> = {
  note(state: any, node: any) {
    const contentChildren = state.all(node);
    return h(
      "span",
      {
        className: ["note-anchor"],
        "data-note-anchor": "",
      },
      [
        h(
          "button",
          {
            type: "button",
            className: ["note-badge"],
            "data-note-trigger": "",
            "aria-haspopup": "dialog",
            "aria-expanded": "false",
            "aria-controls": "note-popover",
            "aria-label": "查看注释",
          },
          ["注"],
        ),
        h("template", { "data-note-content": "" }, contentChildren),
      ],
    );
  },
};
