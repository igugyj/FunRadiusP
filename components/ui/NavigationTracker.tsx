"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import {
  getSameOriginReferrerPathname,
  normalizePathname,
  rememberPreviousPathname,
} from "@/lib/navigation-history";

/**
 * 把「应用内上一页的路径」记录到 sessionStorage，
 * 供详情页判断「返回」按钮应后退一页还是直接跳转。
 */
export default function NavigationTracker() {
  const pathname = usePathname();
  const previousPathnameRef = useRef<string | null>(null);

  useEffect(() => {
    const current = normalizePathname(pathname || "/");

    if (previousPathnameRef.current === null) {
      // 首次加载没有应用内上一页，只能用同源 referrer 兜底
      rememberPreviousPathname(getSameOriginReferrerPathname());
    } else if (previousPathnameRef.current !== current) {
      rememberPreviousPathname(previousPathnameRef.current);
    }

    previousPathnameRef.current = current;
  }, [pathname]);

  return null;
}
