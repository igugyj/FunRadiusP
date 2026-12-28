"use client";

import React, { type MouseEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/lib/i18n";
import { formatMomentTime } from "@/lib/utils";
import Pagination from "@/components/ui/Pagination";
import SafeImage from "@/components/ui/SafeImage";

interface MomentWithHtml {
  id: string;
  time: string;
  htmlContent: string;
  photos?: string[];
}

interface MomentsClientProps {
  initialMomentsWithHtml: MomentWithHtml[];
  totalPages: number;
}

export default function MomentsClient({
  initialMomentsWithHtml,
  totalPages,
}: MomentsClientProps) {
  const { t } = useLanguage();
  const router = useRouter();
  const currentPage = 1;

  const isAutoHideEnabled =
    process.env.NEXT_PUBLIC_HEADER_AUTO_HIDE_ENABLED !== "false";

  // The old outer <Link> wrapped rendered Markdown, which created invalid
  // nested <a> elements whenever a moment contained a link or repo card.
  const handleCardClick = (event: MouseEvent<HTMLDivElement>, id: string) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    const target = event.target as HTMLElement | null;
    if (target?.closest("a, button, input, select, textarea, label")) return;
    if (window.getSelection()?.toString()) return;
    router.push(`/moments/${id}`);
  };

  return (
    <div
      className={
        isAutoHideEnabled
          ? "max-w-4xl mx-auto px-4"
          : "max-w-4xl mx-auto px-4 pt-20"
      }
    >
      <h1
        className="text-3xl font-bold mb-8"
        style={{ color: "var(--primary)" }}
      >
        {t("momentsPage.title")}
      </h1>

      <div className="space-y-8">
        {initialMomentsWithHtml.map((moment) => {
          if (!moment) return null;
          const hasPhotos = moment.photos && moment.photos.length > 0;
          const previewPhotos =
            hasPhotos && moment.photos ? moment.photos.slice(0, 6) : [];
          const hasRepoCard = /<a\b[^>]*\bclass="[^"]*\bgh-repo-card\b[^"]*"/.test(
            moment.htmlContent,
          );

          // 确定图片布局
          let photoGridClass = "";
          if (previewPhotos.length === 1) {
            photoGridClass = "grid-cols-1";
          } else if (previewPhotos.length === 2) {
            photoGridClass = "grid-cols-2";
          } else if (previewPhotos.length <= 4) {
            photoGridClass = "grid-cols-2";
          } else {
            photoGridClass = "grid-cols-3";
          }

          // 确定图片高度
          let photoHeightClass = "";
          if (previewPhotos.length === 1) {
            photoHeightClass = "h-64"; // 单张照片更高一些
          } else {
            photoHeightClass = "h-40"; // 多张照片稍矮一些
          }

          return (
            <div
              key={moment.id}
              className="card cursor-pointer"
              onClick={(event) => handleCardClick(event, moment.id)}
            >
              <Link href={`/moments/${moment.id}`} className="block">
                <div
                  className="flex items-center text-sm mb-4"
                  style={{ color: "var(--text)", opacity: 0.7 }}
                >
                  <span suppressHydrationWarning>{formatMomentTime(moment.time)}</span>
                </div>
              </Link>

              {/* 纯 CSS 限制高度，简单可靠；仓库卡片时刻不裁切，保证整卡可点击 */}
              <div className="relative">
                <div
                  className={`prose max-w-none mb-4 post-content${
                    hasRepoCard ? "" : " overflow-hidden"
                  }`}
                  style={hasRepoCard ? undefined : { maxHeight: "150px" }}
                  dangerouslySetInnerHTML={{ __html: moment.htmlContent }}
                />
                {/* 渐变遮罩 + 更多提示 */}
                {!hasRepoCard && (
                  <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-[var(--background)] to-transparent flex items-end justify-end pr-4 pb-2">
                    <span
                      className="text-sm font-medium"
                      style={{ color: "var(--primary)" }}
                    >
                      {t("momentsPage.readMore")}
                    </span>
                  </div>
                )}
              </div>

              {hasPhotos && previewPhotos.length > 0 && (
                <div className={`grid gap-2 mb-4 ${photoGridClass}`}>
                  {previewPhotos.map((photo: string, index: number) => (
                    <div
                      key={index}
                      className="rounded-lg overflow-hidden"
                      style={{ backgroundColor: "var(--secondary)" }}
                    >
                      <SafeImage
                        src={photo}
                        alt={t("momentsPage.photoAlt", { index: index + 1 })}
                        className={`w-full ${photoHeightClass} object-cover transition-transform duration-300 hover:scale-105`}
                        loading="lazy"
                      />
                    </div>
                  ))}
                </div>
              )}

              {hasPhotos && moment.photos && moment.photos.length > 6 && (
                <div
                  className="text-sm"
                  style={{ color: "var(--text)", opacity: 0.6 }}
                >
                  {t("momentsPage.morePhotos", {
                    count: moment.photos.length - 6,
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        basePath="/moments/page"
      />
    </div>
  );
}
