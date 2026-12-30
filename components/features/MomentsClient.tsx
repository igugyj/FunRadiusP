"use client";

import Pagination from "@/components/ui/Pagination";
import PageTitle from "@/components/ui/PageTitle";
import MomentCard, { type MomentCardData } from "@/components/features/MomentCard";

interface MomentsClientProps {
  initialMomentsWithHtml: MomentCardData[];
  totalPages: number;
  totalMoments: number;
}

export default function MomentsClient({
  initialMomentsWithHtml,
  totalPages,
  totalMoments,
}: MomentsClientProps) {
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
      <PageTitle
        translationKey="momentsPage.title"
        rightKey="momentsPage.totalCount"
        rightParams={{ count: totalMoments }}
      />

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
