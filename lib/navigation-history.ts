const PREVIOUS_PATH_STORAGE_KEY = "pblog:previous-pathname";

/** 去掉末尾斜杠，便于在 `trailingSlash: true` 下比较路径 */
export function normalizePathname(pathname: string): string {
  if (!pathname) return "/";
  const withLeadingSlash = pathname.startsWith("/") ? pathname : `/${pathname}`;
  return withLeadingSlash.length > 1
    ? withLeadingSlash.replace(/\/+$/, "")
    : withLeadingSlash;
}

/** 是否为随笔列表页（/moments 或 /moments/page/[page]） */
export function isMomentsListPath(pathname: string): boolean {
  const normalized = normalizePathname(pathname);
  return normalized === "/moments" || /^\/moments\/page\/\d+$/.test(normalized);
}

/** 记录应用内上一页的路径；传 null 表示清空 */
export function rememberPreviousPathname(pathname: string | null): void {
  try {
    if (pathname) {
      sessionStorage.setItem(
        PREVIOUS_PATH_STORAGE_KEY,
        normalizePathname(pathname)
      );
    } else {
      sessionStorage.removeItem(PREVIOUS_PATH_STORAGE_KEY);
    }
  } catch {
    // sessionStorage 不可用时忽略，返回按钮会退化为直接进入随笔页
  }
}

/** 同源 referrer 的路径（首次加载时用来还原上一页） */
export function getSameOriginReferrerPathname(): string | null {
  if (typeof document === "undefined" || !document.referrer) return null;
  try {
    const referrer = new URL(document.referrer);
    if (referrer.origin !== window.location.origin) return null;
    return normalizePathname(referrer.pathname);
  } catch {
    return null;
  }
}

/** 当前是否从本站随笔列表页点进来（此时「返回随笔」应该后退一页） */
export function cameFromMomentsList(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const previous = sessionStorage.getItem(PREVIOUS_PATH_STORAGE_KEY);
    if (!previous || !isMomentsListPath(previous)) return false;
    // 新标签页直接打开时 referrer 也可能是随笔页，但没有可后退的历史记录
    return window.history.length > 1;
  } catch {
    return false;
  }
}
