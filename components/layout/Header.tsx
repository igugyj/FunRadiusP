"use client";

import Link from "next/link";
import { useState, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import ThemeToggle from "../ui/ThemeToggle";
import ColorPicker from "../ui/ColorPicker";
import LanguageToggle from "../i18n/LanguageToggle";
import SearchTrigger from "./SearchTrigger";
import { useLanguage } from "@/lib/i18n";
import { detectIsMobile } from "@/lib/device-detector";

type MenuLink = {
  href: string;
  label: string;
  external?: boolean;
};

type MoreMenuItem =
  | MenuLink
  | {
      label: string;
      children: MenuLink[];
    };

export default function Header() {
  const { t } = useLanguage();
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState(false);
  const [isRssMenuOpen, setIsRssMenuOpen] = useState(false);
  const [isHeaderVisible, setIsHeaderVisible] = useState(
    process.env.NEXT_PUBLIC_HEADER_AUTO_HIDE_ENABLED === "false",
  );
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMobileRssMenuOpen, setIsMobileRssMenuOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const pathname = usePathname();
  const headerRef = useRef<HTMLElement>(null);
  const moreMenuRef = useRef<HTMLDivElement>(null);

  const isAutoHideEnabled =
    process.env.NEXT_PUBLIC_HEADER_AUTO_HIDE_ENABLED !== "false";

  // 检测是否是移动端
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(detectIsMobile());
    };

    checkMobile();

    // 添加窗口大小变化监听
    const handleResize = () => {
      checkMobile();
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // 移动端始终保持导航栏可见
  useEffect(() => {
    if (isMobile) {
      setIsHeaderVisible(true);
    }
  }, [isMobile]);

  // 将导航栏实际高度同步到全局 CSS 变量，供粘性目录/侧栏让位使用
  useEffect(() => {
    const root = document.documentElement;
    const header = headerRef.current;
    if (!header) return;

    const syncHeight = () => {
      root.style.setProperty("--header-height", `${header.offsetHeight}px`);
    };
    syncHeight();

    const observer = new ResizeObserver(syncHeight);
    observer.observe(header);
    return () => {
      observer.disconnect();
    };
  }, []);

  // 将导航栏可见状态同步到 <html>，粘性目录/侧栏据此下移与收缩
  useEffect(() => {
    const root = document.documentElement;
    const visible = !isAutoHideEnabled || isMobile || isHeaderVisible;
    root.setAttribute("data-header-visible", visible ? "true" : "false");
    return () => {
      root.removeAttribute("data-header-visible");
    };
  }, [isAutoHideEnabled, isMobile, isHeaderVisible]);

  const isActive = (href: string) => {
    if (href === "/") {
      return pathname === "/";
    }
    if (href === "/articles") {
      return pathname.startsWith("/articles") || pathname.startsWith("/posts");
    }
    if (href === "/docs") {
      return pathname.startsWith("/docs");
    }
    if (href === "/moments") {
      return pathname.startsWith("/moments");
    }
    if (href === "/archive/articles") {
      return pathname.startsWith("/archive");
    }
    return pathname.startsWith(href);
  };

  const showHeader = () => {
    setIsHeaderVisible(true);
  };

  const hideHeader = () => {
    if (isMoreMenuOpen || isMobileMenuOpen) {
      return;
    }
    setIsHeaderVisible(false);
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        moreMenuRef.current &&
        !moreMenuRef.current.contains(e.target as Node)
      ) {
        setIsMoreMenuOpen(false);
        setIsRssMenuOpen(false);
      }
      // 只在桌面端才隐藏导航栏
      if (
        !isMobile &&
        headerRef.current &&
        !headerRef.current.contains(e.target as Node)
      ) {
        hideHeader();
      }
    };

    let scrollTicking = false;
    const handleScroll = () => {
      if (scrollTicking) return;
      scrollTicking = true;
      requestAnimationFrame(() => {
        scrollTicking = false;
        // 只在桌面端才隐藏导航栏
        if (!isMobile) {
          hideHeader();
        }
      });
    };

    document.addEventListener("click", handleClickOutside);

    let handleMouseMove: (e: MouseEvent) => void;
    let handleTouchMove: (e: TouchEvent) => void;
    let handleTouchStart: (e: TouchEvent) => void;
    if (isAutoHideEnabled) {
      let moveTicking = false;
      handleMouseMove = (e: MouseEvent) => {
        if (moveTicking) return;
        moveTicking = true;
        requestAnimationFrame(() => {
          moveTicking = false;
          // 只在桌面端才响应鼠标移动
          if (!isMobile && e.clientY < 100) {
            showHeader();
          }
        });
      };
      handleTouchMove = (e: TouchEvent) => {
        if (e.touches[0].clientY < 150) {
          showHeader();
        }
      };
      handleTouchStart = (e: TouchEvent) => {
        if (e.touches[0].clientY < 150) {
          showHeader();
        }
      };
      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("touchmove", handleTouchMove);
      document.addEventListener("touchstart", handleTouchStart);
      window.addEventListener("scroll", handleScroll);
    }

    return () => {
      document.removeEventListener("click", handleClickOutside);
      if (isAutoHideEnabled) {
        if (handleMouseMove) {
          document.removeEventListener("mousemove", handleMouseMove);
        }
        if (handleTouchMove) {
          document.removeEventListener("touchmove", handleTouchMove);
        }
        if (handleTouchStart) {
          document.removeEventListener("touchstart", handleTouchStart);
        }
        window.removeEventListener("scroll", handleScroll);
      }
    };
  }, [isAutoHideEnabled, isMoreMenuOpen, isMobileMenuOpen, isMobile]);

  const rssMenuItems: MenuLink[] = [
    {
      href: "/rss/posts.xml",
      label: t("navigation.rssPosts"),
      external: true,
    },
    {
      href: "/rss/moments.xml",
      label: t("navigation.rssMoments"),
      external: true,
    },
    {
      href: "/rss/all.xml",
      label: t("navigation.rssAll"),
      external: true,
    },
  ];

  const moreMenuItems: MoreMenuItem[] = [
    { href: "/friends", label: t("navigation.friends") },
    { href: "/docs", label: t("navigation.docs") },
    { href: "/moments", label: t("navigation.moments") },
    { href: "/archive/articles", label: t("navigation.archive") },
    { href: "/categories", label: t("navigation.categories") },
    { href: "/tags", label: t("navigation.tags") },
    { href: "/journey", label: t("navigation.journey") },
    { href: "https://worksgallery.pages.dev", label: t("navigation.projects"), external: true },
    { href: "/demos", label: t("navigation.demos") },
    { href: "/information", label: t("navigation.information") },
    { label: t("navigation.rss"), children: rssMenuItems },
  ];

  const allMenuItems = [
    { href: "/", label: t("navigation.home") },
    { href: "/articles", label: t("navigation.articles") },
    { href: "/about", label: t("navigation.about") },
    ...moreMenuItems,
  ];

  return (
    <header
      ref={headerRef}
      className={`fixed top-0 left-0 right-0 z-40 shadow-sm backdrop-blur-md transition-transform duration-200 ease-out ${
        isAutoHideEnabled && !isMobile
          ? isHeaderVisible
            ? "translate-y-0"
            : "-translate-y-full"
          : "translate-y-0"
      }`}
      {...(isAutoHideEnabled && !isMobile && { onMouseEnter: showHeader })}
    >
      <div className="container mx-auto px-4 py-4 flex justify-between items-center">
        <Link href="/" className="text-2xl font-bold text-primary">
          {process.env.NEXT_PUBLIC_SITE_NAME || "FunRadiusP"}
        </Link>

        <div className="flex items-center gap-4">
          {/* 桌面端：首页、文章、关于单独显示 */}
          <div className="hidden md:flex items-center gap-2">
            <Link
              href="/"
              className={`px-3 py-1.5 rounded-md transition-all duration-150 ${
                isActive("/")
                  ? "bg-primary/10 text-primary"
                  : "hover:text-primary"
              }`}
              style={{ color: "var(--text)" }}
            >
              {t("navigation.home")}
            </Link>
            <Link
              href="/articles"
              className={`px-3 py-1.5 rounded-md transition-all duration-150 ${
                isActive("/articles")
                  ? "bg-primary/10 text-primary"
                  : "hover:text-primary"
              }`}
              style={{ color: "var(--text)" }}
            >
              {t("navigation.articles")}
            </Link>
            <Link
              href="/about"
              className={`px-3 py-1.5 rounded-md transition-all duration-150 ${
                isActive("/about")
                  ? "bg-primary/10 text-primary"
                  : "hover:text-primary"
              }`}
              style={{ color: "var(--text)" }}
            >
              {t("navigation.about")}
            </Link>

            {/* 更多菜单下拉 */}
            <div className="relative" ref={moreMenuRef}>
              <button
                className="flex items-center gap-2 px-3 py-1.5 rounded-md transition-all duration-150 hover:bg-primary/10"
                onClick={() => {
                  const nextOpen = !isMoreMenuOpen;
                  setIsMoreMenuOpen(nextOpen);
                  if (!nextOpen) setIsRssMenuOpen(false);
                }}
                style={{ color: "var(--text)" }}
              >
                <span>{t("navigation.more")}</span>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className={`h-4 w-4 transition-transform duration-200 ${isMoreMenuOpen ? "rotate-180" : ""}`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </button>

              {/* 更多菜单下拉内容 */}
              {isMoreMenuOpen && (
                <div
                  className="absolute right-0 mt-2 w-52 rounded-lg shadow-lg z-50"
                  style={{
                    backgroundColor: "var(--background)",
                    border: "1px solid var(--secondary)",
                  }}
                >
                  <div className="py-2">
                    {moreMenuItems.map((item) => {
                      if ("children" in item) {
                        return (
                          <div key={item.label} className="relative">
                            <button
                              type="button"
                              aria-expanded={isRssMenuOpen}
                              className="flex w-full items-center justify-between px-4 py-2.5 text-left transition-all duration-150 hover:bg-primary/5 hover:text-primary"
                              onClick={() => setIsRssMenuOpen(!isRssMenuOpen)}
                              style={{ color: "var(--text)" }}
                            >
                              <span>{item.label}</span>
                              <svg
                                xmlns="http://www.w3.org/2000/svg"
                                width="14"
                                height="14"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              >
                                <polyline points="9 18 15 12 9 6" />
                              </svg>
                            </button>
                            {isRssMenuOpen && (
                              <div
                                className="absolute bottom-0 left-full z-50 ml-2 w-44 rounded-lg py-2 shadow-lg"
                                style={{
                                  backgroundColor: "var(--background)",
                                  border: "1px solid var(--secondary)",
                                }}
                              >
                                {item.children.map((child) => (
                                  <a
                                    key={child.href}
                                    href={child.href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="block whitespace-nowrap px-4 py-2.5 text-sm transition-all duration-150 hover:bg-primary/5 hover:text-primary"
                                    onClick={() => {
                                      setIsRssMenuOpen(false);
                                      setIsMoreMenuOpen(false);
                                    }}
                                    style={{ color: "var(--text)" }}
                                  >
                                    {child.label}
                                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="inline-block ml-1 -mt-0.5">
                                      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
                                      <polyline points="15 3 21 3 21 9"/>
                                      <line x1="10" y1="14" x2="21" y2="3"/>
                                    </svg>
                                  </a>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      }

                      return item.external ? (
                        <a
                          key={item.href}
                          href={item.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block px-4 py-2.5 transition-all duration-150 hover:bg-primary/5 hover:text-primary"
                          onClick={() => setIsMoreMenuOpen(false)}
                          style={{ color: "var(--text)" }}
                        >
                          {item.label}
                          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="inline-block ml-1 -mt-0.5">
                            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
                            <polyline points="15 3 21 3 21 9"/>
                            <line x1="10" y1="14" x2="21" y2="3"/>
                          </svg>
                        </a>
                      ) : (
                        <Link
                          key={item.href}
                          href={item.href}
                          className={`block px-4 py-2.5 transition-all duration-150 ${
                            isActive(item.href)
                              ? "bg-primary/10 text-primary"
                              : "hover:bg-primary/5 hover:text-primary"
                          }`}
                          onClick={() => setIsMoreMenuOpen(false)}
                          style={{ color: "var(--text)" }}
                        >
                          {item.label}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* 搜索按钮 */}
          <SearchTrigger />

          {/* 主题颜色切换按钮 */}
          <ColorPicker />

          {/* 语言切换按钮 */}
          <LanguageToggle />

          {/* 主题切换按钮 */}
          <ThemeToggle />

          {/* 移动端菜单按钮 */}
          <button
            className="md:hidden transition-colors"
            onClick={() => {
              showHeader();
              const nextOpen = !isMobileMenuOpen;
              setIsMobileMenuOpen(nextOpen);
              if (!nextOpen) setIsMobileRssMenuOpen(false);
            }}
            style={{ color: "var(--text)" }}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              {isMobileMenuOpen ? (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              ) : (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 6h16M4 12h16M4 18h16"
                />
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* 移动端菜单 */}
      {isMobileMenuOpen && (
        <div
          className="md:hidden border-t"
          style={{
            borderColor: "var(--secondary)",
          }}
        >
          <div className="container mx-auto px-4 py-4 flex flex-col space-y-2">
            {allMenuItems.map((item) => {
              if ("children" in item) {
                return (
                  <div key={item.label}>
                    <button
                      type="button"
                      aria-expanded={isMobileRssMenuOpen}
                      className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left transition-all duration-150 hover:bg-primary/5 hover:text-primary"
                      onClick={() => setIsMobileRssMenuOpen(!isMobileRssMenuOpen)}
                      style={{ color: "var(--text)" }}
                    >
                      <span>{item.label}</span>
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className={`h-4 w-4 transition-transform duration-200 ${isMobileRssMenuOpen ? "rotate-90" : ""}`}
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <polyline points="9 18 15 12 9 6" />
                      </svg>
                    </button>
                    {isMobileRssMenuOpen && (
                      <div
                        className="ml-4 mt-1 flex flex-col space-y-1 border-l pl-2"
                        style={{ borderColor: "var(--secondary)" }}
                      >
                        {item.children.map((child) => (
                          <a
                            key={child.href}
                            href={child.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="rounded-md px-2 py-1.5 text-sm transition-all duration-150 hover:bg-primary/5 hover:text-primary"
                            onClick={() => {
                              setIsMobileRssMenuOpen(false);
                              setIsMobileMenuOpen(false);
                            }}
                            style={{ color: "var(--text)" }}
                          >
                            {child.label}
                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="inline-block ml-1 -mt-0.5">
                              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
                              <polyline points="15 3 21 3 21 9"/>
                              <line x1="10" y1="14" x2="21" y2="3"/>
                            </svg>
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                );
              }

              return item.external ? (
                <a
                  key={item.href}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-1.5 px-2 rounded-md transition-all duration-150 hover:text-primary"
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    setIsMobileRssMenuOpen(false);
                  }}
                  style={{ color: "var(--text)" }}
                >
                  {item.label}
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="inline-block ml-1 -mt-0.5">
                    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
                    <polyline points="15 3 21 3 21 9"/>
                    <line x1="10" y1="14" x2="21" y2="3"/>
                  </svg>
                </a>
              ) : (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`py-1.5 px-2 rounded-md transition-all duration-150 ${
                    isActive(item.href) ? "bg-primary/10" : "hover:text-primary"
                  }`}
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    setIsMobileRssMenuOpen(false);
                  }}
                  style={{ color: "var(--text)" }}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
}
