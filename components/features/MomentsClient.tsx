"use client";

import { useLanguage } from "@/lib/i18n";
import Pagination from "@/components/ui/Pagination";
import MomentCard, { type MomentCardData } from "@/components/features/MomentCard";

interface MomentsClientProps {
  initialMomentsWithHtml: MomentCardData[];
  totalPages: number;
}

export default function MomentsClient({
  initialMomentsWithHtml,
  totalPages,
}: MomentsClientProps) {
  const { t } = useLanguage();
  const currentPage = 1;

  const isAutoHideEnabled =
    process.env.NEXT_PUBLIC_HEADER_AUTO_HIDE_ENABLED !== "false";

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
        {initialMomentsWithHtml.map((moment) =>
          moment ? <MomentCard key={moment.id} moment={moment} /> : null,
        )}
      </div>

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        basePath="/moments/page"
      />
    </div>
  );
}
