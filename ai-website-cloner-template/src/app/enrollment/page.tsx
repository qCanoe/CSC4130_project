import { Suspense } from "react";
import type { Metadata } from "next";
import { EnrollmentPageClient } from "@/components/sites/berkeleytime/EnrollmentPageClient";

export const metadata: Metadata = {
  title: "Enrollment | Berkeleytime",
  description:
    "Track and compare historical UC Berkeley course enrollment curves, phase milestones, and seating capacity changes.",
};

export default function EnrollmentPage() {
  return (
    <Suspense fallback={null}>
      <EnrollmentPageClient />
    </Suspense>
  );
}
