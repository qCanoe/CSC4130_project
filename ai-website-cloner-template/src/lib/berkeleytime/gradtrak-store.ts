import { CATALOG_DATA } from "./utils";
import type { CatalogCourse } from "./types";

export type GradtrakBlockStatus = "Complete" | "In Progress" | "Incomplete";
export type GradtrakGradingOption = "Graded" | "P/NP";
export type GradtrakCreditType = "CUHK-SZ" | "Transfer";
export type GradtrakTermSeason = "Fall" | "Spring" | "Summer";

export interface GradtrakLabel {
  id: string;
  name: string;
  color: string; // key in LABEL_COLORS
}

export interface GradtrakClass {
  id: string;
  courseCode: string; // e.g. "CSC 3150"
  title: string; // e.g. "Operating Systems"
  units: number;
  grading: GradtrakGradingOption;
  credit: GradtrakCreditType;
  labelIds: string[];
  isCustom?: boolean;
  requirements?: string[];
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

// Keep exported symbol names compatible with GradtrakDrawersAndModals
export const BERKELEY_MAJORS: string[] = [
  "Computer Science and Engineering",
  "Data Science and Big Data Technology",
  "Financial Engineering",
  "Economics",
  "Electronic and Information Engineering",
  "Mathematics and Applied Mathematics",
  "Statistics",
  "Finance",
  "Professional Accountancy",
  "Global Business Studies",
  "Marketing and Communication",
  "Applied Psychology",
  "Translation",
  "English Studies",
  "Bioinformatics",
  "Biomedical Science and Engineering",
  "New Energy Science and Engineering",
  "Physics",
  "Chemistry",
  "Urban Management",
];

export const BERKELEY_MINORS: string[] = [
  "Computer Science",
  "Data Science",
  "Economics",
  "Finance",
  "Mathematics",
  "Statistics",
  "Accounting",
  "Psychology",
  "Translation",
  "Chinese Culture",
  "Global Studies",
  "Electronic Engineering",
];

export const BERKELEY_COLLEGES: string[] = [
  "School of Data Science (SDS)",
  "School of Science and Engineering (SSE)",
  "School of Management and Economics (SME)",
  "School of Humanities and Social Science (HSS)",
  "School of Medicine (MED)",
  "School of Music (MUS)",
];

const GRADTRAK_STORAGE_KEY = "pp-gradtrak-v1";

export function createDefaultGradtrakPlan(): GradtrakPlanState {
  return {
    majors: ["Computer Science and Engineering"],
    minors: ["Data Science"],
    colleges: ["School of Data Science (SDS)"],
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
        id: "fall-2024",
        title: "Fall 2024",
        kind: "semester",
        semester: "Fall",
        year: 2024,
        status: "Complete",
        pinned: false,
        collapsed: false,
        classes: [
          {
            id: "gt-csc1001",
            courseCode: "CSC 1001",
            title: "Introduction to Computer Science: Programming Methodology",
            units: 3,
            grading: "Graded",
            credit: "CUHK-SZ",
            labelIds: ["lbl-pkg"],
            requirements: ["School Package"],
          },
          {
            id: "gt-csc1002",
            courseCode: "CSC 1002",
            title: "Computational Laboratory",
            units: 1,
            grading: "Graded",
            credit: "CUHK-SZ",
            labelIds: ["lbl-pkg"],
            requirements: ["School Package"],
          },
          {
            id: "gt-mat1001",
            courseCode: "MAT 1001",
            title: "Calculus I",
            units: 3,
            grading: "Graded",
            credit: "CUHK-SZ",
            labelIds: ["lbl-pkg"],
            requirements: ["School Package"],
          },
          {
            id: "gt-eng1001",
            courseCode: "ENG 1001",
            title: "English I: Foundation Academic Communication",
            units: 3,
            grading: "Graded",
            credit: "CUHK-SZ",
            labelIds: ["lbl-core"],
            requirements: ["University Core"],
          },
          {
            id: "gt-chn1001",
            courseCode: "CHN 1001",
            title: "University Chinese",
            units: 3,
            grading: "Graded",
            credit: "CUHK-SZ",
            labelIds: ["lbl-core"],
            requirements: ["University Core"],
          },
        ],
      },
      {
        id: "spring-2025",
        title: "Spring 2025",
        kind: "semester",
        semester: "Spring",
        year: 2025,
        status: "Complete",
        pinned: false,
        collapsed: false,
        classes: [
          {
            id: "gt-mat1002",
            courseCode: "MAT 1002",
            title: "Calculus II",
            units: 3,
            grading: "Graded",
            credit: "CUHK-SZ",
            labelIds: ["lbl-pkg"],
            requirements: ["School Package"],
          },
          {
            id: "gt-mat2040",
            courseCode: "MAT 2040",
            title: "Linear Algebra",
            units: 3,
            grading: "Graded",
            credit: "CUHK-SZ",
            labelIds: ["lbl-pkg"],
            requirements: ["School Package"],
          },
          {
            id: "gt-csc3001",
            courseCode: "CSC 3001",
            title: "Discrete Mathematics",
            units: 3,
            grading: "Graded",
            credit: "CUHK-SZ",
            labelIds: ["lbl-major"],
            requirements: ["Major Required"],
          },
          {
            id: "gt-csc3002",
            courseCode: "CSC 3002",
            title: "C/C++ Programming",
            units: 3,
            grading: "Graded",
            credit: "CUHK-SZ",
            labelIds: ["lbl-major"],
            requirements: ["Major Required"],
          },
          {
            id: "gt-ped1001",
            courseCode: "PED 1001",
            title: "Physical Education: Badminton & Fitness",
            units: 1,
            grading: "P/NP",
            credit: "CUHK-SZ",
            labelIds: ["lbl-core"],
            requirements: ["University Core"],
          },
        ],
      },
      {
        id: "fall-2025",
        title: "Fall 2025",
        kind: "semester",
        semester: "Fall",
        year: 2025,
        status: "Complete",
        pinned: false,
        collapsed: false,
        classes: [
          {
            id: "gt-csc3100",
            courseCode: "CSC 3100",
            title: "Data Structures",
            units: 3,
            grading: "Graded",
            credit: "CUHK-SZ",
            labelIds: ["lbl-major"],
            requirements: ["Major Required"],
          },
          {
            id: "gt-sta2001",
            courseCode: "STA 2001",
            title: "Probability and Statistics I",
            units: 3,
            grading: "Graded",
            credit: "CUHK-SZ",
            labelIds: ["lbl-pkg"],
            requirements: ["School Package"],
          },
          {
            id: "gt-geb2301",
            courseCode: "GEB 2301",
            title: "Frontiers of Artificial Intelligence and Society",
            units: 3,
            grading: "Graded",
            credit: "CUHK-SZ",
            labelIds: ["lbl-core"],
            requirements: ["GEB: Nature, Science & Tech", "University Core"],
          },
        ],
      },
      {
        id: "spring-2026",
        title: "Spring 2026",
        kind: "semester",
        semester: "Spring",
        year: 2026,
        status: "Complete",
        pinned: false,
        collapsed: false,
        classes: [
          {
            id: "gt-csc3050",
            courseCode: "CSC 3050",
            title: "Computer Architecture",
            units: 3,
            grading: "Graded",
            credit: "CUHK-SZ",
            labelIds: ["lbl-major"],
            requirements: ["Major Required", "Systems Elective"],
          },
          {
            id: "gt-dda2001",
            courseCode: "DDA 2001",
            title: "Introduction to Data Science",
            units: 3,
            grading: "Graded",
            credit: "CUHK-SZ",
            labelIds: [],
            requirements: ["Major Required", "Free Elective"],
          },
          {
            id: "gt-gec3102",
            courseCode: "GEC 3102",
            title: "Urban Innovation and the Greater Bay Area",
            units: 3,
            grading: "Graded",
            credit: "CUHK-SZ",
            labelIds: ["lbl-core"],
            requirements: ["GEC: Society & Culture", "University Core"],
          },
        ],
      },
      {
        id: "fall-2026",
        title: "Fall 2026",
        kind: "semester",
        semester: "Fall",
        year: 2026,
        status: "In Progress",
        pinned: true,
        collapsed: false,
        classes: [
          {
            id: "gt-csc4130",
            courseCode: "CSC 4130",
            title: "Human-Machine Interaction",
            units: 3,
            grading: "Graded",
            credit: "CUHK-SZ",
            labelIds: ["lbl-major"],
            requirements: ["Major Elective"],
          },
          {
            id: "gt-csc3170",
            courseCode: "CSC 3170",
            title: "Database System",
            units: 3,
            grading: "Graded",
            credit: "CUHK-SZ",
            labelIds: ["lbl-major"],
            requirements: ["Major Required", "Systems Elective"],
          },
          {
            id: "gt-csc3150",
            courseCode: "CSC 3150",
            title: "Operating Systems",
            units: 3,
            grading: "Graded",
            credit: "CUHK-SZ",
            labelIds: ["lbl-major"],
            requirements: ["Systems Elective", "Major Required"],
          },
          {
            id: "gt-eng2001",
            courseCode: "ENG 2001",
            title: "Academic English",
            units: 3,
            grading: "Graded",
            credit: "CUHK-SZ",
            labelIds: ["lbl-core"],
            requirements: ["University Core"],
          },
          {
            id: "gt-gea2000",
            courseCode: "GEA 2000",
            title: "Modern Chinese History",
            units: 3,
            grading: "Graded",
            credit: "CUHK-SZ",
            labelIds: ["lbl-core"],
            requirements: ["GEA: Chinese Culture", "University Core"],
          },
        ],
      },
      {
        id: "spring-2027",
        title: "Spring 2027",
        kind: "semester",
        semester: "Spring",
        year: 2027,
        status: "Incomplete",
        pinned: false,
        collapsed: false,
        classes: [
          {
            id: "gt-csc4120",
            courseCode: "CSC 4120",
            title: "Design and Analysis of Algorithms",
            units: 3,
            grading: "Graded",
            credit: "CUHK-SZ",
            labelIds: ["lbl-major"],
            requirements: ["Major Elective", "Major Required"],
          },
          {
            id: "gt-csc3180",
            courseCode: "CSC 3180",
            title: "Fundamentals of Artificial Intelligence",
            units: 3,
            grading: "Graded",
            credit: "CUHK-SZ",
            labelIds: ["lbl-major"],
            requirements: ["Major Elective"],
          },
          {
            id: "gt-dda3020",
            courseCode: "DDA 3020",
            title: "Machine Learning",
            units: 3,
            grading: "Graded",
            credit: "CUHK-SZ",
            labelIds: [],
            requirements: ["Free Elective", "Major Elective"],
          },
        ],
      },
      {
        id: "fall-2027",
        title: "Fall 2027",
        kind: "semester",
        semester: "Fall",
        year: 2027,
        status: "Incomplete",
        pinned: false,
        collapsed: false,
        classes: [
          {
            id: "gt-csc4001",
            courseCode: "CSC 4001",
            title: "Software Engineering",
            units: 3,
            grading: "Graded",
            credit: "CUHK-SZ",
            labelIds: ["lbl-major"],
            requirements: ["Major Elective"],
          },
          {
            id: "gt-ged2105",
            courseCode: "GED 2105",
            title: "Design Thinking and Creative Problem Solving",
            units: 3,
            grading: "Graded",
            credit: "CUHK-SZ",
            labelIds: ["lbl-core"],
            requirements: ["GED: Self & Humanity", "University Core"],
          },
        ],
      },
      {
        id: "spring-2028",
        title: "Spring 2028",
        kind: "semester",
        semester: "Spring",
        year: 2028,
        status: "Incomplete",
        pinned: false,
        collapsed: false,
        classes: [],
      },
    ],
    labels: [
      { id: "lbl-major", name: "CSE Major", color: "blue" },
      { id: "lbl-pkg", name: "School Package", color: "violet" },
      { id: "lbl-core", name: "University Core", color: "emerald" },
    ],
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

export interface GradtrakCourseSuggestion {
  code: string;
  subject: string;
  courseNumber: string;
  title: string;
  units: number;
  requirements: string[];
}

const EXTRA_CUHKSZ_COURSES: GradtrakCourseSuggestion[] = [
  { code: "CSC 3160", subject: "CSC", courseNumber: "3160", title: "Fundamentals of Speech and Language Processing", units: 3, requirements: ["Major Elective"] },
  { code: "CSC 4160", subject: "CSC", courseNumber: "4160", title: "Cloud Computing", units: 3, requirements: ["Systems Elective", "Major Elective"] },
  { code: "DDA 4210", subject: "DDA", courseNumber: "4210", title: "Advanced Machine Learning", units: 3, requirements: ["Major Elective"] },
  { code: "STA 2002", subject: "STA", courseNumber: "2002", title: "Probability and Statistics II", units: 3, requirements: ["School Package"] },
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
        units: c.unitsMax || c.unitsMin || 3,
        requirements: c.requirements ?? [],
      });
    }
  }
  for (const extra of EXTRA_CUHKSZ_COURSES) {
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
    .replace(/^cs\s*/i, "csc ")
    .replace(/^ds\s*/i, "dda ");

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

export function getBlockChronologyValue(block: GradtrakBlock): number {
  if (block.kind === "misc") return -1;
  if (block.kind === "custom") return 999999;
  const seasonOrder: Record<GradtrakTermSeason, number> = {
    Spring: 1,
    Summer: 2,
    Fall: 3,
  };
  return (block.year ?? 2026) * 10 + (block.semester ? seasonOrder[block.semester] : 0);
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
  return `${college.toUpperCase()} PACKAGE`;
}

export const BREADTH_REQUIREMENTS = [
  { id: "ge-gea", label: "GEA: Chinese Culture", matchTag: "GEA: Chinese Culture" },
  { id: "ge-geb", label: "GEB: Nature, Science & Tech", matchTag: "GEB: Nature, Science & Tech" },
  { id: "ge-gec", label: "GEC: Society & Culture", matchTag: "GEC: Society & Culture" },
  { id: "ge-ged", label: "GED: Self & Humanity", matchTag: "GED: Self & Humanity" },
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
  if (major === "Computer Science and Engineering") {
    return [
      { id: "cse-pkg", label: "School Package (MAT 1001/1002/2040, STA 2001)", target: 4, unitKind: "courses", matchCodes: ["MAT 1001", "MAT 1002", "MAT 2040", "STA 2001"] },
      { id: "cse-core", label: "Major Required Core (CSC 3001, 3002, 3050, 3100, 3170)", target: 5, unitKind: "courses", matchCodes: ["CSC 3001", "CSC 3002", "CSC 3050", "CSC 3100", "CSC 3170"] },
      { id: "cse-sys", label: "Systems Electives (CSC 3150, 4005, 4100, 4150, 4160, 4180, 4190)", target: 2, unitKind: "courses", matchCodes: ["CSC 3150", "CSC 3050", "CSC 3170", "CSC 4005", "CSC 4100", "CSC 4150", "CSC 4160", "CSC 4180", "CSC 4190"] },
      { id: "cse-elec", label: "Major Electives (CSC 3160, 3180, 4001, 4120, 4130, 4140, DDA 3020)", target: 4, unitKind: "courses", matchCodes: ["CSC 3160", "CSC 3180", "CSC 3200", "CSC 4001", "CSC 4008", "CSC 4120", "CSC 4130", "CSC 4140", "CSC 4170", "DDA 3020"] },
      { id: "cse-ud", label: "Upper-Division CSC Units (3000/4000-Level)", target: 24, unitKind: "units", matchPrefix: "CSC 3" },
    ];
  }
  if (major === "Data Science and Big Data Technology") {
    return [
      { id: "ds-intro", label: "Foundations (CSC 1001, DDA 2001, DDA 2003)", target: 2, unitKind: "courses", matchCodes: ["CSC 1001", "DDA 2001", "DDA 2003"] },
      { id: "ds-math", label: "Math & Statistics (MAT 1001, 2040, STA 2001, 2002)", target: 4, unitKind: "courses", matchCodes: ["MAT 1001", "MAT 2040", "STA 2001", "STA 2002"] },
      { id: "ds-core", label: "Optimization & Machine Learning (DDA 3005, DDA 3020, CSC 3180)", target: 3, unitKind: "courses", matchCodes: ["DDA 3005", "DDA 3020", "CSC 3180"] },
      { id: "ds-adv", label: "Advanced Analytics (DDA 4002, 4210, 4230, STA 3005, 3100)", target: 2, unitKind: "courses", matchCodes: ["DDA 4002", "DDA 4210", "DDA 4230", "STA 3005", "STA 3100"] },
    ];
  }
  if (major === "Finance") {
    return [
      { id: "fin-pkg", label: "SME Package (ECO 2011, 2021, ACT 2111, MGT 2020)", target: 4, unitKind: "courses", matchCodes: ["ECO 2011", "ECO 2021", "ACT 2111", "MGT 2020"] },
      { id: "fin-core", label: "Finance Core (FIN 2010, FIN 3080, FIN 4110)", target: 3, unitKind: "courses", matchCodes: ["FIN 2010", "FIN 3080", "FIN 4110"] },
      { id: "fin-elec", label: "Finance Electives (FIN 3070, 3210, 4560, STA 4003)", target: 2, unitKind: "courses", matchCodes: ["FIN 3070", "FIN 3210", "FIN 4560", "STA 4003"] },
    ];
  }
  if (major === "Economics") {
    return [
      { id: "econ-core", label: "Micro & Macro Foundations (ECO 2011, 2021, 3011, 3121)", target: 4, unitKind: "courses", matchCodes: ["ECO 2011", "ECO 2021", "ECO 3011", "ECO 3121"] },
      { id: "econ-elec", label: "Economics Electives (ECO 3160, 3710, FIN 2010)", target: 2, unitKind: "courses", matchCodes: ["ECO 3160", "ECO 3710", "FIN 2010"] },
      { id: "econ-quant", label: "Calculus & Statistics (MAT 1001, STA 2001)", target: 2, unitKind: "courses", matchCodes: ["MAT 1001", "STA 2001"] },
    ];
  }
  if (major === "Electronic and Information Engineering") {
    return [
      { id: "eie-pkg", label: "Science & Math (MAT 1001, 1002, 2002, PHY 1001, 2001)", target: 4, unitKind: "courses", matchCodes: ["MAT 1001", "MAT 1002", "MAT 2002", "PHY 1001", "PHY 2001"] },
      { id: "eie-core", label: "ECE Core (EIE 2050, EIE 3001, EIE 3280, ERG 2050)", target: 3, unitKind: "courses", matchCodes: ["EIE 2050", "EIE 3001", "EIE 3280", "ERG 2050"] },
    ];
  }
  if (major === "Applied Psychology") {
    return [
      { id: "psy-core", label: "Psychology Core (PSY 2010, PSY 3020, STA 2001)", target: 3, unitKind: "courses", matchCodes: ["PSY 2010", "PSY 3020", "STA 2001"] },
    ];
  }
  if (major === "Bioinformatics") {
    return [
      { id: "bim-pkg", label: "Life Science & CS (BIO 1001, CHM 1001, CSC 1001, STA 2001)", target: 4, unitKind: "courses", matchCodes: ["BIO 1001", "CHM 1001", "CSC 1001", "STA 2001"] },
      { id: "bim-core", label: "Bioinformatics Core (BIM 3001, BME 2001, DDA 3020)", target: 2, unitKind: "courses", matchCodes: ["BIM 3001", "BME 2001", "DDA 3020"] },
    ];
  }
  return null;
}

export function classMatchesTag(cls: GradtrakClass, tag: string): boolean {
  if (cls.requirements?.some((r) => r.toLowerCase().includes(tag.toLowerCase()))) {
    return true;
  }
  const code = cls.courseCode.toUpperCase();
  if (tag === "English Communication") return code.startsWith("ENG ");
  if (tag === "University Chinese") return code.startsWith("CHN ");
  if (tag === "Physical Education") return code.startsWith("PED ");
  if (tag === "GEA: Chinese Culture") return code.startsWith("GEA ");
  if (tag === "GEB: Nature, Science & Tech") return code.startsWith("GEB ");
  if (tag === "GEC: Society & Culture") return code.startsWith("GEC ");
  if (tag === "GED: Self & Humanity") return code.startsWith("GED ");
  if (tag === "University Core") {
    return (
      code.startsWith("GFH ") ||
      code.startsWith("GFN ") ||
      code.startsWith("ITE ") ||
      code.startsWith("CEC ") ||
      code.startsWith("ENG ") ||
      code.startsWith("CHN ") ||
      code.startsWith("PED ")
    );
  }
  if (tag === "School Package") {
    return (
      code.startsWith("MAT ") ||
      code.startsWith("STA ") ||
      code.startsWith("CSC 100") ||
      code.startsWith("PHY 100") ||
      code.startsWith("CHM 100") ||
      code.startsWith("BIO 100")
    );
  }
  return false;
}
