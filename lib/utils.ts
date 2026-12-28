// 生成 URL 友好的 slug
export function slugify(str: string): string {
  return str
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9\u4e00-\u9fa5-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// 分页函数
export function paginate<T>(items: T[], page: number, pageSize: number): {
  items: T[];
  totalPages: number;
  currentPage: number;
} {
  const totalPages = Math.ceil(items.length / pageSize);
  const startIndex = (page - 1) * pageSize;
  const endIndex = startIndex + pageSize;
  const paginatedItems = items.slice(startIndex, endIndex);

  return {
    items: paginatedItems,
    totalPages,
    currentPage: page,
  };
}

// 计算标签大小（根据文章数量）
export function getTagSize(count: number): string {
  if (count >= 10) return 'text-2xl';
  if (count >= 5) return 'text-xl';
  if (count >= 3) return 'text-lg';
  return 'text-base';
}

// 格式化日期（统一为 YYYY-MM-DD，避免随界面语言变化）
export function formatDate(dateString: string | Date): string {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return String(dateString);

  // frontmatter 中的纯日期会被解析为 UTC 零点，使用 UTC 取值避免时区偏移
  const isDateOnly =
    dateString instanceof Date ||
    /^\d{4}[-/.]\d{1,2}[-/.]\d{1,2}$/.test(dateString);
  const year = isDateOnly ? date.getUTCFullYear() : date.getFullYear();
  const month = String((isDateOnly ? date.getUTCMonth() : date.getMonth()) + 1).padStart(2, '0');
  const day = String(isDateOnly ? date.getUTCDate() : date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatShortDate(dateString: string): string {
  const date = new Date(dateString);
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${mm}-${dd}`;
}

// 格式化随笔时间（统一为 YYYY-MM-DD HH:mm，显示到分钟）
export function formatMomentTime(dateString: string | Date): string {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return String(dateString);

  // frontmatter 中的纯日期/无时区时间会被 YAML 解析为 UTC 的 Date 对象，使用 UTC 取值避免时区偏移
  const isYamlDate =
    dateString instanceof Date ||
    /^\d{4}[-/.]\d{1,2}[-/.]\d{1,2}$/.test(dateString);
  const year = isYamlDate ? date.getUTCFullYear() : date.getFullYear();
  const month = String((isYamlDate ? date.getUTCMonth() : date.getMonth()) + 1).padStart(2, "0");
  const day = String(isYamlDate ? date.getUTCDate() : date.getDate()).padStart(2, "0");
  const hour = String(isYamlDate ? date.getUTCHours() : date.getHours()).padStart(2, "0");
  const minute = String(isYamlDate ? date.getUTCMinutes() : date.getMinutes()).padStart(2, "0");
  return `${year}-${month}-${day} ${hour}:${minute}`;
}

// 大数字进位：1.2k / 1.2m / 1.2b（去掉尾随 .0）
export function formatCompactCount(count: number): string {
  const round = (value: number) => parseFloat(value.toFixed(1));

  if (count >= 1e9) return `${round(count / 1e9)}b`;
  if (count >= 1e6) {
    const value = round(count / 1e6);
    // 四舍五入到 1000m 时进位成 b
    return value >= 1000 ? `${round(count / 1e9)}b` : `${value}m`;
  }
  if (count >= 1e3) {
    const value = round(count / 1e3);
    // 四舍五入到 1000k 时进位成 m
    return value >= 1000 ? `${round(count / 1e6)}m` : `${value}k`;
  }
  return String(count);
}

// 获取上一篇和下一篇文章
export function getPrevNextPosts<T extends { id: string }>(posts: T[], currentId: string) {
  const currentIndex = posts.findIndex((post) => post.id === currentId);
  if (currentIndex === -1) return { prev: null, next: null };

  const prev = currentIndex > 0 ? posts[currentIndex - 1] : null;
  const next = currentIndex < posts.length - 1 ? posts[currentIndex + 1] : null;

  return { prev, next };
}