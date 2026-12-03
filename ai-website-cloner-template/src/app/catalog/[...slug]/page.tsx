import { CatalogWorkspace } from "@/components/sites/berkeleytime/CatalogWorkspace";
import {
  CATALOG_INDEX,
  getCatalogCourseById,
} from "@/lib/berkeleytime/catalog-store";
import rawDetails from "@/lib/berkeleytime/catalog-details.json";
import type { CourseDetailData } from "@/lib/berkeleytime/types";

const SERVER_DETAILS = rawDetails as Record<string, CourseDetailData>;

interface CatalogSlugPageProps {
  params: Promise<{ slug: string[] }>;
}

export default async function CatalogSlugPage({ params }: CatalogSlugPageProps) {
  const { slug } = await params;
  // Matches /catalog/:year/:semester/:subject/:courseNumber/:number/:sessionId
  let initialCourseId: string | null = null;
  let initialDetail: CourseDetailData | null = null;

  if (slug.length >= 4) {
    const [year, semester, rawSubject, rawCourseNumber, rawNumber, rawSessionId] =
      slug.map((s) => decodeURIComponent(s));
    const exactId =
      rawNumber && rawSessionId
        ? `${year}-${semester}-${rawSubject}-${rawCourseNumber}-${rawNumber}-${rawSessionId}`
        : null;
    const found =
      (exactId ? getCatalogCourseById(exactId) : undefined) ||
      CATALOG_INDEX.courses.find(
        (c) =>
          String(c.year) === year &&
          c.semester.toLowerCase() === semester.toLowerCase() &&
          c.subject.toLowerCase() === rawSubject.toLowerCase() &&
          c.courseNumber.toLowerCase() === rawCourseNumber.toLowerCase()
      );
    initialCourseId = found?.id ?? null;
    initialDetail = initialCourseId ? SERVER_DETAILS[initialCourseId] ?? null : null;
  }

  return (
    <CatalogWorkspace
      initialCourseId={initialCourseId}
      initialDetail={initialDetail}
    />
  );
}
