import { notFound } from "next/navigation";
import ArchiveClient from "./ArchiveClient";
import {
  getMomentsArchive,
  getPostsArchive,
  type ArchiveType,
} from "@/lib/archive";

interface ArchivePageViewProps {
  type: ArchiveType;
  year?: string;
}

export default function ArchivePageView({ type, year }: ArchivePageViewProps) {
  const articlesData = getPostsArchive();
  const momentsData = getMomentsArchive();
  const data = type === "articles" ? articlesData : momentsData;

  if (year && !data.groupsByYear[year]) {
    notFound();
  }

  const currentYear = new Date().getFullYear().toString();
  const targetYear =
    year ??
    (data.groupsByYear[currentYear] ? currentYear : data.years[0] ?? "");
  const months = targetYear ? data.groupsByYear[targetYear] ?? [] : [];

  return (
    <ArchiveClient
      type={type}
      year={targetYear}
      months={months}
      years={data.years}
      counts={data.counts}
      tabYears={{
        articles: articlesData.years,
        moments: momentsData.years,
      }}
    />
  );
}
