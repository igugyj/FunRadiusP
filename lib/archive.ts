import { getMoments, type Moment } from "./moments";
import { getPosts, type Post } from "./posts";

export type ArchiveType = "articles" | "moments";

export interface ArchivePostEntry {
  kind: "post";
  id: string;
  title: string;
  dateLabel: string;
}

export interface ArchiveMomentEntry {
  kind: "moment";
  id: string;
  timeLabel: string;
  excerpt: string;
  photoCount: number;
}

export type ArchiveEntry = ArchivePostEntry | ArchiveMomentEntry;

export interface ArchiveMonthGroup {
  month: number;
  items: ArchiveEntry[];
}

export interface ArchiveData {
  years: string[];
  counts: Record<string, number>;
  groupsByYear: Record<string, ArchiveMonthGroup[]>;
}

interface DateParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  timestamp: number;
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

// 与 formatDate / formatMomentTime 保持一致：YAML 日期（Date 对象或纯日期字符串）按 UTC 取值
function getDateParts(value: string | Date): DateParts | null {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  const raw = value instanceof Date ? "" : String(value).trim();
  const isYamlDate =
    value instanceof Date || /^\d{4}[-/.]\d{1,2}[-/.]\d{1,2}$/.test(raw);

  if (isYamlDate) {
    return {
      year: date.getUTCFullYear(),
      month: date.getUTCMonth() + 1,
      day: date.getUTCDate(),
      hour: date.getUTCHours(),
      minute: date.getUTCMinutes(),
      timestamp: date.getTime(),
    };
  }

  return {
    year: date.getFullYear(),
    month: date.getMonth() + 1,
    day: date.getDate(),
    hour: date.getHours(),
    minute: date.getMinutes(),
    timestamp: date.getTime(),
  };
}

export function stripMarkdownToText(content: string): string {
  return content
    // 代码块、行内代码
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/~~~[\s\S]*?~~~/g, " ")
    .replace(/`[^`]*`/g, " ")
    // 图片、链接保留链接文字
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    // HTML 标签与 GitHub 提示标记
    .replace(/<[^>]+>/g, " ")
    .replace(/\[\!\w+\]/g, " ")
    // 表格分隔线、分隔线、引用、标题、列表标记
    .replace(/^\s*\|?[\s:|-]+\|?\s*$/gm, " ")
    .replace(/^\s*[-*_]{3,}\s*$/gm, " ")
    .replace(/^\s*>\s?/gm, "")
    .replace(/^\s*#{1,6}\s+/gm, "")
    .replace(/^\s*(?:[-*+]|\d+\.)\s+/gm, "")
    // 强调、删除线、引用符号
    .replace(/[*_~]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function createExcerpt(content: string, maxLength = 100): string {
  const text = stripMarkdownToText(content);
  if (!text) return "";

  const chars = Array.from(text);
  if (chars.length <= maxLength) return text;
  return `${chars.slice(0, maxLength).join("")}…`;
}

function buildArchive<T>(
  items: T[],
  getDate: (item: T) => string | Date,
  createEntry: (item: T, parts: DateParts) => ArchiveEntry,
): ArchiveData {
  const grouped: Record<string, Map<number, { timestamp: number; item: ArchiveEntry }[]>> = {};
  const counts: Record<string, number> = {};

  for (const item of items) {
    const parts = getDateParts(getDate(item));
    if (!parts) continue;

    const year = String(parts.year);
    if (!grouped[year]) {
      grouped[year] = new Map();
      counts[year] = 0;
    }

    const monthEntries = grouped[year].get(parts.month) ?? [];
    monthEntries.push({
      timestamp: parts.timestamp,
      item: createEntry(item, parts),
    });
    grouped[year].set(parts.month, monthEntries);
    counts[year] += 1;
  }

  const years = Object.keys(grouped).sort((a, b) => parseInt(b, 10) - parseInt(a, 10));
  const groupsByYear: Record<string, ArchiveMonthGroup[]> = {};

  for (const year of years) {
    const monthMap = grouped[year];
    const months = Array.from(monthMap.keys()).sort((a, b) => b - a);
    groupsByYear[year] = months.map((month) => ({
      month,
      items: (monthMap.get(month) ?? [])
        .sort((a, b) => b.timestamp - a.timestamp)
        .map((entry) => entry.item),
    }));
  }

  return { years, counts, groupsByYear };
}

let postsArchiveCache: ArchiveData | null = null;
let momentsArchiveCache: ArchiveData | null = null;

function buildPostEntry(post: Post, parts: DateParts): ArchivePostEntry {
  return {
    kind: "post",
    id: post.id,
    title: post.title,
    dateLabel: `${pad(parts.month)}-${pad(parts.day)}`,
  };
}

function buildMomentEntry(moment: Moment, parts: DateParts): ArchiveMomentEntry {
  return {
    kind: "moment",
    id: moment.id,
    timeLabel: `${pad(parts.month)}-${pad(parts.day)} ${pad(parts.hour)}:${pad(parts.minute)}`,
    excerpt: createExcerpt(moment.content),
    photoCount: moment.photos.length,
  };
}

export function getPostsArchive(): ArchiveData {
  if (!postsArchiveCache) {
    postsArchiveCache = buildArchive(
      getPosts(),
      (post) => post.published,
      buildPostEntry,
    );
  }
  return postsArchiveCache;
}

export function getMomentsArchive(): ArchiveData {
  if (!momentsArchiveCache) {
    momentsArchiveCache = buildArchive(
      getMoments(),
      (moment) => moment.time,
      buildMomentEntry,
    );
  }
  return momentsArchiveCache;
}
