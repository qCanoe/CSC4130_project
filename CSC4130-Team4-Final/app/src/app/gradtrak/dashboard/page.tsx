import { Suspense } from "react";
import type { Metadata } from "next";
import { GradtrakDashboardClient } from "@/components/sites/berkeleytime/GradtrakDashboardClient";

export const metadata: Metadata = {
  title: "GradTrak | PlanPlayground",
  description:
    "Plan your 4-year CUHK-SZ degree roadmap, track University Core, School Package, and Major requirements with PlanPlayground GradTrak.",
};

export default function GradtrakDashboardPage() {
  return (
    <Suspense fallback={null}>
      <GradtrakDashboardClient />
    </Suspense>
  );
}
