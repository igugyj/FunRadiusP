import { Lunar, Solar } from "lunar-typescript";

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

type DayDate = { year: number; month: number; day: number };

interface FestivalDef {
  id: FestivalId;
  priority: number;
  /** 相对节日当天的生效偏移，[开始, 结束]，单位为天 */
  window: [number, number];
  /** 计算指定年份的节日当天（公历日期） */
  base: (year: number) => DayDate;
}

const MS_PER_DAY = 86400000;

const fixed = (month: number, day: number) => (year: number): DayDate => ({
  year,
  month,
  day,
});

/** 公历某月第 n 个周几（weekday: 0=周日 ... 6=周六） */
const nthWeekday = (month: number, weekday: number, nth: number) => (
  year: number,
): DayDate => {
  const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const day = 1 + ((weekday - firstWeekday + 7) % 7) + (nth - 1) * 7;
  return { year, month, day };
};

/** 农历某月某日（非闰月）对应的公历日期 */
const lunar = (month: number, day: number) => (year: number): DayDate => {
  const solar = Lunar.fromYmd(year, month, day).getSolar();
  return { year: solar.getYear(), month: solar.getMonth(), day: solar.getDay() };
};

const FESTIVALS: FestivalDef[] = [
  // 农历节日
  {
    id: "springFestival",
    priority: 100,
    // 除夕至正月初七
    window: [-1, 6],
    base: lunar(1, 1),
  },
  {
    id: "midAutumn",
    priority: 90,
    window: [-1, 1],
    base: lunar(8, 15),
  },
  {
    id: "lanternFestival",
    priority: 60,
    window: [-1, 1],
    base: lunar(1, 15),
  },
  {
    id: "dragonBoat",
    priority: 60,
    window: [-1, 1],
    base: lunar(5, 5),
  },
  {
    id: "qixi",
    priority: 60,
    window: [0, 0],
    base: lunar(7, 7),
  },
  {
    id: "doubleNinth",
    priority: 60,
    window: [0, 0],
    base: lunar(9, 9),
  },
  // 公历固定节日
  {
    id: "newYear",
    priority: 70,
    // 跨年夜至 1 月 3 日
    window: [-1, 2],
    base: fixed(1, 1),
  },
  {
    id: "nationalDay",
    priority: 80,
    window: [0, 6],
    base: fixed(10, 1),
  },
  {
    id: "christmas",
    priority: 50,
    window: [-1, 1],
    base: fixed(12, 25),
  },
  {
    id: "valentine",
    priority: 40,
    window: [0, 0],
    base: fixed(2, 14),
  },
  {
    id: "womensDay",
    priority: 40,
    window: [0, 0],
    base: fixed(3, 8),
  },
  {
    id: "laborDay",
    priority: 40,
    window: [0, 4],
    base: fixed(5, 1),
  },
  {
    id: "childrensDay",
    priority: 40,
    window: [0, 0],
    base: fixed(6, 1),
  },
  {
    id: "teachersDay",
    priority: 40,
    window: [0, 0],
    base: fixed(9, 10),
  },
  {
    id: "halloween",
    priority: 50,
    window: [0, 0],
    base: fixed(10, 31),
  },
  // 浮动公历节日
  {
    id: "mothersDay",
    priority: 50,
    // 周六至周日
    window: [-1, 0],
    base: nthWeekday(5, 0, 2),
  },
  {
    id: "fathersDay",
    priority: 50,
    // 周六至周日
    window: [-1, 0],
    base: nthWeekday(6, 0, 3),
  },
  {
    id: "thanksgiving",
    priority: 50,
    // 周四至周日
    window: [0, 3],
    base: nthWeekday(11, 4, 4),
  },
];

const baseDayCache = new Map<string, number>();

const toDayNumber = (date: DayDate): number =>
  Math.floor(Date.UTC(date.year, date.month - 1, date.day) / MS_PER_DAY);

const getBaseDayNumber = (festival: FestivalDef, year: number): number => {
  const key = `${festival.id}:${year}`;
  const cached = baseDayCache.get(key);
  if (cached !== undefined) return cached;
  const dayNumber = toDayNumber(festival.base(year));
  baseDayCache.set(key, dayNumber);
  return dayNumber;
};

/**
 * 返回指定日期命中的节日 id；多个节日重叠时取优先级最高者。
 * 日期按访问者本地时间计算。
 */
export function getActiveFestival(date: Date = new Date()): FestivalId | null {
  const year = date.getFullYear();
  const today = toDayNumber({
    year,
    month: date.getMonth() + 1,
    day: date.getDate(),
  });

  let active: { id: FestivalId; priority: number } | null = null;

  for (const festival of FESTIVALS) {
    if (active && festival.priority <= active.priority) continue;

    // 检查相邻年份，覆盖跨年窗口（如元旦跨年夜）
    for (let y = year - 1; y <= year + 1; y++) {
      const base = getBaseDayNumber(festival, y);
      const start = base + festival.window[0];
      const end = base + festival.window[1];
      if (today >= start && today <= end) {
        active = { id: festival.id, priority: festival.priority };
        break;
      }
    }
  }

  return active ? active.id : null;
}
