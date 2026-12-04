import { Suspense } from "react";
import type { Metadata } from "next";
import { EnrollmentPageClient } from "@/components/sites/berkeleytime/EnrollmentPageClient";

export const metadata: Metadata = {
  title: "Enrollment | PlanPlayground",
  description:
    "Track and compare historical CUHK-SZ course enrollment curves, SIS phase milestones, and seating capacity changes in PlanPlayground.",
};

export default function EnrollmentPage() {
  return (
    <Suspense fallback={null}>
      <EnrollmentPageClient />
    </Suspense>
  );
}
