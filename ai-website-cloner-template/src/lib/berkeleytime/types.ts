export interface DepartmentOption {
  code: string;
  name: string;
}

export interface MeetingSlot {
  days: boolean[]; // [Mon, Tue, Wed, Thu, Fri, Sat, Sun]
  startTime: string | null;
  endTime: string | null;
  location?: string | null;
  instructors?: string[];
}

export interface CatalogCourse {
  id: string;
  rank: number;
  year: number;
  semester: string;
  sessionId: string;
  subject: string;
  courseNumber: string;
  number: string;
  title: string;
  unitsMin: number;
  unitsMax: number;
  allTimeAverageGrade: number | null;
  enrolledCount: number;
  maxEnroll: number;
  activeReservedMaxCount: number;
  ratingsCount: number;
  level: string;
  requirements: string[];
  meetings: MeetingSlot[];
  ccn?: string | null;
  waitlistedCount?: number;
  maxWaitlist?: number;
}

export interface ReservedSeatGroup {
  group: string;
  enrolled: number;
  maxEnroll: number;
}

export interface GradeBucket {
  letter: string;
  count: number;
}

export interface GradeDistributionData {
  average: number | null;
  pnpPercentage: number | null;
  distribution: GradeBucket[];
}

export interface EnrollmentHistoryPoint {
  day: number;
  enrolled: number;
  maxEnroll: number;
  waitlisted: number;
  pct: number;
  capacityDelta: number;
}

export interface ClassSectionItem {
  number: string;
  sectionId: string;
  component: string;
  online: boolean;
  enrolled: number;
  maxEnroll: number;
  waitlisted: number;
  meetings: MeetingSlot[];
}

export interface CourseDetailData {
  description: string;
  classNotes: string[];
  prerequisites: string | null;
  finalExam: string | null;
  gradingBasis: string;
  ccn: string | null;
  waitlistedCount: number;
  maxWaitlist: number;
  enrolledCount: number;
  maxEnroll: number;
  activeReservedMaxCount: number;
  reservedSeats: ReservedSeatGroup[];
  primaryMeetings: MeetingSlot[];
  attendance: {
    count: number;
    required: boolean;
    ratio: number;
  } | null;
  recording: {
    count: number;
    recorded: boolean;
    ratio: number;
  } | null;
  ratingsCount: number;
  gradeDistribution: GradeDistributionData | null;
  enrollmentHistory: EnrollmentHistoryPoint[];
  sections: ClassSectionItem[];
}

export interface CatalogDataset {
  departments: DepartmentOption[];
  semesters: string[];
  requirementsList: string[];
  levelsList: string[];
  totals: Record<string, number>;
  courses: CatalogCourse[];
  details: Record<string, CourseDetailData>;
}

export type SortByOption = "relevance" | "units" | "average_grade" | "open_seats";
export type SortOrderOption = "desc" | "asc";
export type ThemePreference = "light" | "dark" | "system";
export type DetailTab = "overview" | "sections" | "ratings" | "grades" | "enrollment";

export interface CatalogFilterState {
  search: string;
  aiSearch: boolean;
  sortBy: SortByOption;
  sortOrder: SortOrderOption;
  semester: string;
  department: string | null;
  requirements: string[];
  levels: string[];
  unitsMin: number;
  unitsMax: number;
  days: number[]; // indices 0..6 for M..Su
  startTime: string | null; // "08:00:00"
  endTime: string | null; // "21:00:00"
}
