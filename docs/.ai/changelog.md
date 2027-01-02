# 更新日志

本文件记录 FunRadiusP 项目的所有重要变更。

---

## [2027-01-02]

### 主要变更

- **归档模块支持动态归档与按月分组**
  - 新增 `lib/archive.ts`：对文章（`lib/posts.ts`）与动态（`lib/moments.ts`）按年份 → 月份分组，生成动态纯文本摘要与图片数
  - 路由调整：移除 `/archive`、`/archive/[year]`，新增 `/archive/articles`、`/archive/articles/[year]`、`/archive/moments`、`/archive/moments/[year]`
  - `components/features/ArchiveClient.tsx`：顶部文章/动态 Tab 切换，侧边栏年份导航，内容区按月份分组展示，动态条目显示时间、摘要与图片数
  - 新增 `components/features/ArchivePageView.tsx` 统一服务端入口，默认展示今年（无内容时回退最新年份）
  - 6 个语言文件新增归档 Tab、月份标题、空状态等文案；`lib/i18n/metadata.ts` 增加新归档路由的元数据
  - `components/layout/Header.tsx` 归档入口改为 `/archive/articles`
  - `scripts/generate-sitemap.js` 新增文章/动态归档及年份页面，更新相关文档

---

## [2027-01-01]

### 主要变更

- **构建脚本精简**
  - 新增 `scripts/pipeline.js`：统一编排 `predev` / `prebuild` / `postbuild` / `postsubmit` / `submit`，独立任务并行执行，`package.json` 脚本改为调用该入口
  - 4 个重定向脚本（`build-all-redirects.js`、`build-auto-redirects.js`、`build-custom-redirects.js`、`generate-html-redirect.js`）合并为 `scripts/redirects.js`
  - `generate-rss.js` 与 `generate-rss-dev.js` 合并进 `scripts/lib/rss-generator.js` 的 CLI（`--out public|output`）
  - 同步更新 `AGENTS.md` 与 `docs/.ai/` 中的脚本说明

---

## [2026-12-30]

### 主要变更

- **友链随机排序**
  - `components/features/FriendsPageClient.tsx`：新增 Fisher-Yates 洗牌，页面挂载后随机打乱一次；翻页只切分已打乱的列表，不重复洗牌
  - 后台刷新友链时先比较内容（忽略顺序），内容相同保留当前随机顺序，内容变化才重新洗牌并沿用页码越界修正

- **文章列表与随笔列表显示总数**
  - `components/ui/PageTitle.tsx`：新增可选 `rightKey` / `rightParams`，标题行改为左右布局，右侧显示靠右的次要色计数文案
  - `app/articles/page.tsx`、`app/articles/[page]/page.tsx`、`components/features/ArticlesPageClient.tsx`：传入全量非草稿文章数并显示
  - `app/moments/page.tsx`、`app/moments/page/[page]/page.tsx`、`components/features/MomentsClient.tsx`、`components/features/MomentsPageWithPaginationClient.tsx`：传入全量非草稿随笔数并显示
  - 6 个语言文件新增 `articlesPage.totalCount` 与 `momentsPage.totalCount` 文案

---

## [2026-12-28]

### 主要变更

- **GitHub Callout 结构与样式对齐 GitHub**
  - 移除 `lib/markdown.ts` 中拼接原始 HTML 的旧 `remarkGithubCallout` 与 Feather 风格图标
  - 新增 `lib/markdown/rehype-github-alert.ts`：在 HAST 阶段生成 `div.markdown-alert > p.markdown-alert-title + 内容`，使用 Octicon 图标与 GitHub 标题大小写（Note/Tip/Important/Warning/Caution）
  - `app/globals.css` 用 `.markdown-alert*` 替换 `.callout*`：GitHub 左竖线、无背景/圆角、14px/500 标题、16px 图标间距以及 Primer light/dark 配色
  - 保留 `QUOTE`、`CITE`、`REFERENCE`、`SUCCESS`、`FAILURE`、`REFERENCES` 扩展类型（同结构、自定义语义色）；修复 Marker 独占段落时的空段落与同行内容处理

- **Markdown 自动生成 GitHub 仓库分享卡片**
  - 新增 `lib/markdown/rehype-github-repo-card.ts`：只将正文顶层、独占段落的仓库根链接替换为卡片，忽略标签文字；文件/目录/Issue 等子路径、query/hash、行内链接、列表、表格、引用、Callout 内链接均保持普通链接；卡片带 `target="_blank" rel="noopener noreferrer"`，点击新标签页打开
  - `components/features/MomentsClient.tsx` 与 `MomentsPageWithPaginationClient.tsx`：移除包裹 Markdown 的外层 `<Link>`，改为卡片容器点击跳转并放行内部链接，修复随笔列表页仓库卡片/链接与外层链接嵌套 `<a>` 的问题；所有随笔摘要统一折叠为 150px 并显示渐变遮罩与底部提示，含仓库卡片的条目不再被撑开，详情入口保持可见
  - 新增 `lib/repo-card/repo-metadata.ts`：GitHub 仓库根 URL 解析、REST API 请求、ETag 条件请求、磁盘缓存 `.cache/github-repo-cards/`、并发 4、超时 8s、失败回退缓存或普通链接，构建不因卡片失败
  - 新增 `lib/repo-card/repo-card-shared.ts`：共享类型、字段格式化、语言颜色表与 API 响应清洗
  - 新增 `components/features/GithubRepoCardRefresh.tsx` 并挂载到 `app/layout.tsx`：卡片进入视口后匿名请求 GitHub API 刷新，30 分钟 sessionStorage 缓存、并发 2、限流后停止；失败保留静态快照
  - `app/globals.css` 新增 `.gh-repo-card*` 样式：亮/暗主题、整卡可点击、右上角内嵌 GitHub Logo、语言色点、协议、星标与 Fork、移动端适配
  - 新增环境变量 `GITHUB_TOKEN`（仅构建期可选）与 `NEXT_PUBLIC_GITHUB_CARD_LIVE`（默认开启，设为 `false` 关闭运行时刷新）
  - 注意：`lib/github/` 会被 `.gitignore` 的 `github/` 规则忽略，因此共享模块放在 `lib/repo-card/`

- **文章强关联推荐（frontmatter `related`）**
  - `lib/posts.ts`：`Post` 新增 `related: string[]`，解析 frontmatter 的 `related` 字段并规范化（支持数组、单字符串、逗号分隔、`/posts/<id>/`、`<id>.md`），去重保序
  - 新增 `lib/related.ts`：`resolveRelatedPosts()` 在构建期解析关联文章，跳过自身/不存在/草稿/已删除文章并输出构建警告
  - 新增 `components/features/RelatedPosts.tsx`：文章底部卡片列表，长条样式竖直排列，展示标题、简介、日期与分类，不显示封面
  - `app/posts/[slug]/page.tsx` 与 `components/features/PostPageClient.tsx`：传入并在版权声明之后、上一篇/下一篇之前渲染关联文章区域
  - `app/globals.css` 新增 `.related-post-card*` 样式，适配亮/暗主题
  - 6 个语言文件新增 `posts.relatedPosts` 文案
  - `lib/utils.ts`：`formatDate()` 统一输出 `YYYY-MM-DD`，`formatMomentTime()` 统一输出 `YYYY-MM-DD HH:mm`，避免文章与随笔日期随界面语言切换而变化

- **工程整理**
  - 新增 `components/features/MomentCard.tsx`：抽取随笔列表共享卡片，统一摘要折叠、渐变遮罩、图片预览与点击交互
  - `components/features/MomentsClient.tsx` 与 `MomentsPageWithPaginationClient.tsx` 改为复用 `MomentCard`，消除重复渲染逻辑
  - `package.json` / `package-lock.json`：将 `@types/react`、`@types/react-dom` 对齐到 React 19

### 修改文件

- 新增：`lib/markdown/rehype-github-alert.ts`、`lib/markdown/rehype-github-repo-card.ts`、`lib/repo-card/repo-metadata.ts`、`lib/repo-card/repo-card-shared.ts`、`components/features/GithubRepoCardRefresh.tsx`、`components/features/MomentCard.tsx`、`lib/related.ts`、`components/features/RelatedPosts.tsx`
- 修改：`lib/markdown.ts`、`lib/posts.ts`、`lib/utils.ts`、`app/layout.tsx`、`app/globals.css`、`app/posts/[slug]/page.tsx`、`app/moments/page.tsx`、`components/features/PostPageClient.tsx`、`components/features/MomentsClient.tsx`、`components/features/MomentsPageWithPaginationClient.tsx`、`lib/i18n/translations/{zh,en,es,ja,de,fr}.json`、`.env.example`、`README.md`、`package.json`、`package-lock.json`、`docs/.ai/config/markdown.md`、`docs/.ai/config/markdown-engine.md`、`docs/.ai/modules/posts.md`、`docs/.ai/modules/moments.md`、`docs/.ai/modules/components.md`、`docs/.ai/changelog.md`

---

## [2026-12-24]

### 主要变更

- **RSS 输出篇数改为环境变量控制（默认最近 10 篇）**
  - `scripts/generate-rss.js` 与 `scripts/generate-rss-dev.js` 新增 `getMaxItems()`：读取 `RSS_MAX_ITEMS`，未设置、非数字或 ≤0 时回退 10
  - 保留按发布时间倒序与摘要描述输出，仅对文章列表取前 N 篇
  - `.env.example` 新增 RSS 输出配置段，README 环境变量表补充 `RSS_MAX_ITEMS`
  - 本地 `.env` 已设置 `RSS_MAX_ITEMS=10`；Cloudflare Pages 需在项目环境变量中配置同名变量（未配置时默认 10）

### 修改文件

- 修改：`scripts/generate-rss.js`、`scripts/generate-rss-dev.js`、`.env.example`、`.env`（本地，不提交）、`README.md`

---

## [2026-12-01]

### 主要变更

- **友链模块改为构建快照 + SSG 首屏 + 客户端静默刷新**
  - 新增 `scripts/generate-friends.js`：构建时从 `NEXT_PUBLIC_FRIENDS_JSON_URL` 拉取最新友链并写入 `public/friends.json`；远端失败时保留旧快照，没有旧快照则写空数组，不阻断构建
  - 新增 `lib/friends-normalize.ts`：共享 `Friend` 类型与数据清洗（数组/单对象、链接校验、去重）
  - 新增 `lib/friends.ts`：构建时读取 `public/friends.json`
  - `app/friends/page.tsx` 改为服务端组件，把快照作为 `initialFriends` 传给 `FriendsPageClient`
  - `FriendsPageClient` 首屏直接渲染快照，移除 loading/error/localStorage；挂载后静默请求远端，只有有效数据才替换，失败保持快照
  - `FriendCard` 改用共享类型，坏链接不再导致渲染崩溃，头像改为懒加载
  - `package.json` 的 `prebuild` / `predev` 接入快照生成，新增 `friends:sync`
  - `public/friends.json` 加入 `.gitignore`
- **关于页新增评论区**
  - `app/about/page.tsx` 在关于卡片下方渲染 `<GiscusComments />`，复用现有 Giscus 配置与 `comments.title` 翻译，`/about/` 拥有独立讨论串
- **修复逐字动画空格丢失 & 首页新增中国大陆访问提示**
  - `HomeHero` 和 `not-found` 的字符 `span` 增加 `whiteSpace: "pre"`，修复英/西/德/法等带空格语言动画时单词粘连；同时改用 `Array.from` 拆分，避免破坏 emoji
  - 新增 `components/features/ChinaAccessNotice.tsx`：基于 `Intl` 时区纯本地判断中国大陆访客，在首页欢迎语下方显示一行可关闭提示，点 × 后写入 `localStorage` 永久隐藏，不发起网络请求
  - 六个语言新增 `home.ipNotice.*` 文案

### 修改文件

- 新增：`scripts/generate-friends.js`、`lib/friends-normalize.ts`、`lib/friends.ts`、`components/features/ChinaAccessNotice.tsx`
- 修改：`app/friends/page.tsx`、`components/features/FriendsPageClient.tsx`、`components/ui/FriendCard.tsx`、`app/about/page.tsx`、`components/features/HomeHero.tsx`、`app/not-found.tsx`、`lib/i18n/translations/{zh,en,es,ja,de,fr}.json`、`package.json`、`.gitignore`、`.env.example`、`docs/.ai/best-practices/friends-guide.md`

---

## [2026-10-21]

### 主要变更

- **文章统计徽章与页脚总浏览量（Umami）**
  - 新增 `lib/reading.ts`：构建期计算字数与阅读时间（剥离代码块/公式/HTML/markdown 标记，CJK 逐字、英文按词，`units = cjk + words×2`、`minutes = max(1, round(units/400))`）
  - 新增 `lib/utils.ts` 的 `formatCompactCount`：浏览量按 k/m/b 进位
  - 新增 `components/features/PostStats.tsx`：字数 / 时间 / 浏览量三徽章，只显图标 + 数字、无分隔符，容器 `opacity: 0.7` 对齐标签行
  - 新增 `components/umami/{useUmamiViews,PageViews,TotalViews}`：共用 hook（加载中 / 失败 / 未配置返回 null 即整段隐藏）、文章页徽章、页脚总量
  - `app/posts/[slug]/page.tsx` 传 `words/minutes/path`；`components/layout/Footer.tsx` 的 `Built at` 行改 flex 并接 `TotalViews`
  - i18n：6 语言新增 `posts.statsWords/statsReadTime/statsViews`、`footer.totalViews`（仅用于 `title`/`aria-label`）

- **Umami 请求层与环境变量化**
  - 新增 `lib/umami.ts`：读取 `NEXT_PUBLIC_UMAMI_*`，凭据缺失即禁用；通道优先级 API Key → 分享 token；token 5 分钟缓存 + 401 失效重建；`path=eq.` 优先、平铺回退；兼容 `pageviews` 数字 / `{value}`
  - `app/layout.tsx`：`data-website-id` 与统计脚本注入走 env（缺失不注入），`data-host-url` 走 `NEXT_PUBLIC_UMAMI_PROXY_URL`
  - 新增环境变量 `NEXT_PUBLIC_UMAMI_WEBSITE_ID / SHARE_ID / API_KEY / PROXY_URL`（`.env`、`.env.example`、README）

- **新增 `scripts/umami/worker.js`（Cloudflare Worker）**
  - `GET /?path=` 查询代理（不带 path = 全站总量），结果边缘缓存 180s、错误不缓存，缓存 key 按 Origin 隔离
  - `POST /api/send` 上报转发到 gateway，绕开跟踪保护；`payload.website` 防滥用校验
  - **安全加固**：CORS 来源白名单来自 `ALLOWED_ORIGINS` 环境变量（源码不保存真实 ID/域名），按 Origin 回显、名单外不给 ACAO，上报带非法 Origin → 403，无 Origin 放行
  - **配置必填**：`WEBSITE_ID` / `SHARE_ID` / `ALLOWED_ORIGINS` 缺任一项，真实请求一律 503 并点名缺失项（校验排在边缘缓存之前）
  - **本地示例模式**：Origin 为 localhost/127.0.0.1 时查询返回 `{"views":128,"demo":true}`、上报应答后丢弃，不查 Umami、不进缓存，避免开发流量污染统计
  - 冒烟测试 22 项全部通过（含「源码不含真实 ID/域名」断言）

- **文档**
  - `content/docs/deployment` 新增独立教程 `p7.md`（第七部分：浏览统计），summary 顺延为 order 8
  - `p2.md` 新增 2.7 浏览量统计配置（原 2.7 顺延为 2.8）、`p6.md` 新增徽章为 0 的排查 FAQ
  - `docs/.ai/index.md` 重要文件路径表补充上述新文件

### 修改文件

- 新增：`lib/reading.ts`、`lib/umami.ts`、`components/umami/*`、`components/features/PostStats.tsx`、`scripts/umami/worker.js`、`content/docs/deployment/p7.md`
- 修改：`app/layout.tsx`、`app/posts/[slug]/page.tsx`、`components/features/PostPageClient.tsx`、`components/layout/Footer.tsx`、`lib/utils.ts`、6 个翻译文件、`.env.example`、`README.md`、`content/docs/deployment/{p2,p6,summary}.md`、`docs/.ai/index.md`

---

## [2026-09-11]

### 主要变更

- **文章文件夹批量重命名**（62 个）
  - 统一为 `{category}-{keyword}` 格式，全小写+连字符
  - 分类前缀：`note-`(28), `daily-`(8), `blog-`(7), `share-`(4), `python-`(4), `cppqt-`(3), `linux-`(3), `works-`(1)
  - `pin` 保留不变，删除空目录 `RecommendationOfSpamBlocker`
  - 同步更新 4 处跨文章内链、15 处硬编码图片路径（`HowToResetAndroidAPP`）
  - 重命名在 `content/posts` 子模块内执行

- **新增 `author`/`licence` frontmatter 字段**
  - `lib/posts.ts`：Post 接口新增 `author: string | undefined`、`licence: string | undefined`
  - `components/features/PostPageClient.tsx`：版权行从硬编码改为 `post.author || env` + `post.licence || "CC BY-NC-SA 4.0"`
  - 用法：frontmatter 不写则用默认值，写了则显示自定义内容
  - TypeScript 修复：`author?` 改为 `author: string | undefined` 以匹配 filter 类型谓词

### 修改文件

- `lib/posts.ts`：Post 接口 + 两处解析
- `components/features/PostPageClient.tsx`：Post 接口 + 版权行
- `content/posts/*/index.md`：62 个文件夹重命名 + 内链/图片路径更新

---

## [2026-09-01]

### 主要变更

- 文章详情页添加一键复制链接功能
  - 在元信息栏（日期/分类/标签）与封面之间新增分享链接区
  - 两个独立卡片：短链（`/p/{shortCode}/`）和本目录链接（`/posts/{slug}/`）
  - 每行右侧带复制按钮，点击复制完整 URL（含域名），2 秒后恢复图标
  - 短码从 `.redirects/auto-redirect-map.json` 反查读取，无重复计算
  - `app/posts/[slug]/page.tsx`（server component）build 时读 map，传 `slug`+`shortCode` 给 PostPageClient
  - 复用已有翻译键 `common.copied` / `common.copy`，无新增 i18n 键

### 修改文件

- `app/posts/[slug]/page.tsx`：引入 fs/path，读 redirect map 反查短码，传新 props
- `components/features/PostPageClient.tsx`：新增 slug/shortCode props、useState + copyLink、分享链接区 UI

---

- 静态重定向系统（短链接）
  - 新增 `scripts/generate-html-redirect.js`：核心模块，导出 `createRedirectPage(shortCode, targetUrl, outputDir)`，生成 `<meta refresh>` 静态跳转页面
  - 新增 `scripts/build-auto-redirects.js`：扫描 `content/posts/` 子目录，基于完整路径 SHA-256 + Base62 生成 16 位短码，输出 `/p/{短码}/index.html`
  - 新增 `scripts/build-custom-redirects.js`：读取 `redirect-custom.json`，生成自定义重定向页面，支持多层路径（如 `dev/gitee`），输出在 `./public/{shortCode}/`
  - 新增 `scripts/build-all-redirects.js`：整合脚本，依次调用自动和自定义构建，检测冲突并合并映射表
  - 新增配置文件：`redirect-config.json`（短码长度、排除目录、路径前缀等）、`redirect-custom.json`（自定义映射）
  - 映射表存储在 `.redirects/` 隐藏目录，不对外暴露
  - 构建时自动检测短码碰撞，冲突则报错停止
  - `.gitignore` 自动更新，管理自定义路径忽略规则
- 构建流程集成
  - `prebuild` 和 `predev` 脚本中加入 `node scripts/build-all-redirects.js`，每次构建自动生成所有重定向页面

### 新增文件

- 脚本：scripts/generate-html-redirect.js、scripts/build-auto-redirects.js、scripts/build-custom-redirects.js、scripts/build-all-redirects.js
- 配置：redirect-config.json、redirect-custom.json
- 映射：.redirects/auto-redirect-map.json、.redirects/custom-redirect-map.json、.redirects/redirect-map.json

### 修改文件

- 配置文件：package.json（prebuild/predev 脚本）
- 文档：docs/.ai/changelog.md、docs/.ai/core/architecture.md、docs/.ai/core/quick-start.md、docs/.ai/config/nextjs.md、docs/.ai/best-practices/development.md、docs/.ai/best-practices/deployment.md、docs/.ai/index.md

---

## [2026-05-01]

### 主要变更

- 性能优化：KaTeX 样式按需加载 + 自托管
  - 移除根 layout 全局外链 katex.min.css（jsDelivr，渲染阻塞）
  - 新建 MathStyles 客户端组件：检测页面存在 .katex 元素后动态注入同源 /katex/katex.min.css
  - copy-assets.js 构建时从 node_modules/katex/dist 复制 CSS + 字体到 katex/ 目录
- 性能优化：Live2D 加载策略
  - 锁定 oh-my-live2d 版本 0.19.3，弃用 @latest（改善 CDN 缓存）
  - requestIdleCallback 空闲加载 + 3s 超时兜底
  - 触屏设备（pointer: coarse）不加载看板娘
  - 删除 console.log / console.warn 调试输出
- 性能优化：动态分包
  - 新建 LazyWidgets 客户端组件，next/dynamic + ssr: false 拆分 Live2DWidget 与 Particles
  - 粒子动画（natural-falling-js）不再进首屏 bundle
- 性能优化：Header 事件节流
  - 滚动/鼠标移动处理函数改为 rAF 节流，减少高频 setState
- 文档同步：performance.md 补充实测优化要点；修复 architecture.md 与代码的「动态导入」不一致问题

### 新增文件

- 组件：components/ui/MathStyles.tsx、components/widgets/LazyWidgets.tsx

### 修改文件

- 根布局：app/layout.tsx
- 组件：components/widgets/Live2DWidget.tsx、components/layout/Header.tsx
- 脚本：scripts/copy-assets.js
- 文档：docs/.ai/changelog.md、docs/.ai/best-practices/performance.md

---

## [2026-05-01]

### 主要变更

- 性能优化：翻译文件按语言分包
  - 新增 lib/i18n/format.ts（纯函数）与 lib/i18n/loader.ts（按需加载器）
  - context.tsx 不再静态引入全部 6 语言 JSON；zh 为同步基线，其余语言 dynamic import 分包
  - utils.ts 保留全量 translations 供服务端 metadata 构建使用
- 优化：Live2D 默认模型 3 个减为 1 个（chuixue_3），其余经 NEXT_PUBLIC_LIVE2D_MODELS 显式配置，减少默认贴图下载量
- 清理：移除 AnchorHandler 生产环境 console.log（3 处）
- 优化：CodeBlockCopy MutationObserver 只响应新增 <pre> 的变更，避免每次 DOM 变更全量查询

### 新增文件

- lib/i18n/format.ts、lib/i18n/loader.ts

### 修改文件

- lib/i18n/utils.ts、lib/i18n/context.tsx
- 组件：components/widgets/Live2DWidget.tsx、components/ui/AnchorHandler.tsx、components/ui/CodeBlockCopy.tsx
- 文档：docs/.ai/changelog.md、docs/.ai/best-practices/performance.md、docs/.ai/modules/i18n.md

---

## [2026-04-30]

### 主要变更

- 组件透明度功能实现
  - 新增环境变量 `NEXT_PUBLIC_COMPONENT_OPACITY` 控制所有卡片和组件的透明度
  - 透明度范围 0.0（完全透明）到 1.0（完全不透明），默认为 1.0
  - 创建 OpacityHandler 客户端组件，动态设置 CSS 变量 `--component-opacity`
  - 更新所有卡片、导航栏、时间线内容、音乐播放器等组件的样式以支持透明度
  - 使用 `color-mix()` 函数实现背景色透明度混合
  - 保持纯静态导出特性，无后端依赖

- 设备检测逻辑提取
  - 创建 lib/device-detector.ts 文件，集中管理设备检测函数
  - 提取 detectOS() 函数：检测用户操作系统
  - 提取 detectBrowser() 函数：检测用户浏览器类型
  - 提取 detectIsMobile() 函数：检测是否是移动设备
  - VisitorGreeting.tsx 组件现在使用公共的设备检测函数
  - Header.tsx 组件现在使用公共的设备检测函数

- 导航栏移动端显示优化（修复）
  - 修改 Header.tsx 组件，使移动端始终显示导航栏
  - 使用 navigator.userAgent 检测移动端设备，而不是屏幕宽度
  - 移动端关键词包括：android、webos、iphone、ipad、ipod、blackberry、windows phone
  - 环境变量 `NEXT_PUBLIC_HEADER_AUTO_HIDE_ENABLED` 现在只作用于桌面端
  - 桌面端恢复原有的自动隐藏功能，不再是始终显示
  - 更新事件监听逻辑，使用 isMobile 状态判断是否处理自动隐藏功能

- GitHubCard 响应式布局优化
  - 添加移动端适配，在不同屏幕尺寸下正确显示
  - 平板设备（≤768px）：用户信息垂直居中，统计卡片3列布局
  - 手机设备（≤480px）：统计卡片2列布局，仓库列表垂直布局
  - 使用媒体查询和 CSS 类名实现响应式设计

### 新增文件

- 组件：components/ui/OpacityHandler.tsx

### 修改文件

- 配置文件：.env.example
- 全局样式：app/globals.css
- 根布局：app/layout.tsx
- 文档：docs/.ai/changelog.md

---

## [2026-04-30]

### 主要变更

- 设备检测逻辑提取
  - 创建 lib/device-detector.ts 文件，集中管理设备检测函数
  - 提取 detectOS() 函数：检测用户操作系统
  - 提取 detectBrowser() 函数：检测用户浏览器类型
  - 提取 detectIsMobile() 函数：检测是否是移动设备
  - VisitorGreeting.tsx 组件现在使用公共的设备检测函数
  - Header.tsx 组件现在使用公共的设备检测函数

- 导航栏移动端显示优化（修复）
  - 修改 Header.tsx 组件，使移动端始终显示导航栏
  - 使用 navigator.userAgent 检测移动端设备，而不是屏幕宽度
  - 移动端关键词包括：android、webos、iphone、ipad、ipod、blackberry、windows phone
  - 环境变量 `NEXT_PUBLIC_HEADER_AUTO_HIDE_ENABLED` 现在只作用于桌面端
  - 桌面端恢复原有的自动隐藏功能，不再是始终显示
  - 更新事件监听逻辑，使用 isMobile 状态判断是否处理自动隐藏功能

- GitHubCard 响应式布局优化
  - 添加移动端适配，在不同屏幕尺寸下正确显示
  - 平板设备（≤768px）：用户信息垂直居中，统计卡片3列布局
  - 手机设备（≤480px）：统计卡片2列布局，仓库列表垂直布局
  - 使用媒体查询和 CSS 类名实现响应式设计

### 修改文件

- 新建：lib/device-detector.ts
- 组件：components/widgets/VisitorGreeting.tsx、components/layout/Header.tsx、components/features/GitHubCard.tsx
- 文档：docs/.ai/changelog.md

---

## [2026-04-28]

### 主要变更

- GitHubCard 组件主题适配
  - 移除了 CSS Modules 依赖，改用项目主题系统的 CSS 变量
  - 完全支持明暗主题切换和颜色切换
  - 使用 `var(--primary)`、`var(--secondary)`、`var(--text)`、`var(--background)` 等 CSS 变量
  - 使用项目的 `.card` 类保持样式一致性
  - 删除了 `components/GitHubCard/GitHubCard.module.css` 文件
  - 更新了组件文档，说明新的样式实现方式
  - 添加了空值检查：当 `NEXT_PUBLIC_GITHUB_USERNAME` 环境变量为空时，组件不会渲染
  - 组件路径变更：`components/GitHubCard/GitHubCard.tsx` -&gt; `components/features/GitHubCard.tsx`

- GitHubCard 组件国际化
  - 为 GitHubCard 组件添加完整的国际化支持，支持6种语言（中文、英文、西班牙语、日语、德语、法语）
  - 在所有翻译文件中添加 `gitHubCard` 命名空间的翻译键
  - 组件默认用户名从环境变量 `NEXT_PUBLIC_GITHUB_USERNAME` 读取
  - 更新 `.env.example` 添加 `NEXT_PUBLIC_GITHUB_USERNAME` 配置项
  - 更新 `app/about/page.tsx` 移除硬编码的用户名
  - 更新组件文档，在 `docs/.ai/modules/components.md` 中添加 GitHubCard 组件的详细说明

- 友链页面功能完整实现
  - 新增 /friends 页面，展示从 GitHub 公开仓库 JSON 文件动态获取的友链列表
  - 采用客户端获取 + localStorage 缓存方案（缓存有效期 1 小时）
  - 实现友链卡片组件，支持默认（方形头像+名称）和 hover（展开布局）两种状态
  - 头像加载失败时，自动显示名称首字母作为备用头像
  - 纯前端分页，每页显示 24 个卡片
  - 右上角如何添加友链按钮，弹出对话框提供 GitHub Issue、GitHub PR、邮箱三种提交方式
  - 完整支持 6 种语言国际化（中文、英文、西班牙语、日语、德语、法语）
  - 严格遵循纯静态导出规范（output: "export"），无 API 路由或后端依赖

- 友链指导文档创建
  - 创建 docs/friends-guide.md，详细说明如何添加友链
  - 包含数据格式说明、三种提交方式说明、审核标准和常见问题解答

- 项目配置更新
  - 更新 .env.example，新增 NEXT_PUBLIC_FRIENDS_JSON_URL 配置项
  - 默认配置指向 GitHub 仓库的 friends.json 文件

- 导航栏更新
  - 在更多菜单中添加友链链接，位于文档集之前

- AI 开发文档系统性更新
  - 修正项目名称从 FunRadiusP 改为 pblog
  - 更新索引文档 index.md，新增模块文档链接
  - 更新所有核心文档，同步最新项目状态
  - 创建新模块文档：i18n.md、moments.md、docs.md、demos.md
  - 全面梳理和更新组件、页面、架构文档

- 组件目录结构重构
  - 将 components/ 目录下的文件按功能分类整理
  - 创建分层目录结构，提高代码组织性和可维护性

- 调试日志清理
  - 移除 MusicPlayer 组件中的 console.log 调试输出
  - 简化构建时的输出信息

- 文档集页面国际化完善
  - 创建 CollectionPageClient 组件，实现文档集页面的完全国际化
  - 更新 GiscusComments 组件，支持根据语言自动切换 Giscus 评论语言

- 翻译文件补充更新
  - 为所有6种语言添加 docsPage.backToCollections 和 comments.title 翻译键

- 多语言支持扩展至6种语言
  - 新增西班牙语、日语、德语、法语四种语言
  - 现在支持：中文、英文、西班牙语、日语、德语、法语，共6种语言
  - 每种语言都有完整的翻译文件
  - 语言切换组件已更新，支持6种语言的国旗图标和标签

- i18n 系统优化
  - 更新 Language 类型定义，支持6种语言枚举
  - 更新 availableLanguages 数组，包含所有支持的语言
  - 优化浏览器语言检测逻辑，自动匹配支持的语言
  - 所有翻译文件中新增 language.* 翻译键

- 文档集状态确认
  - 确认 /docs/cacatheory/ 文档集完整，包含计算机组成原理教程
  - 文档结构完整：meta.json、summary.md、p1-p6.md，内容格式规范

- 构建验证通过
  - 项目完整构建成功，TypeScript 类型检查全部通过
  - 生成164个静态页面，支持静态导出部署

### 新增文件

- 页面：app/friends/page.tsx
- 组件：components/features/FriendsPageClient.tsx、components/ui/FriendCard.tsx
- 文档：docs/friends-guide.md

### 删除文件

- components/GitHubCard/GitHubCard.module.css

### 修改文件

- 配置文件：.env.example
- 组件：components/features/GitHubCard.tsx、components/features/MusicPlayer.tsx、components/features/GiscusComments.tsx、components/features/CollectionPageClient.tsx（新创建）、app/docs/[collection]/page.tsx
- 页面：app/about/page.tsx
- 翻译：lib/i18n/translations/zh.json、lib/i18n/translations/en.json、lib/i18n/translations/es.json、lib/i18n/translations/ja.json、lib/i18n/translations/de.json、lib/i18n/translations/fr.json
- 工具库：lib/i18n/metadata.ts
- 核心组件：lib/i18n/context.tsx、components/i18n/LanguageToggle.tsx、components/features/DemoDetailPageClient.tsx
- 文档：docs/.ai/modules/components.md、docs/.ai/changelog.md

---

## [2026-04-26]

### 主要变更

- 完善所有页面的 Metadata 国际化支持
  - 扩展 lib/i18n/metadata.ts 工具函数，添加 formatTranslation 和 buildMetadata 函数
  - 添加所有动态路由的专用 Metadata 生成函数
  - 更新所有页面的 Metadata 配置，从根布局到动态路由
  - 统一使用翻译文件配置 Metadata，支持 Open Graph、Twitter Card、alternate 等 SEO 标签
  - 项目保持纯静态导出（output: "export"），所有 164 个页面成功预渲染

- 移除动态详情页中的硬编码文本
  - 替换 moments/detail/[slug]/page.tsx 中的硬编码标题、描述和错误信息
  - 替换 posts/[slug]/page.tsx 中的硬编码错误信息
  - 替换 demos/[slug]/page.tsx 中的硬编码错误信息
  - 替换 docs/[collection]/[slug]/page.tsx 和 docs/[collection]/page.tsx 中的硬编码错误信息
  - 所有翻译文件已更新，支持 6 种语言的完整翻译

- 项目名称修正
  - 确认项目名称为 FunRadiusP，修正所有文档中的项目名称引用
  - package.json 中的 name 字段为 FunRadiusP
  - 所有 AI 开发文档中的项目名称已统一修正

- 静态导出完整支持
  - 修复构建错误，确保项目完全符合 Next.js 静态导出规范
  - 解决客户端组件导入 Node.js 模块（fs/path 等）导致的 Module not found 错误
  - 所有页面已成功预渲染为静态 HTML，共 164 个页面
  - 支持部署到任何静态托管服务

- 服务器/客户端组件分离重构
  - 服务器组件负责数据获取，客户端组件负责界面渲染和国际化
  - DemosClient、DocsClient、TagsClient、CategoriesClient、ArchiveClient、MomentsClient 都通过 props 接收数据
  - TagsClient 组件内联 getTagSize 函数，避免函数序列化问题

- 图片查看器功能完整实现
  - 新增 ImageViewer 全屏图片查看器，支持点击放大
  - 支持 ESC 键、点击背景/图片/× 按钮关闭
  - 创建通用 MarkdownContent 组件，统一处理所有 markdown 内容渲染
  - posts、moments、docs 详情页面都支持图片查看

- moments 重命名完成
  - 所有 musings 相关代码、文件名、路径重命名为 moments

- TypeScript 错误修复
  - 修复 I18nText、MomentsClient、moments/page.tsx 等组件类型问题
  - 所有 TypeScript 类型检查通过

### 修改文件

- 工具库：lib/i18n/metadata.ts
- 翻译：lib/i18n/translations/zh.json、lib/i18n/translations/en.json、lib/i18n/translations/es.json、lib/i18n/translations/ja.json、lib/i18n/translations/de.json、lib/i18n/translations/fr.json
- 页面：app/layout.tsx、app/about/page.tsx、app/archive/page.tsx、app/archive/[year]/page.tsx、app/articles/page.tsx、app/articles/[page]/page.tsx、app/categories/page.tsx、app/categories/[slug]/page.tsx、app/demos/page.tsx、app/demos/[slug]/page.tsx、app/docs/page.tsx、app/docs/[collection]/page.tsx、app/docs/[collection]/[slug]/page.tsx、app/information/page.tsx、app/journey/page.tsx、app/moments/page.tsx、app/moments/detail/[slug]/page.tsx、app/moments/page/[page]/page.tsx、app/posts/[slug]/page.tsx、app/projects/page.tsx、app/tags/page.tsx、app/tags/[slug]/page.tsx、app/page.tsx
- 组件：components/features/ArchiveClient.tsx、components/features/CategoriesClient.tsx、components/features/DemosClient.tsx、components/features/DocsClient.tsx、components/i18n/I18nText.tsx、components/ui/ImageViewer.tsx、components/ui/MarkdownContent.tsx、components/features/MomentsClient.tsx、components/features/TagsClient.tsx

---

## [2026-04-27]

### 主要变更

- 国际化（多语言）功能完整实现
  - 新增 LanguageProvider 和 useLanguage Hook，使用 Context API 管理语言状态
  - 创建中英文翻译文件，支持模块化组织
  - 新增 LanguageToggle 语言切换组件，支持中英文切换，带国旗图标
  - 语言切换按钮位于导航栏，精确放置在颜色按钮和主题切换按钮之间
  - 所有界面硬编码文本已提取到翻译文件中
  - 支持 localStorage 保存用户语言偏好，首次访问根据浏览器语言自动设置
  - 支持环境变量 NEXT_PUBLIC_DEFAULT_LANGUAGE 配置默认语言

- 组件国际化改造
  - Header、ThemeToggle、ColorPicker、Footer、Pagination、BackToTop 等组件已完成国际化
  - CodeBlockCopy、VisitorGreeting、NotFound 组件已完成国际化

- 配置文件更新
  - 更新 .env.example，新增 NEXT_PUBLIC_DEFAULT_LANGUAGE 配置项
  - 支持配置默认语言为 zh（中文）或 en（英文）

- 项目架构可扩展
  - 翻译系统设计支持未来添加新语言，只需新增翻译文件并在 availableLanguages 中注册即可

### 修改文件

- 翻译文件：lib/i18n/translations/zh.json、lib/i18n/translations/en.json
- 核心组件：lib/i18n/context.tsx、components/i18n/LanguageToggle.tsx、components/features/DemoDetailPageClient.tsx

---

## [2026-04-25]

### 主要变更

- 随笔功能完整实现
  - 完成 lib/musings.ts 数据处理模块
  - 实现列表页（分页10条）、详情页（Giscus评论）
  - 支持有图/无图布局，最多显示6张图片
  - 纯静态实现，资源复制脚本更新

- 随笔界面优化
  - 时间显示优化（到分钟）
  - 图片自适应布局（1/2/3列布局）
  - hover 缩放效果（scale-105，duration-300）

- Markdown 支持
  - 支持完整 Markdown、危险 HTML、GFM、Callout
  - 支持相对路径图片自动转换

- 内容折叠功能
  - 使用纯 CSS max-height:150px 方案
  - 添加渐变遮罩和更多提示

---

## [2026-04-11]

### 主要变更

- 导航栏隐藏逻辑优化
  - 立即隐藏，菜单展开保持显示
  - 根据配置定位目录，修复滚动问题
  - 移动端触摸事件支持

- 文档集功能完整实现
  - lib/docs.ts 数据处理，导航/详情/阅读页
  - 全宽度布局，左右侧栏靠边停靠
  - Markdown 相对路径资源支持

- README 重构
  - 配置整合到统一配置章节，分类管理

---

## [2026-04-10]

### 主要变更

- 主题颜色完整重构
  - RGB 自定义主题颜色，全局兼容
  - 改用 CSS 变量 + 自定义 Tailwind 工具类

- 音乐播放器功能
  - 网易云音乐/本地歌曲播放器
  - autoPlay 配置修复

- RSS 功能实现
  - RSS feed 生成
  - SEO 完善与修复

---

## [2026-04-09]

### 主要变更

- Demo 功能模块、导航菜单迭代、SEO 优化、背景层级重构、404 页面背景修复、导航菜单最终设计与暗色主题适配

---

## 变更类型说明

- 新增功能：新功能或特性
- 修复 Bug：修复问题或错误
- 文档更新：文档相关变更
- 配置变更：配置文件或设置调整
- 重构：代码重构，不改变功能
- 性能优化：性能相关优化
