export interface AcademicYear {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  isCurrent?: boolean;
}

export interface AcademicTerm {
  id: string;
  academicYearId: string;
  name: string;
  type: "SEMESTER" | "TRIMESTER" | "QUARTER" | "CUSTOM" | string;
  code?: string;
  sortOrder: number;
  startDate: string;
  endDate: string;
  isCurrent?: boolean;
}

export interface ClassLevel {
  id: string;
  name: string;
}

export interface AcademicStream {
  id: string;
  schoolId: string;
  classLevelId: string;
  classLevel?: ClassLevel;
  name: string;
  code?: string | null;
  description?: string | null;
}

export interface Section {
  id: string;
  name: string;
  roomNumber?: string;
  classLevelId: string;
  classLevel?: ClassLevel;
  streamId?: string | null;
  stream?: AcademicStream | null;
}

export interface Subject {
  id: string;
  name: string;
  code: string;
}

export interface TeacherAssignment {
  id: string;
  teacherId: string;
  teacher?: {
    id: string;
    firstName?: string;
    lastName?: string;
    email?: string;
  };
  subjectId: string;
  subject?: Subject;
  sectionId: string;
  section?: Section;
  academicYearId: string;
  academicYear?: AcademicYear;
  academicTermId?: string | null;
  academicTerm?: AcademicTerm | null;
  role?: "PRIMARY" | "ASSISTANT" | string;
}

export interface HomeroomAssignment {
  id: string;
  teacherId: string;
  teacher?: {
    id: string;
    firstName?: string;
    lastName?: string;
    email?: string;
  };
  sectionId: string;
  section?: Section;
  academicYearId: string;
  academicYear?: AcademicYear;
  academicTermId?: string | null;
  academicTerm?: AcademicTerm | null;
}

export interface SectionEnrollment {
  id: string;
  studentId: string;
  student?: {
    id: string;
    firstName?: string;
    lastName?: string;
    admissionNumber?: string;
  };
  sectionId: string;
  section?: Section;
  academicYearId: string;
  academicYear?: AcademicYear;
}

export interface EnrollmentCandidateStudent {
  id: string;
  firstName?: string;
  lastName?: string;
  admissionNumber?: string;
  entryAcademicYearId?: string | null;
  entryClassLevelId?: string | null;
  entryStreamId?: string | null;
  entryAcademicYear?: AcademicYear | null;
  entryClassLevel?: ClassLevel | null;
  entryStream?: AcademicStream | null;
}

export interface BulkEnrollmentResponse {
  count?: number;
  enrollments?: SectionEnrollment[];
}

export type StudentAttendanceStatus = "PRESENT" | "ABSENT" | "LATE" | "EXCUSED";
export type AttendanceSessionStatus = "DRAFT" | "SUBMITTED" | "LOCKED" | string;

export interface AttendanceUserSummary {
  id: string;
  firstName?: string;
  lastName?: string;
  email?: string;
}

export interface AttendanceSectionOption {
  sectionId: string;
  academicYearId: string;
  academicTermId?: string | null;
  responsibility?: "HOMEROOM" | "SUBJECT_TEACHER" | "ADMIN" | string;
  section?: Section;
  academicYear?: AcademicYear;
}

export interface RosterMeta {
  rosterEmpty: boolean;
  hint: string | null;
}

export interface StudentAttendanceRecord {
  id?: string;
  studentId: string;
  attendanceStatus: StudentAttendanceStatus;
  note?: string | null;
  student?: {
    id: string;
    firstName?: string;
    lastName?: string;
    admissionNumber?: string;
  };
  markedAt?: string;
  markedBy?: AttendanceUserSummary | null;
}

export interface StudentAttendanceSheet {
  session?: {
    id: string;
    status?: AttendanceSessionStatus;
    attendanceDate: string;
    sectionId: string;
    academicYearId: string;
    academicTermId?: string | null;
    submittedAt?: string | null;
    submittedBy?: AttendanceUserSummary | null;
    createdBy?: AttendanceUserSummary | null;
    lastUpdatedBy?: AttendanceUserSummary | null;
    updatedAt?: string;
  } | null;
  roster: SectionEnrollment[];
  records: StudentAttendanceRecord[];
  canEdit?: boolean;
  lockReason?: string | null;
  lockedBy?: AttendanceUserSummary | null;
  meta?: RosterMeta;
}

export interface AttendanceTotals {
  PRESENT: number;
  ABSENT: number;
  LATE: number;
  EXCUSED: number;
}

export interface SectionAttendanceReport {
  sectionId: string;
  academicYearId: string;
  academicTermId?: string | null;
  dateFrom: string;
  dateTo: string;
  totals: AttendanceTotals;
  days: {
    session: NonNullable<StudentAttendanceSheet["session"]>;
    totals: AttendanceTotals;
    records: StudentAttendanceRecord[];
  }[];
}

export interface AttendanceAuditLog {
  id: string;
  action: "CREATED" | "UPDATED" | string;
  student?: {
    id: string;
    firstName?: string;
    lastName?: string;
    admissionNumber?: string;
  };
  previousStatus?: StudentAttendanceStatus | null;
  newStatus: StudentAttendanceStatus;
  previousNote?: string | null;
  newNote?: string | null;
  changedAt: string;
  changedBy?: AttendanceUserSummary | null;
}

export type AssessmentType =
  | "QUIZ"
  | "ASSIGNMENT"
  | "HOMEWORK"
  | "CLASSWORK"
  | "PROJECT"
  | string;

export interface Assessment {
  id: string;
  sectionId: string;
  section?: Section;
  subjectId: string;
  subject?: Subject;
  academicYearId: string;
  academicYear?: AcademicYear;
  academicTermId?: string | null;
  academicTerm?: AcademicTerm | null;
  title: string;
  assessmentType: AssessmentType;
  assessmentDate: string;
  maxScore: number | string;
  createdById?: string;
  createdBy?: AttendanceUserSummary | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface GradebookAssignment {
  id: string;
  sectionId?: string;
  section?: Section;
  subjectId?: string;
  subject?: Subject;
  academicYearId?: string;
  academicYear?: AcademicYear;
  academicTermId?: string | null;
  academicTerm?: AcademicTerm | null;
  teacherId?: string;
  teacher?: AttendanceUserSummary | null;
  role?: "PRIMARY" | "ASSISTANT" | string;
}

export interface AssessmentScore {
  id?: string;
  assessmentId: string;
  studentId: string;
  score?: number | string | null;
  note?: string | null;
  gradedAt?: string | null;
  gradedBy?: AttendanceUserSummary | null;
}

export interface AssessmentScoreGrid {
  assessment: Assessment;
  roster: SectionEnrollment[];
  scores: AssessmentScore[];
  canEdit?: boolean;
  meta?: RosterMeta;
}

export type ExamPeriodStatus =
  | "DRAFT"
  | "OPEN"
  | "LOCKED"
  | "PUBLISHED"
  | string;

export interface ExamPeriodSection {
  id: string;
  examPeriodId: string;
  sectionId: string;
  section?: Section;
}

export interface ExamPeriod {
  id: string;
  schoolId: string;
  academicYearId: string;
  academicYear?: AcademicYear;
  academicTermId?: string | null;
  academicTerm?: AcademicTerm | null;
  name: string;
  startDate: string;
  endDate: string;
  maxScore: number | string;
  examStatus: ExamPeriodStatus;
  sections?: ExamPeriodSection[];
}

export type ExamAssignment = GradebookAssignment;

export interface ExamScore {
  id?: string;
  examPeriodId: string;
  sectionId: string;
  subjectId: string;
  academicYearId: string;
  academicTermId?: string | null;
  studentId: string;
  score?: number | string | null;
  note?: string | null;
  gradedAt?: string | null;
  gradedBy?: AttendanceUserSummary | null;
}

export interface ExamScoreGrid {
  examPeriod: ExamPeriod;
  roster: SectionEnrollment[];
  scores: ExamScore[];
  canEdit?: boolean;
  meta?: RosterMeta;
}

export interface ExamMissingScoreStudent {
  studentId: string;
  firstName?: string | null;
  lastName?: string | null;
}

export interface ExamMissingScoreGrid {
  sectionId: string;
  subjectId: string;
  section?: Section;
  subject?: Subject;
  rosterCount: number;
  scoredCount: number;
  missingCount: number;
  missingStudents: ExamMissingScoreStudent[];
  meta?: RosterMeta;
}

export interface ExamMissingScoresReport {
  examPeriod: {
    id: string;
    name: string;
    academicYearId: string;
    academicTermId?: string | null;
    examStatus: ExamPeriodStatus;
  };
  summary: {
    totalExpected: number;
    totalMissing: number;
    completeGrids: number;
    incompleteGrids: number;
  };
  grids: ExamMissingScoreGrid[];
}

export type ResultComponentType = "GRADEBOOK_AVERAGE" | "FORMAL_EXAM" | string;

export interface GradingScaleBand {
  id: string;
  gradingScaleId: string;
  label: string;
  remark?: string | null;
  minScore: number | string;
  maxScore: number | string;
  sortOrder: number;
}

export interface GradingScale {
  id: string;
  schoolId: string;
  name: string;
  isDefault?: boolean;
  bands?: GradingScaleBand[];
}

export interface ResultFormulaComponent {
  id: string;
  resultFormulaId: string;
  componentType: ResultComponentType;
  examPeriodId?: string | null;
  examPeriod?: ExamPeriod | null;
  weightPercent: number | string;
  sortOrder: number;
}

export interface ResultFormula {
  id: string;
  schoolId: string;
  academicYearId: string;
  academicYear?: AcademicYear;
  academicTermId?: string | null;
  academicTerm?: AcademicTerm | null;
  classLevelId?: string | null;
  classLevel?: ClassLevel | null;
  subjectId?: string | null;
  subject?: Subject | null;
  gradingScaleId: string;
  gradingScale?: GradingScale;
  name: string;
  isDefault?: boolean;
  components?: ResultFormulaComponent[];
}

export interface ReportCardPreviewStudent {
  id: string;
  firstName?: string;
  lastName?: string;
  admissionNumber?: string;
}

export interface ReportCardComponentPreview {
  componentType: ResultComponentType;
  label: string;
  examPeriodId?: string | null;
  weightPercent: number;
  scorePercent?: number | null;
  rawScore?: number | null;
  maxScore?: number | null;
  scoredItems?: number;
  totalItems?: number;
}

export interface ReportCardSubjectPreview {
  subject: Subject;
  teacher?: AttendanceUserSummary | null;
  formula?: {
    id: string;
    name: string;
    gradingScale?: GradingScale;
  } | null;
  components: ReportCardComponentPreview[];
  finalScore?: number | null;
  grade?: {
    label: string;
    remark?: string | null;
    minScore: number;
    maxScore: number;
  } | null;
  isComplete: boolean;
  message?: string | null;
}

export interface ReportCardPreview {
  student: ReportCardPreviewStudent;
  enrollment: SectionEnrollment;
  academicYear?: AcademicYear;
  academicTermId?: string | null;
  attendance: {
    totals: AttendanceTotals;
    sessionsCount: number;
  };
  subjects: ReportCardSubjectPreview[];
  summary: {
    subjectCount: number;
    completeSubjectCount: number;
    averageScore?: number | null;
    isComplete: boolean;
  };
}

export type PublishedReportCardStatus = "PUBLISHED" | "LOCKED" | string;

export interface PublishedReportCard {
  id: string;
  schoolId: string;
  studentId: string;
  student?: ReportCardPreviewStudent;
  sectionId: string;
  section?: Section;
  academicYearId: string;
  academicYear?: AcademicYear;
  academicTermId?: string | null;
  academicTerm?: AcademicTerm | null;
  reportStatus: PublishedReportCardStatus;
  snapshot: ReportCardPreview;
  averageScore?: number | string | null;
  isComplete: boolean;
  publishedAt: string;
  publishedBy?: AttendanceUserSummary | null;
  lockedAt?: string | null;
  lockedBy?: AttendanceUserSummary | null;
}

export interface BulkPublishReportCardsResponse {
  sectionId: string;
  academicYearId: string;
  academicTermId?: string | null;
  summary: {
    enrolledCount: number;
    publishedCount: number;
    skippedIncompleteCount: number;
    alreadyPublishedCount: number;
    errorCount: number;
  };
  published: Array<{ studentId: string; reportCardId: string }>;
  skippedIncomplete: Array<{ studentId: string; reason: string }>;
  alreadyPublished: string[];
  errors: Array<{ studentId: string; reason: string }>;
}

export interface TeachingDashboardPendingAssessment {
  assessmentId: string;
  title: string;
  assessmentType: AssessmentType;
  sectionId: string;
  subjectId: string;
  academicYearId: string;
  academicTermId?: string | null;
  rosterCount: number;
  scoredCount: number;
  missingCount: number;
  canEdit: boolean;
}

export interface TeachingDashboardAttendanceSection {
  sectionId: string;
  academicYearId: string;
  academicTermId?: string | null;
  responsibility?: string;
  section?: Section;
  academicYear?: AcademicYear;
  status: string;
  rosterCount: number;
  markedCount: number;
  missingCount: number;
  canEdit: boolean;
  meta?: RosterMeta;
}

export interface TeachingDashboardOpenExamPeriod {
  examPeriodId: string;
  name: string;
  academicYearId: string;
  academicTermId?: string | null;
  examStatus: ExamPeriodStatus;
  incompleteGrids: number;
  missingScoreCount: number;
}

export interface TeachingDashboard {
  date: string;
  academicYearId?: string | null;
  attendance: { sections: TeachingDashboardAttendanceSection[] };
  gradebook: { pendingAssessments: TeachingDashboardPendingAssessment[] };
  exams: { openPeriods: TeachingDashboardOpenExamPeriod[] };
}
