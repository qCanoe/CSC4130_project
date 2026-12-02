import { CATALOG_DATA } from "./utils";
import type { CatalogCourse } from "./types";

export type GradtrakBlockStatus = "Complete" | "In Progress" | "Incomplete";
export type GradtrakGradingOption = "Graded" | "P/NP";
export type GradtrakCreditType = "UC Berkeley" | "Transfer";
export type GradtrakTermSeason = "Fall" | "Spring" | "Summer";

export interface GradtrakLabel {
  id: string;
  name: string;
  color: string; // key in LABEL_COLORS
}

export interface GradtrakClass {
  id: string;
  courseCode: string; // e.g. "COMPSCI 61A"
  title: string; // e.g. "The Structure and Interpretation of Computer Programs"
  units: number;
  grading: GradtrakGradingOption;
  credit: GradtrakCreditType;
  labelIds: string[];
  isCustom?: boolean;
  requirements?: string[]; // Berkeley requirement tags if from catalog
}

export interface GradtrakBlock {
  id: string;
  title: string;
  kind: "misc" | "semester" | "custom";
  semester?: GradtrakTermSeason;
  year?: number;
  status: GradtrakBlockStatus;
  pinned: boolean;
  collapsed: boolean;
  classes: GradtrakClass[];
}

export interface GradtrakDisplayPrefs {
  layout: "columns" | "grid";
  showUnits: boolean;
  showGrading: boolean;
  showLabels: boolean;
}

export interface GradtrakPlanState {
  majors: string[];
  minors: string[];
  colleges: string[];
  blocks: GradtrakBlock[];
  labels: GradtrakLabel[];
  manualFulfilled: Record<string, boolean>;
  display: GradtrakDisplayPrefs;
}

export const LABEL_COLORS = [
  { id: "slate", label: "Slate", hex: "#64748b" },
  { id: "gray", label: "Gray", hex: "#9ca3af" },
  { id: "zinc", label: "Zinc", hex: "#71717a" },
  { id: "neutral", label: "Neutral", hex: "#737373" },
  { id: "stone", label: "Stone", hex: "#78716c" },
  { id: "red", label: "Red", hex: "#ef4444" },
  { id: "orange", label: "Orange", hex: "#f97316" },
  { id: "amber", label: "Amber", hex: "#f59e0b" },
  { id: "yellow", label: "Yellow", hex: "#eab308" },
  { id: "lime", label: "Lime", hex: "#84cc16" },
  { id: "green", label: "Green", hex: "#22c55e" },
  { id: "emerald", label: "Emerald", hex: "#10b981" },
  { id: "teal", label: "Teal", hex: "#14b8a6" },
  { id: "cyan", label: "Cyan", hex: "#06b6d4" },
  { id: "sky", label: "Sky", hex: "#0ea5e9" },
  { id: "blue", label: "Blue", hex: "#3b82f6" },
  { id: "indigo", label: "Indigo", hex: "#6366f1" },
  { id: "violet", label: "Violet", hex: "#8b5cf6" },
  { id: "purple", label: "Purple", hex: "#a855f7" },
  { id: "fuchsia", label: "Fuchsia", hex: "#d946ef" },
  { id: "pink", label: "Pink", hex: "#ec4899" },
  { id: "rose", label: "Rose", hex: "#f43f5e" },
] as const;

export function getLabelColorHex(colorId: string): string {
  return LABEL_COLORS.find((c) => c.id === colorId)?.hex ?? "#9ca3af";
}

export const BERKELEY_MAJORS: string[] = [
  "African American Studies",
  "American Studies",
  "Anthropology",
  "Applied Mathematics",
  "Architecture",
  "Art Practice",
  "Astrophysics",
  "Bioengineering",
  "Business Administration",
  "Chemical Biology",
  "Chemical Engineering",
  "Chemistry",
  "Civil Engineering",
  "Cognitive Science",
  "Comparative Literature",
  "Computer Science",
  "Data Science",
  "Earth and Planetary Science",
  "Economics",
  "Educational Sciences",
  "Electrical Engineering & Computer Sciences (EECS)",
  "Energy Engineering",
  "English",
  "Environmental Economics and Policy",
  "Environmental Engineering Science",
  "Environmental Sciences",
  "Ethnic Studies",
  "Film & Media",
  "Gender and Women's Studies",
  "Geography",
  "Global Studies",
  "History",
  "History of Art",
  "Industrial Engineering & Operations Research",
  "Integrative Biology",
  "Interdisciplinary Studies",
  "Landscape Architecture",
  "Legal Studies",
  "Linguistics",
  "Materials Science and Engineering",
  "Mathematics",
  "Mechanical Engineering",
  "Media Studies",
  "Microbial Biology",
  "Molecular and Cell Biology",
  "Music",
  "Neuroscience",
  "Nuclear Engineering",
  "Nutritional Sciences",
  "Philosophy",
  "Physics",
  "Political Economy",
  "Political Science",
  "Psychology",
  "Public Health",
  "Rhetoric",
  "Social Welfare",
  "Society and Environment",
  "Sociology",
  "Statistics",
  "Sustainable Environmental Design",
  "Theater and Performance Studies",
  "Urban Studies",
];

export const BERKELEY_MINORS: string[] = [
  "African American Studies",
  "American Studies",
  "Anthropology",
  "Architecture",
  "Asian American and Asian Diaspora Studies",
  "Bioengineering",
  "City and Regional Planning",
  "Computer Science",
  "Creative Writing",
  "Data Science",
  "Design Innovation",
  "Disability Studies",
  "Education",
  "Electrical Engineering & Computer Sciences (EECS)",
  "Energy and Resources",
  "English",
  "Environmental Economics and Policy",
  "Food Systems",
  "Forestry and Natural Resources",
  "Gender and Women's Studies",
  "Global Poverty and Practice",
  "History",
  "History of Art",
  "Human Rights",
  "Industrial Engineering & Operations Research",
  "Journalism",
  "Linguistics",
  "Mathematics",
  "Mechanical Engineering",
  "Music",
  "Philosophy",
  "Physics",
  "Public Policy",
  "Race and the Law",
  "Sociology",
  "Spanish",
  "Statistics",
  "Sustainable Design",
  "Theater and Performance Studies",
];

export const BERKELEY_COLLEGES: string[] = [
  "Chemistry",
  "Computing, Data Science, and Society",
  "Education",
  "Engineering",
  "Environmental Design",
  "Haas School of Business",
  "Letters & Science",
  "Natural Resources",
];

const GRADTRAK_STORAGE_KEY = "bt-gradtrak-v1";

export function createDefaultGradtrakPlan(): GradtrakPlanState {
  return {
    majors: ["American Studies"],
    minors: ["American Studies"],
    colleges: ["Education"],
    blocks: [
      {
        id: "misc",
        title: "Miscellaneous",
        kind: "misc",
        status: "Incomplete",
        pinned: false,
        collapsed: false,
        classes: [],
      },
      {
        id: "fall-2022",
        title: "Fall 2022",
        kind: "semester",
        semester: "Fall",
        year: 2022,
        status: "Incomplete",
        pinned: false,
        collapsed: false,
        classes: [],
      },
      {
        id: "spring-2023",
        title: "Spring 2023",
        kind: "semester",
        semester: "Spring",
        year: 2023,
        status: "Incomplete",
        pinned: false,
        collapsed: false,
        classes: [],
      },
      {
        id: "fall-2023",
        title: "Fall 2023",
        kind: "semester",
        semester: "Fall",
        year: 2023,
        status: "Incomplete",
        pinned: false,
        collapsed: false,
        classes: [],
      },
      {
        id: "spring-2024",
        title: "Spring 2024",
        kind: "semester",
        semester: "Spring",
        year: 2024,
        status: "Incomplete",
        pinned: false,
        collapsed: false,
        classes: [],
      },
      {
        id: "fall-2024",
        title: "Fall 2024",
        kind: "semester",
        semester: "Fall",
        year: 2024,
        status: "Incomplete",
        pinned: false,
        collapsed: false,
        classes: [],
      },
      {
        id: "spring-2025",
        title: "Spring 2025",
        kind: "semester",
        semester: "Spring",
        year: 2025,
        status: "Incomplete",
        pinned: false,
        collapsed: false,
        classes: [],
      },
      {
        id: "fall-2025",
        title: "Fall 2025",
        kind: "semester",
        semester: "Fall",
        year: 2025,
        status: "Incomplete",
        pinned: false,
        collapsed: false,
        classes: [],
      },
      {
        id: "spring-2026",
        title: "Spring 2026",
        kind: "semester",
        semester: "Spring",
        year: 2026,
        status: "Incomplete",
        pinned: false,
        collapsed: false,
        classes: [],
      },
    ],
    labels: [],
    manualFulfilled: {},
    display: {
      layout: "columns",
      showUnits: true,
      showGrading: true,
      showLabels: true,
    },
  };
}

export function loadGradtrakPlan(): GradtrakPlanState {
  if (typeof window === "undefined") return createDefaultGradtrakPlan();
  try {
    const raw = window.localStorage.getItem(GRADTRAK_STORAGE_KEY);
    if (!raw) {
      const defaults = createDefaultGradtrakPlan();
      window.localStorage.setItem(GRADTRAK_STORAGE_KEY, JSON.stringify(defaults));
      return defaults;
    }
    const parsed = JSON.parse(raw) as Partial<GradtrakPlanState>;
    const fallback = createDefaultGradtrakPlan();
    return {
      majors: Array.isArray(parsed.majors) ? parsed.majors : fallback.majors,
      minors: Array.isArray(parsed.minors) ? parsed.minors : fallback.minors,
      colleges: Array.isArray(parsed.colleges) ? parsed.colleges : fallback.colleges,
      blocks: Array.isArray(parsed.blocks) ? parsed.blocks : fallback.blocks,
      labels: Array.isArray(parsed.labels) ? parsed.labels : fallback.labels,
      manualFulfilled: parsed.manualFulfilled ?? fallback.manualFulfilled,
      display: {
        layout: parsed.display?.layout ?? "columns",
        showUnits: parsed.display?.showUnits ?? true,
        showGrading: parsed.display?.showGrading ?? true,
        showLabels: parsed.display?.showLabels ?? true,
      },
    };
  } catch {
    return createDefaultGradtrakPlan();
  }
}

export function saveGradtrakPlan(plan: GradtrakPlanState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(GRADTRAK_STORAGE_KEY, JSON.stringify(plan));
  } catch {
    // ignore storage quota errors
  }
}

export function subscribeGradtrakSync(cb: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = (e: StorageEvent) => {
    if (!e.key || e.key === GRADTRAK_STORAGE_KEY) cb();
  };
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener("storage", handler);
  };
}

/** Deduplicated catalog courses for GradTrak "+ Add Class" inline search */
export interface GradtrakCourseSuggestion {
  code: string;
  subject: string;
  courseNumber: string;
  title: string;
  units: number;
  requirements: string[];
}

const EXTRA_BERKELEY_COURSES: GradtrakCourseSuggestion[] = [
  { code: "COMPSCI 47A", subject: "COMPSCI", courseNumber: "47A", title: "Completion of Work in Computer Science 61A", units: 1, requirements: [] },
  { code: "COMPSCI 36", subject: "COMPSCI", courseNumber: "36", title: "CS Scholars Seminar: The Educational Climate in CS & CS61A", units: 2, requirements: [] },
  { code: "COMPSCI 61C", subject: "COMPSCI", courseNumber: "61C", title: "Great Ideas of Computer Architecture (Machine Structures)", units: 4, requirements: [] },
  { code: "COMPSCI 70", subject: "COMPSCI", courseNumber: "70", title: "Discrete Mathematics and Probability Theory", units: 4, requirements: [] },
  { code: "COMPSCI 170", subject: "COMPSCI", courseNumber: "170", title: "Efficient Algorithms and Intractable Problems", units: 4, requirements: [] },
  { code: "COMPSCI 161", subject: "COMPSCI", courseNumber: "161", title: "Computer Security", units: 4, requirements: [] },
  { code: "COMPSCI 162", subject: "COMPSCI", courseNumber: "162", title: "Operating Systems and System Programming", units: 4, requirements: [] },
  { code: "COMPSCI 188", subject: "COMPSCI", courseNumber: "188", title: "Introduction to Artificial Intelligence", units: 4, requirements: [] },
  { code: "COMPSCI 189", subject: "COMPSCI", courseNumber: "189", title: "Introduction to Machine Learning", units: 4, requirements: [] },
  { code: "EECS 16A", subject: "EECS", courseNumber: "16A", title: "Designing Information Devices and Systems I", units: 4, requirements: [] },
  { code: "EECS 16B", subject: "EECS", courseNumber: "16B", title: "Designing Information Devices and Systems II", units: 4, requirements: [] },
  { code: "COLWRIT R1A", subject: "COLWRIT", courseNumber: "R1A", title: "Accelerated Reading and Composition", units: 6, requirements: ["Reading & Composition A", "Entry Level Writing"] },
  { code: "ENGLISH R1A", subject: "ENGLISH", courseNumber: "R1A", title: "Reading and Composition", units: 4, requirements: ["Reading & Composition A"] },
  { code: "HISTORY 7B", subject: "HISTORY", courseNumber: "7B", title: "Introduction to the History of the United States: The United States from Civil War to Present", units: 4, requirements: ["Historical Studies", "American History"] },
  { code: "POLSCI 1", subject: "POLSCI", courseNumber: "1", title: "Introduction to American Politics", units: 4, requirements: ["Social & Behavioral Sciences", "American Institutions"] },
  { code: "DATA C100", subject: "DATA", courseNumber: "C100", title: "Principles & Techniques of Data Science", units: 4, requirements: [] },
  { code: "MATH 1A", subject: "MATH", courseNumber: "1A", title: "Calculus", units: 4, requirements: [] },
  { code: "MATH 1B", subject: "MATH", courseNumber: "1B", title: "Calculus", units: 4, requirements: [] },
  { code: "MATH 53", subject: "MATH", courseNumber: "53", title: "Multivariable Calculus", units: 4, requirements: [] },
  { code: "AMERSTD 10", subject: "AMERSTD", courseNumber: "10", title: "Introduction to American Studies", units: 4, requirements: ["Social & Behavioral Sciences", "Historical Studies"] },
  { code: "AMERSTD 101", subject: "AMERSTD", courseNumber: "101", title: "Examining U.S. Cultures in Time and Space", units: 4, requirements: ["Arts & Literature"] },
];

let cachedSuggestions: GradtrakCourseSuggestion[] | null = null;

export function getGradtrakCourseSuggestions(): GradtrakCourseSuggestion[] {
  if (cachedSuggestions) return cachedSuggestions;
  const map = new Map<string, GradtrakCourseSuggestion>();
  for (const c of CATALOG_DATA.courses as CatalogCourse[]) {
    const code = `${c.subject} ${c.courseNumber}`;
    if (!map.has(code)) {
      map.set(code, {
        code,
        subject: c.subject,
        courseNumber: c.courseNumber,
        title: c.title,
        units: c.unitsMax || c.unitsMin || 4,
        requirements: c.requirements ?? [],
      });
    }
  }
  for (const extra of EXTRA_BERKELEY_COURSES) {
    if (!map.has(extra.code)) {
      map.set(extra.code, extra);
    }
  }
  cachedSuggestions = Array.from(map.values());
  return cachedSuggestions;
}

export function searchGradtrakCourses(query: string): GradtrakCourseSuggestion[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const normalized = q
    .replace(/^cs\s*/i, "compsci ")
    .replace(/^ds\s*/i, "data ")
    .replace(/^ps\s*/i, "polsci ")
    .replace(/^amst\s*/i, "amerstd ");

  const all = getGradtrakCourseSuggestions();
  const scored: Array<{ item: GradtrakCourseSuggestion; score: number }> = [];

  for (const item of all) {
    const codeLower = item.code.toLowerCase();
    const compactCode = codeLower.replace(/\s+/g, "");
    const titleLower = item.title.toLowerCase();
    const compactQuery = normalized.replace(/\s+/g, "");
    const rawCompact = q.replace(/\s+/g, "");

    let score = 0;
    if (codeLower === normalized || compactCode === compactQuery) score = 100;
    else if (codeLower.startsWith(normalized) || compactCode.startsWith(compactQuery)) score = 85;
    else if (codeLower.includes(normalized) || compactCode.includes(compactQuery) || compactCode.includes(rawCompact)) score = 70;
    else if (titleLower.includes(q)) score = 45;
    else {
      const tokens = normalized.split(/\s+/).filter(Boolean);
      if (tokens.length > 0 && tokens.every((t) => codeLower.includes(t) || titleLower.includes(t))) {
        score = 30;
      }
    }

    if (score > 0) {
      scored.push({ item, score });
    }
  }

  return scored
    .sort((a, b) => b.score - a.score || a.item.code.localeCompare(b.item.code))
    .slice(0, 12)
    .map((s) => s.item);
}

/** Sort helper for semester chronology */
export function getBlockChronologyValue(block: GradtrakBlock): number {
  if (block.kind === "misc") return -1;
  if (block.kind === "custom") return 999999;
  const seasonOrder: Record<GradtrakTermSeason, number> = {
    Spring: 1,
    Summer: 2,
    Fall: 3,
  };
  return (block.year ?? 2025) * 10 + (block.semester ? seasonOrder[block.semester] : 0);
}

export function getBlockUnits(block: GradtrakBlock): number {
  return block.classes.reduce((sum, c) => sum + (Number(c.units) || 0), 0);
}

export function getPlanStats(plan: GradtrakPlanState): {
  totalUnits: number;
  transferUnits: number;
  pnpTotal: number;
  preSeniorUnits: number;
  seniorUnits: number;
  allClasses: GradtrakClass[];
} {
  const allClasses = plan.blocks.flatMap((b) => b.classes);
  let totalUnits = 0;
  let transferUnits = 0;
  let pnpTotal = 0;
  for (const c of allClasses) {
    const u = Number(c.units) || 0;
    totalUnits += u;
    if (c.credit === "Transfer") transferUnits += u;
    if (c.grading === "P/NP") pnpTotal += u;
  }

  // Senior residence approximation: last 2 non-misc semester blocks are senior columns
  const semesterBlocks = plan.blocks.filter((b) => b.kind === "semester");
  const seniorIds = new Set(semesterBlocks.slice(-2).map((b) => b.id));
  let preSeniorUnits = 0;
  let seniorUnits = 0;
  for (const b of plan.blocks) {
    const u = getBlockUnits(b);
    if (seniorIds.has(b.id)) seniorUnits += u;
    else preSeniorUnits += u;
  }

  return { totalUnits, transferUnits, pnpTotal, preSeniorUnits, seniorUnits, allClasses };
}

export function getCollegeSectionTitle(college: string): string {
  if (college === "Education") return "SCHOOL OF EDUCATION REQUIREMENTS";
  if (college === "Haas School of Business") return "HAAS SCHOOL OF BUSINESS REQUIREMENTS";
  if (college === "Computing, Data Science, and Society") return "CDSS REQUIREMENTS";
  return `COLLEGE OF ${college.toUpperCase()} REQUIREMENTS`;
}

export const BREADTH_REQUIREMENTS = [
  { id: "breadth-al", label: "Arts & Literature", matchTag: "Arts & Literature" },
  { id: "breadth-bs", label: "Biological Sciences", matchTag: "Biological Sciences" },
  { id: "breadth-hs", label: "Historical Studies", matchTag: "Historical Studies" },
  { id: "breadth-is", label: "International Studies", matchTag: "International Studies" },
  { id: "breadth-pv", label: "Philosophy & Values", matchTag: "Philosophy & Values" },
  { id: "breadth-ps", label: "Physical Sciences", matchTag: "Physical Sciences" },
  { id: "breadth-sbs", label: "Social & Behavioral Sciences", matchTag: "Social & Behavioral Sciences" },
] as const;

export interface MajorRequirementItem {
  id: string;
  label: string;
  target: number;
  unitKind: "courses" | "units";
  matchCodes?: string[];
  matchPrefix?: string;
}

export function getMajorRequirements(major: string): MajorRequirementItem[] | null {
  if (major === "Computer Science") {
    return [
      { id: "cs-61a", label: "CS 61A: Structure & Interpretation", target: 1, unitKind: "courses", matchCodes: ["COMPSCI 61A"] },
      { id: "cs-61b", label: "CS 61B: Data Structures", target: 1, unitKind: "courses", matchCodes: ["COMPSCI 61B"] },
      { id: "cs-61c", label: "CS 61C: Machine Structures", target: 1, unitKind: "courses", matchCodes: ["COMPSCI 61C"] },
      { id: "cs-70", label: "CS 70: Discrete Math & Probability", target: 1, unitKind: "courses", matchCodes: ["COMPSCI 70"] },
      { id: "cs-math", label: "Lower Division Math (1A, 1B, 54)", target: 3, unitKind: "courses", matchCodes: ["MATH 1A", "MATH 1B", "MATH 54", "EECS 16A", "EECS 16B"] },
      { id: "cs-ud", label: "Upper Division CS Units", target: 20, unitKind: "units", matchPrefix: "COMPSCI 1" },
    ];
  }
  if (major === "Data Science") {
    return [
      { id: "ds-c8", label: "Foundations of Data Science (DATA C8)", target: 1, unitKind: "courses", matchCodes: ["DATA C8"] },
      { id: "ds-calc", label: "Calculus & Linear Algebra", target: 3, unitKind: "courses", matchCodes: ["MATH 1A", "MATH 1B", "MATH 54"] },
      { id: "ds-prog", label: "Program Structures (CS 61A & 61B)", target: 2, unitKind: "courses", matchCodes: ["COMPSCI 61A", "COMPSCI 61B"] },
      { id: "ds-c100", label: "Principles & Techniques of Data Science", target: 1, unitKind: "courses", matchCodes: ["DATA C100"] },
    ];
  }
  if (major === "Economics") {
    return [
      { id: "econ-1", label: "Introduction to Economics (ECON 1)", target: 1, unitKind: "courses", matchCodes: ["ECON 1", "ECON 2"] },
      { id: "econ-calc", label: "Calculus (MATH 1A & 1B)", target: 2, unitKind: "courses", matchCodes: ["MATH 1A", "MATH 1B"] },
      { id: "econ-stat", label: "Statistics / Data Science", target: 1, unitKind: "courses", matchCodes: ["DATA C8", "STAT 20", "STAT 21"] },
    ];
  }
  return null;
}

export function classMatchesTag(cls: GradtrakClass, tag: string): boolean {
  if (cls.requirements?.some((r) => r.toLowerCase().includes(tag.toLowerCase()))) {
    return true;
  }
  const code = cls.courseCode.toUpperCase();
  if (tag === "American Cultures") return code.endsWith("AC");
  if (tag === "Entry Level Writing") return code.includes("R1A") || code.includes("COLWRIT");
  if (tag === "American History or American Institutions") {
    return code.startsWith("HISTORY 7") || code.startsWith("POLSCI 1") || code.startsWith("AMERSTD");
  }
  if (tag === "Biological Sciences") return code.startsWith("INTEGBI") || code.startsWith("MCB") || code.startsWith("BIO");
  if (tag === "Social & Behavioral Sciences") return code.startsWith("ECON") || code.startsWith("PSYCH") || code.startsWith("SOCIOL") || code.startsWith("ANTHRO") || code.startsWith("ESPM 50");
  if (tag === "Historical Studies") return code.startsWith("HISTORY") || code.startsWith("ESPM 50") || code.startsWith("AMERSTD");
  if (tag === "Philosophy & Values") return code.startsWith("PHILOS") || code.startsWith("LS 22");
  if (tag === "Physical Sciences") return code.startsWith("PHYSICS") || code.startsWith("CHEM") || code.startsWith("ASTRO");
  if (tag === "Arts & Literature") return code.startsWith("ENGLISH") || code.startsWith("MUSIC") || code.startsWith("ART");
  if (tag === "International Studies") return code.startsWith("GLOBAL") || code.startsWith("ANTHRO");
  return false;
}
