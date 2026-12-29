import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import rehypeHighlight from "rehype-highlight";
import rehypeSlug from "rehype-slug";
import rehypeStringify from "rehype-stringify";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import fs from "fs";
import path from "path";
import { rehypeGithubAlert } from "./markdown/rehype-github-alert";
import { rehypeGithubRepoCard } from "./markdown/rehype-github-repo-card";
import {
  extractInlineNotes,
  noteRehypeHandlers,
  remarkInlineNotes,
} from "./markdown/remark-notes";
import {
  extractInlineSpoilers,
  renderInlineSpoilers,
} from "./markdown/remark-spoiler";

// 处理时间线语法
function processTimelineSyntax(markdown: string): string {
  const timelineRegex =
    /::: timeline[\s\S]*?title: (.*?)[\s\S]*?date: (.*?)[\s\S]*?icon: (.*?)[\s\S]*?---[\s\S]*?:::/g;

  return markdown.replace(timelineRegex, (match, title, date, icon) => {
    const contentMatch = match.match(/---[\s\S]*?:::/);
    const content = contentMatch
      ? contentMatch[0].replace(/---|:::/g, "").trim()
      : "";

    return `
<div class="timeline-item">
  <div class="timeline-icon">${icon || ""}</div>
  <div class="timeline-content">
    <h3 class="timeline-title">${title || ""}</h3>
    <p class="timeline-date">${date || ""}</p>
    <div class="timeline-body">${content}</div>
  </div>
</div>
`;
  });
}

// Markdown 转 HTML
export async function markdownToHtml(
  markdown: string,
  context?: {
    type: "post" | "doc" | "moment";
    id: string;
    collection?: string;
  },
  addHeadingIds: boolean = true,
): Promise<string> {
  // 处理时间线语法
  let processedMarkdown = processTimelineSyntax(markdown);

  // 处理本地相对路径图片 - 在 Markdown 阶段替换
  if (context) {
    if (context.type === "post") {
      processedMarkdown = processedMarkdown.replace(
        /!\[([^\]]*)\]\((?!http|https|\/)([^)]+)\)/g,
        (match, alt, src) => {
          return `![${alt}](/posts/${context.id}/${src})`;
        },
      );
    } else if (context.type === "doc" && context.collection) {
      processedMarkdown = processedMarkdown.replace(
        /!\[([^\]]*)\]\((?!http|https|\/)([^)]+)\)/g,
        (match, alt, src) => {
          return `![${alt}](/docs/${context.collection}/${src})`;
        },
      );
    } else if (context.type === "moment") {
      processedMarkdown = processedMarkdown.replace(
        /!\[([^\]]*)\]\((?!http|https|\/)([^)]+)\)/g,
        (match, alt, src) => {
          return `![${alt}](/moments/${context.id}/${src})`;
        },
      );
    }
  }

  // 遮罩 `||内容||` 先提取为占位符，最终在 HTML 阶段回填，
  // 这样表格单元格和原生 HTML 容器内部也能生效
  const { markdown: markdownWithSpoilerTokens, spoilers } =
    extractInlineSpoilers(processedMarkdown);

  // 行内注释 `^[内容]` 先提取为占位符，避免内容里的行内 Markdown 被提前拆散
  const { markdown: markdownWithNoteTokens, notes } =
    extractInlineNotes(markdownWithSpoilerTokens);

  const rehypeOptions = {
    allowDangerousHtml: true,
    handlers: noteRehypeHandlers,
  };

  // 根据参数决定是否添加标题id
  // Callout 与仓库卡片都在 Markdown 转成 HAST 之后处理，直接生成真实节点，
  // 不再拼接原始 HTML 字符串。卡片仅处理正文顶层、独占段落的仓库根链接。
  const processor = addHeadingIds
    ? unified()
        .use(remarkParse)
        .use(remarkGfm)
        .use(remarkMath)
        .use(remarkInlineNotes, { notes })
        .use(remarkRehype, rehypeOptions)
        .use(rehypeGithubAlert)
        .use(rehypeGithubRepoCard)
        .use(rehypeHighlight)
        .use(rehypeSlug)
        .use(rehypeKatex)
        .use(rehypeStringify, { allowDangerousHtml: true })
    : unified()
        .use(remarkParse)
        .use(remarkGfm)
        .use(remarkMath)
        .use(remarkInlineNotes, { notes })
        .use(remarkRehype, rehypeOptions)
        .use(rehypeGithubAlert)
        .use(rehypeGithubRepoCard)
        .use(rehypeHighlight)
        .use(rehypeKatex)
        .use(rehypeStringify, { allowDangerousHtml: true });

  const result = await processor.process(markdownWithNoteTokens);
  const html = result.toString();

  return renderInlineSpoilers(html, spoilers);
}

// 读取特殊页面的 Markdown 文件
export async function getSpecPageContent(page: string): Promise<string> {
  const filePath = path.join(process.cwd(), 'content', 'spec', page, 'index.md');
  try {
    if (fs.existsSync(filePath)) {
      return fs.readFileSync(filePath, 'utf8');
    }
    return '';
  } catch (error) {
    console.error(`Error reading spec page ${page}:`, error);
    return '';
  }
}
