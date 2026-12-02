import { Suspense } from "react";
import type { Metadata } from "next";
import { GradesPageClient } from "@/components/sites/berkeleytime/GradesPageClient";

export const metadata: Metadata = {
  title: "Grades | Berkeleytime",
  description:
    "Explore and compare historical grade distributions across UC Berkeley courses, semesters, and instructors.",
};

export default function GradesPage() {
  return (
    <Suspense fallback={null}>
      <GradesPageClient />
    </Suspense>
  );
}
