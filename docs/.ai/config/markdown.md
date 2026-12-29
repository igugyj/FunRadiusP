# Markdown 配置文档

## 配置概述

FunRadiusP 使用 unified 工具链处理 Markdown 文件，将 Markdown 转换为 HTML 并支持代码高亮等功能。

## 核心依赖

| 依赖包 | 版本 | 用途 |
|-------|------|------|
| unified | 最新 | 内容处理管道 |
| remark-parse | 最新 | Markdown 解析器 |
| remark-rehype | 最新 | Markdown 到 HTML 转换 |
| rehype-stringify | 最新 | HTML 字符串化 |
| rehype-highlight | 最新 | 代码高亮 |
| gray-matter | 最新 | 解析 frontmatter |

## 配置文件

Markdown 处理逻辑位于 `lib/markdown.ts` 文件中。

### 核心函数

```typescript
// lib/markdown.ts
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import rehypeStringify from 'rehype-stringify';
import rehypeHighlight from 'rehype-highlight';

export async function markdownToHtml(markdown: string): Promise<string> {
  const result = await unified()
    .use(remarkParse)
    .use(remarkRehype)
    .use(rehypeHighlight)
    .use(rehypeStringify)
    .process(markdown);

  return result.toString();
}
```

## 功能特性

### 1. 基本 Markdown 支持

- **标题**: `# 一级标题`, `## 二级标题`
- **列表**: 有序列表和无序列表
- **链接**: `[链接文本](链接地址)`
- **图片**: `![图片描述](图片地址)`
- **粗体和斜体**: `**粗体**`, `*斜体*`
- **引用**: `> 引用文本`
- **代码块**: 使用三个反引号 ```
- **分隔线**: `---`

### 2. 代码高亮

支持多种编程语言的代码高亮：

```javascript
// JavaScript 代码
function hello() {
  console.log('Hello, world!');
}
```

```typescript
// TypeScript 代码
interface User {
  name: string;
  age: number;
}
```

```python
# Python 代码
def hello():
    print('Hello, world!')
```

### 3. Frontmatter 支持

文章文件支持 YAML frontmatter：

```yaml
---
title: 文章标题
published: 2025-04-02
description: 文章描述
category: technology
tags: [Next.js, React, TypeScript]
draft: false
---
```

### 4. GitHub Callout（Markdown Alert）

Callout 在 `remark-rehype` 之后由 `lib/markdown/rehype-github-alert.ts` 处理：直接生成真实的 HAST 节点（不再拼接原始 HTML 字符串），输出结构与 GitHub 当前的 `markdown-alert` 一致：

```html
<div class="markdown-alert markdown-alert-note">
  <p class="markdown-alert-title">
    <svg class="octicon octicon-info">...</svg>
    Note
  </p>
  <p>正文...</p>
</div>
```

官方五种类型与 GitHub 1:1 对齐（结构、Octicon 图标、标题大小写、边框、内边距、Primer light/dark 配色）：

```markdown
> [!NOTE]
> 这是一个注意事项

> [!TIP]
> 这是一个提示

> [!IMPORTANT]
> 这是重要信息

> [!WARNING]
> 这是警告信息

> [!CAUTION]
> 这是警示信息
```

样式位于 `app/styles/markdown.css` 的 `.markdown-alert*`，正文继续沿用站点排版，仅容器、标题、图标和间距对齐 GitHub。

为兼容旧内容，保留以下扩展类型（使用相同 DOM 结构，但配色/图标是项目自定义，不属于 GitHub 官方类型）：

- `QUOTE`（主题粉色）、`CITE` / `REFERENCE`（`QUOTE` 别名）
- `SUCCESS`（绿色）、`FAILURE`（红色）、`REFERENCES`（蓝色，书本图标）

类型不区分大小写；支持 `[!NOTE] 同行内容`、Marker 后换行、列表/代码块/多段落等写法。非 Alert 的普通 `>` 引用保持原有 blockquote 行为。

### 5. GitHub 仓库分享卡片

单独成段的 GitHub 仓库根链接会自动渲染为仓库卡片，标签文字不参与任何判断：

```markdown
[saicaca/fuwari - GitHub](https://github.com/saicaca/fuwari)
```

实现文件：

- `lib/markdown/rehype-github-repo-card.ts`：识别、渲染 HAST 卡片
- `lib/repo-card/repo-metadata.ts`：URL 规则、GitHub REST API、构建缓存、并发限制与失败降级
- `lib/repo-card/repo-card-shared.ts`：共享类型、字段格式化、语言颜色表、API 响应清洗
- `components/features/GithubRepoCardRefresh.tsx`：浏览器端按需刷新（已挂载于 `app/layout.tsx`）
- `app/styles/markdown.css` 的 `.gh-repo-card*`：卡片样式

识别规则：

- 只处理正文顶层的单个段落，且该段落有且只有一个链接；`[]` 内是普通文字、行内格式还是图片都不影响判断
- 只接受 `github.com` / `www.github.com` 的 `/{owner}/{repo}` 根地址（可带结尾 `/`；输出统一为 API 返回的规范地址）
- 仓库下的文件、目录、Issue、PR、commit、release、`?query`、`#hash`、`.git` 地址不转换，保持普通链接
- 位于列表、表格、标题、引用、Callout 内部，或与其他文字/链接同段的链接不转换
- API 返回 404/私有/不可用且无缓存时保持普通链接；构建绝不因卡片失败

卡片必须展示：`owner/repo`、仓库介绍、主要语言及颜色点、协议、星标数与 Fork 数；右上角为内嵌 GitHub Logo SVG，整张卡片是一个普通 `<a>` 链接，点击在新标签页打开（`target="_blank" rel="noopener noreferrer"`）。

文章（`posts`）、文档（`docs`）、随笔（`moments` 列表与详情）以及 spec 页面都通过 `markdownToHtml` 渲染，因此都支持仓库卡片与 Callout。随笔列表页的卡片容器使用点击事件跳转详情，不再用外层 `<Link>` 包裹 Markdown 内容，避免与卡片链接形成非法嵌套 `<a>`；所有随笔摘要统一折叠为 150px 并显示渐变遮罩与底部提示，包含仓库卡片的条目也不会被撑开。

元数据与缓存：

- 构建时请求 `GET https://api.github.com/repos/{owner}/{repo}`，模块内合并同一仓库的并发请求，最多 4 个并发、8 秒超时
- 缓存文件：`.cache/github-repo-cards/<owner>__<repo>.json`（`.cache/` 已 gitignore），保存 ETag 与快照；每次构建都会带 `If-None-Match` 尝试验证并更新
- 命中 304 复用缓存；限流/5xx/网络失败回退旧缓存；404/410/451 不使用旧缓存
- 可选环境变量 `GITHUB_TOKEN`（仅构建期，不要加 `NEXT_PUBLIC_`）：将匿名 60 次/小时提高到 5000 次/小时；未配置时匿名请求，超限的仓库会退回旧缓存或普通链接
- 运行时默认在卡片进入视口附近时，由浏览器直接匿名请求 GitHub API 刷新字段（每次最多 2 个并发、30 分钟 sessionStorage 缓存、同仓库去重）；遇 403/429 限流后本轮会话停止刷新，静默保留构建快照
- `NEXT_PUBLIC_GITHUB_CARD_LIVE` 缺省值为开启（未设置或设为 `false` 以外的值都启用运行时刷新）；设为 `false` 可完全关闭运行时刷新（构建快照仍保留）
- 不依赖任何第三方卡片生成服务；仅使用 GitHub 官方 REST API 作为数据源，Logo 与图标均为内嵌 SVG

测试时可临时用 `NEXT_PUBLIC_GITHUB_CARD_LIVE=false` 验证无运行时请求的表现；不要提交用于手工测试的临时页面或内容。

### 6. 行内注释

正文、文档和随笔都支持行内注释语法：

```markdown
这是正文^[这里是注释内容]。
```

- 渲染为醒目的 `注` 徽章，注释内容默认隐藏在 `<template>` 中。
- 桌面端 hover 徽章约 120ms 后浮出；点击徽章固定显示/收起；Esc 或点击外部关闭。
- 注释内容支持行内 Markdown（加粗、行内代码、链接等），不支持嵌套注释和块级内容。
- 代码块与行内代码中的 `^[...]` 不解析；字面量使用 `\^[` 转义。
- 识别与转换位于 `lib/markdown/remark-notes.ts`：先提取为占位符，再在 mdast 中替换为 `note` 节点，由 `remark-rehype` 自定义 handler 输出：

```html
<span class="note-anchor" data-note-anchor>
  <button type="button" class="note-badge" data-note-trigger>注</button>
  <template data-note-content>注释内容</template>
</span>
```

- 浮层交互由 `components/ui/NotePopoverLayer.tsx` 统一处理（已挂载于 `app/layout.tsx`），通过 document 事件委托覆盖 `MarkdownContent` 与随笔卡片直接注入的 HTML；点击徽章会阻止冒泡，避免触发随笔卡片跳转。
- 样式在 `app/styles/components.css` 的 `.note-anchor` / `.note-badge` / `.note-popover*`。
- 阅读时间、随笔搜索摘要与 RSS 纯文本摘要会剔除注释内容。

### 7. 遮罩文字

正文、文档、随笔以及原生 HTML 容器内部都支持行内遮罩语法：

```markdown
答案是：||C. 气象卫星||

<div style="text-align:right">||xxxx||</div>
```

- 渲染为 `<span class="spoiler" tabindex="0">...</span>`，默认黑块遮罩，hover 或点击/键盘聚焦后显示。
- 使用真正的行内元素和背景遮罩，像普通文本一样受外层 `text-align`、字体、字号、行高和换行控制。
- 内容支持行内 Markdown（加粗、行内代码、链接等），不支持跨行和嵌套。
- 代码块、行内代码和 `\|\|` 转义不解析；扫描时跳过 HTML 标签属性、注释及 `style`/`script` 内容。
- 表格单元格内可直接使用，不会破坏表格结构。
- 识别与回填位于 `lib/markdown/remark-spoiler.ts`：先提取为私有区占位符，完成 Markdown/HTML 转换后在最终 HTML 文本中替换为遮罩 `span`。已在 `lib/markdown.ts` 的 `markdownToHtml` 接入。
- 样式在 `app/styles/markdown.css` 的 `.spoiler`。
- 随笔搜索摘要与 RSS 纯文本摘要会剔除遮罩内容。

## 使用方法

### 1. 处理文章内容

```typescript
import { markdownToHtml } from '@/lib/markdown';
import { readFileSync } from 'fs';
import { join } from 'path';

const markdownContent = readFileSync(
  join(process.cwd(), 'content', 'posts', 'hello-world', 'index.md'),
  'utf8'
);

const htmlContent = await markdownToHtml(markdownContent);
```

### 2. 处理特殊页面

```typescript
import { markdownToHtml } from '@/lib/markdown';
import { readFileSync } from 'fs';
import { join } from 'path';

export default async function AboutPage() {
  const markdownContent = readFileSync(
    join(process.cwd(), 'content', 'spec', 'about', 'index.md'),
    'utf8'
  );
  const content = await markdownToHtml(markdownContent);

  return (
    <div dangerouslySetInnerHTML={{ __html: content }} />
  );
}
```

## 扩展配置

### 添加更多插件

可以通过添加更多 unified 插件来扩展 Markdown 功能：

```typescript
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import rehypeStringify from 'rehype-stringify';
import rehypeHighlight from 'rehype-highlight';
import remarkGfm from 'remark-gfm'; // GitHub Flavored Markdown
import rehypeSlug from 'rehype-slug'; // 添加锚点
import rehypeAutolinkHeadings from 'rehype-autolink-headings'; // 添加标题链接

export async function markdownToHtml(markdown: string): Promise<string> {
  const result = await unified()
    .use(remarkParse)
    .use(remarkGfm) // 支持 GitHub Flavored Markdown
    .use(remarkRehype)
    .use(rehypeHighlight)
    .use(rehypeSlug) // 添加锚点
    .use(rehypeAutolinkHeadings) // 添加标题链接
    .use(rehypeStringify)
    .process(markdown);

  return result.toString();
}
```

### 支持的扩展插件

| 插件 | 功能 | 安装命令 |
|------|------|----------|
| remark-gfm | GitHub Flavored Markdown | `npm install remark-gfm` |
| rehype-slug | 添加标题锚点 | `npm install rehype-slug` |
| rehype-autolink-headings | 添加标题链接 | `npm install rehype-autolink-headings` |
| remark-math | 数学公式支持 | `npm install remark-math` |
| rehype-katex | KaTeX 数学公式渲染 | `npm install rehype-katex` |
| remark-images | 图片处理 | `npm install remark-images` |

## 最佳实践

### 1. Markdown 编写规范

- **标题层级**: 合理使用标题层级，保持内容结构清晰
- **代码块**: 为代码块指定语言，启用代码高亮
- **链接**: 使用描述性的链接文本，提高可访问性
- **图片**: 添加图片描述，提高可访问性
- **格式一致性**: 保持 Markdown 格式的一致性

### 2. 性能优化

- **缓存**: 缓存 Markdown 处理结果，避免重复处理
- **懒加载**: 按需处理 Markdown 内容
- **图片优化**: 优化图片大小和格式

### 3. 安全考虑

- **XSS 防护**: 确保 Markdown 内容不包含恶意代码
- **输入验证**: 验证用户输入的 Markdown 内容
- **安全的解析器**: 使用安全的 Markdown 解析器

## 常见问题

### 1. Markdown 不渲染

- 检查 Markdown 语法是否正确
- 确认 `markdownToHtml` 函数是否正确调用
- 查看浏览器控制台是否有错误

### 2. 代码高亮不生效

- 确保代码块使用正确的语言标记
- 检查 `rehype-highlight` 配置是否正确
- 确认依赖包是否已正确安装

### 3. 图片不显示

- 检查图片路径是否正确
- 确保图片文件存在
- 使用相对路径引用图片

### 4. Frontmatter 解析错误

- 检查 YAML 语法是否正确
- 确保 frontmatter 格式正确
- 检查 `gray-matter` 配置是否正确
