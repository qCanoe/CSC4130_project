#!/usr/bin/env node
/**
 * Deterministic generator for CUHK-SZ PlanPlayground datasets:
 *   - src/lib/berkeleytime/catalog-data.json
 *   - src/lib/berkeleytime/analytics-data.json
 *
 * Strictly aligned with CSC4130-Team4-Final/app/src/data/catalog.ts for all
 * 5 base classes and 9 plannable multi-section courses (24 sections), with
 * deterministic simulation for missing template fields & supplementary courses.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const OUT_DIR = path.join(ROOT, "src", "lib", "berkeleytime");

const DEPARTMENTS = [
  { code: "CSC", name: "Computer Science and Engineering" },
  { code: "DDA", name: "Data Science and Big Data Technology" },
  { code: "STA", name: "Statistics" },
  { code: "MAT", name: "Mathematics and Applied Mathematics" },
  { code: "EIE", name: "Electronic and Information Engineering" },
  { code: "ERG", name: "Engineering" },
  { code: "PHY", name: "Physics" },
  { code: "CHM", name: "Chemistry" },
  { code: "FIN", name: "Finance" },
  { code: "ECO", name: "Economics" },
  { code: "ACT", name: "Accountancy" },
  { code: "MGT", name: "Management" },
  { code: "MKT", name: "Marketing" },
  { code: "ENG", name: "English" },
  { code: "CHN", name: "Chinese" },
  { code: "TRA", name: "Translation" },
  { code: "PSY", name: "Applied Psychology" },
  { code: "GLB", name: "Global Studies" },
  { code: "URB", name: "Urban Management" },
  { code: "BIO", name: "Biological Sciences" },
  { code: "BIM", name: "Bioinformatics" },
  { code: "BME", name: "Biomedical Science and Engineering" },
  { code: "MED", name: "Clinical Medicine" },
  { code: "PHM", name: "Pharmaceutical Science" },
  { code: "MUS", name: "Music" },
  { code: "GFH", name: "General Education Foundation: Humanity" },
  { code: "GFN", name: "General Education Foundation: Nature" },
  { code: "ITE", name: "Information Technology" },
  { code: "CEC", name: "College Education" },
  { code: "GEA", name: "General Education A (Chinese Culture)" },
  { code: "GEB", name: "General Education B (Nature, Science & Tech)" },
  { code: "GEC", name: "General Education C (Society & Culture)" },
  { code: "GED", name: "General Education D (Self & Humanity)" },
  { code: "PED", name: "Physical Education" },
];

const SEMESTERS = [
  "Fall 2026",
  "Spring 2027",
  "Summer 2026",
  "Spring 2026",
  "Fall 2025",
  "Spring 2025",
  "Fall 2024",
];

const REQUIREMENTS_LIST = [
  "Systems Elective",
  "Major Required",
  "Major Elective",
  "School Package",
  "Free Elective",
  "University Core",
  "GEA: Chinese Culture",
  "GEB: Nature, Science & Tech",
  "GEC: Society & Culture",
  "GED: Self & Humanity",
];

const LEVELS_LIST = ["1000-Level", "2000-Level", "3000-Level", "4000-Level"];

function makeDays(indices) {
  const arr = [false, false, false, false, false, false, false];
  for (const idx of indices) arr[idx] = true;
  return arr;
}

function fmtMin(totalMin) {
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:00`;
}

function T(h, m) {
  return h * 60 + m;
}

/** 80-minute CUHK-SZ standard lecture slot across 1 or 2 days */
function slot(dayIndices, h, m, duration = 80) {
  const start = T(h, m);
  return {
    days: makeDays(dayIndices),
    startTime: fmtMin(start),
    endTime: fmtMin(start + duration),
  };
}

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function levelFromNumber(num) {
  const first = String(num)[0];
  if (first === "1") return "1000-Level";
  if (first === "2") return "2000-Level";
  if (first === "3") return "3000-Level";
  return "4000-Level";
}

function makeGradeDistribution(avgGpa, seedKey) {
  const h = hash(seedKey);
  const total = 180 + (h % 260);
  // Shift weights smoothly based on target GPA (roughly 3.0 to 3.85)
  const highFactor = Math.max(0.25, Math.min(0.95, (avgGpa - 2.6) / 1.3));
  const weights = {
    "A+": 0.08 * highFactor,
    A: 0.34 * highFactor,
    "A-": 0.22 * (0.6 + 0.4 * highFactor),
    "B+": 0.16 * (1.2 - 0.5 * highFactor),
    B: 0.12 * (1.3 - 0.6 * highFactor),
    "B-": 0.06 * (1.3 - 0.7 * highFactor),
    "C+": 0.035 * (1.4 - 0.8 * highFactor),
    C: 0.025 * (1.4 - 0.8 * highFactor),
    "C-": 0.012,
    "D+": 0.006,
    D: 0.006,
    "D-": 0.003,
    F: 0.012,
  };
  const sumW = Object.values(weights).reduce((a, b) => a + b, 0);
  const gpaMap = {
    "A+": 4.0,
    A: 4.0,
    "A-": 3.7,
    "B+": 3.3,
    B: 3.0,
    "B-": 2.7,
    "C+": 2.3,
    C: 2.0,
    "C-": 1.7,
    "D+": 1.3,
    D: 1.0,
    "D-": 0.7,
    F: 0.0,
  };
  const distribution = Object.entries(weights).map(([letter, w]) => ({
    letter,
    count: Math.max(letter === "D-" ? 0 : 1, Math.round((w / sumW) * total)),
  }));
  let pts = 0;
  let cnt = 0;
  for (const b of distribution) {
    pts += (gpaMap[b.letter] ?? 0) * b.count;
    cnt += b.count;
  }
  const pCount = 8 + (h % 18);
  const npCount = h % 3;
  distribution.push({ letter: "P", count: pCount }, { letter: "NP", count: npCount });
  return {
    average: Number((pts / Math.max(1, cnt)).toFixed(3)),
    pnpPercentage: Number((cnt / (cnt + pCount + npCount)).toFixed(3)),
    distribution,
  };
}

function makeEnrollmentHistory(enrolled, maxEnroll, waitlisted, seedKey) {
  const h = hash(seedKey);
  const milestones = [1, 8, 16, 20, 24, 30, 36, 44, 52, 60];
  const baseCurve = [0, 0.04, 0.22, 0.45, 0.62, 0.76, 0.88, 0.94, 0.98, 1.0];
  const isFull = enrolled >= maxEnroll;
  const startDate = Date.UTC(2026, 9, 25, 1, 0, 0);
  return milestones.map((day, idx) => {
    const jitter = idx === 0 || idx === milestones.length - 1 ? 0 : ((h >> idx) % 5) * 0.015;
    const ratio = Math.min(1, Math.max(0, baseCurve[idx] + (isFull && idx >= 5 ? 0.14 : jitter)));
    const enr = idx === milestones.length - 1 ? enrolled : Math.min(maxEnroll, Math.round(enrolled * ratio));
    const wl =
      idx === milestones.length - 1
        ? waitlisted
        : isFull && idx >= 6
          ? Math.round(waitlisted * ((idx - 5) / 4))
          : 0;
    const pct = maxEnroll > 0 ? Number(((enr / maxEnroll) * 100).toFixed(1)) : 0;
    const ts = new Date(startDate + day * 86400 * 1000).toISOString();
    return {
      ts,
      day,
      enrolled: enr,
      maxEnroll,
      waitlisted: wl,
      pct,
      capacityDelta: idx === 7 && maxEnroll >= 80 ? 5 : 0,
    };
  });
}

function makeTutorials(subject, courseNumber, sectionLetter, seedKey) {
  const h = hash(`${seedKey}-${sectionLetter}`);
  const dayA = h % 5;
  const dayB = (dayA + 2) % 5;
  const startHourA = 18 + (h % 2);
  const startHourB = 19;

  // Lab sciences & hardware engineering get LAB + TUT sessions
  if (["PHY", "CHM", "BIO", "BME", "MED", "PHM"].includes(subject)) {
    const labRooms = ["RB 201", "RB 304", "MED 202", "RA 108", "RB 105"];
    const rA = labRooms[h % labRooms.length];
    const rB = labRooms[(h + 2) % labRooms.length];
    return [
      {
        number: "L01",
        sectionId: `${subject}-${courseNumber}-${sectionLetter}-L01`,
        component: "LAB",
        online: false,
        enrolled: 18 + (h % 8),
        maxEnroll: 28,
        waitlisted: 0,
        meetings: [
          {
            days: makeDays([dayA]),
            startTime: fmtMin(T(14, 0)),
            endTime: fmtMin(T(15, 50)),
            location: rA,
            instructors: ["Lab Instructor"],
          },
        ],
      },
      {
        number: "L02",
        sectionId: `${subject}-${courseNumber}-${sectionLetter}-L02`,
        component: "LAB",
        online: false,
        enrolled: 15 + ((h >> 2) % 10),
        maxEnroll: 28,
        waitlisted: 0,
        meetings: [
          {
            days: makeDays([dayB]),
            startTime: fmtMin(T(16, 0)),
            endTime: fmtMin(T(17, 50)),
            location: rB,
            instructors: ["Lab Instructor"],
          },
        ],
      },
    ];
  }

  // GE Foundation & HSS reading-intensive courses get Discussion/Seminar sections
  if (["GFH", "GFN", "TRA", "PSY", "GLB", "URB"].includes(subject)) {
    const disRooms = ["ZX 204", "TXA 302", "TXB 205", "TC 206", "LIB 301"];
    const rA = disRooms[h % disRooms.length];
    const rB = disRooms[(h + 1) % disRooms.length];
    return [
      {
        number: "D01",
        sectionId: `${subject}-${courseNumber}-${sectionLetter}-D01`,
        component: "DIS",
        online: false,
        enrolled: 16 + (h % 7),
        maxEnroll: 24,
        waitlisted: 0,
        meetings: [
          {
            days: makeDays([dayA]),
            startTime: fmtMin(T(startHourA, 0)),
            endTime: fmtMin(T(startHourA, 50)),
            location: rA,
            instructors: ["Seminar TA"],
          },
        ],
      },
      {
        number: "D02",
        sectionId: `${subject}-${courseNumber}-${sectionLetter}-D02`,
        component: "DIS",
        online: false,
        enrolled: 14 + ((h >> 1) % 8),
        maxEnroll: 24,
        waitlisted: 0,
        meetings: [
          {
            days: makeDays([dayB]),
            startTime: fmtMin(T(startHourB, 0)),
            endTime: fmtMin(T(startHourB, 50)),
            location: rB,
            instructors: ["Seminar TA"],
          },
        ],
      },
    ];
  }

  // Technical, Math, Stats, Engineering, and Quantitative Business courses get 50-minute CUHK-SZ tutorials
  if (!["CSC", "DDA", "MAT", "STA", "EIE", "ERG", "FIN", "ECO", "ACT", "BIM"].includes(subject)) {
    return [];
  }
  const rooms = ["TD 204", "TB 201", "TC 305", "ZX 208", "RA 104", "TXA 201", "TXB 304"];
  const rA = rooms[h % rooms.length];
  const rB = rooms[(h + 2) % rooms.length];
  return [
    {
      number: "T01",
      sectionId: `${subject}-${courseNumber}-${sectionLetter}-T01`,
      component: "TUT",
      online: false,
      enrolled: 22 + (h % 8),
      maxEnroll: 30,
      waitlisted: 0,
      meetings: [
        {
          days: makeDays([dayA]),
          startTime: fmtMin(T(startHourA, 0)),
          endTime: fmtMin(T(startHourA, 50)),
          location: rA,
          instructors: ["Course TA"],
        },
      ],
    },
    {
      number: "T02",
      sectionId: `${subject}-${courseNumber}-${sectionLetter}-T02`,
      component: "TUT",
      online: false,
      enrolled: 18 + ((h >> 2) % 10),
      maxEnroll: 30,
      waitlisted: 0,
      meetings: [
        {
          days: makeDays([dayB]),
          startTime: fmtMin(T(startHourB, 0)),
          endTime: fmtMin(T(startHourB, 50)),
          location: rB,
          instructors: ["Course TA"],
        },
      ],
    },
  ];
}

function makeReservedSeats(def, enrolledCount, maxEnroll) {
  const isCoreOrGE =
    def.requirements.includes("University Core") ||
    ["GEA", "GEB", "GEC", "GED", "GFH", "GFN", "CEC", "PED", "ITE", "ENG", "CHN"].includes(def.subject);
  const isSchoolPkg = def.requirements.includes("School Package");
  const primaryCap = Math.round(maxEnroll * (isCoreOrGE ? 0.5 : 0.45));
  const secondaryCap = Math.round(maxEnroll * 0.25);

  if (isCoreOrGE) {
    return [
      {
        group: "All Undergraduates (College Quota)",
        enrolled: Math.min(enrolledCount, primaryCap),
        maxEnroll: primaryCap,
      },
      {
        group: "Senior Graduation Priority",
        enrolled: Math.min(Math.max(0, enrolledCount - primaryCap), secondaryCap),
        maxEnroll: secondaryCap,
      },
    ];
  }
  if (isSchoolPkg) {
    const school =
      ["FIN", "ECO", "ACT", "MGT", "MKT"].includes(def.subject)
        ? "SME"
        : ["BIO", "BIM", "BME", "MED", "PHM"].includes(def.subject)
          ? "MED"
          : ["PHY", "CHM", "EIE", "ERG"].includes(def.subject)
            ? "SSE"
            : "SDS & SSE";
    return [
      {
        group: `${school} Year 1–2 School Package`,
        enrolled: Math.min(enrolledCount, primaryCap),
        maxEnroll: primaryCap,
      },
      {
        group: "Cross-School Open Quota",
        enrolled: Math.min(Math.max(0, enrolledCount - primaryCap), secondaryCap),
        maxEnroll: secondaryCap,
      },
    ];
  }
  return [
    {
      group: `${def.subject} Major & School Priority`,
      enrolled: Math.min(enrolledCount, primaryCap),
      maxEnroll: primaryCap,
    },
    {
      group: "Minor & Free Elective Quota",
      enrolled: Math.min(Math.max(0, enrolledCount - primaryCap), secondaryCap),
      maxEnroll: secondaryCap,
    },
  ];
}

function getFinalExamCode(def) {
  if (["PED", "CEC", "ITE"].includes(def.subject)) return "N";
  if (
    ["MUS", "TRA"].includes(def.subject) ||
    ["4130", "4001", "2105", "3200"].includes(def.courseNumber)
  ) {
    return "A";
  }
  if (
    ["1001", "1002", "2040", "2001", "2011", "2021"].includes(def.courseNumber) &&
    ["MAT", "STA", "PHY", "CSC", "ECO"].includes(def.subject)
  ) {
    return "C";
  }
  return "Y";
}

function getGradingBasis(def) {
  if (["PED", "ITE"].includes(def.subject)) return "PNP";
  return "GRD";
}

/**
 * Canonical course definitions:
 * 1) 9 Plannable courses from CSC4130-Team4-Final/app/src/data/catalog.ts (exact times, seats, waitlists)
 * 2) 5 Base starting-week classes from catalog.ts (exact times, CSC3170 locked in default plan)
 * 3) 16 Supplementary CUHK-SZ courses across SDS/SSE/SME/HSS/GE for rich Catalog, GradTrak, Grades & Enrollment
 */
const CANONICAL_COURSES = [
  // === 1. HERO PLANNABLE COURSE (Tasks 1-3): CSC 3150 (5 exact sections A-E) ===
  {
    subject: "CSC",
    courseNumber: "3150",
    title: "Operating Systems",
    units: 3,
    requirements: ["Systems Elective", "Major Required"],
    avgGpa: 3.42,
    ratingsCount: 84,
    prerequisites: "CSC 3050 Computer Architecture and CSC 3100 Data Structures",
    description:
      "Core concepts of modern operating systems: process and thread scheduling, concurrency and synchronization, virtual memory management, file systems, I/O subsystems, and kernel security.",
    instructors: ["Prof. Wei-Chung Hsu", "Prof. Yeh-Ching Chung", "Prof. Pinjia He"],
    classNotes: [
      "Required systems foundation for CSE majors. Weekly C/Linux programming labs.",
      "SIS seat releases for full sections are offered first to the waitlist in queue order.",
    ],
    sections: [
      { number: "A", openSeats: 6, maxEnroll: 60, waitlisted: 0, meeting: slot([1, 3], 13, 30), location: "TD 103", instructor: "Prof. Wei-Chung Hsu" },
      { number: "B", openSeats: 3, maxEnroll: 60, waitlisted: 0, meeting: slot([2, 4], 10, 30), location: "TD 202", instructor: "Prof. Yeh-Ching Chung" },
      { number: "C", openSeats: 4, maxEnroll: 60, waitlisted: 0, meeting: slot([0, 2], 10, 30), location: "TB 104", instructor: "Prof. Pinjia He" },
      { number: "D", openSeats: 2, maxEnroll: 60, waitlisted: 0, meeting: slot([1, 4], 9, 0), location: "TC 201", instructor: "Prof. Wei-Chung Hsu" },
      { number: "E", openSeats: 0, maxEnroll: 60, waitlisted: 7, meeting: slot([0, 4], 15, 30), location: "TB 203", instructor: "Prof. Yeh-Ching Chung" },
    ],
  },

  // === 2. BASE STARTING-WEEK COURSES (Exact from catalog.ts) ===
  {
    subject: "CSC",
    courseNumber: "3170",
    title: "Database System",
    units: 3,
    requirements: ["Major Required", "Systems Elective"],
    avgGpa: 3.48,
    ratingsCount: 92,
    prerequisites: "CSC 3100 Data Structures",
    description:
      "Relational data model, SQL query formulation and optimization, entity-relationship modeling, normalization, B+ tree indexing, transaction concurrency control, and crash recovery.",
    instructors: ["Prof. Xiaokui Xiao", "Prof. Fangxin Wang"],
    classNotes: [
      "Compulsory core class in the sample Fall 2026 plan (locked by default in PlanPlayground).",
    ],
    sections: [
      { number: "A", openSeats: 5, maxEnroll: 80, waitlisted: 0, meeting: slot([0, 3], 10, 30), location: "TB 105", instructor: "Prof. Xiaokui Xiao" },
    ],
  },
  {
    subject: "CSC",
    courseNumber: "4130",
    title: "Human-Machine Interaction",
    units: 3,
    requirements: ["Major Elective"],
    avgGpa: 3.74,
    ratingsCount: 68,
    prerequisites: "CSC 1002 Computational Laboratory",
    description:
      "Human-centered design process for interactive systems: needfinding interviews, ideation, low- to high-fidelity prototyping, Nielsen's heuristics, usability testing, and accessibility.",
    instructors: ["Prof. Mingming Fan", "Prof. Yuhang Zhao"],
    classNotes: [
      "Team-based design thinking studio course culminating in a functional application and ACM report.",
    ],
    sections: [
      { number: "A", openSeats: 8, maxEnroll: 70, waitlisted: 0, meeting: slot([0, 2], 8, 30), location: "TD 103", instructor: "Prof. Mingming Fan" },
    ],
  },
  {
    subject: "ENG",
    courseNumber: "2001",
    title: "Academic English",
    units: 3,
    requirements: ["University Core"],
    avgGpa: 3.55,
    ratingsCount: 112,
    prerequisites: "ENG 1001 English I",
    description:
      "Academic writing, critical reading, research synthesis, and formal oral presentations tailored for undergraduate disciplinary communication at CUHK-SZ.",
    instructors: ["Dr. Claire Bennett", "Dr. Daniel Harper"],
    classNotes: ["Mandatory University Core English progression."],
    sections: [
      { number: "A", openSeats: 4, maxEnroll: 25, waitlisted: 0, meeting: slot([1], 15, 30), location: "TC 202", instructor: "Dr. Claire Bennett" },
    ],
  },
  {
    subject: "CEC",
    courseNumber: "3000",
    title: "General Education Seminar",
    units: 2,
    requirements: ["University Core"],
    avgGpa: 3.78,
    ratingsCount: 54,
    prerequisites: null,
    description:
      "Interdisciplinary collegiate seminar exploring ethics, civic responsibility, scientific literacy, and contemporary global challenges through small-group discussions.",
    instructors: ["Dr. Lin Mei", "Prof. Guohua Zhang"],
    classNotes: ["Residential college seminar component."],
    sections: [
      { number: "A", openSeats: 6, maxEnroll: 40, waitlisted: 0, meeting: slot([2], 15, 30), location: "ZX 101", instructor: "Dr. Lin Mei" },
    ],
  },
  {
    subject: "GEA",
    courseNumber: "2000",
    title: "Modern Chinese History",
    units: 3,
    requirements: ["GEA: Chinese Culture", "University Core"],
    avgGpa: 3.68,
    ratingsCount: 95,
    prerequisites: null,
    description:
      "Historical survey of China's social, intellectual, and institutional transformations from the late nineteenth century to the modern era.",
    instructors: ["Prof. Hao Chen", "Dr. Yifan Wu"],
    classNotes: ["Satisfies CUHK-SZ GEA Chinese Culture requirement."],
    sections: [
      { number: "A", openSeats: 9, maxEnroll: 90, waitlisted: 0, meeting: slot([4], 13, 30), location: "TA 201", instructor: "Prof. Hao Chen" },
    ],
  },

  // === 3. REMAINING 8 PLANNABLE MULTI-SECTION COURSES (Exact from catalog.ts) ===
  {
    subject: "CSC",
    courseNumber: "3100",
    title: "Data Structures",
    units: 3,
    requirements: ["Major Required"],
    avgGpa: 3.36,
    ratingsCount: 134,
    prerequisites: "CSC 1001 Introduction to Computer Science",
    description:
      "Abstract data types and algorithmic foundations: lists, stacks, queues, balanced search trees, priority queues, hash tables, graphs, and amortized complexity analysis.",
    instructors: ["Prof. Shenghao Yang", "Prof. Jian Li", "Prof. Zizhuo Wang"],
    classNotes: ["Core prerequisite for upper-division CSC courses."],
    sections: [
      { number: "A", openSeats: 12, maxEnroll: 90, waitlisted: 0, meeting: slot([0, 2], 13, 30), location: "TD 101", instructor: "Prof. Shenghao Yang" },
      { number: "B", openSeats: 5, maxEnroll: 90, waitlisted: 0, meeting: slot([1, 3], 10, 30), location: "TB 102", instructor: "Prof. Jian Li" },
      { number: "C", openSeats: 8, maxEnroll: 90, waitlisted: 0, meeting: slot([1, 3], 15, 30), location: "TD 201", instructor: "Prof. Shenghao Yang" },
    ],
  },
  {
    subject: "CSC",
    courseNumber: "3050",
    title: "Computer Architecture",
    units: 3,
    requirements: ["Major Required", "Systems Elective"],
    avgGpa: 3.31,
    ratingsCount: 77,
    prerequisites: "CSC 1002 Computational Laboratory",
    description:
      "Instruction set architecture (RISC-V), datapath and pipelining, hazard resolution, cache and memory hierarchies, virtual memory, and multicore parallelism.",
    instructors: ["Prof. Wei-Chung Hsu", "Prof. Tsung-Yi Ho"],
    classNotes: ["Includes Verilog/RISC-V simulation assignments."],
    sections: [
      { number: "A", openSeats: 2, maxEnroll: 65, waitlisted: 0, meeting: slot([0, 3], 13, 30), location: "TB 103", instructor: "Prof. Wei-Chung Hsu" },
      { number: "B", openSeats: 10, maxEnroll: 65, waitlisted: 0, meeting: slot([2, 4], 15, 30), location: "TC 101", instructor: "Prof. Tsung-Yi Ho" },
    ],
  },
  {
    subject: "CSC",
    courseNumber: "4001",
    title: "Software Engineering",
    units: 3,
    requirements: ["Major Elective"],
    avgGpa: 3.62,
    ratingsCount: 61,
    prerequisites: "CSC 3100 Data Structures",
    description:
      "Agile development lifecycle, requirements engineering, software architecture and design patterns, automated testing, CI/CD workflows, and large-scale team project delivery.",
    instructors: ["Prof. Pinjia He", "Prof. Junfeng Yang"],
    classNotes: ["Section B is currently full; dropped seats are allocated via SIS waitlist."],
    sections: [
      { number: "A", openSeats: 15, maxEnroll: 75, waitlisted: 0, meeting: slot([1, 3], 8, 30), location: "TD 105", instructor: "Prof. Pinjia He" },
      { number: "B", openSeats: 0, maxEnroll: 75, waitlisted: 4, meeting: slot([0, 2], 10, 30), location: "TB 202", instructor: "Prof. Junfeng Yang" },
      { number: "C", openSeats: 6, maxEnroll: 75, waitlisted: 0, meeting: slot([2, 4], 13, 30), location: "TC 204", instructor: "Prof. Pinjia He" },
    ],
  },
  {
    subject: "CSC",
    courseNumber: "3180",
    title: "Fundamentals of Artificial Intelligence",
    units: 3,
    requirements: ["Major Elective"],
    avgGpa: 3.51,
    ratingsCount: 89,
    prerequisites: "CSC 3100 Data Structures and STA 2001 Probability and Statistics I",
    description:
      "Search algorithms, constraint satisfaction, probabilistic reasoning, Markov decision processes, reinforcement learning, and neural network foundations.",
    instructors: ["Prof. Haizhou Li", "Prof. Benyou Wang"],
    classNotes: ["Python programming proficiency expected."],
    sections: [
      { number: "A", openSeats: 4, maxEnroll: 80, waitlisted: 0, meeting: slot([0, 2], 15, 30), location: "TD 102", instructor: "Prof. Haizhou Li" },
      { number: "B", openSeats: 9, maxEnroll: 80, waitlisted: 0, meeting: slot([1, 4], 10, 30), location: "RA 201", instructor: "Prof. Benyou Wang" },
    ],
  },
  {
    subject: "CSC",
    courseNumber: "4120",
    title: "Design and Analysis of Algorithms",
    units: 3,
    requirements: ["Major Elective", "Major Required"],
    avgGpa: 3.28,
    ratingsCount: 73,
    prerequisites: "CSC 3100 Data Structures and MAT 2040 Linear Algebra",
    description:
      "Divide-and-conquer, dynamic programming, greedy algorithms, network flows, randomized algorithms, NP-completeness, and approximation techniques.",
    instructors: ["Prof. Caihua Chen", "Prof. Chenye Wu"],
    classNotes: ["Proof-heavy algorithms course; weekly problem sets."],
    sections: [
      { number: "A", openSeats: 3, maxEnroll: 70, waitlisted: 0, meeting: slot([1, 3], 13, 30), location: "TB 101", instructor: "Prof. Caihua Chen" },
      { number: "B", openSeats: 11, maxEnroll: 70, waitlisted: 0, meeting: slot([0, 3], 15, 30), location: "TC 103", instructor: "Prof. Chenye Wu" },
    ],
  },
  {
    subject: "MAT",
    courseNumber: "2040",
    title: "Linear Algebra",
    units: 3,
    requirements: ["School Package"],
    avgGpa: 3.24,
    ratingsCount: 162,
    prerequisites: "MAT 1001 Calculus I",
    description:
      "Systems of linear equations, vector spaces, linear transformations, eigenvalues and eigenvectors, orthogonality, inner product spaces, and singular value decomposition.",
    instructors: ["Prof. Dongdong Ge", "Prof. Ruoyu Sun"],
    classNotes: ["Standard School Package mathematics requirement for SDS and SSE."],
    sections: [
      { number: "A", openSeats: 20, maxEnroll: 120, waitlisted: 0, meeting: slot([0, 2], 13, 30), location: "TA 101", instructor: "Prof. Dongdong Ge" },
      { number: "B", openSeats: 7, maxEnroll: 120, waitlisted: 0, meeting: slot([1, 3], 10, 30), location: "TA 102", instructor: "Prof. Ruoyu Sun" },
    ],
  },
  {
    subject: "STA",
    courseNumber: "2001",
    title: "Probability and Statistics I",
    units: 3,
    requirements: ["School Package"],
    avgGpa: 3.29,
    ratingsCount: 148,
    prerequisites: "MAT 1001 Calculus I",
    description:
      "Probability axioms, conditional probability, discrete and continuous random variables, expectation, joint distributions, limit theorems, and statistical estimation.",
    instructors: ["Prof. Qiang Yao", "Prof. Jianfeng Yao", "Prof. Junhui Wang"],
    classNotes: ["Required School Package statistics foundation."],
    sections: [
      { number: "A", openSeats: 6, maxEnroll: 100, waitlisted: 0, meeting: slot([2, 4], 8, 30), location: "TA 103", instructor: "Prof. Qiang Yao" },
      { number: "B", openSeats: 14, maxEnroll: 100, waitlisted: 0, meeting: slot([1, 3], 15, 30), location: "TB 106", instructor: "Prof. Jianfeng Yao" },
      { number: "C", openSeats: 1, maxEnroll: 100, waitlisted: 0, meeting: slot([0, 3], 13, 30), location: "TC 105", instructor: "Prof. Junhui Wang" },
    ],
  },
  {
    subject: "DDA",
    courseNumber: "3020",
    title: "Machine Learning",
    units: 3,
    requirements: ["Free Elective", "Major Elective"],
    avgGpa: 3.54,
    ratingsCount: 118,
    prerequisites: "MAT 2040 Linear Algebra and STA 2001 Probability and Statistics I",
    description:
      "Supervised and unsupervised learning: linear models, kernel methods, decision trees, ensemble learning, clustering, dimensionality reduction, and generalization bounds.",
    instructors: ["Prof. Baoyuan Wu", "Prof. Tongxin Li"],
    classNotes: ["High-demand SDS elective; Section A has an active waitlist in SIS."],
    sections: [
      { number: "A", openSeats: 0, maxEnroll: 85, waitlisted: 11, meeting: slot([1, 3], 8, 30), location: "TD 104", instructor: "Prof. Baoyuan Wu" },
      { number: "B", openSeats: 8, maxEnroll: 85, waitlisted: 0, meeting: slot([2, 4], 10, 30), location: "RA 202", instructor: "Prof. Tongxin Li" },
    ],
  },

  // === 4. SUPPLEMENTARY CUHK-SZ COURSES (Simulated for Catalog, GradTrak, Grades & Enrollment breadth) ===
  {
    subject: "CSC",
    courseNumber: "1001",
    title: "Introduction to Computer Science: Programming Methodology",
    units: 3,
    requirements: ["School Package"],
    avgGpa: 3.45,
    ratingsCount: 210,
    prerequisites: null,
    description:
      "Foundational programming in Python covering problem decomposition, control structures, recursion, object-oriented design, and introductory algorithmic thinking.",
    instructors: ["Prof. Kinley Lam", "Prof. Jane You"],
    classNotes: ["Introductory SDS/SSE programming course."],
    sections: [
      { number: "A", openSeats: 18, maxEnroll: 140, waitlisted: 0, meeting: slot([0, 2], 10, 30), location: "TA 104", instructor: "Prof. Kinley Lam" },
      { number: "B", openSeats: 11, maxEnroll: 140, waitlisted: 0, meeting: slot([1, 3], 13, 30), location: "TA 105", instructor: "Prof. Jane You" },
    ],
  },
  {
    subject: "CSC",
    courseNumber: "1002",
    title: "Computational Laboratory",
    units: 1,
    requirements: ["School Package"],
    avgGpa: 3.72,
    ratingsCount: 156,
    prerequisites: "CSC 1001",
    description: "Hands-on weekly programming laboratory reinforcing software tooling, debugging, version control, and data manipulation in Python.",
    instructors: ["Prof. Kinley Lam"],
    classNotes: ["1-unit lab paired with CSC 1001."],
    sections: [
      { number: "A", openSeats: 14, maxEnroll: 80, waitlisted: 0, meeting: slot([4], 10, 30), location: "TD 301", instructor: "Prof. Kinley Lam" },
    ],
  },
  {
    subject: "CSC",
    courseNumber: "3001",
    title: "Discrete Mathematics",
    units: 3,
    requirements: ["Major Required"],
    avgGpa: 3.33,
    ratingsCount: 109,
    prerequisites: "MAT 1001 Calculus I",
    description: "Propositional and predicate logic, proof techniques, sets, relations, combinatorics, recurrence relations, and elementary number theory.",
    instructors: ["Prof. Andrej Bogdanov", "Prof. Shenghao Yang"],
    classNotes: ["Required mathematical foundation for Computer Science."],
    sections: [
      { number: "A", openSeats: 9, maxEnroll: 95, waitlisted: 0, meeting: slot([1, 3], 10, 30), location: "TB 201", instructor: "Prof. Andrej Bogdanov" },
    ],
  },
  {
    subject: "CSC",
    courseNumber: "3002",
    title: "C/C++ Programming",
    units: 3,
    requirements: ["Major Required"],
    avgGpa: 3.41,
    ratingsCount: 98,
    prerequisites: "CSC 1001",
    description: "Memory management, pointers, templates, STL containers, RAII, and systems-level software engineering in modern C++.",
    instructors: ["Prof. Wei-Chung Hsu"],
    classNotes: ["Recommended prior to CSC 3150 Operating Systems."],
    sections: [
      { number: "A", openSeats: 7, maxEnroll: 85, waitlisted: 0, meeting: slot([0, 2], 15, 30), location: "TD 205", instructor: "Prof. Wei-Chung Hsu" },
    ],
  },
  {
    subject: "MAT",
    courseNumber: "1001",
    title: "Calculus I",
    units: 3,
    requirements: ["School Package"],
    avgGpa: 3.18,
    ratingsCount: 195,
    prerequisites: null,
    description: "Limits, continuity, differentiation, applications of derivatives, definite and indefinite integrals, and sequences and series.",
    instructors: ["Prof. Shingyu Leung", "Prof. Xiaoping Wang"],
    classNotes: ["First-year School Package mathematics."],
    sections: [
      { number: "A", openSeats: 22, maxEnroll: 150, waitlisted: 0, meeting: slot([0, 2], 8, 30), location: "DY 102", instructor: "Prof. Shingyu Leung" },
    ],
  },
  {
    subject: "MAT",
    courseNumber: "1002",
    title: "Calculus II",
    units: 3,
    requirements: ["School Package"],
    avgGpa: 3.21,
    ratingsCount: 174,
    prerequisites: "MAT 1001 Calculus I",
    description: "Multivariable calculus: partial derivatives, gradients, multiple integrals, line and surface integrals, Green's, Stokes', and Divergence theorems.",
    instructors: ["Prof. Xiaoping Wang", "Prof. Dongdong Ge"],
    classNotes: ["Continuation of MAT 1001."],
    sections: [
      { number: "A", openSeats: 16, maxEnroll: 140, waitlisted: 0, meeting: slot([1, 3], 13, 30), location: "DY 103", instructor: "Prof. Xiaoping Wang" },
    ],
  },
  {
    subject: "DDA",
    courseNumber: "2001",
    title: "Introduction to Data Science",
    units: 3,
    requirements: ["Major Required", "Free Elective"],
    avgGpa: 3.59,
    ratingsCount: 121,
    prerequisites: "CSC 1001",
    description: "End-to-end data science workflow: exploratory data analysis, visualization, statistical inference, regression, classification, and ethical data stewardship.",
    instructors: ["Prof. Tongxin Li", "Prof. Zizhuo Wang"],
    classNotes: ["Open to SDS and cross-school students."],
    sections: [
      { number: "A", openSeats: 13, maxEnroll: 100, waitlisted: 0, meeting: slot([2, 4], 13, 30), location: "RA 101", instructor: "Prof. Tongxin Li" },
    ],
  },
  {
    subject: "EIE",
    courseNumber: "2050",
    title: "Digital Logic and Systems",
    units: 3,
    requirements: ["Major Elective"],
    avgGpa: 3.39,
    ratingsCount: 64,
    prerequisites: null,
    description: "Boolean algebra, combinational and sequential logic design, finite state machines, FPGA prototyping, and hardware description languages.",
    instructors: ["Prof. Tsung-Yi Ho"],
    classNotes: ["Includes hardware lab sessions in RA building."],
    sections: [
      { number: "A", openSeats: 10, maxEnroll: 70, waitlisted: 0, meeting: slot([1, 3], 15, 30), location: "RA 204", instructor: "Prof. Tsung-Yi Ho" },
    ],
  },
  {
    subject: "FIN",
    courseNumber: "2010",
    title: "Financial Management",
    units: 3,
    requirements: ["Free Elective"],
    avgGpa: 3.47,
    ratingsCount: 103,
    prerequisites: "ECO 2011 or STA 2001",
    description: "Time value of money, bond and equity valuation, capital budgeting, portfolio theory, CAPM, and corporate capital structure decisions.",
    instructors: ["Prof. Bohui Zhang", "Prof. Ming Liu"],
    classNotes: ["Popular SME elective open to SDS students."],
    sections: [
      { number: "A", openSeats: 5, maxEnroll: 90, waitlisted: 0, meeting: slot([0, 2], 13, 30), location: "TC 102", instructor: "Prof. Bohui Zhang" },
    ],
  },
  {
    subject: "ECO",
    courseNumber: "2011",
    title: "Basic Microeconomics",
    units: 3,
    requirements: ["Free Elective", "GEC: Society & Culture"],
    avgGpa: 3.52,
    ratingsCount: 129,
    prerequisites: null,
    description: "Supply and demand, consumer choice, production and cost theory, market structures, game theory basics, and market failures.",
    instructors: ["Prof. Wenlan Qian", "Prof. Ning Zhang"],
    classNotes: ["Foundation course for SME and Economics minor."],
    sections: [
      { number: "A", openSeats: 17, maxEnroll: 110, waitlisted: 0, meeting: slot([1, 3], 10, 30), location: "TC 104", instructor: "Prof. Wenlan Qian" },
    ],
  },
  {
    subject: "ACT",
    courseNumber: "2111",
    title: "Introductory Financial Accounting",
    units: 3,
    requirements: ["Free Elective"],
    avgGpa: 3.44,
    ratingsCount: 82,
    prerequisites: null,
    description: "Accounting cycle, preparation and interpretation of income statements, balance sheets, cash flows, and IFRS/GAAP principles.",
    instructors: ["Prof. Tianyu Zhang"],
    classNotes: ["Open elective from SME."],
    sections: [
      { number: "A", openSeats: 12, maxEnroll: 85, waitlisted: 0, meeting: slot([2, 4], 15, 30), location: "TC 205", instructor: "Prof. Tianyu Zhang" },
    ],
  },
  {
    subject: "ENG",
    courseNumber: "1001",
    title: "English I: Foundation Academic Communication",
    units: 3,
    requirements: ["University Core"],
    avgGpa: 3.58,
    ratingsCount: 140,
    prerequisites: null,
    description: "First-year university English emphasizing essay structure, source integration, critical inquiry, and seminar participation.",
    instructors: ["Dr. Claire Bennett", "Dr. Daniel Harper"],
    classNotes: ["First-year University Core."],
    sections: [
      { number: "A", openSeats: 8, maxEnroll: 28, waitlisted: 0, meeting: slot([0, 2], 13, 30), location: "TC 301", instructor: "Dr. Daniel Harper" },
    ],
  },
  {
    subject: "CHN",
    courseNumber: "1001",
    title: "University Chinese",
    units: 3,
    requirements: ["University Core"],
    avgGpa: 3.69,
    ratingsCount: 115,
    prerequisites: null,
    description: "Close reading of classical and modern Chinese texts paired with expository and persuasive academic writing.",
    instructors: ["Prof. Jing Wang"],
    classNotes: ["Mandatory University Core language requirement."],
    sections: [
      { number: "A", openSeats: 10, maxEnroll: 45, waitlisted: 0, meeting: slot([1, 3], 15, 30), location: "ZX 202", instructor: "Prof. Jing Wang" },
    ],
  },
  {
    subject: "GEB",
    courseNumber: "2301",
    title: "Frontiers of Artificial Intelligence and Society",
    units: 3,
    requirements: ["GEB: Nature, Science & Tech", "University Core"],
    avgGpa: 3.76,
    ratingsCount: 91,
    prerequisites: null,
    description: "Non-technical exploration of modern AI breakthroughs, algorithmic fairness, scientific discovery, and human-AI collaboration.",
    instructors: ["Prof. Benyou Wang"],
    classNotes: ["Satisfies CUHK-SZ GEB requirement."],
    sections: [
      { number: "A", openSeats: 4, maxEnroll: 100, waitlisted: 0, meeting: slot([4], 15, 30), location: "LIB 204", instructor: "Prof. Benyou Wang" },
    ],
  },
  {
    subject: "GEC",
    courseNumber: "3102",
    title: "Urban Innovation and the Greater Bay Area",
    units: 3,
    requirements: ["GEC: Society & Culture", "University Core"],
    avgGpa: 3.71,
    ratingsCount: 74,
    prerequisites: null,
    description: "Comparative urban studies examining Shenzhen, Hong Kong, and regional innovation ecosystems, sustainability, and civic governance.",
    instructors: ["Prof. Ning Zhang"],
    classNotes: ["Satisfies CUHK-SZ GEC requirement."],
    sections: [
      { number: "A", openSeats: 15, maxEnroll: 90, waitlisted: 0, meeting: slot([3], 15, 30), location: "ZX 105", instructor: "Prof. Ning Zhang" },
    ],
  },
  {
    subject: "GED",
    courseNumber: "2105",
    title: "Design Thinking and Creative Problem Solving",
    units: 3,
    requirements: ["GED: Self & Humanity", "University Core"],
    avgGpa: 3.81,
    ratingsCount: 88,
    prerequisites: null,
    description: "Studio-based introduction to empathy, framing wicked problems, iterative prototyping, and reflective communication.",
    instructors: ["Prof. Mingming Fan"],
    classNotes: ["Satisfies CUHK-SZ GED requirement."],
    sections: [
      { number: "A", openSeats: 3, maxEnroll: 60, waitlisted: 0, meeting: slot([2], 13, 30), location: "TD 206", instructor: "Prof. Mingming Fan" },
    ],
  },
  {
    subject: "PED",
    courseNumber: "1001",
    title: "Physical Education: Badminton & Fitness",
    units: 1,
    requirements: ["University Core"],
    avgGpa: 3.85,
    ratingsCount: 62,
    prerequisites: null,
    description: "Physical conditioning, badminton fundamentals, and lifelong wellness habits at CUHK-SZ Sports Complex.",
    instructors: ["Coach Li Wei"],
    classNotes: ["1-unit University Core PE requirement."],
    sections: [
      { number: "A", openSeats: 9, maxEnroll: 35, waitlisted: 0, meeting: slot([4], 8, 30), location: "SC 101", instructor: "Coach Li Wei" },
    ],
  },

  // === 5. EXPANDED CUHK-SZ UNDERGRADUATE CATALOG (SDS / SSE / SME / HSS / MED / MUS / GE) ===

  // --- SDS: Computer Science & Engineering (CSC) ---
  {
    subject: "CSC",
    courseNumber: "3160",
    title: "Fundamentals of Speech and Language Processing",
    units: 3,
    requirements: ["Major Elective"],
    avgGpa: 3.56,
    ratingsCount: 72,
    prerequisites: "CSC 3100 Data Structures and STA 2001 Probability and Statistics I",
    description:
      "Acoustic phonetics, automatic speech recognition, n-gram and neural language models, sequence tagging, transformer architectures, and dialogue systems.",
    instructors: ["Prof. Haizhou Li", "Prof. Zhizheng Wu"],
    classNotes: ["Includes PyTorch speech & NLP lab assignments."],
    sections: [
      { number: "A", openSeats: 7, maxEnroll: 75, waitlisted: 0, meeting: slot([1, 3], 10, 30), location: "TD 203", instructor: "Prof. Zhizheng Wu" },
      { number: "B", openSeats: 11, maxEnroll: 75, waitlisted: 0, meeting: slot([2, 4], 15, 30), location: "TXA 202", instructor: "Prof. Haizhou Li" },
    ],
  },
  {
    subject: "CSC",
    courseNumber: "3200",
    title: "Video Games Design and Development",
    units: 3,
    requirements: ["Major Elective", "Free Elective"],
    avgGpa: 3.79,
    ratingsCount: 86,
    prerequisites: "CSC 3002 C/C++ Programming or CSC 3100 Data Structures",
    description:
      "Interactive game loops, 2D/3D physics engines, gameplay mechanics, level design, shader pipelines, and team-based playable prototype production.",
    instructors: ["Prof. Mingming Fan", "Prof. Tongxin Li"],
    classNotes: ["Project-based final assessment with playable showcase."],
    sections: [
      { number: "A", openSeats: 2, maxEnroll: 60, waitlisted: 0, meeting: slot([1, 3], 15, 30), location: "TXB 104", instructor: "Prof. Mingming Fan" },
    ],
  },
  {
    subject: "CSC",
    courseNumber: "4005",
    title: "Distributed and Parallel Computing",
    units: 3,
    requirements: ["Systems Elective", "Major Elective"],
    avgGpa: 3.38,
    ratingsCount: 65,
    prerequisites: "CSC 3150 Operating Systems",
    description:
      "Shared-memory and message-passing parallelism (OpenMP, MPI, CUDA), consensus protocols (Raft/Paxos), distributed storage, and fault-tolerant systems.",
    instructors: ["Prof. Yeh-Ching Chung", "Prof. Wei-Chung Hsu"],
    classNotes: ["Access to CUHK-SZ HPC cluster provided for programming labs."],
    sections: [
      { number: "A", openSeats: 6, maxEnroll: 65, waitlisted: 0, meeting: slot([0, 2], 13, 30), location: "TD 204", instructor: "Prof. Yeh-Ching Chung" },
    ],
  },
  {
    subject: "CSC",
    courseNumber: "4008",
    title: "Techniques for Data Mining",
    units: 3,
    requirements: ["Major Elective"],
    avgGpa: 3.53,
    ratingsCount: 79,
    prerequisites: "CSC 3100 Data Structures and STA 2001 Probability and Statistics I",
    description:
      "Frequent pattern mining, association rules, clustering large-scale datasets, anomaly detection, graph mining, and recommender systems.",
    instructors: ["Prof. Xiaokui Xiao", "Prof. Baoyuan Wu"],
    classNotes: ["Cross-listed elective for CSE and Data Science streams."],
    sections: [
      { number: "A", openSeats: 9, maxEnroll: 80, waitlisted: 0, meeting: slot([1, 4], 13, 30), location: "TB 204", instructor: "Prof. Xiaokui Xiao" },
    ],
  },
  {
    subject: "CSC",
    courseNumber: "4100",
    title: "Computer Networks",
    units: 3,
    requirements: ["Systems Elective", "Major Elective"],
    avgGpa: 3.44,
    ratingsCount: 94,
    prerequisites: "CSC 3100 Data Structures",
    description:
      "Layered Internet architecture: HTTP/DNS, TCP congestion control, IP routing, SDN, Ethernet/Wi-Fi link protocols, and network security.",
    instructors: ["Prof. Fangxin Wang", "Prof. Jianwei Huang"],
    classNotes: ["Includes socket programming and Wireshark packet analysis labs."],
    sections: [
      { number: "A", openSeats: 5, maxEnroll: 80, waitlisted: 0, meeting: slot([0, 2], 15, 30), location: "TC 102", instructor: "Prof. Fangxin Wang" },
      { number: "B", openSeats: 12, maxEnroll: 80, waitlisted: 0, meeting: slot([1, 3], 8, 30), location: "TD 106", instructor: "Prof. Jianwei Huang" },
    ],
  },
  {
    subject: "CSC",
    courseNumber: "4140",
    title: "Computer Graphics",
    units: 3,
    requirements: ["Major Elective"],
    avgGpa: 3.61,
    ratingsCount: 102,
    prerequisites: "CSC 3002 C/C++ Programming and MAT 2040 Linear Algebra",
    description:
      "Rasterization pipeline, geometric transformations, Bezier/B-spline curves and meshes, physically based ray tracing, global illumination, and animation.",
    instructors: ["Prof. Xiaoguang Han", "Prof. Ruizhen Hu"],
    classNotes: ["High-demand SDS elective; C++ & OpenGL/Vulkan programming required."],
    sections: [
      { number: "A", openSeats: 0, maxEnroll: 70, waitlisted: 6, meeting: slot([0, 2], 13, 30), location: "TD 105", instructor: "Prof. Xiaoguang Han" },
      { number: "B", openSeats: 4, maxEnroll: 70, waitlisted: 0, meeting: slot([1, 3], 13, 30), location: "TXA 103", instructor: "Prof. Ruizhen Hu" },
    ],
  },
  {
    subject: "CSC",
    courseNumber: "4150",
    title: "Mobile Computing with Internet of Things",
    units: 3,
    requirements: ["Systems Elective", "Major Elective"],
    avgGpa: 3.63,
    ratingsCount: 58,
    prerequisites: "CSC 3150 Operating Systems or CSC 4100 Computer Networks",
    description:
      "Mobile OS architecture, edge sensing, wireless localization (GPS/BDS/BLE), 5G/IoT protocols, and on-device machine learning deployment.",
    instructors: ["Prof. Fangxin Wang", "Prof. Guoliang Xing"],
    classNotes: ["Includes Raspberry Pi / Android IoT hardware kit."],
    sections: [
      { number: "A", openSeats: 8, maxEnroll: 60, waitlisted: 0, meeting: slot([2, 4], 13, 30), location: "RA 203", instructor: "Prof. Fangxin Wang" },
    ],
  },
  {
    subject: "CSC",
    courseNumber: "4160",
    title: "Cloud Computing",
    units: 3,
    requirements: ["Systems Elective", "Major Elective"],
    avgGpa: 3.57,
    ratingsCount: 81,
    prerequisites: "CSC 3150 Operating Systems",
    description:
      "Cloud virtualization, containers and Kubernetes orchestration, MapReduce/Spark big data pipelines, serverless computing, and cloud-native ML on AWS/Aliyun.",
    instructors: ["Prof. Yeh-Ching Chung", "Prof. Pinjia He"],
    classNotes: ["Hands-on cloud credits provided via CUHK-SZ AIRS Cloud."],
    sections: [
      { number: "A", openSeats: 3, maxEnroll: 75, waitlisted: 0, meeting: slot([1, 3], 10, 30), location: "TD 201", instructor: "Prof. Pinjia He" },
    ],
  },
  {
    subject: "CSC",
    courseNumber: "4170",
    title: "Social Networks",
    units: 3,
    requirements: ["Major Elective", "Free Elective"],
    avgGpa: 3.66,
    ratingsCount: 64,
    prerequisites: "CSC 3100 Data Structures",
    description:
      "Graph-theoretic models of social and information networks, community detection, influence maximization, epidemic cascades, and game-theoretic network analysis.",
    instructors: ["Prof. Jianwei Huang", "Prof. Chenye Wu"],
    classNotes: ["Interdisciplinary elective open to SDS and SME students."],
    sections: [
      { number: "A", openSeats: 11, maxEnroll: 70, waitlisted: 0, meeting: slot([0, 3], 15, 30), location: "TXB 201", instructor: "Prof. Chenye Wu" },
    ],
  },
  {
    subject: "CSC",
    courseNumber: "4180",
    title: "Compiler Construction",
    units: 3,
    requirements: ["Systems Elective", "Major Elective"],
    avgGpa: 3.35,
    ratingsCount: 52,
    prerequisites: "CSC 3050 Computer Architecture and CSC 3100 Data Structures",
    description:
      "Lexical analysis, LL/LR parsing, abstract syntax trees, semantic type checking, LLVM intermediate representation, register allocation, and code optimization.",
    instructors: ["Prof. Wei-Chung Hsu", "Prof. Andrej Bogdanov"],
    classNotes: ["Students build a working compiler targeting RISC-V/LLVM."],
    sections: [
      { number: "A", openSeats: 9, maxEnroll: 55, waitlisted: 0, meeting: slot([1, 4], 15, 30), location: "TB 205", instructor: "Prof. Wei-Chung Hsu" },
    ],
  },
  {
    subject: "CSC",
    courseNumber: "4190",
    title: "Principles of Computer Security",
    units: 3,
    requirements: ["Systems Elective", "Major Elective"],
    avgGpa: 3.49,
    ratingsCount: 69,
    prerequisites: "CSC 3150 Operating Systems",
    description:
      "Applied cryptography, authentication protocols, memory safety vulnerabilities, web and network attacks, trusted execution, and security auditing.",
    instructors: ["Prof. Baoyuan Wu", "Prof. Junfeng Yang"],
    classNotes: ["Includes capture-the-flag (CTF) security labs."],
    sections: [
      { number: "A", openSeats: 6, maxEnroll: 70, waitlisted: 0, meeting: slot([2, 4], 8, 30), location: "TD 205", instructor: "Prof. Junfeng Yang" },
    ],
  },

  // --- SDS: Data Science & Decision Analytics (DDA) ---
  {
    subject: "DDA",
    courseNumber: "2003",
    title: "Visual Analytics",
    units: 3,
    requirements: ["Major Elective", "Free Elective"],
    avgGpa: 3.68,
    ratingsCount: 74,
    prerequisites: "CSC 1001 Introduction to Computer Science",
    description:
      "Visual perception, interactive dashboard design, multivariate and spatial data visualization, storytelling with D3.js/Vega-Lite, and visual model diagnostics.",
    instructors: ["Prof. Mingming Fan", "Prof. Tongxin Li"],
    classNotes: ["Popular cross-school data visualization elective."],
    sections: [
      { number: "A", openSeats: 10, maxEnroll: 80, waitlisted: 0, meeting: slot([0, 2], 10, 30), location: "TXA 204", instructor: "Prof. Tongxin Li" },
    ],
  },
  {
    subject: "DDA",
    courseNumber: "3005",
    title: "Numerical Optimization",
    units: 3,
    requirements: ["Major Required", "Major Elective"],
    avgGpa: 3.34,
    ratingsCount: 88,
    prerequisites: "MAT 2040 Linear Algebra and MAT 1002 Calculus II",
    description:
      "Convex sets and functions, gradient and Newton methods, duality theory, interior-point algorithms, and stochastic optimization for large-scale ML.",
    instructors: ["Prof. Ruoyu Sun", "Prof. Zizhuo Wang"],
    classNotes: ["Core optimization foundation for Data Science majors."],
    sections: [
      { number: "A", openSeats: 7, maxEnroll: 90, waitlisted: 0, meeting: slot([1, 3], 13, 30), location: "TA 203", instructor: "Prof. Ruoyu Sun" },
      { number: "B", openSeats: 14, maxEnroll: 90, waitlisted: 0, meeting: slot([0, 2], 15, 30), location: "TB 101", instructor: "Prof. Zizhuo Wang" },
    ],
  },
  {
    subject: "DDA",
    courseNumber: "4002",
    title: "Stochastic Simulation",
    units: 3,
    requirements: ["Major Elective"],
    avgGpa: 3.46,
    ratingsCount: 61,
    prerequisites: "STA 2001 Probability and Statistics I",
    description:
      "Random variate generation, discrete-event simulation, Monte Carlo variance reduction, MCMC sampling, and applications in finance and operations.",
    instructors: ["Prof. Zizhuo Wang", "Prof. Qiang Yao"],
    classNotes: ["Python/R simulation projects included."],
    sections: [
      { number: "A", openSeats: 9, maxEnroll: 75, waitlisted: 0, meeting: slot([2, 4], 10, 30), location: "RA 102", instructor: "Prof. Zizhuo Wang" },
    ],
  },
  {
    subject: "DDA",
    courseNumber: "4210",
    title: "Advanced Machine Learning",
    units: 3,
    requirements: ["Major Elective"],
    avgGpa: 3.55,
    ratingsCount: 93,
    prerequisites: "DDA 3020 Machine Learning",
    description:
      "Deep neural architectures, representation learning, generative models (VAEs, diffusion, LLMs), graph neural networks, and statistical learning theory.",
    instructors: ["Prof. Baoyuan Wu", "Prof. Benyou Wang"],
    classNotes: ["GPU compute allocation provided for course projects."],
    sections: [
      { number: "A", openSeats: 2, maxEnroll: 80, waitlisted: 0, meeting: slot([0, 2], 13, 30), location: "TD 102", instructor: "Prof. Benyou Wang" },
    ],
  },
  {
    subject: "DDA",
    courseNumber: "4230",
    title: "Reinforcement Learning",
    units: 3,
    requirements: ["Major Elective"],
    avgGpa: 3.52,
    ratingsCount: 67,
    prerequisites: "DDA 3020 Machine Learning and STA 2001 Probability and Statistics I",
    description:
      "Markov decision processes, dynamic programming, temporal-difference learning, deep Q-networks, policy gradients, RLHF, and multi-agent systems.",
    instructors: ["Prof. Tongxin Li", "Prof. Ruoyu Sun"],
    classNotes: ["Includes OpenAI Gym / Gymnasium control benchmarks."],
    sections: [
      { number: "A", openSeats: 6, maxEnroll: 70, waitlisted: 0, meeting: slot([1, 4], 10, 30), location: "TXA 105", instructor: "Prof. Tongxin Li" },
    ],
  },

  // --- SDS: Statistics (STA) ---
  {
    subject: "STA",
    courseNumber: "2002",
    title: "Probability and Statistics II",
    units: 3,
    requirements: ["School Package", "Major Required"],
    avgGpa: 3.31,
    ratingsCount: 126,
    prerequisites: "STA 2001 Probability and Statistics I",
    description:
      "Point and interval estimation, maximum likelihood, hypothesis testing, Neyman-Pearson lemma, ANOVA, and simple/multiple linear regression.",
    instructors: ["Prof. Jianfeng Yao", "Prof. Junhui Wang"],
    classNotes: ["Required continuation of STA 2001 for SDS majors."],
    sections: [
      { number: "A", openSeats: 13, maxEnroll: 100, waitlisted: 0, meeting: slot([0, 2], 10, 30), location: "TA 106", instructor: "Prof. Jianfeng Yao" },
      { number: "B", openSeats: 8, maxEnroll: 100, waitlisted: 0, meeting: slot([1, 3], 13, 30), location: "TB 103", instructor: "Prof. Junhui Wang" },
    ],
  },
  {
    subject: "STA",
    courseNumber: "3001",
    title: "Theory of Statistics",
    units: 3,
    requirements: ["Major Required"],
    avgGpa: 3.27,
    ratingsCount: 71,
    prerequisites: "STA 2002 Probability and Statistics II",
    description:
      "Sufficiency and completeness, Rao-Blackwell theorem, Fisher information, Cramer-Rao lower bound, likelihood ratio tests, and asymptotic efficiency.",
    instructors: ["Prof. Qiang Yao"],
    classNotes: ["Core theoretical course for Statistics majors."],
    sections: [
      { number: "A", openSeats: 11, maxEnroll: 75, waitlisted: 0, meeting: slot([0, 3], 8, 30), location: "TB 202", instructor: "Prof. Qiang Yao" },
    ],
  },
  {
    subject: "STA",
    courseNumber: "3005",
    title: "Statistical Computing",
    units: 3,
    requirements: ["Major Required", "Major Elective"],
    avgGpa: 3.48,
    ratingsCount: 83,
    prerequisites: "STA 2002 Probability and Statistics II and CSC 1001",
    description:
      "Numerical linear algebra for statistics, EM algorithm, bootstrap and jackknife resampling, Monte Carlo integration, and statistical software in R/Python.",
    instructors: ["Prof. Junhui Wang"],
    classNotes: ["Weekly R/Python computational notebooks."],
    sections: [
      { number: "A", openSeats: 5, maxEnroll: 80, waitlisted: 0, meeting: slot([1, 3], 15, 30), location: "TD 203", instructor: "Prof. Junhui Wang" },
    ],
  },
  {
    subject: "STA",
    courseNumber: "3020",
    title: "Stochastic Processes",
    units: 3,
    requirements: ["Major Required", "Major Elective"],
    avgGpa: 3.25,
    ratingsCount: 92,
    prerequisites: "STA 2001 Probability and Statistics I",
    description:
      "Discrete- and continuous-time Markov chains, Poisson processes, renewal theory, martingales, Brownian motion, and queueing models.",
    instructors: ["Prof. Qiang Yao", "Prof. Jianfeng Yao"],
    classNotes: ["Key prerequisite for quantitative finance and stochastic simulation."],
    sections: [
      { number: "A", openSeats: 9, maxEnroll: 85, waitlisted: 0, meeting: slot([2, 4], 13, 30), location: "TC 201", instructor: "Prof. Qiang Yao" },
    ],
  },
  {
    subject: "STA",
    courseNumber: "3100",
    title: "Time Series Analysis",
    units: 3,
    requirements: ["Major Elective"],
    avgGpa: 3.43,
    ratingsCount: 68,
    prerequisites: "STA 2002 Probability and Statistics II",
    description:
      "Stationarity, ARMA/ARIMA modeling, forecasting, spectral analysis, GARCH volatility models, and state-space Kalman filtering.",
    instructors: ["Prof. Jianfeng Yao"],
    classNotes: ["Widely taken by Statistics, Data Science, and Financial Engineering majors."],
    sections: [
      { number: "A", openSeats: 7, maxEnroll: 75, waitlisted: 0, meeting: slot([0, 2], 15, 30), location: "TXA 104", instructor: "Prof. Jianfeng Yao" },
    ],
  },
  {
    subject: "STA",
    courseNumber: "4003",
    title: "Financial Statistics and Risk Management",
    units: 3,
    requirements: ["Major Elective"],
    avgGpa: 3.51,
    ratingsCount: 59,
    prerequisites: "STA 3020 Stochastic Processes or FIN 2010 Financial Management",
    description:
      "Asset return distributions, Value-at-Risk (VaR), Expected Shortfall, copula dependence modeling, extreme value theory, and credit risk.",
    instructors: ["Prof. Bohui Zhang", "Prof. Jianfeng Yao"],
    classNotes: ["Cross-disciplinary SDS/SME quantitative finance elective."],
    sections: [
      { number: "A", openSeats: 10, maxEnroll: 70, waitlisted: 0, meeting: slot([1, 3], 10, 30), location: "TC 203", instructor: "Prof. Jianfeng Yao" },
    ],
  },

  // --- SSE: Mathematics (MAT) ---
  {
    subject: "MAT",
    courseNumber: "2002",
    title: "Ordinary Differential Equations",
    units: 3,
    requirements: ["School Package", "Major Required"],
    avgGpa: 3.29,
    ratingsCount: 138,
    prerequisites: "MAT 1002 Calculus II and MAT 2040 Linear Algebra",
    description:
      "First- and higher-order linear ODEs, Laplace transforms, systems of differential equations, phase portraits, stability, and boundary value problems.",
    instructors: ["Prof. Shingyu Leung", "Prof. Xiaoping Wang"],
    classNotes: ["Standard SSE/SDS sophomore mathematics course."],
    sections: [
      { number: "A", openSeats: 16, maxEnroll: 110, waitlisted: 0, meeting: slot([0, 2], 10, 30), location: "DY 104", instructor: "Prof. Shingyu Leung" },
      { number: "B", openSeats: 11, maxEnroll: 110, waitlisted: 0, meeting: slot([1, 3], 15, 30), location: "TA 103", instructor: "Prof. Xiaoping Wang" },
    ],
  },
  {
    subject: "MAT",
    courseNumber: "3006",
    title: "Numerical Analysis",
    units: 3,
    requirements: ["Major Required", "Major Elective"],
    avgGpa: 3.36,
    ratingsCount: 77,
    prerequisites: "MAT 2040 Linear Algebra and MAT 1002 Calculus II",
    description:
      "Floating-point error analysis, root-finding, polynomial and spline interpolation, numerical quadrature, direct/iterative linear solvers, and ODE integrators.",
    instructors: ["Prof. Shingyu Leung"],
    classNotes: ["MATLAB/Python numerical programming assignments."],
    sections: [
      { number: "A", openSeats: 12, maxEnroll: 80, waitlisted: 0, meeting: slot([2, 4], 10, 30), location: "TB 105", instructor: "Prof. Shingyu Leung" },
    ],
  },
  {
    subject: "MAT",
    courseNumber: "3007",
    title: "Optimization",
    units: 3,
    requirements: ["Major Required", "Major Elective"],
    avgGpa: 3.39,
    ratingsCount: 95,
    prerequisites: "MAT 2040 Linear Algebra and MAT 1002 Calculus II",
    description:
      "Linear programming, simplex method, duality, KKT optimality conditions, quadratic and semidefinite programming, and algorithmic convergence.",
    instructors: ["Prof. Dongdong Ge", "Prof. Caihua Chen"],
    classNotes: ["Core optimization course in Applied Mathematics."],
    sections: [
      { number: "A", openSeats: 8, maxEnroll: 90, waitlisted: 0, meeting: slot([1, 3], 10, 30), location: "TA 202", instructor: "Prof. Dongdong Ge" },
    ],
  },
  {
    subject: "MAT",
    courseNumber: "3220",
    title: "Operations Research",
    units: 3,
    requirements: ["Major Elective"],
    avgGpa: 3.47,
    ratingsCount: 81,
    prerequisites: "MAT 2040 Linear Algebra",
    description:
      "Network flow models, integer linear programming, branch-and-bound, dynamic programming, inventory control, and supply chain decision models.",
    instructors: ["Prof. Dongdong Ge"],
    classNotes: ["Uses Gurobi/CVXPY for real-world industrial optimization cases."],
    sections: [
      { number: "A", openSeats: 14, maxEnroll: 85, waitlisted: 0, meeting: slot([0, 3], 13, 30), location: "TXA 201", instructor: "Prof. Dongdong Ge" },
    ],
  },
  {
    subject: "MAT",
    courseNumber: "3280",
    title: "Graph Theory",
    units: 3,
    requirements: ["Major Elective"],
    avgGpa: 3.41,
    ratingsCount: 64,
    prerequisites: "CSC 3001 Discrete Mathematics or MAT 2040 Linear Algebra",
    description:
      "Trees, connectivity, Eulerian and Hamiltonian graphs, matchings, planar graphs, graph coloring, Ramsey theory, and spectral graph properties.",
    instructors: ["Prof. Shenghao Yang"],
    classNotes: ["Proof-based discrete mathematics elective."],
    sections: [
      { number: "A", openSeats: 10, maxEnroll: 70, waitlisted: 0, meeting: slot([2, 4], 15, 30), location: "TB 201", instructor: "Prof. Shenghao Yang" },
    ],
  },
  {
    subject: "MAT",
    courseNumber: "4001",
    title: "Real Analysis",
    units: 3,
    requirements: ["Major Required"],
    avgGpa: 3.19,
    ratingsCount: 69,
    prerequisites: "MAT 1002 Calculus II",
    description:
      "Metric spaces, compactness and connectedness, uniform convergence, Lebesgue measure and integration, Lp spaces, and Hilbert space basics.",
    instructors: ["Prof. Xiaoping Wang"],
    classNotes: ["Rigorous pure mathematics requirement for Mathematics majors."],
    sections: [
      { number: "A", openSeats: 13, maxEnroll: 65, waitlisted: 0, meeting: slot([0, 2], 8, 30), location: "DY 201", instructor: "Prof. Xiaoping Wang" },
    ],
  },

  // --- SSE: Electronic & Information Engineering, Engineering, Physics, Chemistry ---
  {
    subject: "EIE",
    courseNumber: "3001",
    title: "Signals and Systems",
    units: 3,
    requirements: ["Major Required"],
    avgGpa: 3.34,
    ratingsCount: 87,
    prerequisites: "MAT 2002 Ordinary Differential Equations",
    description:
      "Continuous- and discrete-time LTI systems, convolution, Fourier series and transforms, Laplace and Z-transforms, sampling theorem, and filter design.",
    instructors: ["Prof. Zhi-Quan Luo", "Prof. Tsung-Yi Ho"],
    classNotes: ["Core ECE/EIE course; also cross-listed as ECE 3001."],
    sections: [
      { number: "A", openSeats: 9, maxEnroll: 80, waitlisted: 0, meeting: slot([0, 2], 13, 30), location: "RA 103", instructor: "Prof. Tsung-Yi Ho" },
    ],
  },
  {
    subject: "EIE",
    courseNumber: "3280",
    title: "Networks: Technology, Economics and Society",
    units: 3,
    requirements: ["Major Elective", "Free Elective"],
    avgGpa: 3.64,
    ratingsCount: 91,
    prerequisites: "MAT 2040 Linear Algebra",
    description:
      "Wireless and Internet architecture, PageRank, auction mechanisms, crowdsourcing, network pricing, and socio-economic dynamics of connected systems.",
    instructors: ["Prof. Jianwei Huang"],
    classNotes: ["Cross-listed as ECE 3280; accessible to SSE, SDS, and SME students."],
    sections: [
      { number: "A", openSeats: 6, maxEnroll: 90, waitlisted: 0, meeting: slot([1, 3], 13, 30), location: "TXB 102", instructor: "Prof. Jianwei Huang" },
    ],
  },
  {
    subject: "ERG",
    courseNumber: "2050",
    title: "Introduction to Robotics and Automation",
    units: 3,
    requirements: ["Major Elective", "Free Elective"],
    avgGpa: 3.58,
    ratingsCount: 78,
    prerequisites: "MAT 2040 Linear Algebra and CSC 1001",
    description:
      "Rigid-body kinematics, forward/inverse dynamics, trajectory planning, PID control, SLAM perception, and ROS2 autonomous robot labs.",
    instructors: ["Prof. Tin Lun Lam", "Prof. Ning Ding"],
    classNotes: ["Includes hands-on mobile robotics lab in Research Building B."],
    sections: [
      { number: "A", openSeats: 4, maxEnroll: 65, waitlisted: 0, meeting: slot([1, 4], 15, 30), location: "RB 102", instructor: "Prof. Tin Lun Lam" },
    ],
  },
  {
    subject: "PHY",
    courseNumber: "1001",
    title: "Mechanics",
    units: 3,
    requirements: ["School Package"],
    avgGpa: 3.22,
    ratingsCount: 168,
    prerequisites: null,
    description:
      "Newtonian mechanics, work and energy, conservation laws, rotational dynamics, oscillations, gravitation, and introduction to special relativity.",
    instructors: ["Prof. Xiang Zhang", "Prof. Junyi Zhang"],
    classNotes: ["SSE School Package foundation course; common final exam."],
    sections: [
      { number: "A", openSeats: 19, maxEnroll: 130, waitlisted: 0, meeting: slot([0, 2], 10, 30), location: "TA 101", instructor: "Prof. Xiang Zhang" },
      { number: "B", openSeats: 15, maxEnroll: 130, waitlisted: 0, meeting: slot([1, 3], 8, 30), location: "TA 102", instructor: "Prof. Junyi Zhang" },
    ],
  },
  {
    subject: "PHY",
    courseNumber: "2001",
    title: "Electricity and Magnetism",
    units: 3,
    requirements: ["School Package", "Major Required"],
    avgGpa: 3.26,
    ratingsCount: 112,
    prerequisites: "PHY 1001 Mechanics and MAT 1002 Calculus II",
    description:
      "Electrostatics, Gauss's law, electric potential, dielectrics, magnetostatics, Faraday's law, Maxwell's equations, and electromagnetic waves.",
    instructors: ["Prof. Junyi Zhang"],
    classNotes: ["Includes mandatory bi-weekly laboratory sessions in RB."],
    sections: [
      { number: "A", openSeats: 14, maxEnroll: 100, waitlisted: 0, meeting: slot([1, 3], 13, 30), location: "RB 204", instructor: "Prof. Junyi Zhang" },
    ],
  },
  {
    subject: "CHM",
    courseNumber: "1001",
    title: "General Chemistry",
    units: 3,
    requirements: ["School Package"],
    avgGpa: 3.35,
    ratingsCount: 124,
    prerequisites: null,
    description:
      "Atomic structure, chemical bonding, stoichiometry, thermodynamics, chemical equilibrium, kinetics, and electrochemistry for science and engineering.",
    instructors: ["Prof. Ben Zhong Tang", "Prof. Chengjiang Zhang"],
    classNotes: ["SSE/MED School Package chemistry foundation."],
    sections: [
      { number: "A", openSeats: 18, maxEnroll: 110, waitlisted: 0, meeting: slot([0, 2], 13, 30), location: "RB 101", instructor: "Prof. Chengjiang Zhang" },
    ],
  },
  {
    subject: "CHM",
    courseNumber: "2002",
    title: "Chemistry and Physics Foundation for Materials",
    units: 3,
    requirements: ["Major Required"],
    avgGpa: 3.42,
    ratingsCount: 54,
    prerequisites: "CHM 1001 General Chemistry",
    description:
      "Crystallography, solid-state bonding, phase diagrams, polymers, semiconductors, and modern energy/nanomaterials characterization.",
    instructors: ["Prof. Ben Zhong Tang"],
    classNotes: ["Required for Materials Science and New Energy streams."],
    sections: [
      { number: "A", openSeats: 11, maxEnroll: 70, waitlisted: 0, meeting: slot([2, 4], 10, 30), location: "RB 205", instructor: "Prof. Ben Zhong Tang" },
    ],
  },

  // --- SME: Finance, Economics, Accountancy, Management, Marketing ---
  {
    subject: "FIN",
    courseNumber: "3070",
    title: "International Financial Management",
    units: 3,
    requirements: ["Major Elective"],
    avgGpa: 3.53,
    ratingsCount: 84,
    prerequisites: "FIN 2010 Financial Management",
    description:
      "Foreign exchange markets, interest rate parity, currency derivatives, multinational capital budgeting, and cross-border risk management.",
    instructors: ["Prof. Ming Liu"],
    classNotes: ["Case studies on Greater Bay Area and global capital flows."],
    sections: [
      { number: "A", openSeats: 8, maxEnroll: 85, waitlisted: 0, meeting: slot([1, 3], 13, 30), location: "TC 103", instructor: "Prof. Ming Liu" },
    ],
  },
  {
    subject: "FIN",
    courseNumber: "3080",
    title: "Investment Analysis and Portfolio Management",
    units: 3,
    requirements: ["Major Required", "Major Elective"],
    avgGpa: 3.49,
    ratingsCount: 115,
    prerequisites: "FIN 2010 Financial Management and STA 2001",
    description:
      "Mean-variance portfolio optimization, multi-factor asset pricing (CAPM/Fama-French), market efficiency, fixed income, and active portfolio evaluation.",
    instructors: ["Prof. Bohui Zhang", "Prof. Jian Wang"],
    classNotes: ["Core Finance major course with Bloomberg/Wind terminal exercises."],
    sections: [
      { number: "A", openSeats: 5, maxEnroll: 95, waitlisted: 0, meeting: slot([0, 2], 10, 30), location: "TXA 101", instructor: "Prof. Bohui Zhang" },
      { number: "B", openSeats: 11, maxEnroll: 95, waitlisted: 0, meeting: slot([2, 4], 13, 30), location: "TC 106", instructor: "Prof. Jian Wang" },
    ],
  },
  {
    subject: "FIN",
    courseNumber: "3210",
    title: "Fintech Theory and Practice",
    units: 3,
    requirements: ["Major Elective", "Free Elective"],
    avgGpa: 3.64,
    ratingsCount: 108,
    prerequisites: "FIN 2010 Financial Management",
    description:
      "Digital payments, blockchain and DeFi mechanics, robo-advising, credit scoring with machine learning, RegTech, and Shenzhen fintech ecosystem cases.",
    instructors: ["Prof. Bohui Zhang", "Prof. Wei Xiong"],
    classNotes: ["Very popular cross-school SME/SDS elective; Section A is currently waitlisted."],
    sections: [
      { number: "A", openSeats: 0, maxEnroll: 80, waitlisted: 9, meeting: slot([1, 3], 15, 30), location: "TXA 102", instructor: "Prof. Bohui Zhang" },
      { number: "B", openSeats: 6, maxEnroll: 80, waitlisted: 0, meeting: slot([0, 2], 15, 30), location: "TC 201", instructor: "Prof. Wei Xiong" },
    ],
  },
  {
    subject: "FIN",
    courseNumber: "4110",
    title: "Options and Futures",
    units: 3,
    requirements: ["Major Elective"],
    avgGpa: 3.38,
    ratingsCount: 89,
    prerequisites: "FIN 3080 Investment Analysis and Portfolio Management",
    description:
      "No-arbitrage pricing, binomial trees, Black-Scholes-Merton PDE, Greeks hedging, volatility smiles, interest rate swaps, and structured derivatives.",
    instructors: ["Prof. Ming Liu"],
    classNotes: ["Quantitative derivatives course; strong calculus background recommended."],
    sections: [
      { number: "A", openSeats: 7, maxEnroll: 80, waitlisted: 0, meeting: slot([0, 3], 10, 30), location: "TC 104", instructor: "Prof. Ming Liu" },
    ],
  },
  {
    subject: "FIN",
    courseNumber: "4560",
    title: "Market Microstructure and Algorithmic Trading",
    units: 3,
    requirements: ["Major Elective"],
    avgGpa: 3.54,
    ratingsCount: 73,
    prerequisites: "FIN 3080 and CSC 1001",
    description:
      "Limit order books, bid-ask spreads, market impact models, execution algorithms (VWAP/TWAP), high-frequency signals, and backtesting in Python.",
    instructors: ["Prof. Jian Wang"],
    classNotes: ["Jointly popular among Financial Engineering and CSE students."],
    sections: [
      { number: "A", openSeats: 3, maxEnroll: 65, waitlisted: 0, meeting: slot([2, 4], 15, 30), location: "TD 202", instructor: "Prof. Jian Wang" },
    ],
  },
  {
    subject: "ECO",
    courseNumber: "2021",
    title: "Basic Macroeconomics",
    units: 3,
    requirements: ["School Package", "Free Elective"],
    avgGpa: 3.49,
    ratingsCount: 141,
    prerequisites: "ECO 2011 Basic Microeconomics",
    description:
      "National income accounting, inflation, unemployment, monetary and fiscal policy, IS-LM/AD-AS frameworks, economic growth, and open-economy macroeconomics.",
    instructors: ["Prof. Jian Wang", "Prof. Ning Zhang"],
    classNotes: ["SME School Package core course."],
    sections: [
      { number: "A", openSeats: 16, maxEnroll: 110, waitlisted: 0, meeting: slot([0, 2], 10, 30), location: "TC 101", instructor: "Prof. Jian Wang" },
      { number: "B", openSeats: 12, maxEnroll: 110, waitlisted: 0, meeting: slot([1, 3], 13, 30), location: "TXB 101", instructor: "Prof. Ning Zhang" },
    ],
  },
  {
    subject: "ECO",
    courseNumber: "3011",
    title: "Intermediate Microeconomics",
    units: 3,
    requirements: ["Major Required"],
    avgGpa: 3.36,
    ratingsCount: 97,
    prerequisites: "ECO 2011 Basic Microeconomics and MAT 1001 Calculus I",
    description:
      "Rigorous consumer and producer theory, general equilibrium, welfare economics, choice under uncertainty, asymmetric information, and oligopoly.",
    instructors: ["Prof. Wenlan Qian"],
    classNotes: ["Calculus-based microeconomic theory."],
    sections: [
      { number: "A", openSeats: 10, maxEnroll: 85, waitlisted: 0, meeting: slot([1, 3], 8, 30), location: "TC 204", instructor: "Prof. Wenlan Qian" },
    ],
  },
  {
    subject: "ECO",
    courseNumber: "3121",
    title: "Introductory Econometrics",
    units: 3,
    requirements: ["Major Required"],
    avgGpa: 3.39,
    ratingsCount: 104,
    prerequisites: "STA 2001 Probability and Statistics I",
    description:
      "OLS estimation and inference, heteroskedasticity, instrumental variables, panel data fixed/random effects, difference-in-differences, and causal identification.",
    instructors: ["Prof. Wenlan Qian", "Prof. Ning Zhang"],
    classNotes: ["Empirical projects using Stata/R/Python."],
    sections: [
      { number: "A", openSeats: 7, maxEnroll: 90, waitlisted: 0, meeting: slot([0, 2], 15, 30), location: "TC 105", instructor: "Prof. Wenlan Qian" },
    ],
  },
  {
    subject: "ECO",
    courseNumber: "3160",
    title: "Game Theory and Business Strategy",
    units: 3,
    requirements: ["Major Elective", "Free Elective"],
    avgGpa: 3.57,
    ratingsCount: 96,
    prerequisites: "ECO 2011 Basic Microeconomics",
    description:
      "Nash equilibrium, subgame perfection, repeated games, signaling and screening, mechanism design, auctions, and competitive corporate strategy.",
    instructors: ["Prof. Wei Xiong"],
    classNotes: ["Popular elective across SME and SDS."],
    sections: [
      { number: "A", openSeats: 6, maxEnroll: 85, waitlisted: 0, meeting: slot([2, 4], 10, 30), location: "TXB 203", instructor: "Prof. Wei Xiong" },
    ],
  },
  {
    subject: "ECO",
    courseNumber: "3710",
    title: "China Economy",
    units: 3,
    requirements: ["Major Elective", "GEC: Society & Culture"],
    avgGpa: 3.65,
    ratingsCount: 83,
    prerequisites: "ECO 2011 or ECO 2021",
    description:
      "Institutional reform since 1978, fiscal decentralization, industrial policy, urbanization, demographic transition, and China's integration into global trade.",
    instructors: ["Prof. Ning Zhang"],
    classNotes: ["Draws on Shenzhen Special Economic Zone empirical evidence."],
    sections: [
      { number: "A", openSeats: 13, maxEnroll: 90, waitlisted: 0, meeting: slot([1, 4], 13, 30), location: "ZX 102", instructor: "Prof. Ning Zhang" },
    ],
  },
  {
    subject: "ACT",
    courseNumber: "2121",
    title: "Introductory Management Accounting",
    units: 3,
    requirements: ["School Package", "Major Required"],
    avgGpa: 3.46,
    ratingsCount: 79,
    prerequisites: "ACT 2111 Introductory Financial Accounting",
    description:
      "Cost behavior, activity-based costing, budgeting, variance analysis, responsibility accounting, and internal managerial decision-making.",
    instructors: ["Prof. Tianyu Zhang"],
    classNotes: ["SME School Package accounting sequence."],
    sections: [
      { number: "A", openSeats: 11, maxEnroll: 85, waitlisted: 0, meeting: slot([0, 2], 13, 30), location: "TC 206", instructor: "Prof. Tianyu Zhang" },
    ],
  },
  {
    subject: "ACT",
    courseNumber: "3153",
    title: "Business and Company Law",
    units: 3,
    requirements: ["Major Required", "Free Elective"],
    avgGpa: 3.58,
    ratingsCount: 66,
    prerequisites: null,
    description:
      "Contract law, agency, corporate governance, director fiduciary duties, securities regulation, and comparative commercial law frameworks.",
    instructors: ["Prof. Yujia Liu"],
    classNotes: ["Relevant for CPA/ACCA exemption pathways."],
    sections: [
      { number: "A", openSeats: 14, maxEnroll: 80, waitlisted: 0, meeting: slot([1, 3], 15, 30), location: "TC 302", instructor: "Prof. Yujia Liu" },
    ],
  },
  {
    subject: "MGT",
    courseNumber: "2020",
    title: "Principles of Management",
    units: 3,
    requirements: ["School Package", "Free Elective"],
    avgGpa: 3.61,
    ratingsCount: 118,
    prerequisites: null,
    description:
      "Foundations of organizational leadership, motivation, team dynamics, decision-making, organizational structure, and innovation management.",
    instructors: ["Prof. Jia Li", "Prof. Michael Song"],
    classNotes: ["SME School Package core course; open to non-SME electives."],
    sections: [
      { number: "A", openSeats: 15, maxEnroll: 100, waitlisted: 0, meeting: slot([0, 2], 8, 30), location: "TC 103", instructor: "Prof. Jia Li" },
    ],
  },
  {
    subject: "MGT",
    courseNumber: "4210",
    title: "Strategic Management",
    units: 3,
    requirements: ["Major Required"],
    avgGpa: 3.63,
    ratingsCount: 72,
    prerequisites: "MGT 2020 Principles of Management",
    description:
      "Industry structure analysis, competitive advantage, corporate diversification, M&A, platform ecosystems, and global strategic execution.",
    instructors: ["Prof. Michael Song"],
    classNotes: ["Capstone business case course."],
    sections: [
      { number: "A", openSeats: 9, maxEnroll: 75, waitlisted: 0, meeting: slot([2, 4], 13, 30), location: "TXA 205", instructor: "Prof. Michael Song" },
    ],
  },
  {
    subject: "MKT",
    courseNumber: "2010",
    title: "Marketing Management",
    units: 3,
    requirements: ["School Package", "Free Elective"],
    avgGpa: 3.66,
    ratingsCount: 109,
    prerequisites: null,
    description:
      "Customer value creation, market segmentation, brand positioning, digital channels, pricing analytics, and integrated marketing communications.",
    instructors: ["Prof. Yijing Wang"],
    classNotes: ["Includes live brand strategy team pitch."],
    sections: [
      { number: "A", openSeats: 12, maxEnroll: 95, waitlisted: 0, meeting: slot([1, 3], 10, 30), location: "TC 101", instructor: "Prof. Yijing Wang" },
    ],
  },
  {
    subject: "MKT",
    courseNumber: "3020",
    title: "Consumer Behavior and Marketing Research",
    units: 3,
    requirements: ["Major Required", "Major Elective"],
    avgGpa: 3.62,
    ratingsCount: 68,
    prerequisites: "MKT 2010 Marketing Management",
    description:
      "Behavioral decision theory, survey and A/B experimental design, qualitative focus groups, and quantitative consumer preference modeling.",
    instructors: ["Prof. Yijing Wang"],
    classNotes: ["Hands-on consumer analytics project."],
    sections: [
      { number: "A", openSeats: 8, maxEnroll: 70, waitlisted: 0, meeting: slot([0, 3], 13, 30), location: "TC 205", instructor: "Prof. Yijing Wang" },
    ],
  },

  // --- HSS: Translation, Applied Psychology, Global Studies, Urban Management, Languages ---
  {
    subject: "TRA",
    courseNumber: "2110",
    title: "Introduction to Translation",
    units: 3,
    requirements: ["Major Required", "Free Elective"],
    avgGpa: 3.69,
    ratingsCount: 63,
    prerequisites: null,
    description:
      "Fundamental translation theories, bilingual textual analysis, pragmatic equivalence, cultural adaptation, and English-Chinese translation workshops.",
    instructors: ["Prof. Sui He", "Prof. Lianzhi Wang"],
    classNotes: ["Core foundation for BA in Translation."],
    sections: [
      { number: "A", openSeats: 10, maxEnroll: 50, waitlisted: 0, meeting: slot([0, 2], 10, 30), location: "ZX 201", instructor: "Prof. Sui He" },
    ],
  },
  {
    subject: "TRA",
    courseNumber: "3210",
    title: "Computer-Aided Translation and Language Technology",
    units: 3,
    requirements: ["Major Elective", "Free Elective"],
    avgGpa: 3.73,
    ratingsCount: 55,
    prerequisites: "TRA 2110 Introduction to Translation",
    description:
      "Translation memory tools, terminology management, neural machine translation post-editing, corpus linguistics, and localization engineering.",
    instructors: ["Prof. Lianzhi Wang"],
    classNotes: ["Bridges humanities and AI language tools."],
    sections: [
      { number: "A", openSeats: 7, maxEnroll: 45, waitlisted: 0, meeting: slot([1, 3], 13, 30), location: "ZX 205", instructor: "Prof. Lianzhi Wang" },
    ],
  },
  {
    subject: "PSY",
    courseNumber: "2010",
    title: "Introduction to Psychology",
    units: 3,
    requirements: ["Major Required", "Free Elective", "GED: Self & Humanity"],
    avgGpa: 3.67,
    ratingsCount: 132,
    prerequisites: null,
    description:
      "Scientific study of mind and behavior: neuroscience basics, perception, learning, memory, human development, social psychology, and mental health.",
    instructors: ["Prof. Xiaomin Li", "Prof. Chen Qu"],
    classNotes: ["Highly sought-after cross-school elective; Section A has an active waitlist."],
    sections: [
      { number: "A", openSeats: 0, maxEnroll: 90, waitlisted: 8, meeting: slot([1, 3], 10, 30), location: "ZX 103", instructor: "Prof. Xiaomin Li" },
      { number: "B", openSeats: 9, maxEnroll: 90, waitlisted: 0, meeting: slot([2, 4], 13, 30), location: "TXB 202", instructor: "Prof. Chen Qu" },
    ],
  },
  {
    subject: "PSY",
    courseNumber: "3020",
    title: "Cognitive Psychology",
    units: 3,
    requirements: ["Major Required", "Major Elective"],
    avgGpa: 3.59,
    ratingsCount: 71,
    prerequisites: "PSY 2010 Introduction to Psychology",
    description:
      "Attention, working and long-term memory, mental representation, decision heuristics, problem solving, and cognitive neuroscience methods.",
    instructors: ["Prof. Chen Qu"],
    classNotes: ["Recommended background for HCI and AI students."],
    sections: [
      { number: "A", openSeats: 8, maxEnroll: 65, waitlisted: 0, meeting: slot([0, 2], 15, 30), location: "ZX 203", instructor: "Prof. Chen Qu" },
    ],
  },
  {
    subject: "GLB",
    courseNumber: "2010",
    title: "Introduction to Global Studies",
    units: 3,
    requirements: ["Major Required", "GEC: Society & Culture"],
    avgGpa: 3.68,
    ratingsCount: 76,
    prerequisites: null,
    description:
      "Globalization, international organizations, geopolitical interdependence, global trade and migration, climate diplomacy, and transnational governance.",
    instructors: ["Prof. Yongnian Zheng", "Prof. Hao Chen"],
    classNotes: ["Foundation course for Global Studies and IOGG."],
    sections: [
      { number: "A", openSeats: 12, maxEnroll: 80, waitlisted: 0, meeting: slot([1, 3], 15, 30), location: "ZX 104", instructor: "Prof. Hao Chen" },
    ],
  },
  {
    subject: "URB",
    courseNumber: "2001",
    title: "Urban Planning and Sustainable Cities",
    units: 3,
    requirements: ["Major Required", "GEC: Society & Culture"],
    avgGpa: 3.71,
    ratingsCount: 51,
    prerequisites: null,
    description:
      "Spatial planning, smart-city infrastructure, transit-oriented development, housing policy, and ecological resilience in metropolitan regions.",
    instructors: ["Prof. Ning Zhang"],
    classNotes: ["Includes field study in Longgang and Shenzhen metropolitan corridors."],
    sections: [
      { number: "A", openSeats: 14, maxEnroll: 60, waitlisted: 0, meeting: slot([2, 4], 10, 30), location: "ZX 206", instructor: "Prof. Ning Zhang" },
    ],
  },
  {
    subject: "ENG",
    courseNumber: "2002",
    title: "English Communication for Science and Engineering",
    units: 3,
    requirements: ["University Core"],
    avgGpa: 3.59,
    ratingsCount: 105,
    prerequisites: "ENG 1001 English I",
    description:
      "Technical report writing, research paper drafting, data commentary, and professional engineering presentations tailored for SDS and SSE undergraduates.",
    instructors: ["Dr. Daniel Harper", "Dr. Claire Bennett"],
    classNotes: ["Alternative/continuation to ENG 2001 for STEM streams."],
    sections: [
      { number: "A", openSeats: 6, maxEnroll: 26, waitlisted: 0, meeting: slot([0, 2], 10, 30), location: "TC 303", instructor: "Dr. Daniel Harper" },
      { number: "B", openSeats: 5, maxEnroll: 26, waitlisted: 0, meeting: slot([1, 3], 13, 30), location: "TC 304", instructor: "Dr. Claire Bennett" },
    ],
  },

  // --- MED: Biological Sciences, Bioinformatics, Biomedical Engineering, Clinical Medicine, Pharma ---
  {
    subject: "BIO",
    courseNumber: "1001",
    title: "General Biology",
    units: 3,
    requirements: ["School Package"],
    avgGpa: 3.44,
    ratingsCount: 114,
    prerequisites: null,
    description:
      "Cellular structure and metabolism, molecular genetics, evolution, organismal physiology, and ecological systems across modern life sciences.",
    instructors: ["Prof. Richard Ye", "Prof. Yang Du"],
    classNotes: ["School of Medicine foundation course with wet-lab sessions."],
    sections: [
      { number: "A", openSeats: 15, maxEnroll: 95, waitlisted: 0, meeting: slot([0, 2], 8, 30), location: "MED 101", instructor: "Prof. Yang Du" },
    ],
  },
  {
    subject: "BIM",
    courseNumber: "3001",
    title: "Bioinformatics",
    units: 3,
    requirements: ["Major Required", "Major Elective"],
    avgGpa: 3.53,
    ratingsCount: 62,
    prerequisites: "BIO 1001 General Biology and CSC 1001",
    description:
      "Sequence alignment algorithms, next-generation sequencing (NGS), RNA-seq expression analysis, epigenomics, microbiome analytics, and protein structure prediction.",
    instructors: ["Prof. Tzong-Yi Lee", "Prof. Hsien-Da Huang"],
    classNotes: ["Bridges computer science and genomics; Python/R labs included."],
    sections: [
      { number: "A", openSeats: 8, maxEnroll: 65, waitlisted: 0, meeting: slot([1, 3], 13, 30), location: "MED 204", instructor: "Prof. Hsien-Da Huang" },
    ],
  },
  {
    subject: "BME",
    courseNumber: "2001",
    title: "Human Anatomy and Physiology for Engineers",
    units: 4,
    requirements: ["Major Required"],
    avgGpa: 3.41,
    ratingsCount: 57,
    prerequisites: "BIO 1001 General Biology",
    description:
      "Integrated anatomical structure and quantitative physiological modeling of musculoskeletal, cardiovascular, neural, and respiratory systems for BME.",
    instructors: ["Prof. Guozhen Liu"],
    classNotes: ["4-unit core BME course including dedicated physiology lab."],
    sections: [
      { number: "A", openSeats: 9, maxEnroll: 60, waitlisted: 0, meeting: slot([0, 2], 13, 30), location: "MED 105", instructor: "Prof. Guozhen Liu" },
    ],
  },
  {
    subject: "MED",
    courseNumber: "1001",
    title: "Human Structure I",
    units: 4,
    requirements: ["Major Required"],
    avgGpa: 3.48,
    ratingsCount: 48,
    prerequisites: null,
    description:
      "Systemic human anatomy, histology, and embryology integrated with clinical imaging and case-based medical reasoning.",
    instructors: ["Prof. Davy Cheng", "Prof. Richard Ye"],
    classNotes: ["Restricted primarily to Clinical Medicine cohort."],
    sections: [
      { number: "A", openSeats: 6, maxEnroll: 50, waitlisted: 0, meeting: slot([1, 3], 8, 30), location: "MED 102", instructor: "Prof. Richard Ye" },
    ],
  },
  {
    subject: "MED",
    courseNumber: "1100",
    title: "Bioethics and Medical Professionalism",
    units: 2,
    requirements: ["Major Required", "GED: Self & Humanity"],
    avgGpa: 3.76,
    ratingsCount: 53,
    prerequisites: null,
    description:
      "Ethical principles in healthcare, informed consent, clinical trials, gene editing governance, AI in diagnostics, and doctor-patient communication.",
    instructors: ["Prof. Davy Cheng"],
    classNotes: ["2-unit seminar open to MED and interested humanities students."],
    sections: [
      { number: "A", openSeats: 11, maxEnroll: 60, waitlisted: 0, meeting: slot([4], 10, 30), location: "MED 201", instructor: "Prof. Davy Cheng" },
    ],
  },
  {
    subject: "PHM",
    courseNumber: "2001",
    title: "Principles of Pharmaceutical Science",
    units: 3,
    requirements: ["Major Required"],
    avgGpa: 3.49,
    ratingsCount: 46,
    prerequisites: "CHM 1001 General Chemistry and BIO 1001 General Biology",
    description:
      "Drug discovery pipelines, medicinal chemistry fundamentals, pharmacokinetics, receptor pharmacology, and modern biopharmaceutical formulation.",
    instructors: ["Prof. Yang Du"],
    classNotes: ["Core Pharmaceutical Science foundation."],
    sections: [
      { number: "A", openSeats: 10, maxEnroll: 60, waitlisted: 0, meeting: slot([2, 4], 15, 30), location: "MED 203", instructor: "Prof. Yang Du" },
    ],
  },

  // --- MUS: School of Music ---
  {
    subject: "MUS",
    courseNumber: "1110",
    title: "Materials and Structure of Music I",
    units: 3,
    requirements: ["Major Required", "Free Elective"],
    avgGpa: 3.74,
    ratingsCount: 49,
    prerequisites: null,
    description:
      "Diatonic harmony, voice leading, counterpoint, rhythmic organization, musical form, and ear-training foundations.",
    instructors: ["Prof. Xiaogang Ye", "Prof. Jin Zhang"],
    classNotes: ["Held at CUHK-SZ Conservatory of Music."],
    sections: [
      { number: "A", openSeats: 8, maxEnroll: 40, waitlisted: 0, meeting: slot([1, 3], 10, 30), location: "MUS 102", instructor: "Prof. Jin Zhang" },
    ],
  },
  {
    subject: "MUS",
    courseNumber: "2501",
    title: "Introduction to Historical Music",
    units: 3,
    requirements: ["Free Elective", "GED: Self & Humanity"],
    avgGpa: 3.81,
    ratingsCount: 77,
    prerequisites: null,
    description:
      "Listening-centered survey of Western and Chinese musical traditions from Baroque and Classical masterpieces to contemporary orchestral works.",
    instructors: ["Prof. Xiaogang Ye"],
    classNotes: ["Open to all undergraduates; no prior performance training required."],
    sections: [
      { number: "A", openSeats: 6, maxEnroll: 80, waitlisted: 0, meeting: slot([3], 15, 30), location: "MUS 201", instructor: "Prof. Xiaogang Ye" },
    ],
  },

  // --- University Core & General Education (GFH / GFN / ITE / GEA / GEB / GEC / GED / PED) ---
  {
    subject: "GFH",
    courseNumber: "1000",
    title: "In Dialogue with Humanity",
    units: 3,
    requirements: ["University Core"],
    avgGpa: 3.64,
    ratingsCount: 185,
    prerequisites: null,
    description:
      "Mandatory CUHK-SZ General Education Foundation seminar engaging with classic texts from Plato, Confucius, Zhuangzi, the Bible, and modern thinkers on human values and the good society.",
    instructors: ["Dr. Lin Mei", "Prof. Guohua Zhang"],
    classNotes: ["Mandatory University Core GE Foundation (3 units); includes weekly small-group seminar."],
    sections: [
      { number: "A", openSeats: 10, maxEnroll: 90, waitlisted: 0, meeting: slot([0, 2], 13, 30), location: "TA 202", instructor: "Dr. Lin Mei" },
      { number: "B", openSeats: 7, maxEnroll: 90, waitlisted: 0, meeting: slot([1, 3], 10, 30), location: "TA 204", instructor: "Prof. Guohua Zhang" },
    ],
  },
  {
    subject: "GFN",
    courseNumber: "1000",
    title: "In Dialogue with Nature",
    units: 3,
    requirements: ["University Core"],
    avgGpa: 3.61,
    ratingsCount: 179,
    prerequisites: null,
    description:
      "Mandatory CUHK-SZ General Education Foundation course examining scientific revolutions through original writings of Newton, Darwin, Einstein, and modern physicists on humanity's place in nature.",
    instructors: ["Prof. Xiang Zhang", "Dr. Yifan Wu"],
    classNotes: ["Mandatory University Core GE Foundation (3 units)."],
    sections: [
      { number: "A", openSeats: 12, maxEnroll: 90, waitlisted: 0, meeting: slot([1, 3], 13, 30), location: "TB 104", instructor: "Prof. Xiang Zhang" },
      { number: "B", openSeats: 9, maxEnroll: 90, waitlisted: 0, meeting: slot([2, 4], 10, 30), location: "TA 205", instructor: "Dr. Yifan Wu" },
    ],
  },
  {
    subject: "ITE",
    courseNumber: "1000",
    title: "Information Technology",
    units: 1,
    requirements: ["University Core"],
    avgGpa: 3.82,
    ratingsCount: 146,
    prerequisites: null,
    description:
      "Digital literacy, computational thinking, cybersecurity awareness, data ethics, and academic productivity tools for CUHK-SZ undergraduates.",
    instructors: ["Prof. Kinley Lam"],
    classNotes: ["1-unit University Core IT requirement; Pass/Fail grading."],
    sections: [
      { number: "A", openSeats: 24, maxEnroll: 150, waitlisted: 0, meeting: slot([4], 15, 30), location: "DY 102", instructor: "Prof. Kinley Lam" },
    ],
  },
  {
    subject: "GEA",
    courseNumber: "2102",
    title: "Chinese Philosophy and Contemporary Life",
    units: 3,
    requirements: ["GEA: Chinese Culture", "University Core"],
    avgGpa: 3.72,
    ratingsCount: 84,
    prerequisites: null,
    description:
      "Confucian, Daoist, and Buddhist philosophical traditions examined through modern ethical dilemmas, leadership, and personal cultivation.",
    instructors: ["Prof. Guohua Zhang"],
    classNotes: ["Satisfies CUHK-SZ GEA Chinese Culture requirement."],
    sections: [
      { number: "A", openSeats: 11, maxEnroll: 85, waitlisted: 0, meeting: slot([1], 13, 30), location: "ZX 101", instructor: "Prof. Guohua Zhang" },
    ],
  },
  {
    subject: "GEB",
    courseNumber: "2003",
    title: "New Perspectives from Archaeology on the World",
    units: 3,
    requirements: ["GEB: Nature, Science & Tech", "University Core"],
    avgGpa: 3.78,
    ratingsCount: 93,
    prerequisites: null,
    description:
      "Scientific methods in archaeology—radiocarbon dating, ancient DNA, remote sensing—illuminating early human civilizations and technological transitions.",
    instructors: ["Dr. Yifan Wu"],
    classNotes: ["Popular CUHK-SZ GEB course; Section A currently has an active waitlist."],
    sections: [
      { number: "A", openSeats: 0, maxEnroll: 80, waitlisted: 5, meeting: slot([2], 15, 30), location: "LIB 202", instructor: "Dr. Yifan Wu" },
    ],
  },
  {
    subject: "GEC",
    courseNumber: "2104",
    title: "Media, Culture and Digital Society",
    units: 3,
    requirements: ["GEC: Society & Culture", "University Core"],
    avgGpa: 3.74,
    ratingsCount: 79,
    prerequisites: null,
    description:
      "Algorithmic curation, social media ecosystems, digital journalism, platform economies, and cultural identity in the networked era.",
    instructors: ["Dr. Lin Mei"],
    classNotes: ["Satisfies CUHK-SZ GEC Society & Culture requirement."],
    sections: [
      { number: "A", openSeats: 13, maxEnroll: 85, waitlisted: 0, meeting: slot([0], 15, 30), location: "TXB 204", instructor: "Dr. Lin Mei" },
    ],
  },
  {
    subject: "GED",
    courseNumber: "2201",
    title: "Ethics, Technology and Human Values",
    units: 3,
    requirements: ["GED: Self & Humanity", "University Core"],
    avgGpa: 3.75,
    ratingsCount: 82,
    prerequisites: null,
    description:
      "Philosophical inquiry into autonomous systems, privacy, bioethics, meaningful work, and human agency in an age of rapid technological change.",
    instructors: ["Dr. Lin Mei", "Prof. Mingming Fan"],
    classNotes: ["Satisfies CUHK-SZ GED Self & Humanity requirement."],
    sections: [
      { number: "A", openSeats: 7, maxEnroll: 80, waitlisted: 0, meeting: slot([3], 13, 30), location: "LIB 204", instructor: "Dr. Lin Mei" },
    ],
  },
  {
    subject: "PED",
    courseNumber: "1002",
    title: "Physical Education: Swimming & Core Conditioning",
    units: 1,
    requirements: ["University Core"],
    avgGpa: 3.87,
    ratingsCount: 58,
    prerequisites: null,
    description:
      "Stroke mechanics, aquatic safety, endurance training, and functional core conditioning at CUHK-SZ Indoor Natatorium.",
    instructors: ["Coach Li Wei"],
    classNotes: ["1-unit University Core PE requirement."],
    sections: [
      { number: "A", openSeats: 12, maxEnroll: 35, waitlisted: 0, meeting: slot([2], 8, 30), location: "SC 102", instructor: "Coach Li Wei" },
    ],
  },
];

function buildDatasets() {
  const courses = [];
  const details = {};
  const analyticsCourses = [];

  let rank = 0;

  // Build Fall 2026 (Primary active planning term)
  for (const def of CANONICAL_COURSES) {
    const level = levelFromNumber(def.courseNumber);
    for (const sec of def.sections) {
      const id = `2026-Fall-${def.subject}-${def.courseNumber}-${sec.number}-1`;
      const enrolledCount = Math.max(0, sec.maxEnroll - sec.openSeats);
      const seed = `${id}-seed`;
      const gradeDist = makeGradeDistribution(def.avgGpa, seed);
      const enrollHist = makeEnrollmentHistory(enrolledCount, sec.maxEnroll, sec.waitlisted, seed);
      const primaryMeeting = {
        ...sec.meeting,
        location: sec.location,
        instructors: [sec.instructor],
      };

      const reservedSeats = makeReservedSeats(def, enrolledCount, sec.maxEnroll);
      const reservedCap = reservedSeats[0]?.maxEnroll ?? Math.round(sec.maxEnroll * 0.4);

      courses.push({
        id,
        rank,
        year: 2026,
        semester: "Fall",
        sessionId: "1",
        subject: def.subject,
        courseNumber: def.courseNumber,
        number: sec.number,
        title: def.title,
        unitsMin: def.units,
        unitsMax: def.units,
        allTimeAverageGrade: gradeDist.average,
        enrolledCount,
        maxEnroll: sec.maxEnroll,
        activeReservedMaxCount: reservedCap,
        ratingsCount: def.ratingsCount,
        level,
        requirements: def.requirements,
        meetings: [sec.meeting],
      });

      details[id] = {
        description: def.description,
        classNotes: def.classNotes,
        prerequisites: def.prerequisites,
        finalExam: getFinalExamCode(def),
        gradingBasis: getGradingBasis(def),
        ccn: `${4100 + rank * 7}`,
        waitlistedCount: sec.waitlisted,
        maxWaitlist: Math.max(15, sec.waitlisted + 10),
        enrolledCount,
        maxEnroll: sec.maxEnroll,
        activeReservedMaxCount: reservedCap,
        reservedSeats,
        primaryMeetings: [primaryMeeting],
        attendance: {
          count: def.ratingsCount,
          required: ["ENG", "CEC", "PED", "GFH", "GFN", "MED", "MUS"].includes(def.subject),
          ratio: ["ENG", "PED", "MED", "MUS"].includes(def.subject) ? 88 : 42,
        },
        recording: {
          count: Math.max(12, Math.round(def.ratingsCount * 0.85)),
          recorded: !["PED", "MUS"].includes(def.subject),
          ratio: ["PED", "MUS"].includes(def.subject) ? 0 : 84,
        },
        ratingsCount: def.ratingsCount,
        gradeDistribution: gradeDist,
        enrollmentHistory: enrollHist.map(({ day, enrolled, maxEnroll, waitlisted, pct, capacityDelta }) => ({
          day,
          enrolled,
          maxEnroll,
          waitlisted,
          pct,
          capacityDelta,
        })),
        sections: makeTutorials(def.subject, def.courseNumber, sec.number, seed),
      };

      rank++;
    }
  }

  // Also add Spring 2027 offerings for a broad subset of courses so switching semester feels rich
  const springCourses = CANONICAL_COURSES.filter((_, idx) => idx < 24 || idx % 2 === 0);
  let springRank = 0;
  for (const def of springCourses) {
    const level = levelFromNumber(def.courseNumber);
    // Keep up to 2 sections in Spring 2027
    for (const sec of def.sections.slice(0, 2)) {
      const id = `2027-Spring-${def.subject}-${def.courseNumber}-${sec.number}-1`;
      const openSeats = Math.max(2, sec.openSeats + 4);
      const maxEnroll = sec.maxEnroll;
      const enrolledCount = Math.max(0, maxEnroll - openSeats);
      const seed = `${id}-sp27`;
      const gradeDist = makeGradeDistribution(def.avgGpa, seed);
      const enrollHist = makeEnrollmentHistory(enrolledCount, maxEnroll, 0, seed);
      const primaryMeeting = {
        ...sec.meeting,
        location: sec.location,
        instructors: [sec.instructor],
      };
      const reservedSeats = makeReservedSeats(def, enrolledCount, maxEnroll);
      const reservedCap = reservedSeats[0]?.maxEnroll ?? Math.round(maxEnroll * 0.4);

      courses.push({
        id,
        rank: springRank,
        year: 2027,
        semester: "Spring",
        sessionId: "1",
        subject: def.subject,
        courseNumber: def.courseNumber,
        number: sec.number,
        title: def.title,
        unitsMin: def.units,
        unitsMax: def.units,
        allTimeAverageGrade: gradeDist.average,
        enrolledCount,
        maxEnroll,
        activeReservedMaxCount: reservedCap,
        ratingsCount: def.ratingsCount,
        level,
        requirements: def.requirements,
        meetings: [sec.meeting],
      });

      details[id] = {
        description: def.description,
        classNotes: def.classNotes,
        prerequisites: def.prerequisites,
        finalExam: getFinalExamCode(def),
        gradingBasis: getGradingBasis(def),
        ccn: `${5200 + springRank * 7}`,
        waitlistedCount: 0,
        maxWaitlist: 15,
        enrolledCount,
        maxEnroll,
        activeReservedMaxCount: reservedCap,
        reservedSeats,
        primaryMeetings: [primaryMeeting],
        attendance: { count: def.ratingsCount, required: false, ratio: 45 },
        recording: { count: Math.max(10, def.ratingsCount - 6), recorded: true, ratio: 86 },
        ratingsCount: def.ratingsCount,
        gradeDistribution: gradeDist,
        enrollmentHistory: enrollHist.map(({ day, enrolled, maxEnroll, waitlisted, pct, capacityDelta }) => ({
          day,
          enrolled,
          maxEnroll,
          waitlisted,
          pct,
          capacityDelta,
        })),
        sections: makeTutorials(def.subject, def.courseNumber, sec.number, seed),
      };

      springRank++;
    }
  }

  // Add Summer 2026 intensive offerings (University Core, GE, and foundational STEM/SME courses)
  const summerCodes = new Set([
    "CSC 1001", "CSC 3100", "MAT 1001", "MAT 1002", "MAT 2040", "STA 2001",
    "DDA 2001", "PHY 1001", "ECO 2011", "ECO 2021", "FIN 2010", "ACT 2111",
    "ENG 1001", "ENG 2001", "CHN 1001", "GFH 1000", "GFN 1000", "ITE 1000",
    "GEA 2000", "GEB 2301", "GEC 3102", "GED 2105", "PSY 2010", "PED 1001",
  ]);
  const summerCourses = CANONICAL_COURSES.filter((d) =>
    summerCodes.has(`${d.subject} ${d.courseNumber}`)
  );
  let summerRank = 0;
  for (const def of summerCourses) {
    const level = levelFromNumber(def.courseNumber);
    const sec = def.sections[0];
    const id = `2026-Summer-${def.subject}-${def.courseNumber}-${sec.number}-1`;
    const maxEnroll = Math.min(sec.maxEnroll, 70);
    const openSeats = Math.max(4, Math.round(maxEnroll * 0.25));
    const enrolledCount = Math.max(0, maxEnroll - openSeats);
    const seed = `${id}-su26`;
    const gradeDist = makeGradeDistribution(def.avgGpa + 0.04, seed);
    const enrollHist = makeEnrollmentHistory(enrolledCount, maxEnroll, 0, seed);
    const primaryMeeting = {
      ...sec.meeting,
      location: sec.location,
      instructors: [sec.instructor],
    };
    const reservedSeats = makeReservedSeats(def, enrolledCount, maxEnroll);
    const reservedCap = reservedSeats[0]?.maxEnroll ?? Math.round(maxEnroll * 0.4);

    courses.push({
      id,
      rank: summerRank,
      year: 2026,
      semester: "Summer",
      sessionId: "1",
      subject: def.subject,
      courseNumber: def.courseNumber,
      number: sec.number,
      title: def.title,
      unitsMin: def.units,
      unitsMax: def.units,
      allTimeAverageGrade: gradeDist.average,
      enrolledCount,
      maxEnroll,
      activeReservedMaxCount: reservedCap,
      ratingsCount: def.ratingsCount,
      level,
      requirements: def.requirements,
      meetings: [sec.meeting],
    });

    details[id] = {
      description: def.description,
      classNotes: [...def.classNotes, "CUHK-SZ 6-week Summer Session intensive schedule."],
      prerequisites: def.prerequisites,
      finalExam: getFinalExamCode(def),
      gradingBasis: getGradingBasis(def),
      ccn: `${6300 + summerRank * 7}`,
      waitlistedCount: 0,
      maxWaitlist: 15,
      enrolledCount,
      maxEnroll,
      activeReservedMaxCount: reservedCap,
      reservedSeats,
      primaryMeetings: [primaryMeeting],
      attendance: { count: def.ratingsCount, required: false, ratio: 52 },
      recording: { count: Math.max(10, def.ratingsCount - 8), recorded: true, ratio: 88 },
      ratingsCount: def.ratingsCount,
      gradeDistribution: gradeDist,
      enrollmentHistory: enrollHist.map(({ day, enrolled, maxEnroll, waitlisted, pct, capacityDelta }) => ({
        day,
        enrolled,
        maxEnroll,
        waitlisted,
        pct,
        capacityDelta,
      })),
      sections: [],
    };

    summerRank++;
  }

  // Build Analytics Dataset (1 entry per unique course code, multi-term history)
  const histTerms = [
    { semester: "Fall", year: 2026 },
    { semester: "Spring", year: 2027 },
    { semester: "Spring", year: 2026 },
    { semester: "Fall", year: 2025 },
    { semester: "Spring", year: 2025 },
    { semester: "Fall", year: 2024 },
  ];

  CANONICAL_COURSES.forEach((def, idx) => {
    const code = `${def.subject} ${def.courseNumber}`;
    const firstSec = def.sections[0];
    const enrolledCount = Math.max(0, firstSec.maxEnroll - firstSec.openSeats);
    const gradeDist = makeGradeDistribution(def.avgGpa, `analytics-${code}`);
    const fallHist = makeEnrollmentHistory(enrolledCount, firstSec.maxEnroll, firstSec.waitlisted, `enr-f26-${code}`);
    const sp26Enr = Math.min(firstSec.maxEnroll, Math.round(firstSec.maxEnroll * 0.92));
    const sp26Hist = makeEnrollmentHistory(sp26Enr, firstSec.maxEnroll, 2, `enr-s26-${code}`);

    const offerings = histTerms.map((t, tIdx) => ({
      semester: t.semester,
      year: t.year,
      sessionId: "1",
      sectionNumber: firstSec.number,
      instructors: [def.instructors[tIdx % def.instructors.length]],
    }));

    analyticsCourses.push({
      courseId: String(410000 + idx),
      subject: def.subject,
      courseNumber: def.courseNumber,
      code,
      title: def.title,
      unitsMin: def.units,
      unitsMax: def.units,
      ratingsCount: def.ratingsCount,
      enrolledCount,
      maxEnroll: firstSec.maxEnroll,
      allTimeAverage: gradeDist.average,
      allTimeDistribution: gradeDist.distribution,
      offerings,
      realHistories: {
        "Fall 2026": {
          enrolledCount,
          maxEnroll: firstSec.maxEnroll,
          waitlistedCount: firstSec.waitlisted,
          history: fallHist,
        },
        "Spring 2026": {
          enrolledCount: sp26Enr,
          maxEnroll: firstSec.maxEnroll,
          waitlistedCount: 2,
          history: sp26Hist,
        },
      },
    });
  });

  const fallCount = courses.filter((c) => c.semester === "Fall" && c.year === 2026).length;
  const springCount = courses.filter((c) => c.semester === "Spring" && c.year === 2027).length;
  const summerCount = courses.filter((c) => c.semester === "Summer" && c.year === 2026).length;

  const catalogDataset = {
    departments: DEPARTMENTS,
    semesters: SEMESTERS,
    requirementsList: REQUIREMENTS_LIST,
    levelsList: LEVELS_LIST,
    totals: {
      "Fall 2026": fallCount,
      "Spring 2027": springCount,
      "Summer 2026": summerCount,
    },
    courses,
    details,
  };

  const analyticsDataset = {
    courses: analyticsCourses,
  };

  fs.writeFileSync(
    path.join(OUT_DIR, "catalog-data.json"),
    JSON.stringify(catalogDataset, null, 2) + "\n",
    "utf8"
  );
  fs.writeFileSync(
    path.join(OUT_DIR, "analytics-data.json"),
    JSON.stringify(analyticsDataset, null, 2) + "\n",
    "utf8"
  );

  // Split compact runtime datasets so routes only bundle the slices they actually need
  const indexedCourses = courses.map((course) => {
    const det = details[course.id];
    const enrichedMeetings =
      det?.primaryMeetings && det.primaryMeetings.length > 0
        ? det.primaryMeetings
        : course.meetings;
    return {
      ...course,
      meetings: enrichedMeetings,
      ccn: det?.ccn ?? null,
      waitlistedCount: det?.waitlistedCount ?? 0,
      maxWaitlist: det?.maxWaitlist ?? 0,
    };
  });

  const catalogIndex = {
    departments: DEPARTMENTS,
    semesters: SEMESTERS,
    requirementsList: REQUIREMENTS_LIST,
    levelsList: LEVELS_LIST,
    totals: catalogDataset.totals,
    courses: indexedCourses,
  };

  const analyticsGrades = {
    courses: analyticsCourses.map((c) => {
      const { realHistories: _ignored, ...rest } = c;
      void _ignored;
      return rest;
    }),
  };

  const analyticsHistories = Object.fromEntries(
    analyticsCourses.map((c) => [c.code, c.realHistories])
  );

  fs.writeFileSync(
    path.join(OUT_DIR, "catalog-index.json"),
    JSON.stringify(catalogIndex),
    "utf8"
  );
  fs.writeFileSync(
    path.join(OUT_DIR, "catalog-details.json"),
    JSON.stringify(details),
    "utf8"
  );
  fs.writeFileSync(
    path.join(OUT_DIR, "analytics-grades.json"),
    JSON.stringify(analyticsGrades),
    "utf8"
  );
  fs.writeFileSync(
    path.join(OUT_DIR, "analytics-histories.json"),
    JSON.stringify(analyticsHistories),
    "utf8"
  );

  console.log(
    `Generated CUHK-SZ datasets: ${courses.length} catalog offerings (${fallCount} Fall 2026, ${springCount} Spring 2027, ${summerCount} Summer 2026), ${Object.keys(details).length} details, ${analyticsCourses.length} analytics courses (+ split runtime JSONs).`
  );
}

buildDatasets();
