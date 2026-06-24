import {create} from 'zustand';
import {persist, createJSONStorage} from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {Course} from '../types';
import {apiRequest} from '../services/api';
import {useAuthStore} from './authStore';

const LIMIT = 10;

interface CourseState {
  courses: Course[];
  coursesTotal: number;
  coursesOffset: number;
  coursesHasMore: boolean;
  coursesLoadingMore: boolean;

  purchasedCourseIds: number[];
  loading: boolean;
  error: string | null;

  fetchCourses: () => Promise<void>;
  loadMoreCourses: () => Promise<void>;
  fetchCourseById: (id: number) => Promise<Course | null>;
  fetchPurchasedCourseIds: () => Promise<void>;
  purchaseCourse: (courseId: number) => void;
}

export const useCourseStore = create<CourseState>()(
  persist(
    (set, get) => ({
      courses: [],
      coursesTotal: 0,
      coursesOffset: 0,
      coursesHasMore: false,
      coursesLoadingMore: false,

      purchasedCourseIds: [],
      loading: false,
      error: null,

      fetchCourses: async () => {
        const token = useAuthStore.getState().token;
        set({loading: true, error: null});
        try {
          const data = await apiRequest<{courses: Course[]; total: number}>(
            `/courses?limit=${LIMIT}&offset=0`,
            {token},
          );
          set({
            courses: data.courses,
            coursesTotal: data.total,
            coursesOffset: data.courses.length,
            coursesHasMore: data.courses.length < data.total,
            loading: false,
          });
        } catch (err: unknown) {
          set({
            error: err instanceof Error ? err.message : 'Failed to load courses',
            loading: false,
          });
        }
      },

      loadMoreCourses: async () => {
        const {coursesLoadingMore, coursesHasMore, coursesOffset} = get();
        if (coursesLoadingMore || !coursesHasMore) {return;}
        const token = useAuthStore.getState().token;
        set({coursesLoadingMore: true});
        try {
          const data = await apiRequest<{courses: Course[]; total: number}>(
            `/courses?limit=${LIMIT}&offset=${coursesOffset}`,
            {token},
          );
          set(state => ({
            courses: [...state.courses, ...data.courses],
            coursesTotal: data.total,
            coursesOffset: state.coursesOffset + data.courses.length,
            coursesHasMore:
              state.coursesOffset + data.courses.length < data.total,
            coursesLoadingMore: false,
          }));
        } catch {
          set({coursesLoadingMore: false});
        }
      },

      fetchCourseById: async (id: number) => {
        const token = useAuthStore.getState().token;
        try {
          const data = await apiRequest<{course: Course}>(`/courses/${id}`, {token});
          set(state => {
            const exists = state.courses.some(c => c.id === id);
            return exists
              ? {courses: state.courses.map(c => (c.id === id ? data.course : c))}
              : {courses: [...state.courses, data.course]};
          });
          return data.course;
        } catch {
          return null;
        }
      },

      fetchPurchasedCourseIds: async () => {
        const token = useAuthStore.getState().token;
        try {
          const data = await apiRequest<{purchasedCourseIds: (number | string)[]}>(
            '/courses/purchased',
            {token},
          );
          set({purchasedCourseIds: data.purchasedCourseIds.map(id => Number(id))});
        } catch {
          // best-effort; keep existing state
        }
      },

      purchaseCourse: courseId => {
        set(state => ({
          purchasedCourseIds: state.purchasedCourseIds.includes(courseId)
            ? state.purchasedCourseIds
            : [...state.purchasedCourseIds, courseId],
        }));
      },
    }),
    {
      name: 'course-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: state => ({purchasedCourseIds: state.purchasedCourseIds}),
    },
  ),
);
