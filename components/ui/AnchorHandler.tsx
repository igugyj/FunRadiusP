"use client";

import { useEffect } from "react";

function decodeHashId(hash: string): string {
  const rawId = hash.startsWith("#") ? hash.substring(1) : hash;
  try {
    return decodeURIComponent(rawId);
  } catch {
    return rawId;
  }
}

function scrollToHash(hash: string) {
  const id = decodeHashId(hash);
  if (!id) return null;

  const element = document.getElementById(id);
  if (!element) return null;

  const headerHeight = 150;
  const elementPosition =
    element.getBoundingClientRect().top + window.scrollY;
  const offsetPosition = elementPosition - headerHeight;

  window.scrollTo({
    top: offsetPosition,
    behavior: "smooth",
  });

  return element;
}

export default function AnchorHandler() {
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      let target = e.target as HTMLElement;

      while (target && target.tagName !== "A") {
        target = target.parentElement as HTMLElement;
      }

      if (target && target.getAttribute("href")?.startsWith("#")) {
        e.preventDefault();
        e.stopPropagation();

        const hash = target.getAttribute("href");
        if (hash && scrollToHash(hash)) {
          history.pushState(null, "", hash);
        }
      }
    };

    const handleHashChange = () => {
      const hash = window.location.hash;
      if (hash) {
        scrollToHash(hash);
      }
    };

    document.addEventListener("click", handleClick, true);
    window.addEventListener("hashchange", handleHashChange);

    // 处理带 hash 的初始加载（如直接打开 /posts/xxx/#前言）
    if (window.location.hash) {
      scrollToHash(window.location.hash);
    }

    return () => {
      document.removeEventListener("click", handleClick, true);
      window.removeEventListener("hashchange", handleHashChange);
    };
  }, []);

  return null;
}
