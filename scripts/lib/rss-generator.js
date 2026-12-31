const fs = require("fs");
const path = require("path");
const matter = require("gray-matter");
const RSS = require("rss");

function getMaxItems() {
  const parsed = Number.parseInt(process.env.RSS_MAX_ITEMS || "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 10;
}

function normalizeUrl(url) {
  return url.replace(/([^:])(\/+)/g, "$1/").replace(/\/+$/, "");
}

function parseDate(value) {
  if (!value) return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  const normalized =
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}\s+\d{1,2}:\d{2}/.test(value)
      ? value.replace(/\s+/, "T")
      : value;
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? null : date;
}

function toPlainText(markdown) {
  return markdown
    .replace(/(?<!\\)\^\[(?:\\.|[^\]\\\n])*\]/g, " ")
    .replace(/(?<!\\)\|\|(?:\\.|[^|\\\n]|\|(?!\|))*\|\|/g, " ")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^[ \t]*(?:>|[-*+]|\d+\.)[ \t]+/gm, "")
    .replace(/^[ \t]*#{1,6}[ \t]+/gm, "")
    .replace(/[*_~]{1,3}/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function truncateText(text, maxLength) {
  const chars = Array.from(text);
  return chars.length > maxLength
    ? `${chars.slice(0, maxLength).join("")}…`
    : text;
}

function formatDateLabel(date) {
  const pad = (value) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function formatMomentTimeLabel(value, fallbackDate) {
  if (typeof value === "string" && value.trim()) {
    const normalized = value.trim().replace("T", " ");
    return normalized.length >= 16 ? normalized.slice(0, 16) : normalized;
  }
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 16).replace("T", " ");
  }
  return formatDateLabel(fallbackDate);
}

function generateRSSFeeds({ outputDirectory, projectRoot = process.cwd() }) {
  const postsDirectory = path.join(projectRoot, "content", "posts");
  const momentsDirectory = path.join(projectRoot, "content", "moments");
  const siteUrl = normalizeUrl(
    process.env.NEXT_PUBLIC_SITE_URL || "https://yourdomain.com",
  );
  const siteName = process.env.NEXT_PUBLIC_SITE_NAME || "FunRadiusP";
  const siteDescription =
    process.env.NEXT_PUBLIC_SITE_DESCRIPTION ||
    "个人博客，记录学习、生活和思考";
  const authorName = process.env.NEXT_PUBLIC_AUTHOR_NAME || "Your Name";
  const generatedAt = new Date();
  const maxItems = getMaxItems();

  function processPostImagePath(image, postId) {
    if (!image) return undefined;

    try {
      if (image.startsWith("http://") || image.startsWith("https://")) {
        return normalizeUrl(image);
      }
      if (image.startsWith("/")) {
        return normalizeUrl(`${siteUrl}${image}`);
      }

      const postContentPath = path.join(postsDirectory, postId, image);
      if (fs.existsSync(postContentPath)) {
        return normalizeUrl(`${siteUrl}/posts/${postId}/${image}`);
      }

      const postAssetsPath = path.join(postsDirectory, postId, "assets", image);
      if (fs.existsSync(postAssetsPath)) {
        return normalizeUrl(`${siteUrl}/posts/${postId}/assets/${image}`);
      }

      const publicImagePath = path.join(projectRoot, "public", "images", image);
      if (fs.existsSync(publicImagePath)) {
        return normalizeUrl(`${siteUrl}/images/${image}`);
      }

      return normalizeUrl(`${siteUrl}${image}`);
    } catch (error) {
      console.error(`Error processing image path ${image}:`, error);
      return undefined;
    }
  }

  function processMomentPhotoPath(photo, momentId) {
    if (!photo) return undefined;

    try {
      if (photo.startsWith("http://") || photo.startsWith("https://")) {
        return normalizeUrl(photo);
      }
      if (photo.startsWith("/")) {
        return normalizeUrl(`${siteUrl}${photo}`);
      }

      const normalizedPhoto = photo.replace(/\\/g, "/");
      const momentContentPath = path.join(momentsDirectory, momentId, photo);
      if (fs.existsSync(momentContentPath)) {
        return normalizeUrl(
          `${siteUrl}/moments/${momentId}/${normalizedPhoto}`,
        );
      }

      const momentAssetsPath = path.join(
        momentsDirectory,
        momentId,
        "assets",
        photo,
      );
      if (fs.existsSync(momentAssetsPath)) {
        return normalizeUrl(
          `${siteUrl}/moments/${momentId}/assets/${normalizedPhoto}`,
        );
      }

      return normalizeUrl(`${siteUrl}/moments/${momentId}/${normalizedPhoto}`);
    } catch (error) {
      console.error(`Error processing moment photo ${photo}:`, error);
      return undefined;
    }
  }

  function getPosts() {
    if (!fs.existsSync(postsDirectory)) return [];

    return fs
      .readdirSync(postsDirectory)
      .map((id) => {
        const filePath = path.join(postsDirectory, id, "index.md");
        if (!fs.existsSync(filePath)) return null;

        try {
          const { data, content } = matter(fs.readFileSync(filePath, "utf8"));
          const published =
            parseDate(data.published || new Date().toISOString()) ||
            generatedAt;

          return {
            id,
            title: data.title || "",
            published,
            description: data.description || "",
            category: data.category || "",
            tags: data.tags || [],
            draft: data.draft || false,
            image: processPostImagePath(data.image, id),
            content: content || "",
          };
        } catch (error) {
          console.error(`Error processing post ${id}:`, error);
          return null;
        }
      })
      .filter((post) => post !== null && !post.draft)
      .sort(
        (a, b) =>
          b.published.getTime() - a.published.getTime() ||
          a.id.localeCompare(b.id),
      );
  }

  function getMoments() {
    if (!fs.existsSync(momentsDirectory)) return [];

    return fs
      .readdirSync(momentsDirectory)
      .map((id) => {
        const filePath = path.join(momentsDirectory, id, "index.md");
        if (!fs.existsSync(filePath)) return null;

        try {
          const { data, content } = matter(fs.readFileSync(filePath, "utf8"));
          const time =
            parseDate(data.time || new Date().toISOString()) || generatedAt;
          const timeLabel = formatMomentTimeLabel(data.time, time);
          const rawPhotos = Array.isArray(data.photos) ? data.photos : [];
          const photos = rawPhotos
            .map((photo) => processMomentPhotoPath(photo, id))
            .filter(Boolean);
          const plainText = toPlainText(content || "");

          return {
            id,
            time,
            timeLabel,
            content: content || "",
            plainText,
            photos,
            draft: data.draft || false,
          };
        } catch (error) {
          console.error(`Error processing moment ${id}:`, error);
          return null;
        }
      })
      .filter((moment) => moment !== null && !moment.draft)
      .sort(
        (a, b) =>
          b.time.getTime() - a.time.getTime() || a.id.localeCompare(b.id),
      );
  }

  function toPostItem(post) {
    const url = `${siteUrl}/posts/${post.id}`;
    return {
      title: post.title,
      description: post.description,
      url,
      guid: url,
      categories: [post.category, ...(post.tags || [])],
      author: authorName,
      date: post.published.toUTCString(),
      enclosure: post.image ? { url: post.image } : undefined,
    };
  }

  function toMomentItem(moment) {
    const url = `${siteUrl}/moments/${moment.id}`;
    const title = `动态 · ${moment.timeLabel}`;
    const description = moment.plainText
      ? truncateText(moment.plainText, 60)
      : title;

    return {
      title,
      description,
      url,
      guid: url,
      categories: ["动态"],
      author: authorName,
      date: moment.time.toUTCString(),
      enclosure: moment.photos[0] ? { url: moment.photos[0] } : undefined,
    };
  }

  function writeFeed(type, title, description, items) {
    const feed = new RSS({
      title,
      description,
      feed_url: `${siteUrl}/rss/${type}.xml`,
      site_url: siteUrl,
      image_url: `${siteUrl}/favicon.png`,
      managingEditor: authorName,
      webMaster: authorName,
      copyright: `${generatedAt.getFullYear()} ${authorName}`,
      language: "zh-CN",
      pubDate: generatedAt.toUTCString(),
      ttl: 60,
    });

    items.forEach((item) => feed.item(item));

    const rssDirectory = path.join(outputDirectory, "rss");
    fs.mkdirSync(rssDirectory, { recursive: true });
    const rssPath = path.join(rssDirectory, `${type}.xml`);
    fs.writeFileSync(rssPath, feed.xml({ indent: true }));
    console.log(`RSS feed generated at ${rssPath} (${items.length} items)`);
  }

  const posts = getPosts();
  const moments = getMoments();
  const postItems = posts.map((post) => ({
    type: "post",
    id: post.id,
    time: post.published.getTime(),
    item: toPostItem(post),
  }));
  const momentItems = moments.map((moment) => ({
    type: "moment",
    id: moment.id,
    time: moment.time.getTime(),
    item: toMomentItem(moment),
  }));
  const allItems = [...postItems, ...momentItems]
    .sort(
      (a, b) =>
        b.time - a.time ||
        a.type.localeCompare(b.type) ||
        a.id.localeCompare(b.id),
    )
    .slice(0, maxItems * 2)
    .map((entry) => entry.item);

  writeFeed(
    "posts",
    `${siteName} - 文章`,
    siteDescription,
    postItems.slice(0, maxItems).map((entry) => entry.item),
  );
  writeFeed(
    "moments",
    `${siteName} - 动态`,
    `${siteDescription} - 动态`,
    momentItems.slice(0, maxItems).map((entry) => entry.item),
  );
  writeFeed(
    "all",
    `${siteName} - 文章与动态`,
    `${siteDescription} - 文章与动态`,
    allItems,
  );

  const legacyRssPath = path.join(outputDirectory, "rss.xml");
  if (fs.existsSync(legacyRssPath) && fs.statSync(legacyRssPath).isFile()) {
    fs.unlinkSync(legacyRssPath);
    console.log(`Removed legacy RSS feed at ${legacyRssPath}`);
  }
}

if (require.main === module) {
  require("dotenv").config({ path: ".env.local" });
  require("dotenv").config();

  const args = process.argv.slice(2);
  const outIndex = args.indexOf("--out");
  const target = outIndex >= 0 ? args[outIndex + 1] : "output";
  if (target !== "public" && target !== "output") {
    console.error(
      "Usage: node scripts/lib/rss-generator.js [--out public|output]",
    );
    process.exit(1);
  }

  generateRSSFeeds({
    outputDirectory: path.join(process.cwd(), target),
  });
}

module.exports = { generateRSSFeeds };
