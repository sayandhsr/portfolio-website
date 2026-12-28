export type DayThemeKey =
  | "christmas"
  | "new-year"
  | "onam"
  | "vishu"
  | "diwali"
  | "holi"
  | "easter"
  | "good-friday"
  | "eid"
  | "patriotic"
  | "science"
  | "botanical"
  | "winter"
  | "spring"
  | "summer"
  | "monsoon"
  | "autumn";

export interface DayThemePalette {
  lightBg: string;
  lightText: string;
  lightMuted: string;
  lightAccent: string;
  darkBg: string;
  darkText: string;
  darkMuted: string;
  darkAccent: string;
}

export const DAY_THEME_PALETTES: Record<DayThemeKey, DayThemePalette> = {
  christmas: {
    lightBg: "#E6EFEA",
    lightText: "#172A20",
    lightMuted: "#3E584A",
    lightAccent: "#A31C1B",
    darkBg: "#152B20",
    darkText: "#F4F2EF",
    darkMuted: "#C2D3C8",
    darkAccent: "#FF8A84",
  },
  "new-year": {
    lightBg: "#F3EDE1",
    lightText: "#231B10",
    lightMuted: "#5E503C",
    lightAccent: "#8B6514",
    darkBg: "#241E15",
    darkText: "#FAF6EE",
    darkMuted: "#D4C6AA",
    darkAccent: "#E9C46A",
  },
  onam: {
    lightBg: "#FAF0DC",
    lightText: "#2A1F0B",
    lightMuted: "#614D27",
    lightAccent: "#B36A00",
    darkBg: "#292111",
    darkText: "#FAF4E6",
    darkMuted: "#DACCA8",
    darkAccent: "#F4C44E",
  },
  vishu: {
    lightBg: "#F9F2D4",
    lightText: "#292108",
    lightMuted: "#5C4E1F",
    lightAccent: "#9E7700",
    darkBg: "#26210E",
    darkText: "#FBF7E6",
    darkMuted: "#D7CCA0",
    darkAccent: "#F2D15B",
  },
  diwali: {
    lightBg: "#F7EAE0",
    lightText: "#2D180F",
    lightMuted: "#664030",
    lightAccent: "#A84A14",
    darkBg: "#2B1B14",
    darkText: "#FAF1EB",
    darkMuted: "#DBC0B2",
    darkAccent: "#F29D52",
  },
  holi: {
    lightBg: "#EFE6F2",
    lightText: "#26162B",
    lightMuted: "#574060",
    lightAccent: "#8B2F76",
    darkBg: "#26182B",
    darkText: "#F7F1F9",
    darkMuted: "#D3C0DA",
    darkAccent: "#E598D6",
  },
  easter: {
    lightBg: "#ECE8F4",
    lightText: "#211C2D",
    lightMuted: "#514864",
    lightAccent: "#5F4B8B",
    darkBg: "#201D2B",
    darkText: "#F4F1F9",
    darkMuted: "#C7C0D6",
    darkAccent: "#C2B0E8",
  },
  "good-friday": {
    lightBg: "#E8EAE6",
    lightText: "#1E221D",
    lightMuted: "#4C534A",
    lightAccent: "#4A5A46",
    darkBg: "#1B1F1B",
    darkText: "#EFF1EE",
    darkMuted: "#BCC3BA",
    darkAccent: "#A8B8A2",
  },
  eid: {
    lightBg: "#E3EFEA",
    lightText: "#122921",
    lightMuted: "#36564B",
    lightAccent: "#1B6B52",
    darkBg: "#112821",
    darkText: "#EFF7F4",
    darkMuted: "#B7D0C7",
    darkAccent: "#6FD4B2",
  },
  patriotic: {
    lightBg: "#F4ECE4",
    lightText: "#1F1D1A",
    lightMuted: "#544E46",
    lightAccent: "#A84E0A",
    darkBg: "#1A2229",
    darkText: "#F4F2EF",
    darkMuted: "#C2CCD3",
    darkAccent: "#F2A65A",
  },
  science: {
    lightBg: "#E7EDF4",
    lightText: "#152230",
    lightMuted: "#415468",
    lightAccent: "#2A5885",
    darkBg: "#14202B",
    darkText: "#EFF4F9",
    darkMuted: "#B7C8D8",
    darkAccent: "#8ABCE8",
  },
  botanical: {
    lightBg: "#E8F0E8",
    lightText: "#192819",
    lightMuted: "#425942",
    lightAccent: "#2F6637",
    darkBg: "#162619",
    darkText: "#F0F6F0",
    darkMuted: "#BBD0BC",
    darkAccent: "#8ED095",
  },
  winter: {
    lightBg: "#E8EEF3",
    lightText: "#17232E",
    lightMuted: "#445666",
    lightAccent: "#365F82",
    darkBg: "#15212B",
    darkText: "#F0F4F8",
    darkMuted: "#BAC9D6",
    darkAccent: "#92C2EA",
  },
  spring: {
    lightBg: "#ECF2E9",
    lightText: "#1D2818",
    lightMuted: "#475940",
    lightAccent: "#4E7A3E",
    darkBg: "#1B2618",
    darkText: "#F2F6F0",
    darkMuted: "#C1CFBC",
    darkAccent: "#A5D494",
  },
  summer: {
    lightBg: "#F7EFE1",
    lightText: "#2A1F10",
    lightMuted: "#614F35",
    lightAccent: "#A66316",
    darkBg: "#271F14",
    darkText: "#F9F3E8",
    darkMuted: "#D5C5AC",
    darkAccent: "#F0B96B",
  },
  monsoon: {
    lightBg: "#E4ECEE",
    lightText: "#142428",
    lightMuted: "#3E545A",
    lightAccent: "#246070",
    darkBg: "#132327",
    darkText: "#EEF5F7",
    darkMuted: "#B5C9CE",
    darkAccent: "#7EC5D6",
  },
  autumn: {
    lightBg: "#F3E8E1",
    lightText: "#2B1B14",
    lightMuted: "#62463A",
    lightAccent: "#8F4A2B",
    darkBg: "#261B15",
    darkText: "#F7F0EC",
    darkMuted: "#D4BEB4",
    darkAccent: "#E39D7B",
  },
};

export interface SpecialDayEntry {
  key: string;
  month: number; // 1-12
  day: number; // 1-31
  title: string;
  line: string;
  theme: DayThemeKey;
  badge: string;
}

/**
 * Fixed special days every year (Asia/Kolkata).
 * Programmers' Day (256th day of the year) is computed dynamically below.
 */
export const FIXED_SPECIAL_DAYS: SpecialDayEntry[] = [
  { key: "new-year", month: 1, day: 1, title: "Happy New Year", line: "Wishing you a thoughtful year ahead.", theme: "new-year", badge: "New Year" },
  { key: "republic-day", month: 1, day: 26, title: "Republic Day", line: "Celebrating India's Republic Day.", theme: "patriotic", badge: "Republic Day" },
  { key: "science-day", month: 2, day: 28, title: "National Science Day", line: "Honouring curiosity and discovery.", theme: "science", badge: "Science Day" },
  { key: "womens-day", month: 3, day: 8, title: "International Women's Day", line: "Celebrating women leading every field.", theme: "botanical", badge: "Women's Day" },
  { key: "pi-day", month: 3, day: 14, title: "Pi Day", line: "3.14 — a quiet nod to maths and data.", theme: "science", badge: "Pi Day" },
  { key: "may-day", month: 5, day: 1, title: "May Day", line: "Appreciating the people who build things.", theme: "summer", badge: "May Day" },
  { key: "environment-day", month: 6, day: 5, title: "World Environment Day", line: "Small choices for a healthier planet.", theme: "botanical", badge: "Environment Day" },
  { key: "independence-day", month: 8, day: 15, title: "Independence Day", line: "Wishing you a proud Independence Day.", theme: "patriotic", badge: "Independence Day" },
  { key: "teachers-day", month: 9, day: 5, title: "Teachers' Day", line: "Grateful to every mentor along the way.", theme: "spring", badge: "Teachers' Day" },
  { key: "engineers-day", month: 9, day: 15, title: "Engineers' Day", line: "Here's to clean systems and careful craft.", theme: "science", badge: "Engineers' Day" },
  { key: "gandhi-jayanti", month: 10, day: 2, title: "Gandhi Jayanti", line: "Remembering peace and simplicity.", theme: "good-friday", badge: "Gandhi Jayanti" },
  { key: "kerala-piravi", month: 11, day: 1, title: "Kerala Piravi", line: "Celebrating Kerala's formation day.", theme: "botanical", badge: "Kerala Piravi" },
  { key: "childrens-day", month: 11, day: 14, title: "Children's Day", line: "Keeping curiosity alive every day.", theme: "new-year", badge: "Children's Day" },
  { key: "christmas-eve", month: 12, day: 24, title: "Christmas Eve", line: "Warm wishes for a calm evening.", theme: "christmas", badge: "Christmas Eve" },
  { key: "christmas", month: 12, day: 25, title: "Merry Christmas", line: "Warm wishes for the season.", theme: "christmas", badge: "Christmas" },
  { key: "new-years-eve", month: 12, day: 31, title: "New Year's Eve", line: "Wrapping up the year and looking ahead.", theme: "new-year", badge: "New Year's Eve" },
];

/**
 * Moving festival dates keyed by year (2027 only — never guessed for other years).
 * Note: Eid al-Fitr and Bakrid depend on moon sighting.
 */
export const MOVING_SPECIAL_DAYS: Record<number, SpecialDayEntry[]> = {
  2027: [
    { key: "eid-al-fitr", month: 3, day: 10, title: "Eid al-Fitr", line: "Eid Mubarak — warm wishes to you.", theme: "eid", badge: "Eid al-Fitr" },
    { key: "holi", month: 3, day: 23, title: "Happy Holi", line: "Wishing you colour and joy.", theme: "holi", badge: "Holi" },
    { key: "good-friday", month: 3, day: 26, title: "Good Friday", line: "Wishing you a peaceful day.", theme: "good-friday", badge: "Good Friday" },
    { key: "easter", month: 3, day: 28, title: "Happy Easter", line: "Warm wishes for a bright spring day.", theme: "easter", badge: "Easter" },
    { key: "vishu", month: 4, day: 15, title: "Happy Vishu", line: "Vishu Ashamsakal — bright beginnings.", theme: "vishu", badge: "Vishu" },
    { key: "bakrid", month: 5, day: 17, title: "Eid al-Adha", line: "Warm wishes for Bakrid.", theme: "eid", badge: "Eid al-Adha" },
    { key: "janmashtami", month: 8, day: 25, title: "Janmashtami", line: "Warm festive wishes today.", theme: "diwali", badge: "Janmashtami" },
    { key: "onam", month: 9, day: 12, title: "Happy Onam", line: "Onashamsakal — celebrating Thiruvonam.", theme: "onam", badge: "Thiruvonam" },
    { key: "dussehra", month: 10, day: 9, title: "Happy Dussehra", line: "Wishing you strength and light.", theme: "diwali", badge: "Dussehra" },
    { key: "diwali", month: 10, day: 29, title: "Happy Diwali", line: "Wishing you light and warmth.", theme: "diwali", badge: "Diwali" },
  ],
};

export interface ResolvedToday {
  weekday: string;
  dateLabel: string;
  timeLabel: string;
  title: string;
  line: string;
  badge: string;
  theme: DayThemeKey;
  palette: DayThemePalette;
  kind: "special" | "weekend" | "workday";
}

function getDayOfYear(year: number, month: number, day: number): number {
  const start = Date.UTC(year, 0, 0);
  const current = Date.UTC(year, month - 1, day);
  return Math.floor((current - start) / 86_400_000);
}

/**
 * Season themes for Bengaluru / India when there is no festival or special day.
 */
function getSeasonForMonth(month: number): { theme: DayThemeKey; badge: string } {
  if (month === 12 || month === 1 || month === 2) return { theme: "winter", badge: "Winter" };
  if (month === 3) return { theme: "spring", badge: "Spring" };
  if (month === 4 || month === 5) return { theme: "summer", badge: "Summer" };
  if (month >= 6 && month <= 9) return { theme: "monsoon", badge: "Monsoon" };
  return { theme: "autumn", badge: "Autumn" };
}

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

/**
 * Resolves Today box copy and theme strictly in Asia/Kolkata time (UTC + 05:30).
 * Uses pure UTC+05:30 math directly so it works identically even on Smart TV browsers
 * with missing or stripped `Intl.DateTimeFormat` timezone/formatToParts data.
 * Priority: special day -> weekend (Sat/Sun) -> working day, with season fallback theme.
 */
export function resolveTodayBox(now: Date, overrideIso?: string | null): ResolvedToday {
  // India Standard Time is fixed at UTC+05:30 year-round (no daylight saving)
  const ist = new Date(now.getTime() + 330 * 60_000);
  const timeLabel = `${pad2(ist.getUTCHours())}:${pad2(ist.getUTCMinutes())}:${pad2(ist.getUTCSeconds())}`;

  let year: number;
  let month: number;
  let day: number;
  let weekdayIdx: number;

  if (overrideIso && /^\d{4}-\d{2}-\d{2}$/.test(overrideIso)) {
    const parts = overrideIso.split("-").map(Number);
    year = parts[0];
    month = parts[1];
    day = parts[2];
    const overrideUtc = new Date(Date.UTC(year, month - 1, day));
    weekdayIdx = overrideUtc.getUTCDay();
  } else {
    year = ist.getUTCFullYear();
    month = ist.getUTCMonth() + 1;
    day = ist.getUTCDate();
    weekdayIdx = ist.getUTCDay();
  }

  const weekday = WEEKDAYS[weekdayIdx] || "Saturday";
  const monthName = MONTHS[Math.max(0, Math.min(11, month - 1))] || "January";
  const dateLabel = `${weekday}, ${day} ${monthName} ${year}`;

  // 1. Moving festival dates for exact year
  const movingMatch = (MOVING_SPECIAL_DAYS[year] ?? []).find(
    (s) => s.month === month && s.day === day
  );
  if (movingMatch) {
    return {
      weekday,
      dateLabel,
      timeLabel,
      title: movingMatch.title,
      line: movingMatch.line,
      badge: movingMatch.badge,
      theme: movingMatch.theme,
      palette: DAY_THEME_PALETTES[movingMatch.theme],
      kind: "special",
    };
  }

  // 2. Fixed annual dates
  const fixedMatch = FIXED_SPECIAL_DAYS.find((s) => s.month === month && s.day === day);
  if (fixedMatch) {
    return {
      weekday,
      dateLabel,
      timeLabel,
      title: fixedMatch.title,
      line: fixedMatch.line,
      badge: fixedMatch.badge,
      theme: fixedMatch.theme,
      palette: DAY_THEME_PALETTES[fixedMatch.theme],
      kind: "special",
    };
  }

  // 3. Programmers' Day (256th day of the year)
  if (getDayOfYear(year, month, day) === 256) {
    return {
      weekday,
      dateLabel,
      timeLabel,
      title: "Programmers' Day",
      line: "Day 256 — celebrating builders everywhere.",
      badge: "Day 256",
      theme: "science",
      palette: DAY_THEME_PALETTES.science,
      kind: "special",
    };
  }

  const season = getSeasonForMonth(month);

  // 4. Weekend check
  if (weekday === "Saturday" || weekday === "Sunday") {
    return {
      weekday,
      dateLabel,
      timeLabel,
      title: "Happy weekend",
      line: "A good time to explore my projects.",
      badge: season.badge,
      theme: season.theme,
      palette: DAY_THEME_PALETTES[season.theme],
      kind: "weekend",
    };
  }

  // 5. Working day
  return {
    weekday,
    dateLabel,
    timeLabel,
    title: "Working day",
    line: "Open to AI and data engineering roles.",
    badge: season.badge,
    theme: season.theme,
    palette: DAY_THEME_PALETTES[season.theme],
    kind: "workday",
  };
}
