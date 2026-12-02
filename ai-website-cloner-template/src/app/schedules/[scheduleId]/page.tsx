import { ScheduleEditorClient } from "@/components/sites/berkeleytime/ScheduleEditorClient";

interface ScheduleDetailPageProps {
  params: Promise<{ scheduleId: string }>;
}

export default async function ScheduleDetailPage({
  params,
}: ScheduleDetailPageProps) {
  const { scheduleId } = await params;
  return <ScheduleEditorClient scheduleId={decodeURIComponent(scheduleId)} />;
}
