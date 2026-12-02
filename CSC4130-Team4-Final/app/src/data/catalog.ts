/* Sample data (synthetic, for the prototype).
   Course codes and titles follow the CUHK-SZ undergraduate catalogue style. Sections, meeting
   times, seats and requirement counts are sample values, not the real timetable. */

/** [day index 0–4 (Mon–Fri), start minute, end minute] */
export type Meeting = readonly [day: number, start: number, end: number];

export interface BaseCourse {
  code: string;
  title: string;
  locked?: boolean;
  m: Meeting[];
}

export interface Course {
  code: string;
  title: string;
  req: string;
  done: number;
  need: number;
  ids: string[];
}

export interface Section {
  /** global key, e.g. "CSC3100-A" */
  key: string;
  code: string;
  id: string;
  seats: number;
  /** simulated number of students ahead on the SIS waitlist when full */
  waitlist?: number;
  m: Meeting[];
}

export interface Term {
  id: string;
  label: string;
  window: string;
  opens: string;
  /** YYYYMMDD of the Monday of Week 1, used when exporting .ics */
  startMonday: string;
}

export const TERMS: readonly Term[] = [
  { id: 'fall-2026', label: 'Fall 2026', window: '2026.11.18 09:00 – 2026.11.25 17:00', opens: '2026.11.18 at 09:00', startMonday: '20260907' },
  { id: 'spring-2027', label: 'Spring 2027', window: '2026.12.20 09:00 – 2026.12.27 17:00', opens: '2026.12.20 at 09:00', startMonday: '20270111' },
];

export const BASE_TITLES: Record<string, string> = {
  CSC4130: 'Human-Machine Interaction',
  CSC3170: 'Database System',
  ENG2001: 'Academic English',
  CEC3000: 'General Education Seminar',
  GEA2000: 'Modern Chinese History',
};

export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] as const;
export const DAYS_LONG = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'] as const;
export const T = (h: number, m: number): number => h * 60 + m;

/** The student's fixed classes: they form the starting week and cannot be changed here. */
export const BASE: BaseCourse[] = [
  { code: 'CSC4130', title: 'Human-Machine Interaction', m: [[0, T(8, 30), T(9, 50)], [2, T(8, 30), T(9, 50)]] },
  { code: 'CSC3170', title: 'Database System', locked: true, m: [[0, T(10, 30), T(11, 50)], [3, T(10, 30), T(11, 50)]] },
  { code: 'ENG2001', title: '', m: [[1, T(15, 30), T(16, 50)]] },
  { code: 'CEC3000', title: '', m: [[2, T(15, 30), T(16, 50)]] },
  { code: 'GEA2000', title: '', m: [[4, T(13, 30), T(14, 50)]] },
];

// two 80-minute meetings a week, the usual CUHK-SZ lecture pattern
const M = (d1: number, d2: number, h: number, m: number): Meeting[] => [
  [d1, T(h, m), T(h, m) + 80],
  [d2, T(h, m), T(h, m) + 80],
];

type RawCourse = Omit<Course, 'code' | 'ids'> & { sections: Record<string, [seats: number, meetings: Meeting[]]> };

const RAW: Record<string, RawCourse> = {
  CSC3150: { title: 'Operating Systems', req: 'Systems elective', done: 1, need: 2,
    sections: { A: [6, M(1, 3, 13, 30)], B: [3, M(2, 4, 10, 30)], C: [4, M(0, 2, 10, 30)], D: [2, [[1, T(9, 0), T(10, 20)], [4, T(9, 0), T(10, 20)]]], E: [0, M(0, 4, 15, 30)] } },
  CSC3100: { title: 'Data Structures', req: 'Major required', done: 4, need: 6,
    sections: { A: [12, M(0, 2, 13, 30)], B: [5, M(1, 3, 10, 30)], C: [8, M(1, 3, 15, 30)] } },
  CSC3050: { title: 'Computer Architecture', req: 'Major required', done: 4, need: 6,
    sections: { A: [2, M(0, 3, 13, 30)], B: [10, M(2, 4, 15, 30)] } },
  CSC4001: { title: 'Software Engineering', req: 'Major elective', done: 2, need: 4,
    sections: { A: [15, M(1, 3, 8, 30)], B: [0, M(0, 2, 10, 30)], C: [6, M(2, 4, 13, 30)] } },
  CSC3180: { title: 'Fundamentals of Artificial Intelligence', req: 'Major elective', done: 2, need: 4,
    sections: { A: [4, M(0, 2, 15, 30)], B: [9, M(1, 4, 10, 30)] } },
  CSC4120: { title: 'Design and Analysis of Algorithms', req: 'Major elective', done: 2, need: 4,
    sections: { A: [3, M(1, 3, 13, 30)], B: [11, M(0, 3, 15, 30)] } },
  MAT2040: { title: 'Linear Algebra', req: 'School package', done: 3, need: 4,
    sections: { A: [20, M(0, 2, 13, 30)], B: [7, M(1, 3, 10, 30)] } },
  STA2001: { title: 'Probability and Statistics I', req: 'School package', done: 3, need: 4,
    sections: { A: [6, M(2, 4, 8, 30)], B: [14, M(1, 3, 15, 30)], C: [1, M(0, 3, 13, 30)] } },
  DDA3020: { title: 'Machine Learning', req: 'Free elective', done: 0, need: 2,
    sections: { A: [0, M(1, 3, 8, 30)], B: [8, M(2, 4, 10, 30)] } },
};

const WAITLIST: Record<string, number> = {
  'CSC3150-E': 7,
  'CSC4001-B': 4,
  'DDA3020-A': 11,
};

export const COURSES: Record<string, Course> = {};
export const SECTIONS: Record<string, Section> = {};
for (const [code, { sections, ...c }] of Object.entries(RAW)) {
  COURSES[code] = { ...c, code, ids: Object.keys(sections) };
  for (const [id, [seats, m]] of Object.entries(sections)) {
    const key = `${code}-${id}`;
    SECTIONS[key] = { key, code, id, seats, waitlist: WAITLIST[key], m };
  }
}

export const FIRST_COURSE = 'CSC3150';
export const SIS = { window: '2026.11.18 09:00 – 2026.11.25 17:00', opens: '2026.11.18 at 09:00' };
/** half-days used by the free-time strip: [name, start, end] */
export const HALF: ReadonlyArray<readonly [string, number, number]> = [
  ['morning', T(8, 0), T(12, 30)],
  ['afternoon', T(12, 30), T(18, 0)],
];
export const MAX_OPTIONS = 3;
