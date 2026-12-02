/* Pure scheduling logic. Every function takes the plan explicitly, so it can be unit tested
   without the DOM or the app state. */
import { BASE, COURSES, DAYS, HALF, SECTIONS, type BaseCourse, type Meeting } from '../data/catalog';

/** One section key per course code, e.g. { CSC3150: 'CSC3150-A' } */
export type Plan = Record<string, string>;

/** Who a meeting on the week belongs to. */
export interface WeekCourse {
  code: string;
  title: string;
  locked?: boolean;
  key?: string;
  sec?: string;
  /** a section already in the plan */
  inplan?: boolean;
  /** the candidate section being looked at */
  cand?: boolean;
}

export interface Entry { m: Meeting; c: WeekCourse }

export interface Overlap {
  course: WeekCourse;
  /** the meeting of the section being checked */
  meet: Meeting;
  /** the meeting it collides with */
  with: Meeting;
}

export const overlaps = (a: Meeting, b: Meeting): boolean => a[0] === b[0] && a[1] < b[2] && b[1] < a[2];

export const seatsOf = (k: string, released: Record<string, number> = {}): number =>
  SECTIONS[k].seats + (released[k] ?? 0);

export const baseEntries = (base: readonly BaseCourse[] = BASE): Entry[] =>
  base.flatMap(c => c.m.map(m => ({ m, c })));

export function planEntries(plan: Plan, except: string | null): Entry[] {
  const w: Entry[] = [];
  for (const [code, k] of Object.entries(plan)) {
    if (code === except) continue;
    const s = SECTIONS[k];
    s.m.forEach(m => w.push({ m, c: { code, title: COURSES[code].title, key: k, sec: s.id, inplan: true } }));
  }
  return w;
}

/** The week without any section of `code` (null keeps every planned course). */
export const weekWithout = (plan: Plan, code: string | null, base: readonly BaseCourse[] = BASE): Entry[] =>
  [...baseEntries(base), ...planEntries(plan, code)];

/** The week if section `x` were taken, replacing that course's planned section; x = null is the current plan. */
export function weekWith(plan: Plan, x: string | null, base: readonly BaseCourse[] = BASE): Entry[] {
  if (!x) return weekWithout(plan, null, base);
  const s = SECTIONS[x];
  return [
    ...weekWithout(plan, s.code, base),
    ...s.m.map(m => ({ m, c: { code: s.code, title: COURSES[s.code].title, key: x, sec: s.id, cand: true } })),
  ];
}

/** Overlaps of section `k` with locked and planned classes and with other courses' planned sections. */
export function overlapsOf(plan: Plan, k: string, base: readonly BaseCourse[] = BASE): Overlap[] {
  const s = SECTIONS[k];
  const others = weekWithout(plan, s.code, base);
  const out: Overlap[] = [];
  s.m.forEach(mm => others.forEach(e => { if (overlaps(mm, e.m)) out.push({ course: e.c, meet: mm, with: e.m }); }));
  return out;
}

/** A section can be used when it has seats and overlaps nothing. */
export const eligible = (
  plan: Plan,
  k: string,
  base: readonly BaseCourse[] = BASE,
  released: Record<string, number> = {},
): boolean => seatsOf(k, released) > 0 && overlapsOf(plan, k, base).length === 0;

/** 10 booleans (Mon AM, Mon PM, … Fri PM): true when that half-day has a class. */
export function halfOf(w: Entry[]): boolean[] {
  const out: boolean[] = [];
  for (let d = 0; d < 5; d++) for (const h of HALF) out.push(w.some(e => e.m[0] === d && e.m[1] < h[2] && h[1] < e.m[2]));
  return out;
}

export const halfState = (plan: Plan, x: string | null, base: readonly BaseCourse[] = BASE): boolean[] =>
  halfOf(weekWith(plan, x, base));

export const halfName = (i: number): string => `${DAYS[Math.floor(i / 2)]} ${HALF[i % 2][0]}`;

export interface HalfDiff { a: boolean[]; b: boolean[]; closes: number[]; opens: number[] }

/** Which half-days close (become busy) and open (become free) going from week `from` to week `to`. */
export function diffHalf(plan: Plan, from: string | null, to: string | null, base: readonly BaseCourse[] = BASE): HalfDiff {
  const a = halfState(plan, from, base), b = halfState(plan, to, base);
  const closes: number[] = [], opens: number[] = [];
  a.forEach((v, i) => { if (!v && b[i]) closes.push(i); if (v && !b[i]) opens.push(i); });
  return { a, b, closes, opens };
}

/** Half-days a section takes compared with the week without that course at all. */
export function takesOf(plan: Plan, k: string, base: readonly BaseCourse[] = BASE): number[] {
  const a = halfOf(weekWithout(plan, SECTIONS[k].code, base)), b = halfState(plan, k, base);
  return a.flatMap((v, i) => (!v && b[i] ? [i] : []));
}

/** Indexes of the free half-days in the week with `x`. */
export const freeList = (plan: Plan, x: string | null, base: readonly BaseCourse[] = BASE): number[] =>
  halfState(plan, x, base).flatMap((v, i) => (v ? [] : [i]));

export const listNames = (ix: number[]): string => (ix.length ? ix.map(halfName).join(', ') : 'none');

export const clashName = (o: Overlap): string =>
  o.course.locked ? `locked ${o.course.code}` : o.course.code + (o.course.sec ? ` Section ${o.course.sec}` : '');

const ICS_DAYS = ['MO', 'TU', 'WE', 'TH', 'FR'] as const;
const pad2 = (n: number): string => String(n).padStart(2, '0');
const icsTime = (mins: number): string => `${pad2(Math.floor(mins / 60))}${pad2(mins % 60)}00`;

function addDaysYmd(ymd: string, delta: number): string {
  const y = +ymd.slice(0, 4), m = +ymd.slice(4, 6) - 1, d = +ymd.slice(6, 8);
  const dt = new Date(Date.UTC(y, m, d + delta));
  return `${dt.getUTCFullYear()}${pad2(dt.getUTCMonth() + 1)}${pad2(dt.getUTCDate())}`;
}

/** Build an RFC 5545 .ics calendar for the student's current planned week (14 teaching weeks). */
export function buildIcs(termLabel: string, startMonday: string, base: readonly BaseCourse[], plan: Plan): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//PlanPlayground//CSC4130 Team 4//EN',
    'CALSCALE:GREGORIAN',
    `X-WR-CALNAME:PlanPlayground (${termLabel})`,
  ];
  const entries = weekWithout(plan, null, base);
  entries.forEach((e, idx) => {
    const [day, start, end] = e.m;
    const date = addDaysYmd(startMonday, day);
    const summary = `${e.c.code}${e.c.sec ? ' Section ' + e.c.sec : ''}${e.c.title ? ' – ' + e.c.title : ''}`;
    const note = e.c.inplan
      ? 'Planned in PlanPlayground (still requires SIS registration).'
      : e.c.locked ? 'Locked compulsory class.' : 'Existing class in your week.';
    lines.push(
      'BEGIN:VEVENT',
      `UID:${e.c.code}-${day}-${start}-${idx}@planplayground`,
      `DTSTART:${date}T${icsTime(start)}`,
      `DTEND:${date}T${icsTime(end)}`,
      `RRULE:FREQ=WEEKLY;COUNT=14;BYDAY=${ICS_DAYS[day]}`,
      `SUMMARY:${summary}`,
      `DESCRIPTION:${note}`,
      'END:VEVENT',
    );
  });
  lines.push('END:VCALENDAR');
  return lines.join('\r\n') + '\r\n';
}
