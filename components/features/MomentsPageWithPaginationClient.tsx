"use client";

import { useLanguage } from "@/lib/i18n";
import Pagination from "@/components/ui/Pagination";
import MomentCard, { type MomentCardData } from "@/components/features/MomentCard";

interface MomentWithHtml extends MomentCardData {
  content: string;
  photos: string[];
  draft: boolean;
}

interface MomentsPageWithPaginationClientProps {
  initialMomentsWithHtml: MomentWithHtml[];
  totalPages: number;
  currentPage: number;
  isAutoHideEnabled: boolean;
}

export default function MomentsPageWithPaginationClient({
  initialMomentsWithHtml,
  totalPages,
  currentPage,
  isAutoHideEnabled,
}: MomentsPageWithPaginationClientProps) {
  const { t } = useLanguage();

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
        {initialMomentsWithHtml.map((moment) => (
          <MomentCard key={moment.id} moment={moment} />
        ))}
      </div>

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        basePath="/moments/page"
      />
    </div>
  );
}
