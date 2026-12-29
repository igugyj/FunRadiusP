"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { MouseEvent } from "react";
import { useLanguage } from "@/lib/i18n";
import SafeImage from "@/components/ui/SafeImage";
import MomentMoodBadge from "@/components/ui/MomentMoodBadge";

export interface MomentCardData {
  id: string;
  time: string;
  mood?: string;
  htmlContent: string;
  photos?: string[];
}

interface MomentCardProps {
  moment: MomentCardData;
}

export default function MomentCard({ moment }: MomentCardProps) {
  const { t } = useLanguage();
  const router = useRouter();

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

  const photos = moment.photos ?? [];
  const hasPhotos = photos.length > 0;
  const previewPhotos = photos.slice(0, 6);

  const photoGridClass =
    previewPhotos.length === 1
      ? "grid-cols-1"
      : previewPhotos.length <= 4
        ? "grid-cols-2"
        : "grid-cols-3";
  const photoHeightClass = previewPhotos.length === 1 ? "h-64" : "h-40";

  return (
    <div
      className="card cursor-pointer"
      onClick={(event) => handleCardClick(event, moment.id)}
    >
      <Link href={`/moments/${moment.id}`} className="block">
        <div className="flex items-center justify-between gap-3 text-sm mb-4">
          <span
            className="shrink-0"
            style={{ color: "var(--text)", opacity: 0.7 }}
          >
            {moment.time}
          </span>
          {moment.mood && <MomentMoodBadge mood={moment.mood} />}
        </div>
      </Link>

      {/* 所有摘要统一折叠，含 GitHub 卡片的条目也保持相同的收起状态 */}
      <div className="relative">
        <div
          className="prose max-w-none mb-4 post-content overflow-hidden"
          style={{ maxHeight: "150px" }}
          dangerouslySetInnerHTML={{ __html: moment.htmlContent }}
        />
        {/* 渐变遮罩 + 更多提示 */}
        <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-[var(--background)] to-transparent flex items-end justify-end pr-4 pb-2">
          <span
            className="text-sm font-medium"
            style={{ color: "var(--primary)" }}
          >
            {t("momentsPage.readMore")}
          </span>
        </div>
      </div>

      {hasPhotos && previewPhotos.length > 0 && (
        <div className={`grid gap-2 mb-4 ${photoGridClass}`}>
          {previewPhotos.map((photo, index) => (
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

      {hasPhotos && photos.length > 6 && (
        <div
          className="text-sm"
          style={{ color: "var(--text)", opacity: 0.6 }}
        >
          {t("momentsPage.morePhotos", {
            count: photos.length - 6,
          })}
        </div>
      )}
    </div>
  );
}
