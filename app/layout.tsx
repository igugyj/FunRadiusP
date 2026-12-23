import type { Metadata } from "next";
import "@mogeko/maple-mono-cn";
import "./globals.css";
import Header from "../components/layout/Header";
import Footer from "../components/layout/Footer";
import BackToTop from "../components/ui/BackToTop";
import LazyWidgets from "../components/widgets/LazyWidgets";
import AnchorHandler from "../components/ui/AnchorHandler";
import NavigationTracker from "../components/ui/NavigationTracker";
import CodeBlockCopy from "../components/ui/CodeBlockCopy";
import StructuredData from "../components/ui/StructuredData";
import OpacityHandler from "../components/ui/OpacityHandler";
import MathStyles from "../components/ui/MathStyles";
import { ImageViewerProvider } from "../components/ui/ImageViewer";
import { LanguageProvider } from "../lib/i18n";
import { getRootMetadata } from "../lib/i18n/metadata";
import Script from "next/script";
import { buildThemeInitScript } from "../lib/theme-color";

const defaultLang = process.env.NEXT_PUBLIC_DEFAULT_LANGUAGE || "zh";
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://yourdomain.com";
// 首屏绘制前同步恢复深色模式与自定义主色，避免默认粉色闪烁
const themeInitScript = buildThemeInitScript(
  process.env.NEXT_PUBLIC_DEFAULT_PRIMARY_COLOR
);
// Umami 统计脚本：Website ID 未配置时整个脚本不注入（与浏览量模块同一开关）
const umamiWebsiteId = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID?.trim();
// 数据上报端点：配置了 Worker 代理就走自己的域名（绕开跟踪保护对 gateway.umami.is 的拦截）
const umamiHostUrl =
  process.env.NEXT_PUBLIC_UMAMI_PROXY_URL?.trim().replace(/\/+$/, "") ||
  "https://gateway.umami.is";

export const metadata: Metadata = getRootMetadata();

export const links = [
  {
    rel: "alternate",
    type: "application/rss+xml",
    title: "RSS Feed",
    href: "/rss.xml",
  },
  {
    rel: "alternate",
    hrefLang: "zh",
    href: siteUrl,
  },
  {
    rel: "alternate",
    hrefLang: "en",
    href: siteUrl,
  },
  {
    rel: "alternate",
    hrefLang: "es",
    href: siteUrl,
  },
  {
    rel: "alternate",
    hrefLang: "ja",
    href: siteUrl,
  },
  {
    rel: "alternate",
    hrefLang: "de",
    href: siteUrl,
  },
  {
    rel: "alternate",
    hrefLang: "fr",
    href: siteUrl,
  },
  {
    rel: "alternate",
    hrefLang: "x-default",
    href: siteUrl,
  },
];

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang={defaultLang === "en" ? "en" : defaultLang} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        {/* umami */}
        {umamiWebsiteId && (
          <Script
            defer
            src="/umami/script.js"
            data-host-url={umamiHostUrl}
            data-website-id={umamiWebsiteId}
          />
        )}
        <MathStyles />
        <LanguageProvider>
          <ImageViewerProvider>
            <OpacityHandler />
            <StructuredData type="website" />
            <LazyWidgets />
            <Header />
            <main
              className="container mx-auto px-4 py-8 relative z-10"
              style={{ paddingTop: "96px" }}
            >
              {children}
            </main>
            <Footer />
            <BackToTop />
            <AnchorHandler />
            <NavigationTracker />
            <CodeBlockCopy />
          </ImageViewerProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
