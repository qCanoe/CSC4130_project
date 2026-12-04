import { Suspense } from "react";
import type { Metadata } from "next";
import { GradesPageClient } from "@/components/sites/berkeleytime/GradesPageClient";

export const metadata: Metadata = {
  title: "Grades | PlanPlayground",
  description:
    "Explore and compare historical grade distributions across CUHK-SZ courses, semesters, and instructors in PlanPlayground.",
};

export default function GradesPage() {
  return (
    <Suspense fallback={null}>
      <GradesPageClient />
    </Suspense>
  );
}
