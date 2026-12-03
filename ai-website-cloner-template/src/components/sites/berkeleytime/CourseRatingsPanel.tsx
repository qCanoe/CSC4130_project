"use client";

import { useMemo, useState } from "react";
import type { CatalogCourse, CourseDetailData } from "@/lib/berkeleytime/types";
import { PersonIcon, StarIcon, VideoCameraIcon } from "./icons";

interface CourseRatingsPanelProps {
  course: CatalogCourse;
  detail: CourseDetailData;
}

interface SimulatedReview {
  id: string;
  term: string;
  gradeReceived: string;
  overall: number;
  difficulty: number;
  workloadHours: number;
  comment: string;
  tags: string[];
  helpful: number;
}

interface SimulatedRatingsSummary {
  totalCount: number;
  overall: number;
  usefulness: number;
  difficulty: number;
  workloadHours: number;
  recommendPct: number;
  starBreakdown: Array<{ star: number; count: number; pct: number }>;
  reviews: SimulatedReview[];
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createPrng(seed: number): () => number {
  let s = seed || 1;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

function buildSimulatedRatings(
  course: CatalogCourse,
  detail: CourseDetailData
): SimulatedRatingsSummary {
  const totalCount = detail.ratingsCount || course.ratingsCount || 0;
  const seed = hashSeed(`${course.subject}-${course.courseNumber}-${course.title}`);
  const rand = createPrng(seed);

  const avgGpa = detail.gradeDistribution?.average ?? course.allTimeAverageGrade ?? 3.45;
  const gpaDelta = (avgGpa - 3.35) * 0.65;
  const isUpper =
    course.level.toLowerCase().includes("upper") ||
    course.level.toLowerCase().includes("grad") ||
    parseInt(course.courseNumber, 10) >= 3000;
  const units = course.unitsMax || course.unitsMin || 3;

  const overall = round1(clamp(3.85 + gpaDelta + (rand() - 0.45) * 0.75, 2.8, 4.9));
  const usefulness = round1(clamp(overall + (rand() - 0.45) * 0.55, 2.9, 4.9));
  const difficulty = round1(
    clamp(3.0 + (isUpper ? 0.45 : -0.15) - gpaDelta * 0.6 + (rand() - 0.5) * 0.9, 1.8, 4.8)
  );
  const workloadHours = round1(
    clamp(units * 2.1 + (isUpper ? 1.5 : 0) + (difficulty - 3) * 1.4 + (rand() - 0.5) * 1.6, 3.0, 14.5)
  );
  const recommendPct = Math.round(clamp(54 + (overall - 2.8) * 20 + (rand() - 0.5) * 6, 52, 97));

  // Distribute star counts consistently around the overall rating
  const rawWeights = [5, 4, 3, 2, 1].map((star) => {
    const dist = Math.abs(star - overall);
    return Math.exp(-dist * dist * 0.85) + 0.04 * rand();
  });
  const weightSum = rawWeights.reduce((acc, w) => acc + w, 0);

  let assigned = 0;
  const starBreakdown = [5, 4, 3, 2, 1].map((star, idx) => {
    const count =
      totalCount === 0
        ? 0
        : idx === 4
          ? Math.max(0, totalCount - assigned)
          : Math.round((rawWeights[idx] / weightSum) * totalCount);
    assigned += count;
    const pct = totalCount > 0 ? Math.round((count / totalCount) * 100) : 0;
    return { star, count, pct };
  });

  // Normalize rounding overshoot if any
  if (totalCount > 0) {
    const sum = starBreakdown.reduce((s, b) => s + b.count, 0);
    if (sum !== totalCount) {
      starBreakdown[0].count = Math.max(0, starBreakdown[0].count + (totalCount - sum));
      starBreakdown[0].pct = Math.round((starBreakdown[0].count / totalCount) * 100);
    }
  }

  const instructor =
    detail.primaryMeetings[0]?.instructors?.[0] || "the instructor";
  const courseCode = `${course.subject} ${course.courseNumber}`;
  const isRecorded = detail.recording?.recorded ?? true;
  const isAttendanceReq = detail.attendance?.required ?? false;

  const reviewTemplates: Array<{
    term: string;
    gradeReceived: string;
    overallOffset: number;
    diffOffset: number;
    comment: string;
    tags: string[];
  }> = [
    {
      term: "Fall 2025",
      gradeReceived: avgGpa >= 3.5 ? "A" : "A-",
      overallOffset: 0.4,
      diffOffset: -0.2,
      comment: `Well-structured coverage of ${course.title.toLowerCase()}. ${instructor} explains core concepts clearly, and the assignments directly prepare you for the midterm and final. ${
        isRecorded
          ? "Lecture recordings make exam review much easier."
          : "Taking steady notes in class helps a lot since lectures aren't always recorded."
      }`,
      tags: ["Clear lectures", "Fair grading", isRecorded ? "Recorded lectures" : "In-class notes"],
    },
    {
      term: "Spring 2025",
      gradeReceived: avgGpa >= 3.4 ? "A-" : "B+",
      overallOffset: -0.1,
      diffOffset: 0.3,
      comment: `Solid ${courseCode} offering with practical problem sets. Workload picks up around midterms and project deadlines, so starting assignments early is worth it. ${
        isAttendanceReq
          ? "Attendance counts toward participation, so don't skip sessions."
          : "Attendance isn't strictly enforced, though tutorials are very helpful."
      }`,
      tags: [
        difficulty >= 3.5 ? "Challenging exams" : "Manageable workload",
        "Helpful tutorials",
        isAttendanceReq ? "Attendance matters" : "Flexible attendance",
      ],
    },
    {
      term: "Fall 2024",
      gradeReceived: avgGpa >= 3.6 ? "A" : "B+",
      overallOffset: 0.2,
      diffOffset: 0,
      comment: `One of the more rewarding classes in ${course.subject}. Expect around ${Math.round(
        workloadHours
      )} hours a week including readings and homework. Grading rubric is transparent and office hours are responsive.`,
      tags: ["Transparent rubric", "Good office hours", "Worth taking"],
    },
  ];

  const reviews: SimulatedReview[] =
    totalCount === 0
      ? []
      : reviewTemplates.map((tpl, idx) => ({
          id: `${course.id}-rev-${idx}`,
          term: tpl.term,
          gradeReceived: tpl.gradeReceived,
          overall: Math.round(clamp(overall + tpl.overallOffset, 1, 5)),
          difficulty: round1(clamp(difficulty + tpl.diffOffset, 1, 5)),
          workloadHours: round1(clamp(workloadHours + (idx - 1) * 1.2, 2, 16)),
          comment: tpl.comment,
          tags: tpl.tags,
          helpful: Math.max(2, Math.round((totalCount * (0.18 - idx * 0.04)) + rand() * 5)),
        }));

  return {
    totalCount,
    overall,
    usefulness,
    difficulty,
    workloadHours,
    recommendPct,
    starBreakdown,
    reviews,
  };
}

function StarRow({ rating, size = 14 }: { rating: number; size?: number }) {
  const filled = Math.round(rating);
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((idx) => (
        <StarIcon
          key={idx}
          size={size}
          className={
            idx <= filled
              ? "fill-[var(--amber-400)] text-[var(--amber-500)]"
              : "text-[var(--label-color)]"
          }
        />
      ))}
    </span>
  );
}

export function CourseRatingsPanel({ course, detail }: CourseRatingsPanelProps) {
  const baseSummary = useMemo(
    () => buildSimulatedRatings(course, detail),
    [course, detail]
  );

  const [userReviews, setUserReviews] = useState<SimulatedReview[]>([]);
  const [helpfulVotes, setHelpfulVotes] = useState<Record<string, boolean>>({});
  const [composerOpen, setComposerOpen] = useState(false);
  const [draftOverall, setDraftOverall] = useState(5);
  const [draftDifficulty, setDraftDifficulty] = useState(3);
  const [draftWorkload, setDraftWorkload] = useState(6);
  const [draftComment, setDraftComment] = useState("");

  const allReviews = useMemo(
    () => [...userReviews, ...baseSummary.reviews],
    [userReviews, baseSummary.reviews]
  );

  const effectiveTotal = baseSummary.totalCount + userReviews.length;
  const effectiveOverall =
    effectiveTotal === 0
      ? 0
      : round1(
          (baseSummary.overall * baseSummary.totalCount +
            userReviews.reduce((sum, r) => sum + r.overall, 0)) /
            effectiveTotal
        );

  const handleToggleHelpful = (id: string) => {
    setHelpfulVotes((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draftComment.trim();
    const newReview: SimulatedReview = {
      id: `user-${Date.now()}`,
      term: `${course.semester} ${course.year}`,
      gradeReceived: "Current",
      overall: draftOverall,
      difficulty: draftDifficulty,
      workloadHours: draftWorkload,
      comment:
        trimmed ||
        `Rated ${draftOverall}/5 overall with ${draftDifficulty}/5 difficulty (~${draftWorkload} hrs/week).`,
      tags: ["Your simulated rating"],
      helpful: 0,
    };
    setUserReviews((prev) => [newReview, ...prev]);
    setDraftComment("");
    setComposerOpen(false);
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Main Ratings Summary Card */}
      <div className="rounded-[8px] border border-[var(--border-color)] bg-[var(--foreground-color)] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <h3 className="m-0 text-[18px] font-medium leading-6 text-[var(--heading-color)]">
                Student Ratings
              </h3>
              <span className="rounded-[4px] border border-[var(--border-color)] bg-[var(--backdrop-color)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--paragraph-color)]">
                Simulated
              </span>
            </div>
            <p className="m-0 text-[13px] text-[var(--label-color)]">
              {effectiveTotal > 0
                ? `Based on ${effectiveTotal.toLocaleString()} simulated student responses for ${course.subject} ${course.courseNumber}`
                : `No simulated student ratings yet for ${course.subject} ${course.courseNumber}`}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setComposerOpen((v) => !v)}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[4px] border border-[var(--border-color)] bg-[var(--foreground-color)] px-3 text-[13px] font-medium text-[var(--paragraph-color)] cursor-pointer transition-colors hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)]"
          >
            <StarIcon size={13} />
            <span>{composerOpen ? "Close form" : "Rate this class"}</span>
          </button>
        </div>

        {/* Inline Simulated Rating Composer */}
        {composerOpen && (
          <form
            onSubmit={handleSubmitReview}
            className="mb-6 rounded-[6px] border border-[var(--border-color)] bg-[var(--backdrop-color)]/60 p-4"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <div className="mb-1.5 text-[12px] font-medium text-[var(--heading-color)]">
                  Overall ({draftOverall}/5)
                </div>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setDraftOverall(star)}
                      aria-label={`Rate ${star} out of 5`}
                      className="rounded p-1 cursor-pointer hover:bg-[var(--button-hover-color)]"
                    >
                      <StarIcon
                        size={18}
                        className={
                          star <= draftOverall
                            ? "fill-[var(--amber-400)] text-[var(--amber-500)]"
                            : "text-[var(--label-color)]"
                        }
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="pp-rating-difficulty"
                  className="mb-1.5 block text-[12px] font-medium text-[var(--heading-color)]"
                >
                  Difficulty ({draftDifficulty}/5)
                </label>
                <input
                  id="pp-rating-difficulty"
                  type="range"
                  min={1}
                  max={5}
                  step={1}
                  value={draftDifficulty}
                  onChange={(e) => setDraftDifficulty(Number(e.target.value))}
                  className="w-full accent-[var(--blue-500)]"
                />
              </div>

              <div>
                <label
                  htmlFor="pp-rating-workload"
                  className="mb-1.5 block text-[12px] font-medium text-[var(--heading-color)]"
                >
                  Workload ({draftWorkload} hrs/wk)
                </label>
                <input
                  id="pp-rating-workload"
                  type="range"
                  min={2}
                  max={16}
                  step={1}
                  value={draftWorkload}
                  onChange={(e) => setDraftWorkload(Number(e.target.value))}
                  className="w-full accent-[var(--blue-500)]"
                />
              </div>
            </div>

            <div className="mt-3">
              <textarea
                rows={2}
                value={draftComment}
                onChange={(e) => setDraftComment(e.target.value)}
                placeholder="Share a quick takeaway on lectures, workload, or exams (optional)..."
                className="w-full resize-none rounded-[6px] border border-[var(--border-color)] bg-[var(--foreground-color)] px-3 py-2 text-[13px] text-[var(--heading-color)] placeholder:text-[var(--label-color)] focus:border-[var(--blue-500)] focus:outline-none"
              />
            </div>

            <div className="mt-3 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                className="inline-flex h-8 items-center rounded-[4px] border border-[var(--border-color)] px-3 text-[13px] font-medium text-[var(--paragraph-color)] cursor-pointer hover:bg-[var(--button-hover-color)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex h-8 items-center rounded-[4px] bg-[var(--blue-500)] px-3.5 text-[13px] font-medium text-white cursor-pointer hover:bg-[var(--blue-hover)]"
              >
                Submit rating
              </button>
            </div>
          </form>
        )}

        {effectiveTotal === 0 ? (
          <div className="flex h-[180px] flex-col items-center justify-center text-center">
            <p className="m-0 text-[15px] font-medium text-[var(--heading-color)]">
              No ratings yet
            </p>
            <p className="mt-1.5 max-w-[360px] text-[13px] text-[var(--paragraph-color)]">
              Be the first to submit a simulated rating for this class.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-[220px_1fr]">
            {/* Left: Overall Score + Star Breakdown */}
            <div className="flex flex-col gap-4 md:border-r md:border-[var(--border-color)] md:pr-6">
              <div>
                <div className="flex items-baseline gap-2">
                  <span className="text-[32px] font-bold leading-none tracking-[-0.02em] text-[var(--heading-color)] tabular-nums">
                    {effectiveOverall.toFixed(1)}
                  </span>
                  <span className="text-[13px] text-[var(--label-color)]">/ 5.0</span>
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <StarRow rating={effectiveOverall} size={14} />
                  <span className="text-[12px] text-[var(--paragraph-color)] tabular-nums">
                    {baseSummary.recommendPct}% recommend
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                {baseSummary.starBreakdown.map((row) => (
                  <div
                    key={row.star}
                    className="flex items-center gap-2 text-[12px] text-[var(--paragraph-color)] tabular-nums"
                  >
                    <span className="w-3 shrink-0 text-right font-medium text-[var(--heading-color)]">
                      {row.star}
                    </span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--backdrop-color)]">
                      <div
                        className="h-full rounded-full bg-[var(--blue-500)] transition-all duration-300"
                        style={{ width: `${row.pct}%` }}
                      />
                    </div>
                    <span className="w-8 shrink-0 text-right text-[var(--label-color)]">
                      {row.pct}%
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: Rating Dimensions + Class Requirements */}
            <div className="flex flex-col justify-between gap-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {/* Usefulness */}
                <div className="rounded-[6px] border border-[var(--border-color)] bg-[var(--backdrop-color)]/40 p-3.5">
                  <div className="text-[12px] font-medium text-[var(--paragraph-color)]">
                    Usefulness
                  </div>
                  <div className="mt-1 flex items-baseline gap-1">
                    <span className="text-[20px] font-semibold text-[var(--heading-color)] tabular-nums">
                      {baseSummary.usefulness.toFixed(1)}
                    </span>
                    <span className="text-[12px] text-[var(--label-color)]">/ 5</span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--border-color)]">
                    <div
                      className="h-full rounded-full bg-[var(--emerald-500)]"
                      style={{ width: `${(baseSummary.usefulness / 5) * 100}%` }}
                    />
                  </div>
                </div>

                {/* Difficulty */}
                <div className="rounded-[6px] border border-[var(--border-color)] bg-[var(--backdrop-color)]/40 p-3.5">
                  <div className="text-[12px] font-medium text-[var(--paragraph-color)]">
                    Difficulty
                  </div>
                  <div className="mt-1 flex items-baseline gap-1">
                    <span className="text-[20px] font-semibold text-[var(--heading-color)] tabular-nums">
                      {baseSummary.difficulty.toFixed(1)}
                    </span>
                    <span className="text-[12px] text-[var(--label-color)]">/ 5</span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--border-color)]">
                    <div
                      className="h-full rounded-full bg-[var(--amber-500)]"
                      style={{ width: `${(baseSummary.difficulty / 5) * 100}%` }}
                    />
                  </div>
                </div>

                {/* Workload */}
                <div className="rounded-[6px] border border-[var(--border-color)] bg-[var(--backdrop-color)]/40 p-3.5">
                  <div className="text-[12px] font-medium text-[var(--paragraph-color)]">
                    Workload
                  </div>
                  <div className="mt-1 flex items-baseline gap-1">
                    <span className="text-[20px] font-semibold text-[var(--heading-color)] tabular-nums">
                      {baseSummary.workloadHours.toFixed(1)}
                    </span>
                    <span className="text-[12px] text-[var(--label-color)]">hrs / wk</span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--border-color)]">
                    <div
                      className="h-full rounded-full bg-[var(--blue-500)]"
                      style={{
                        width: `${Math.min(100, (baseSummary.workloadHours / 15) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Class Requirements Consensus */}
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[var(--border-color)] pt-4 text-[13px] text-[var(--paragraph-color)]">
                <div className="inline-flex items-center gap-2">
                  <PersonIcon size={15} className="shrink-0 text-[var(--label-color)]" />
                  <span>
                    {detail.attendance
                      ? `${detail.attendance.required ? "Attendance Required" : "Attendance Optional"} (${detail.attendance.ratio}%)`
                      : "Attendance Optional (simulated)"}
                  </span>
                </div>
                <div className="inline-flex items-center gap-2">
                  <VideoCameraIcon size={15} className="shrink-0 text-[var(--label-color)]" />
                  <span>
                    {detail.recording
                      ? `${detail.recording.recorded ? "Lectures Recorded" : "Lectures Not Recorded"} (${detail.recording.ratio}%)`
                      : "Lectures Recorded (simulated)"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Simulated Peer Reviews */}
      {allReviews.length > 0 && (
        <div className="rounded-[8px] border border-[var(--border-color)] bg-[var(--foreground-color)] p-6">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h4 className="m-0 text-[15px] font-semibold text-[var(--heading-color)]">
              Student Reviews
            </h4>
            <span className="text-[12px] text-[var(--label-color)]">
              Showing {allReviews.length} representative responses
            </span>
          </div>

          <div className="flex flex-col divide-y divide-[var(--border-color)]">
            {allReviews.map((rev) => {
              const voted = Boolean(helpfulVotes[rev.id]);
              return (
                <article key={rev.id} className="py-4 first:pt-1 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <StarRow rating={rev.overall} size={13} />
                      <span className="text-[13px] font-medium text-[var(--heading-color)]">
                        {rev.term}
                      </span>
                      <span className="text-[12px] text-[var(--label-color)]">
                        Grade: {rev.gradeReceived}
                      </span>
                      <span className="text-[12px] text-[var(--label-color)] tabular-nums">
                        Difficulty {rev.difficulty}/5 · {rev.workloadHours} hrs/wk
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleToggleHelpful(rev.id)}
                      aria-pressed={voted}
                      className={`inline-flex h-7 items-center gap-1 rounded-[4px] border px-2 text-[12px] font-medium cursor-pointer transition-colors ${
                        voted
                          ? "border-[var(--blue-500)] bg-[var(--blue-500-20)] text-[var(--blue-500)]"
                          : "border-[var(--border-color)] text-[var(--paragraph-color)] hover:bg-[var(--button-hover-color)] hover:text-[var(--heading-color)]"
                      }`}
                    >
                      <span>Helpful</span>
                      <span className="tabular-nums">({rev.helpful + (voted ? 1 : 0)})</span>
                    </button>
                  </div>

                  <p className="mt-2 mb-0 max-w-[70ch] text-[14px] leading-[1.6] text-[var(--paragraph-color)]">
                    {rev.comment}
                  </p>

                  {rev.tags.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {rev.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-[4px] bg-[var(--backdrop-color)] px-2 py-0.5 text-[12px] text-[var(--paragraph-color)]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
