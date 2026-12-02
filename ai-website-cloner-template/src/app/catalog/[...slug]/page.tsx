import { CatalogWorkspace } from "@/components/sites/berkeleytime/CatalogWorkspace";
import { CATALOG_DATA } from "@/lib/berkeleytime/utils";

interface CatalogSlugPageProps {
  params: Promise<{ slug: string[] }>;
}

export default async function CatalogSlugPage({ params }: CatalogSlugPageProps) {
  const { slug } = await params;
  // Matches /catalog/:year/:semester/:subject/:courseNumber/:number/:sessionId
  let initialCourseId: string | null = null;
  if (slug.length >= 4) {
    const [year, semester, rawSubject, rawCourseNumber, rawNumber, rawSessionId] =
      slug.map((s) => decodeURIComponent(s));
    const exactId =
      rawNumber && rawSessionId
        ? `${year}-${semester}-${rawSubject}-${rawCourseNumber}-${rawNumber}-${rawSessionId}`
        : null;
    const found =
      (exactId && CATALOG_DATA.courses.find((c) => c.id === exactId)) ||
      CATALOG_DATA.courses.find(
        (c) =>
          String(c.year) === year &&
          c.semester.toLowerCase() === semester.toLowerCase() &&
          c.subject.toLowerCase() === rawSubject.toLowerCase() &&
          c.courseNumber.toLowerCase() === rawCourseNumber.toLowerCase()
      );
    initialCourseId = found?.id ?? null;
  }

  return <CatalogWorkspace initialCourseId={initialCourseId} />;
}
