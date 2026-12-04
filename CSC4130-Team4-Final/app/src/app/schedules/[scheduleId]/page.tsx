import { Suspense } from "react";
import { ScheduleEditorClient } from "@/components/sites/berkeleytime/ScheduleEditorClient";

interface ScheduleDetailPageProps {
  params: Promise<{ scheduleId: string }>;
}

export default async function ScheduleDetailPage({
  params,
}: ScheduleDetailPageProps) {
  const { scheduleId } = await params;
  return (
    <Suspense fallback={<div className="h-dvh w-full bg-[var(--background-color)]" />}>
      <ScheduleEditorClient scheduleId={decodeURIComponent(scheduleId)} />
    </Suspense>
  );
}
