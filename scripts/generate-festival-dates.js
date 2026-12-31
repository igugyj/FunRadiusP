const fs = require("fs");
const path = require("path");
const { Lunar } = require("lunar-typescript");

const START_YEAR = new Date().getFullYear();
const YEARS_AHEAD = 10;
const END_YEAR = START_YEAR + YEARS_AHEAD;
const OUTPUT_FILE = path.join(process.cwd(), "public", "festival-dates.json");
const MS_PER_DAY = 86400000;

const fixed = (month, day) => (year) => ({ year, month, day });

/** 公历某月第 n 个周几（weekday: 0=周日 ... 6=周六） */
const nthWeekday = (month, weekday, nth) => (year) => {
  const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const day = 1 + ((weekday - firstWeekday + 7) % 7) + (nth - 1) * 7;
  return { year, month, day };
};

/** 农历某月某日（非闰月）对应的公历日期 */
const lunar = (month, day) => (year) => {
  const solar = Lunar.fromYmd(year, month, day).getSolar();
  return { year: solar.getYear(), month: solar.getMonth(), day: solar.getDay() };
};

const FESTIVALS = [
  // 农历节日
  { id: "springFestival", priority: 100, window: [-1, 6], base: lunar(1, 1) },
  { id: "midAutumn", priority: 90, window: [-1, 1], base: lunar(8, 15) },
  { id: "lanternFestival", priority: 60, window: [-1, 1], base: lunar(1, 15) },
  { id: "dragonBoat", priority: 60, window: [-1, 1], base: lunar(5, 5) },
  { id: "qixi", priority: 60, window: [0, 0], base: lunar(7, 7) },
  { id: "doubleNinth", priority: 60, window: [0, 0], base: lunar(9, 9) },
  // 公历固定节日
  { id: "newYear", priority: 70, window: [-1, 2], base: fixed(1, 1) },
  { id: "nationalDay", priority: 80, window: [0, 6], base: fixed(10, 1) },
  { id: "christmas", priority: 50, window: [-1, 1], base: fixed(12, 25) },
  { id: "valentine", priority: 40, window: [0, 0], base: fixed(2, 14) },
  { id: "womensDay", priority: 40, window: [0, 0], base: fixed(3, 8) },
  { id: "laborDay", priority: 40, window: [0, 4], base: fixed(5, 1) },
  { id: "childrensDay", priority: 40, window: [0, 0], base: fixed(6, 1) },
  { id: "teachersDay", priority: 40, window: [0, 0], base: fixed(9, 10) },
  { id: "halloween", priority: 50, window: [0, 0], base: fixed(10, 31) },
  // 浮动公历节日
  { id: "mothersDay", priority: 50, window: [-1, 0], base: nthWeekday(5, 0, 2) },
  { id: "fathersDay", priority: 50, window: [-1, 0], base: nthWeekday(6, 0, 3) },
  { id: "thanksgiving", priority: 50, window: [0, 3], base: nthWeekday(11, 4, 4) },
];

const toDayNumber = ({ year, month, day }) =>
  Math.floor(Date.UTC(year, month - 1, day) / MS_PER_DAY);

const baseDayCache = new Map();
const getBaseDayNumber = (festival, year) => {
  const key = `${festival.id}:${year}`;
  if (baseDayCache.has(key)) return baseDayCache.get(key);
  const dayNumber = toDayNumber(festival.base(year));
  baseDayCache.set(key, dayNumber);
  return dayNumber;
};

const getActiveFestivalId = (year, today) => {
  let activeId = null;
  let activePriority = -Infinity;

  for (const festival of FESTIVALS) {
    if (festival.priority <= activePriority) continue;

    for (let y = year - 1; y <= year + 1; y++) {
      const base = getBaseDayNumber(festival, y);
      if (today >= base + festival.window[0] && today <= base + festival.window[1]) {
        activeId = festival.id;
        activePriority = festival.priority;
        break;
      }
    }
  }

  return activeId;
};

const buildYearRanges = (year) => {
  const yearStart = Math.floor(Date.UTC(year, 0, 1) / MS_PER_DAY);
  const daysInYear = Math.floor(Date.UTC(year + 1, 0, 1) / MS_PER_DAY) - yearStart;
  const ranges = [];
  let currentId = null;
  let rangeStart = 1;

  for (let doy = 1; doy <= daysInYear; doy++) {
    const id = getActiveFestivalId(year, yearStart + doy - 1);
    if (id !== currentId) {
      if (currentId) ranges.push([rangeStart, doy - 1, currentId]);
      currentId = id;
      rangeStart = doy;
    }
  }
  if (currentId) ranges.push([rangeStart, daysInYear, currentId]);

  return ranges;
};

const table = {};
for (let year = START_YEAR; year <= END_YEAR; year++) {
  table[year] = buildYearRanges(year);
}

const lines = Object.entries(table).map(
  ([year, ranges]) => `  "${year}": ${JSON.stringify(ranges)}`,
);
fs.writeFileSync(OUTPUT_FILE, `{\n${lines.join(",\n")}\n}\n`, "utf8");
console.log(
  `Festival dates written: ${OUTPUT_FILE} (${START_YEAR}-${END_YEAR})`,
);
