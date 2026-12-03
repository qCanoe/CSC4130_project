/* Compatibility re-export hub. Prefer importing pure helpers from `./format-utils`
   and indexed catalog data from `./catalog-store` to maximize route-level tree-shaking. */

export {
  GRADE_LETTERS,
  TIME_OPTIONS,
  DEFAULT_FILTERS,
  getLetterGrade,
  getGradeColorClass,
  getEnrollmentPercent,
  getEnrollmentColorClass,
  formatUnits,
  formatSectionBadge,
  formatDays,
  formatTimeShort,
  formatMeetingTime,
  formatLocationName,
  formatFinalExam,
  formatComponentLabel,
  buildTimeOptions,
  filterAndSortCourses,
  buildCourseUrl,
  buildGradesUrlForCourse,
  buildEnrollmentUrlForCourse,
  toMinutes,
} from "./format-utils";

export {
  CATALOG_INDEX as CATALOG_DATA,
  CATALOG_INDEX,
  getCatalogCourseById,
  getCoursesForTerm,
  getSiblingCourses,
  hasSiblingSectionsFast,
  getCoursesByCode,
  getCourseDetail,
  preloadCourseDetails,
  isCourseDetailsLoaded,
  seedCourseDetail,
  subscribeCourseDetailsLoaded,
} from "./catalog-store";
