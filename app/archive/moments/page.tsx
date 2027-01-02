import type { Metadata } from "next";
import ArchivePageView from "../../../components/features/ArchivePageView";
import { getArchivePageMetadata } from "../../../lib/i18n/metadata";

export function generateMetadata(): Metadata {
  return getArchivePageMetadata("moments");
}

export default function ArchiveMomentsPage() {
  return <ArchivePageView type="moments" />;
}
