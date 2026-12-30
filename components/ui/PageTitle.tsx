"use client";

import { useLanguage } from "@/lib/i18n";

interface PageTitleProps {
  translationKey: string;
  params?: Record<string, string | number>;
  className?: string;
  rightKey?: string;
  rightParams?: Record<string, string | number>;
}

export default function PageTitle({
  translationKey,
  params = {},
  className = "",
  rightKey,
  rightParams,
}: PageTitleProps) {
  const { t } = useLanguage();
  return (
    <div
      className={`flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 mb-8 ${className}`}
    >
      <h1
        className="text-3xl font-bold text-primary"
        style={{ color: "var(--primary)" }}
      >
        {t(translationKey, params)}
      </h1>
      {rightKey && (
        <span
          className="ml-auto shrink-0 whitespace-nowrap text-sm"
          style={{ color: "var(--text)", opacity: 0.7 }}
        >
          {t(rightKey, rightParams)}
        </span>
      )}
    </div>
  );
}
