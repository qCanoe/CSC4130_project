import { Suspense } from "react";
import type { Metadata } from "next";
import { GradtrakDashboardClient } from "@/components/sites/berkeleytime/GradtrakDashboardClient";

export const metadata: Metadata = {
  title: "GradTrak | Berkeleytime",
  description:
    "Plan your 4-year UC Berkeley degree roadmap, track UC/College/Major requirements, and organize semesters with Berkeleytime GradTrak.",
};

export default function GradtrakDashboardPage() {
  return (
    <Suspense fallback={null}>
      <GradtrakDashboardClient />
    </Suspense>
  );
}
