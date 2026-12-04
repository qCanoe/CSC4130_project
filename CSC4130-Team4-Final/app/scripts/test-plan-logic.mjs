import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const catalog = JSON.parse(
  fs.readFileSync(path.join(ROOT, "src/lib/berkeleytime/catalog-data.json"), "utf8")
);
const analytics = JSON.parse(
  fs.readFileSync(path.join(ROOT, "src/lib/berkeleytime/analytics-data.json"), "utf8")
);

function parseMin(t) {
  const [h, m] = t.split(":").map((n) => parseInt(n, 10));
  return h * 60 + m;
}

function meetingsOverlap(mA, mB) {
  const sA = parseMin(mA.startTime);
  const eA = parseMin(mA.endTime);
  const sB = parseMin(mB.startTime);
  const eB = parseMin(mB.endTime);
  for (let d = 0; d < 7; d++) {
    if (mA.days[d] && mB.days[d] && sA < eB && sB < eA) return true;
  }
  return false;
}

test("All 5 base starting-week classes match catalog.ts times", () => {
  const expectedBase = [
    ["CSC", "4130", [0, 2], "08:30:00", "09:50:00"],
    ["CSC", "3170", [0, 3], "10:30:00", "11:50:00"],
    ["ENG", "2001", [1], "15:30:00", "16:50:00"],
    ["CEC", "3000", [2], "15:30:00", "16:50:00"],
    ["GEA", "2000", [4], "13:30:00", "14:50:00"],
  ];

  for (const [subj, num, days, start, end] of expectedBase) {
    const course = catalog.courses.find(
      (c) =>
        c.year === 2026 &&
        c.semester === "Fall" &&
        c.subject === subj &&
        c.courseNumber === num &&
        c.number === "A"
    );
    assert.ok(course, `Missing base course ${subj} ${num} #A`);
    assert.equal(course.meetings[0].startTime, start);
    assert.equal(course.meetings[0].endTime, end);
    for (const d of days) {
      assert.equal(course.meetings[0].days[d], true, `${subj} ${num} should meet on day ${d}`);
    }
  }
});

test("CSC 3150 sections A-E match exact Assignment 2 seats, waitlists, and locked overlap", () => {
  const csc3170 = catalog.courses.find((c) => c.id === "2026-Fall-CSC-3170-A-1");
  assert.ok(csc3170, "CSC 3170 missing");

  const expected = {
    A: { open: 6, wl: 0, clash3170: false },
    B: { open: 3, wl: 0, clash3170: false },
    C: { open: 4, wl: 0, clash3170: true },
    D: { open: 2, wl: 0, clash3170: false },
    E: { open: 0, wl: 7, clash3170: false },
  };

  for (const [sec, exp] of Object.entries(expected)) {
    const c = catalog.courses.find((x) => x.id === `2026-Fall-CSC-3150-${sec}-1`);
    assert.ok(c, `Missing CSC 3150 #${sec}`);
    const detail = catalog.details[c.id];
    assert.ok(detail, `Missing detail for CSC 3150 #${sec}`);
    assert.equal(c.maxEnroll - c.enrolledCount, exp.open, `Open seats mismatch for #${sec}`);
    assert.equal(detail.waitlistedCount, exp.wl, `Waitlist mismatch for #${sec}`);
    assert.equal(
      meetingsOverlap(c.meetings[0], csc3170.meetings[0]),
      exp.clash3170,
      `Overlap check mismatch for #${sec} vs CSC 3170`
    );
  }
});

test("All full waitlisted courses from catalog.ts exist with exact waitlist counts", () => {
  const waitlists = [
    ["2026-Fall-CSC-3150-E-1", 7],
    ["2026-Fall-CSC-4001-B-1", 4],
    ["2026-Fall-DDA-3020-A-1", 11],
  ];
  for (const [id, wl] of waitlists) {
    const course = catalog.courses.find((c) => c.id === id);
    assert.ok(course, `Missing waitlisted course ${id}`);
    assert.equal(course.maxEnroll - course.enrolledCount, 0);
    assert.equal(catalog.details[id].waitlistedCount, wl);
  }
});

test("Every catalog course has matching detail and analytics coverage", () => {
  const analyticsCodes = new Set(analytics.courses.map((c) => c.code));
  assert.equal(analyticsCodes.size, analytics.courses.length, "Duplicate course codes in analytics");
  const seenIds = new Set();
  for (const c of catalog.courses) {
    assert.ok(!seenIds.has(c.id), `Duplicate catalog id ${c.id}`);
    seenIds.add(c.id);
    assert.ok(catalog.details[c.id], `Missing detail for ${c.id}`);
    assert.ok(
      analyticsCodes.has(`${c.subject} ${c.courseNumber}`),
      `Missing analytics entry for ${c.subject} ${c.courseNumber}`
    );
  }
});

test("Expanded CUHK-SZ catalog covers all departments and Fall/Spring/Summer terms", () => {
  const fallSubjects = new Set(
    catalog.courses.filter((c) => c.semester === "Fall" && c.year === 2026).map((c) => c.subject)
  );
  for (const dept of catalog.departments) {
    assert.ok(fallSubjects.has(dept.code), `Department ${dept.code} has no Fall 2026 courses`);
  }
  assert.ok(catalog.totals["Fall 2026"] >= 100, "Expected rich Fall 2026 catalog");
  assert.ok(catalog.totals["Spring 2027"] >= 50, "Expected rich Spring 2027 catalog");
  assert.ok(catalog.totals["Summer 2026"] >= 20, "Expected Summer 2026 offerings");
});
