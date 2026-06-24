import {create} from 'zustand';
import {persist, createJSONStorage} from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {QuizAnswer, QuizSession} from '../types';
import {apiRequest} from '../services/api';
import {useAuthStore} from './authStore';

export interface QuizSubmitResult {
  score: number;
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  skippedCount: number;
  timeTakenSeconds: number;
}

interface QuizSessionState {
  session: QuizSession | null;
  starting: boolean;
  startSession: (
    quizId: number,
    courseId: number,
    durationMinutes: number,
  ) => Promise<QuizSession>;
  restoreOrStart: (
    quizId: number,
    courseId: number,
    durationMinutes: number,
  ) => Promise<{session: QuizSession; restored: boolean}>;
  saveAnswer: (answer: QuizAnswer) => void;
  clearAnswer: (questionId: number) => void;
  setCurrentQuestion: (index: number) => void;
  submitSession: (finalAnswers: QuizAnswer[]) => Promise<QuizSubmitResult>;
  clearSession: () => void;
}

export const useQuizSessionStore = create<QuizSessionState>()(
  persist(
    (set, get) => ({
      session: null,
      starting: false,

      startSession: async (quizId: number, courseId: number, durationMinutes: number) => {
        const token = useAuthStore.getState().token;
        set({starting: true});
        const data = await apiRequest<{
          attemptId: number;
          startTime: string;
          durationMinutes: number;
        }>(`/quiz/${quizId}/start`, {
          method: 'POST',
          body: {durationMinutes},
          token,
        });
        const session: QuizSession = {
          quizId,
          courseId,
          attemptId: data.attemptId,
          serverStartTime: data.startTime,
          durationMinutes: data.durationMinutes,
          answers: {},
          currentQuestionIndex: 0,
          isSubmitted: false,
        };
        set({session, starting: false});
        return session;
      },

      restoreOrStart: async (quizId: number, courseId: number, durationMinutes: number) => {
        const token = useAuthStore.getState().token;
        const existing = get().session;

        if (existing && existing.quizId === quizId && !existing.isSubmitted) {
          const endMs =
            new Date(existing.serverStartTime).getTime() +
            existing.durationMinutes * 60 * 1000;
          const remainingMs = endMs - Date.now();
          if (remainingMs > 0) {
            try {
              const data = await apiRequest<{
                attemptId: string;
                isActive: boolean;
              }>(`/quiz/attempt/${existing.attemptId}`, {token});
              if (data.isActive) {
                return {session: existing, restored: true};
              }
            } catch {
              // fall through to start a new session
            }
          }
        }

        const session = await get().startSession(quizId, courseId, durationMinutes);
        return {session, restored: false};
      },

      saveAnswer: (answer: QuizAnswer) => {
        const session = get().session;
        if (!session || session.isSubmitted) {
          return;
        }
        const token = useAuthStore.getState().token;
        const newSession: QuizSession = {
          ...session,
          answers: {...session.answers, [answer.questionId]: answer},
        };
        set({session: newSession});
        // Fire-and-forget sync
        apiRequest(`/quiz/attempt/${session.attemptId}/answer`, {
          method: 'POST',
          body: {
            questionId: answer.questionId,
            selectedOptionId: answer.selectedOptionId,
          },
          token,
        }).catch(() => {});
      },

      clearAnswer: (questionId: number) => {
        const session = get().session;
        if (!session || session.isSubmitted) {
          return;
        }
        const token = useAuthStore.getState().token;
        const newAnswers = {...session.answers};
        delete newAnswers[questionId];
        set({session: {...session, answers: newAnswers}});
        apiRequest(`/quiz/attempt/${session.attemptId}/answer`, {
          method: 'POST',
          body: {questionId, selectedOptionId: null},
          token,
        }).catch(() => {});
      },

      setCurrentQuestion: (index: number) => {
        const session = get().session;
        if (!session) {
          return;
        }
        set({session: {...session, currentQuestionIndex: index}});
      },

      submitSession: async (finalAnswers: QuizAnswer[]) => {
        const session = get().session;
        if (!session || session.isSubmitted) {
          throw new Error('No active session to submit.');
        }
        const token = useAuthStore.getState().token;
        const payload = finalAnswers.map(a => ({
          questionId: a.questionId,
          selectedOptionId: a.selectedOptionId,
        }));
        const data = await apiRequest<{
          success: boolean;
          result: QuizSubmitResult;
        }>(`/quiz/attempt/${session.attemptId}/submit`, {
          method: 'POST',
          body: {finalAnswers: payload},
          token,
        });
        set({session: {...session, isSubmitted: true}});
        return data.result;
      },

      clearSession: () => set({session: null}),
    }),
    {
      name: 'quiz-session-storage',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
