export type OnlineExamStatus = "DRAFT" | "PUBLISHED" | "CLOSED" | "ARCHIVED";
export type OnlineQuestionType =
  | "SINGLE_CHOICE"
  | "MULTIPLE_CHOICE"
  | "TRUE_FALSE"
  | "SHORT_ANSWER";
export type ResultsVisibility = "HIDDEN" | "AFTER_SUBMIT" | "AFTER_CLOSE";
export type AttemptStatus =
  | "IN_PROGRESS"
  | "SUBMITTED"
  | "AUTO_SUBMITTED"
  | "VOIDED";
export type GradingStatus = "PENDING" | "NEEDS_MANUAL" | "GRADED";

export type QuestionOption = { id: string; text: string };

export type AnswerValue = {
  optionId?: string;
  optionIds?: string[];
  text?: string;
};

export type OnlineExamSummary = {
  id: string;
  title: string;
  instructions: string | null;
  status: OnlineExamStatus;
  subject: { id: string; name: string | null };
  academicYear: { id: string; name: string | null };
  academicTerm: { id: string; name: string } | null;
  opensAt: string;
  closesAt: string;
  durationMinutes: number;
  maxAttempts: number;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  resultsVisibility: ResultsVisibility;
  totalPoints: number;
  publishedAt: string | null;
  sebRequired: boolean;
  createdBy: { id: string; firstName?: string; lastName?: string };
  sections: Array<{
    id: string;
    name: string | null;
    classLevel: string | null;
    stream: string | null;
  }>;
  questionCount: number;
  attemptCount: number;
};

export type OnlineExamQuestion = {
  id?: string;
  position?: number;
  type: OnlineQuestionType;
  prompt: string;
  options: QuestionOption[];
  correctOptionIds: string[];
  acceptedAnswers: string[];
  points: number;
  explanation: string | null;
};

export type OnlineExamDetail = OnlineExamSummary & {
  questions: OnlineExamQuestion[];
};

export type CreateOnlineExamDto = {
  subjectId: string;
  academicYearId: string;
  academicTermId?: string;
  title: string;
  instructions?: string;
  opensAt: string;
  closesAt: string;
  durationMinutes: number;
  maxAttempts?: number;
  shuffleQuestions?: boolean;
  shuffleOptions?: boolean;
  resultsVisibility?: ResultsVisibility;
  sectionIds: string[];
};

export type UpdateOnlineExamDto = Partial<
  Omit<CreateOnlineExamDto, "academicYearId">
>;

export type AttemptSummary = {
  id: string;
  attemptNumber: number;
  status: AttemptStatus;
  gradingStatus: GradingStatus;
  startedInSeb?: boolean;
  startedAt: string;
  deadlineAt: string;
  submittedAt: string | null;
  score: number | null;
  maxScore: number;
  ipAddress: string | null;
  flaggedEvents?: number;
  student: {
    id: string;
    firstName?: string;
    lastName?: string;
    admissionNumber?: string;
  };
};

export type AttemptDetail = {
  exam: OnlineExamSummary;
  attempt: AttemptSummary;
  questions: Array<
    OnlineExamQuestion & {
      id: string;
      answer: AnswerValue | null;
      savedAt: string | null;
      isCorrect: boolean | null;
      awardedPoints: number | null;
      needsManualGrading: boolean;
      feedback: string | null;
    }
  >;
  events: Array<{
    id: string;
    type: string;
    details: Record<string, unknown> | null;
    ipAddress: string | null;
    createdAt: string;
  }>;
};

// ---- student side

export type StudentExamListItem = {
  id: string;
  title: string;
  instructions: string | null;
  subject: { id: string; name: string } | null;
  opensAt: string;
  closesAt: string;
  durationMinutes: number;
  maxAttempts: number;
  totalPoints: number;
  questionCount: number;
  sebRequired: boolean;
  availability: "UPCOMING" | "OPEN" | "CLOSED";
  attemptsUsed: number;
  inProgressAttemptId: string | null;
  canStart: boolean;
  lastAttempt: {
    id: string;
    status: AttemptStatus;
    submittedAt: string | null;
    score: number | null;
    maxScore: number;
    gradingStatus: GradingStatus;
  } | null;
};

export type StudentAttemptQuestion = {
  id: string;
  number: number;
  type: OnlineQuestionType;
  prompt: string;
  points: number;
  options: QuestionOption[];
};

export type StudentAttemptView = {
  /** Per-attempt Safe Exam Browser pass (only for SEB exams, in progress). */
  sebSessionToken?: string;
  attempt: {
    id: string;
    attemptNumber: number;
    status: AttemptStatus;
    startedAt: string;
    deadlineAt: string;
    submittedAt: string | null;
    serverTime: string;
  };
  exam: {
    id: string;
    title: string;
    instructions: string | null;
    durationMinutes: number;
    totalPoints: number;
    resultsVisibility: ResultsVisibility;
    sebRequired?: boolean;
  };
  questions: StudentAttemptQuestion[];
  answers: Record<string, AnswerValue>;
};

export type StudentAttemptResult = {
  attemptId: string;
  exam: { id: string; title: string };
  status: AttemptStatus;
  submittedAt: string | null;
  gradingStatus: GradingStatus;
  resultsVisible: boolean;
  resultsVisibility: ResultsVisibility;
  score?: number | null;
  maxScore?: number;
  answerKeyVisible?: boolean;
  questions?: Array<{
    id: string;
    number: number;
    type: OnlineQuestionType;
    prompt: string;
    options: QuestionOption[];
    points: number;
    answer: AnswerValue | null;
    awardedPoints: number;
    isCorrect: boolean | null;
    feedback: string | null;
    correctOptionIds?: string[];
    acceptedAnswers?: string[];
    explanation?: string | null;
  }>;
};

export const QUESTION_TYPE_LABELS: Record<OnlineQuestionType, string> = {
  SINGLE_CHOICE: "Single choice",
  MULTIPLE_CHOICE: "Multiple choice",
  TRUE_FALSE: "True / False",
  SHORT_ANSWER: "Short answer",
};

export const EXAM_STATUS_COLORS: Record<OnlineExamStatus, string> = {
  DRAFT: "default",
  PUBLISHED: "green",
  CLOSED: "orange",
  ARCHIVED: "purple",
};

export const RESULTS_VISIBILITY_LABELS: Record<ResultsVisibility, string> = {
  HIDDEN: "Never show students",
  AFTER_SUBMIT: "Right after they submit",
  AFTER_CLOSE: "After the exam closes",
};

export type SebSettings = {
  examId: string;
  sebRequired: boolean;
  configKeys: string[];
  browserExamKeys: string[];
  configFile: {
    fileName: string;
    sizeBytes: number;
    sha256: string;
    updatedAt: string;
    /** Built by the server (no SEB Config Tool needed). */
    generated: boolean;
    configKey: string | null;
    generatorOptions: SebGeneratorOptions | null;
  } | null;
  startUrl: string | null;
  examStartUrl: string | null;
  quitUrl: string | null;
  appOrigins: string[];
};

export type SebLaunch = {
  sebUrl: string;
  downloadUrl: string;
  expiresAt: string;
};

// ---- Phase 4: gradebook integration and extra time

export type ScoreTargetType = "ASSESSMENT" | "EXAM_PERIOD";
export type AttemptPolicy = "BEST" | "LATEST";

export type RosterRow = {
  student: {
    id: string;
    firstName?: string;
    lastName?: string;
    admissionNumber?: string;
  };
  sectionId: string;
  extraMinutes: number;
  accommodationNote: string | null;
  attemptsUsed: number;
  inProgress: boolean;
  bestScore: number | null;
  needsManualGrading: boolean;
};

export type ScoreLink = {
  id: string;
  sectionId: string;
  targetType: ScoreTargetType;
  assessmentId: string | null;
  examPeriodId: string | null;
  attemptPolicy: AttemptPolicy;
  pushedCount: number;
  skippedCount: number;
  pushedAt: string;
};

export type PushScoresResult = {
  target: ScoreTargetType;
  attemptPolicy: AttemptPolicy;
  pushed: number;
  sections: Array<{
    sectionId: string;
    pushed: number;
    assessmentId?: string;
    error?: string;
  }>;
  skipped: Array<{
    studentId: string;
    reason:
      | "NO_ATTEMPT"
      | "NEEDS_MANUAL_GRADING"
      | "SECTION_NOT_IN_PERIOD"
      | "SECTION_FAILED";
  }>;
};

export const SKIP_REASON_LABELS: Record<string, string> = {
  NO_ATTEMPT: "did not take the exam",
  NEEDS_MANUAL_GRADING: "still needs marking",
  SECTION_NOT_IN_PERIOD: "class not in that exam period",
  SECTION_FAILED: "could not be saved",
};

export type SebGeneratorOptions = {
  restrictUrls: boolean;
  allowSpellCheck: boolean;
  allowReload: boolean;
};
