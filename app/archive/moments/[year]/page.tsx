import type { Metadata } from "next";
import ArchivePageView from "../../../../components/features/ArchivePageView";
import { getMomentsArchive } from "../../../../lib/archive";
import { getArchiveYearPageMetadata } from "../../../../lib/i18n/metadata";

interface ArchiveMomentsYearPageProps {
  params: Promise<{ year: string }>;
}

export async function generateMetadata({
  params,
}: ArchiveMomentsYearPageProps): Promise<Metadata> {
  const { year } = await params;
  return getArchiveYearPageMetadata("moments", year);
}

export async function generateStaticParams() {
  const { years } = getMomentsArchive();
  return years.map((year) => ({ year }));
}

export default async function ArchiveMomentsYearPage({
  params,
}: ArchiveMomentsYearPageProps) {
  const { year } = await params;
  return <ArchivePageView type="moments" year={year} />;
}
