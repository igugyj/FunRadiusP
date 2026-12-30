"use client";

import Pagination from "@/components/ui/Pagination";
import PageTitle from "@/components/ui/PageTitle";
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
  totalMoments: number;
}

export default function MomentsPageWithPaginationClient({
  initialMomentsWithHtml,
  totalPages,
  currentPage,
  isAutoHideEnabled,
  totalMoments,
}: MomentsPageWithPaginationClientProps) {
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
