import festivalDates from "../public/festival-dates.json";

export type FestivalId =
  | "newYear"
  | "springFestival"
  | "lanternFestival"
  | "valentine"
  | "womensDay"
  | "laborDay"
  | "mothersDay"
  | "childrensDay"
  | "fathersDay"
  | "dragonBoat"
  | "qixi"
  | "teachersDay"
  | "midAutumn"
  | "nationalDay"
  | "doubleNinth"
  | "halloween"
  | "thanksgiving"
  | "christmas";

type FestivalRange = [startDayOfYear: number, endDayOfYear: number, id: FestivalId];

const FESTIVAL_DATES =
  festivalDates as unknown as Record<string, FestivalRange[]>;
const MS_PER_DAY = 86400000;

/**
 * 返回指定日期命中的节日 id；多个节日重叠时已由构建脚本按优先级合并。
 * 日期按访问者本地时间计算。
 */
export function getActiveFestival(date: Date = new Date()): FestivalId | null {
  const year = date.getFullYear();
  const ranges = FESTIVAL_DATES[String(year)];
  if (!ranges) return null;

  const dayOfYear =
    Math.floor(
      (Date.UTC(year, date.getMonth(), date.getDate()) -
        Date.UTC(year, 0, 1)) /
        MS_PER_DAY,
    ) + 1;

  for (const [start, end, id] of ranges) {
    if (dayOfYear >= start && dayOfYear <= end) return id;
  }
  return null;
}
