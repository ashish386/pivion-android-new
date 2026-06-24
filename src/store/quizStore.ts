import {create} from 'zustand';
import {persist, createJSONStorage} from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {Quiz, QuizAttempt} from '../types';
import {apiRequest} from '../services/api';
import {useAuthStore} from './authStore';

const LIMIT = 10;

// ─── Raw API types ───────────────────────────────────────────────────────────

interface I18nText {
  en: string;
  hi?: string;
}

interface ApiOption {
  id: string;
  text: I18nText;
}

interface ApiQuestion {
  id: number;
  text: I18nText;
  correctOptionId: string;
  options: ApiOption[];
  explanation?: I18nText;
}

interface ApiQuiz {
  id: number;
  courseId: number;
  totalQuestions: number;
  durationMinutes: number;
  title: I18nText;
  subject: I18nText;
  type?: 1 | 2;
  questions: ApiQuestion[];
}

// ─── Transform helpers ───────────────────────────────────────────────────────

function transformQuiz(raw: ApiQuiz): Quiz {
  return {
    id: raw.id,
    courseId: raw.courseId,
    totalQuestions: raw.totalQuestions ?? raw.questions.length,
    durationMinutes: raw.durationMinutes,
    title: raw.title.en,
    titleHi: raw.title.hi,
    subject: raw.subject.en,
    subjectHi: raw.subject.hi,
    type: raw.type,
    questions: raw.questions.map(q => ({
      id: q.id,
      text: q.text.en,
      textHi: q.text.hi,
      correctOptionId: q.correctOptionId,
      explanation: q.explanation?.en,
      explanationHi: q.explanation?.hi,
      options: q.options.map(opt => ({
        id: opt.id,
        text: opt.text.en,
        textHi: opt.text.hi,
      })),
    })),
  };
}

interface QuizState {
  quizzes: Quiz[];
  quizzesTotal: number;
  quizzesOffset: number;
  quizzesHasMore: boolean;
  quizzesLoadingMore: boolean;

  loadingQuizzes: boolean;
  courseQuizzes: Quiz[];
  loadingCourseQuizzes: boolean;
  attempts: QuizAttempt[];

  fetchQuizzes: (courseId?: number, type?: number) => Promise<void>;
  loadMoreQuizzes: () => Promise<void>;
  fetchCourseQuizzes: (courseId: number) => Promise<void>;
  fetchQuizById: (id: number) => Promise<Quiz | null>;
  saveAttempt: (attempt: QuizAttempt) => void;
}

export const useQuizStore = create<QuizState>()(
  persist(
    (set, get) => ({
      quizzes: [],
      quizzesTotal: 0,
      quizzesOffset: 0,
      quizzesHasMore: false,
      quizzesLoadingMore: false,

      loadingQuizzes: false,
      courseQuizzes: [],
      loadingCourseQuizzes: false,
      attempts: [],

      fetchCourseQuizzes: async (courseId: number) => {
        const token = useAuthStore.getState().token;
        set({loadingCourseQuizzes: true});
        try {
          const data = await apiRequest<{quizzes: ApiQuiz[]}>(
            `/quizzes?courseId=${courseId}`,
            {token},
          );
          const fetched = data.quizzes.map(transformQuiz);
          set(state => {
            // Merge into global quizzes so QuizStartScreen can find them by ID.
            const merged = [...state.quizzes];
            for (const q of fetched) {
              const idx = merged.findIndex(x => x.id === q.id);
              if (idx >= 0) {
                merged[idx] = q;
              } else {
                merged.push(q);
              }
            }
            return {courseQuizzes: fetched, quizzes: merged, loadingCourseQuizzes: false};
          });
        } catch {
          set({loadingCourseQuizzes: false});
        }
      },

      fetchQuizzes: async (courseId?: number, type?: number) => {
        const token = useAuthStore.getState().token;
        set({loadingQuizzes: true});
        try {
          if (courseId) {
            // Course-specific fetch — no pagination, just get all
            const path = `/quizzes?courseId=${courseId}&type=${type}`;
            const data = await apiRequest<{quizzes: ApiQuiz[]}>(path, {token});
            const quizzes = data.quizzes.map(transformQuiz);
            set({quizzes, loadingQuizzes: false});
          } else {
            // Global list — paginated from page 1
            const data = await apiRequest<{quizzes: ApiQuiz[]; total: number}>(
              `/quizzes?limit=${LIMIT}&offset=0`,
              {token},
            );
            const quizzes = data.quizzes.map(transformQuiz);
            set({
              quizzes,
              quizzesTotal: data.total,
              quizzesOffset: quizzes.length,
              quizzesHasMore: quizzes.length < data.total,
              loadingQuizzes: false,
            });
          }
        } catch {
          set({loadingQuizzes: false});
        }
      },

      loadMoreQuizzes: async () => {
        const {quizzesLoadingMore, quizzesHasMore, quizzesOffset} = get();
        if (quizzesLoadingMore || !quizzesHasMore) {return;}
        const token = useAuthStore.getState().token;
        set({quizzesLoadingMore: true});
        try {
          const data = await apiRequest<{quizzes: ApiQuiz[]; total: number}>(
            `/quizzes?limit=${LIMIT}&offset=${quizzesOffset}`,
            {token},
          );
          const fetched = data.quizzes.map(transformQuiz);
          set(state => ({
            quizzes: [...state.quizzes, ...fetched],
            quizzesTotal: data.total,
            quizzesOffset: state.quizzesOffset + fetched.length,
            quizzesHasMore: state.quizzesOffset + fetched.length < data.total,
            quizzesLoadingMore: false,
          }));
        } catch {
          set({quizzesLoadingMore: false});
        }
      },

      fetchQuizById: async (id: number) => {
        const token = useAuthStore.getState().token;
        try {
          const data = await apiRequest<{quiz: ApiQuiz}>(`/quizzes/${id}`, {token});
          const quiz = transformQuiz(data.quiz);
          set(state => {
            const exists = state.quizzes.some(q => q.id === id);
            return exists
              ? {quizzes: state.quizzes.map(q => (q.id === id ? quiz : q))}
              : {quizzes: [...state.quizzes, quiz]};
          });
          return quiz;
        } catch {
          return null;
        }
      },

      saveAttempt: (attempt: QuizAttempt) => {
        set(state => ({
          attempts: [...state.attempts, attempt],
        }));
      },
    }),
    {
      name: 'quiz-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: state => ({attempts: state.attempts}),
    },
  ),
);
