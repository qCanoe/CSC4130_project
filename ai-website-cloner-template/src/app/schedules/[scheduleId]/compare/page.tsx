import { ScheduleCompareClient } from "@/components/sites/berkeleytime/ScheduleCompareClient";

interface ScheduleComparePageProps {
  params: Promise<{ scheduleId: string }>;
}

export default async function ScheduleComparePage({
  params,
}: ScheduleComparePageProps) {
  const { scheduleId } = await params;
  return <ScheduleCompareClient scheduleId={decodeURIComponent(scheduleId)} />;
}
