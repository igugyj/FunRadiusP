import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkRehype from "remark-rehype";
import rehypeHighlight from "rehype-highlight";
import rehypeKatex from "rehype-katex";
import rehypeStringify from "rehype-stringify";

const TOKEN_PREFIX = "\uE000PBLOG_SPOILER_";
const TOKEN_SUFFIX = "\uE001";
const TOKEN_PATTERN_SOURCE = `${TOKEN_PREFIX}(\\d+)${TOKEN_SUFFIX}`;

export interface ExtractedInlineSpoilers {
  markdown: string;
  spoilers: string[];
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

function findTagEnd(input: string, start: number): number {
  let quote: string | null = null;
  for (let i = start + 1; i < input.length; i++) {
    const char = input[i];
    if (quote) {
      if (char === quote) quote = null;
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
      continue;
    }
    if (char === ">") return i + 1;
  }
  return -1;
}

/**
 * 跳过 HTML 注释、style/script 整块，以及普通标签（含属性引号内的内容）。
 * 返回 -1 表示当前位置不是可识别的 HTML 片段。
 */
function findHtmlSkipEnd(input: string, start: number): number {
  if (input.startsWith("<!--", start)) {
    const commentEnd = input.indexOf("-->", start + 4);
    return commentEnd === -1 ? input.length : commentEnd + 3;
  }

  const rawTagMatch = /^<(style|script)(?=[\s/>])/i.exec(
    input.slice(start, start + 16),
  );
  if (rawTagMatch) {
    const openEnd = findTagEnd(input, start);
    if (openEnd === -1) return -1;
    const closeMatch = new RegExp(`</${rawTagMatch[1]}\\s*>`, "i").exec(
      input.slice(openEnd),
    );
    if (!closeMatch) return input.length;
    return openEnd + closeMatch.index + closeMatch[0].length;
  }

  const next = input[start + 1];
  if (
    next === "/" ||
    next === "!" ||
    next === "?" ||
    (next !== undefined && /[A-Za-z]/.test(next))
  ) {
    return findTagEnd(input, start);
  }

  return -1;
}

function scanSpoilerContent(
  input: string,
  start: number,
): { content: string; end: number } | null {
  let i = start;
  let content = "";

  while (i < input.length) {
    const char = input[i];

    if (char === "\n" || char === "\r") return null;

    if (char === "\\") {
      if (
        i + 1 >= input.length ||
        input[i + 1] === "\n" ||
        input[i + 1] === "\r"
      ) {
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
      } else {
        content += input.slice(i, i + run);
        i += run;
      }
      continue;
    }

    if (char === "<") {
      const skipEnd = findHtmlSkipEnd(input, i);
      if (skipEnd !== -1) {
        const chunk = input.slice(i, skipEnd);
        if (chunk.includes("\n") || chunk.includes("\r")) return null;
        content += chunk;
        i = skipEnd;
        continue;
      }
    }

    if (char === "|" && input[i + 1] === "|") {
      return { content: content.trim(), end: i + 2 };
    }

    content += char;
    i++;
  }

  return null;
}

/**
 * 把正文中的遮罩语法 `||内容||` 提取为私有区占位符。
 * 代码块、行内代码、反斜杠转义、HTML 标签属性以及 style/script/注释内部不解析。
 * 占位符在 Markdown 转成 HTML 后再替换为 `.spoiler` 行内元素，
 * 因此普通段落、表格单元格和原生 HTML 容器内部都能使用。
 */
export function extractInlineSpoilers(
  markdown: string,
): ExtractedInlineSpoilers {
  const spoilers: string[] = [];
  let output = "";
  let i = 0;
  let atLineStart = true;
  let fence: { char: string; length: number } | null = null;

  while (i < markdown.length) {
    if (atLineStart) {
      const newlineIndex = markdown.indexOf("\n", i);
      const lineEnd = newlineIndex === -1 ? markdown.length : newlineIndex;
      const nextLineStart =
        newlineIndex === -1 ? markdown.length : newlineIndex + 1;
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
        if (
          marker[0] === "`" &&
          line.slice(openMatch[0].length).includes("`")
        ) {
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

    if (char === "<") {
      const skipEnd = findHtmlSkipEnd(markdown, i);
      if (skipEnd !== -1) {
        const chunk = markdown.slice(i, skipEnd);
        output += chunk;
        i = skipEnd;
        atLineStart = chunk.endsWith("\n");
        continue;
      }
    }

    if (char === "|" && markdown[i + 1] === "|") {
      const spoiler = scanSpoilerContent(markdown, i + 2);
      if (spoiler) {
        if (spoiler.content) {
          const token = `${TOKEN_PREFIX}${spoilers.length}${TOKEN_SUFFIX}`;
          spoilers.push(spoiler.content);
          output += token;
          i = spoiler.end;
          atLineStart = false;
          continue;
        }
        // 空遮罩 `||||` / `|| ||` 原样输出，不再让剩余竖线与后文配对
        output += markdown.slice(i, spoiler.end);
        i = spoiler.end;
        atLineStart = false;
        continue;
      }
    }

    output += char;
    i++;
    atLineStart = char === "\n";
  }

  return { markdown: output, spoilers };
}

/** 移除正文中的遮罩内容，供搜索摘要与 RSS 纯文本使用。 */
export function stripInlineSpoilers(markdown: string): string {
  const { markdown: withTokens } = extractInlineSpoilers(markdown);
  return withTokens.replace(new RegExp(TOKEN_PATTERN_SOURCE, "g"), " ");
}

const inlineParser = unified().use(remarkParse).use(remarkGfm).use(remarkMath);
const inlineRenderer = unified()
  .use(remarkRehype, { allowDangerousHtml: true })
  .use(rehypeHighlight)
  .use(rehypeKatex)
  .use(rehypeStringify, { allowDangerousHtml: true });

function renderSpoilerContent(content: string): string {
  const tree = inlineParser.parse(content) as any;
  const paragraph = tree.children?.find(
    (child: any) => child.type === "paragraph",
  );
  const children = paragraph?.children ?? [{ type: "text", value: content }];
  const root = {
    type: "root",
    children: [{ type: "paragraph", children }],
  };

  const processor = inlineRenderer as any;
  const hast = processor.runSync(root);
  const html = processor.stringify(hast) as string;
  return html.replace(/^<p>/, "").replace(/<\/p>\s*$/, "");
}

function isHtmlTagStart(input: string, index: number): boolean {
  const next = input[index + 1];
  return (
    next === "/" ||
    next === "!" ||
    next === "?" ||
    (next !== undefined && /[A-Za-z]/.test(next))
  );
}

function replaceTokens(segment: string, rendered: string[]): string {
  if (!segment.includes(TOKEN_PREFIX)) return segment;
  return segment.replace(
    new RegExp(TOKEN_PATTERN_SOURCE, "g"),
    (match, index: string) => rendered[Number(index)] ?? match,
  );
}

/**
 * 在最终 HTML 字符串中把占位符回填为遮罩 span。
 * 只替换标签之外的文本，避免破坏原始 HTML 标签属性。
 */
export function renderInlineSpoilers(
  html: string,
  spoilers: string[],
): string {
  if (spoilers.length === 0 || !html.includes(TOKEN_PREFIX)) return html;

  const rendered = spoilers.map(
    (content) =>
      `<span class="spoiler" tabindex="0">${renderSpoilerContent(content)}</span>`,
  );

  let output = "";
  let textStart = 0;
  let i = 0;

  while (i < html.length) {
    if (html[i] === "<" && isHtmlTagStart(html, i)) {
      const end = html.startsWith("<!--", i)
        ? (() => {
            const commentEnd = html.indexOf("-->", i + 4);
            return commentEnd === -1 ? html.length : commentEnd + 3;
          })()
        : findTagEnd(html, i);
      if (end !== -1) {
        output += replaceTokens(html.slice(textStart, i), rendered);
        output += html.slice(i, end);
        i = end;
        textStart = end;
        continue;
      }
    }
    i++;
  }

  output += replaceTokens(html.slice(textStart), rendered);
  return output;
}
