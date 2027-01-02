import type { Metadata } from "next";
import ArchivePageView from "../../../../components/features/ArchivePageView";
import { getPostsArchive } from "../../../../lib/archive";
import { getArchiveYearPageMetadata } from "../../../../lib/i18n/metadata";

interface ArchiveArticlesYearPageProps {
  params: Promise<{ year: string }>;
}

export async function generateMetadata({
  params,
}: ArchiveArticlesYearPageProps): Promise<Metadata> {
  const { year } = await params;
  return getArchiveYearPageMetadata("articles", year);
}

export async function generateStaticParams() {
  const { years } = getPostsArchive();
  return years.map((year) => ({ year }));
}

export default async function ArchiveArticlesYearPage({
  params,
}: ArchiveArticlesYearPageProps) {
  const { year } = await params;
  return <ArchivePageView type="articles" year={year} />;
}
