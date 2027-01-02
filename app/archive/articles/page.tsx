import type { Metadata } from "next";
import ArchivePageView from "../../../components/features/ArchivePageView";
import { getArchivePageMetadata } from "../../../lib/i18n/metadata";

export function generateMetadata(): Metadata {
  return getArchivePageMetadata("articles");
}

export default function ArchiveArticlesPage() {
  return <ArchivePageView type="articles" />;
}
