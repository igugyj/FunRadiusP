"use client";

import React from "react";
import Link from "next/link";
import { useLanguage } from "@/lib/i18n";
import type { Language } from "@/lib/i18n";
import type {
  ArchiveMonthGroup,
  ArchiveType,
} from "@/lib/archive";

interface ArchiveClientProps {
  type: ArchiveType;
  year: string;
  months: ArchiveMonthGroup[];
  years: string[];
  counts: Record<string, number>;
  tabYears: Record<ArchiveType, string[]>;
}

const monthLocales: Record<Language, string> = {
  zh: "zh-CN",
  en: "en-US",
  es: "es-ES",
  ja: "ja-JP",
  de: "de-DE",
  fr: "fr-FR",
};

export default function ArchiveClient({
  type,
  year,
  months,
  years,
  counts,
  tabYears,
}: ArchiveClientProps) {
  const { t, language } = useLanguage();

  const formatMonth = (month: number) => {
    const formatter = new Intl.DateTimeFormat(monthLocales[language] ?? "en-US", {
      month: "long",
    });
    return formatter.format(new Date(Date.UTC(2000, month - 1, 1)));
  };

  const getTabHref = (target: ArchiveType) => {
    if (year && tabYears[target].includes(year)) {
      return `/archive/${target}/${year}`;
    }
    return `/archive/${target}`;
  };

  const tabs: { type: ArchiveType; label: string }[] = [
    { type: "articles", label: t("archivePage.tabArticles") },
    { type: "moments", label: t("archivePage.tabMoments") },
  ];

  const titleKey =
    type === "articles" ? "archivePage.yearArticles" : "archivePage.yearMoments";
  const emptyKey =
    type === "articles"
      ? "archivePage.emptyArticles"
      : "archivePage.emptyMoments";

  return (
    <div className="max-w-6xl mx-auto">
      <nav className="flex gap-2 mb-6" aria-label={t("navigation.archive")}>
        {tabs.map((tab) => (
          <Link
            key={tab.type}
            href={getTabHref(tab.type)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              tab.type === type
                ? "bg-primary text-white"
                : "text-primary hover:bg-secondary"
            }`}
          >
            {tab.label}
          </Link>
        ))}
      </nav>

      <div className="flex flex-col lg:flex-row gap-8">
        <aside className="lg:w-48 flex-shrink-0">
          <div className="card year-nav-card sticky header-aware-sticky">
            <h2 className="text-lg font-semibold mb-3 text-primary">
              {t("archivePage.yearNav")}
            </h2>
            {years.length === 0 ? (
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {t("archivePage.noArchives")}
              </p>
            ) : (
              <nav className="space-y-1">
                {years.map((y) => (
                  <Link
                    key={y}
                    href={`/archive/${type}/${y}`}
                    className={`block px-2 py-1.5 rounded transition-colors ${
                      y === year
                        ? "bg-primary text-white"
                        : "text-primary hover:bg-secondary"
                    }`}
                  >
                    {t("archivePage.yearWithCount", {
                      year: y,
                      count: counts[y] ?? 0,
                    })}
                  </Link>
                ))}
              </nav>
            )}
          </div>
        </aside>

        <main className="flex-1 min-w-0">
          <h1 className="text-3xl font-bold mb-8 text-primary">
            {year
              ? t(titleKey, { year })
              : t("archivePage.noArchives")}
          </h1>

          {months.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {year ? t(emptyKey) : t("archivePage.noArchives")}
            </p>
          ) : (
            <div className="space-y-8">
              {months.map((group) => (
                <section key={group.month}>
                  <h2 className="text-lg font-semibold mb-3 text-primary">
                    {t("archivePage.monthWithCount", {
                      month: formatMonth(group.month),
                      count: group.items.length,
                    })}
                  </h2>

                  <div className="space-y-2">
                    {group.items.map((item, i) => (
                      <Link
                        key={item.id}
                        href={
                          item.kind === "post"
                            ? `/posts/${item.id}`
                            : `/moments/${item.id}`
                        }
                        className="archive-item entrance"
                        style={{ animationDelay: `${i * 25}ms` }}
                      >
                        {item.kind === "post" ? (
                          <>
                            <span className="truncate text-sm font-medium">
                              {item.title}
                            </span>
                            <span className="shrink-0 text-xs text-gray-500 dark:text-gray-400">
                              {item.dateLabel}
                            </span>
                          </>
                        ) : (
                          <>
                            <div className="min-w-0 flex-1">
                              <div className="text-sm font-medium">
                                {item.timeLabel}
                              </div>
                              {item.excerpt && (
                                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400 line-clamp-2">
                                  {item.excerpt}
                                </p>
                              )}
                            </div>
                            {item.photoCount > 0 && (
                              <span
                                className="shrink-0 rounded-full px-2 py-0.5 text-xs"
                                style={{
                                  backgroundColor: "var(--secondary)",
                                  color: "var(--text)",
                                }}
                              >
                                {t("archivePage.photoCount", {
                                  count: item.photoCount,
                                })}
                              </span>
                            )}
                          </>
                        )}
                      </Link>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
