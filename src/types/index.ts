export interface User {
  id: number;
  name: string;
  email: string;
}

export type CourseType =
  | 'Live Classes'
  | 'Recorded Course'
  | 'Test Series'
  | 'Crash Course'
  | 'Revision Batch'
  | 'Foundation Batch'
  | 'Interview Guidance'
  | 'Answer Writing Program'
  | 'Previous Year Question Course';

export type ExamCategory =
  | 'SSC'
  | 'Banking'
  | 'Railway'
  | 'UPSC'
  | 'Teaching'
  | 'Police';

export interface Course {
  id: number;
  title: string;
  description: string;
  exam: string;
  examCategory: ExamCategory;
  type: CourseType;
  instructor: string;
  price: number;
  image: string;
  validityDays: number;
  totalClasses?: number;
  totalTests?: number;
  subjects: string[];
}

export type AuthStackParamList = {
  Login: undefined;
  Signup: undefined;
};

export type MainTabParamList = {
  Courses: undefined;
  Quizzes: undefined;
  Assignments: undefined;
  Profile: undefined;
};

// --- Assignment Domain Types ---

export type AssignmentStatus = 'NOT_SUBMITTED' | 'PENDING_REVIEW' | 'CHECKED';

export interface Assignment {
  id: number;
  title: string;
  subject: string;
  courseName: string;
  courseId?: number;
  dueDate: string;
  description: string;
  teacherName: string;
  fileUrl?: string;
  status: AssignmentStatus;
  /** 3 = Free, 4 = Paid */
  type?: 3 | 4;
}

export interface Submission {
  id: number;
  assignmentId: number;
  assignmentTitle: string;
  submittedAt: string;
  status: AssignmentStatus;
  marks?: number;
  remarks?: string;
  evaluatedFileUrl?: string;
}

export type AssignmentStackParamList = {
  AssignmentList: undefined;
  AssignmentDetail: {assignmentId: number};
};

export type MainStackParamList = {
  MainTabs: undefined;
};

export type CourseStackParamList = {
  CourseList: undefined;
  CourseDetail: {courseId: number};
  CourseContent: {courseId: number; contentType: 'test-series' | 'mains'};
  AssignmentDetail: {assignmentId: number};
};

// --- Quiz Domain Types ---

export interface Option {
  id: string;
  text: string;
  textHi?: string;
}

export interface Question {
  id: number;
  text: string;
  textHi?: string;
  options: Option[];
  correctOptionId: string;
  explanation?: string;
  explanationHi?: string;
}

export interface Quiz {
  id: number;
  courseId: number;
  title: string;
  titleHi?: string;
  subject: string;
  subjectHi?: string;
  totalQuestions: number;
  durationMinutes: number;
  questions: Question[];
  /** 1 = Free, 2 = Paid */
  type?: 1 | 2;
}

export type QuestionStatus = 'unanswered' | 'answered' | 'skipped';

export interface QuizAnswer {
  questionId: number;
  selectedOptionId: string | null;
  status: QuestionStatus;
}

export interface QuizAttempt {
  id: number;
  quizId: number;
  courseId: number;
  attemptedAt: string;
  answers: QuizAnswer[];
  score: number;
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  skippedCount: number;
  timeTakenSeconds: number;
}

export type QuizStackParamList = {
  QuizList: undefined;
  QuizStart: {quizId: number; courseId: number};
  QuizScreen: {quizId: number; courseId: number; language: 'en' | 'hi'};
  QuizResult: {attemptId: number};
};

// Active quiz session — persisted so the timer survives app kills
export interface QuizSession {
  quizId: number;
  courseId: number;
  attemptId: number;
  /** ISO string from the server — used to compute remaining time device-clock-independently */
  serverStartTime: string;
  durationMinutes: number;
  answers: Record<number, QuizAnswer>;
  currentQuestionIndex: number;
  isSubmitted: boolean;
}
