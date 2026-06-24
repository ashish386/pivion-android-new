import {create} from 'zustand';
import {Assignment, AssignmentStatus, Submission} from '../types';
import {apiRequest, apiUpload} from '../services/api';
import {useAuthStore} from './authStore';

const LIMIT = 10;

interface AssignmentState {
  assignments: Assignment[];
  assignmentsTotal: number;
  assignmentsOffset: number;
  assignmentsHasMore: boolean;
  assignmentsLoadingMore: boolean;

  courseAssignments: Assignment[];
  submissions: Submission[];
  submissionsTotal: number;
  submissionsOffset: number;
  submissionsHasMore: boolean;
  submissionsLoadingMore: boolean;

  loading: boolean;
  courseAssignmentsLoading: boolean;
  submissionsLoading: boolean;
  error: string | null;

  fetchAssignments: () => Promise<void>;
  loadMoreAssignments: () => Promise<void>;
  fetchCourseAssignments: (courseId: number, type: 2 | 4) => Promise<void>;
  fetchSubmissions: () => Promise<void>;
  loadMoreSubmissions: () => Promise<void>;
  submitAssignment: (
    assignmentId: number,
    fileUri: string,
    fileName: string,
    mimeType: string,
  ) => Promise<boolean>;
}

export const useAssignmentStore = create<AssignmentState>((set, get) => ({
  assignments: [],
  assignmentsTotal: 0,
  assignmentsOffset: 0,
  assignmentsHasMore: false,
  assignmentsLoadingMore: false,

  courseAssignments: [],
  submissions: [],
  submissionsTotal: 0,
  submissionsOffset: 0,
  submissionsHasMore: false,
  submissionsLoadingMore: false,

  loading: false,
  courseAssignmentsLoading: false,
  submissionsLoading: false,
  error: null,

  fetchAssignments: async () => {
    const token = useAuthStore.getState().token;
    set({loading: true, error: null});
    try {
      const data = await apiRequest<{assignments: Assignment[]; total: number}>(
        `/assignments?type=3,4&limit=${LIMIT}&offset=0`,
        {token},
      );
      set({
        assignments: data.assignments,
        assignmentsTotal: data.total,
        assignmentsOffset: data.assignments.length,
        assignmentsHasMore: data.assignments.length < data.total,
        loading: false,
      });
    } catch (err: unknown) {
      set({
        error:
          err instanceof Error ? err.message : 'Failed to load assignments',
        loading: false,
      });
    }
  },

  loadMoreAssignments: async () => {
    const {assignmentsLoadingMore, assignmentsHasMore, assignmentsOffset} = get();
    if (assignmentsLoadingMore || !assignmentsHasMore) {return;}
    const token = useAuthStore.getState().token;
    set({assignmentsLoadingMore: true});
    try {
      const data = await apiRequest<{assignments: Assignment[]; total: number}>(
        `/assignments?type=3,4&limit=${LIMIT}&offset=${assignmentsOffset}`,
        {token},
      );
      set(state => ({
        assignments: [...state.assignments, ...data.assignments],
        assignmentsTotal: data.total,
        assignmentsOffset: state.assignmentsOffset + data.assignments.length,
        assignmentsHasMore:
          state.assignmentsOffset + data.assignments.length < data.total,
        assignmentsLoadingMore: false,
      }));
    } catch {
      set({assignmentsLoadingMore: false});
    }
  },

  fetchCourseAssignments: async (courseId: number, type: 2 | 4) => {
    const token = useAuthStore.getState().token;
    set({courseAssignmentsLoading: true});
    try {
      const data = await apiRequest<{assignments: Assignment[]}>(
        `/assignments?courseId=${courseId}&type=${type}`,
        {token},
      );
      set({courseAssignments: data.assignments, courseAssignmentsLoading: false});
    } catch {
      set({courseAssignmentsLoading: false});
    }
  },

  fetchSubmissions: async () => {
    const token = useAuthStore.getState().token;
    set({submissionsLoading: true});
    try {
      const data = await apiRequest<{submissions: Submission[]; total: number}>(
        `/submissions?limit=${LIMIT}&offset=0`,
        {token},
      );
      set({
        submissions: data.submissions,
        submissionsTotal: data.total,
        submissionsOffset: data.submissions.length,
        submissionsHasMore: data.submissions.length < data.total,
        submissionsLoading: false,
      });
    } catch {
      set({submissionsLoading: false});
    }
  },

  loadMoreSubmissions: async () => {
    const {submissionsLoadingMore, submissionsHasMore, submissionsOffset} = get();
    if (submissionsLoadingMore || !submissionsHasMore) {return;}
    const token = useAuthStore.getState().token;
    set({submissionsLoadingMore: true});
    try {
      const data = await apiRequest<{submissions: Submission[]; total: number}>(
        `/submissions?limit=${LIMIT}&offset=${submissionsOffset}`,
        {token},
      );
      set(state => ({
        submissions: [...state.submissions, ...data.submissions],
        submissionsTotal: data.total,
        submissionsOffset: state.submissionsOffset + data.submissions.length,
        submissionsHasMore:
          state.submissionsOffset + data.submissions.length < data.total,
        submissionsLoadingMore: false,
      }));
    } catch {
      set({submissionsLoadingMore: false});
    }
  },

  submitAssignment: async (assignmentId: number, fileUri: string, fileName: string, mimeType: string) => {
    const token = useAuthStore.getState().token;
    try {
      const formData = new FormData();
      formData.append('file', {
        uri: fileUri,
        name: fileName,
        type: mimeType,
      } as unknown as Blob);

      const data = await apiUpload<{submission: Submission}>(
        `/assignments/${assignmentId}/submit`,
        formData,
        token,
      );

      set(state => ({
        assignments: state.assignments.map(a =>
          a.id === assignmentId
            ? {...a, status: 'PENDING_REVIEW' as AssignmentStatus}
            : a,
        ),
        submissions: [data.submission, ...state.submissions],
      }));

      return true;
    } catch {
      return false;
    }
  },
}));
