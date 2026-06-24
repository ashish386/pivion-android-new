import React, {useEffect, useMemo, useState} from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/Ionicons';
import {useQuizStore} from '../store/quizStore';
import {useAssignmentStore} from '../store/assignmentStore';
import {CourseStackParamList, Quiz, Assignment} from '../types';
import {useTheme} from '../theme/useTheme';
import {AppColors} from '../theme/colors';

type Props = NativeStackScreenProps<CourseStackParamList, 'CourseContent'>;
type Tab = 'quiz' | 'assignments';

export default function CourseContentScreen({route, navigation}: Props) {
  const {courseId, contentType} = route.params;
  const C = useTheme();
  const styles = useMemo(() => makeStyles(C), [C]);

  const [activeTab, setActiveTab] = useState<Tab>(
    contentType === 'mains' ? 'assignments' : 'quiz',
  );

  const courseQuizzes = useQuizStore(s => s.courseQuizzes);
  const loadingCourseQuizzes = useQuizStore(s => s.loadingCourseQuizzes);
  const fetchCourseQuizzes = useQuizStore(s => s.fetchCourseQuizzes);

  const courseAssignments = useAssignmentStore(s => s.courseAssignments);
  const loadingAssignments = useAssignmentStore(s => s.courseAssignmentsLoading);
  const fetchCourseAssignments = useAssignmentStore(s => s.fetchCourseAssignments);

  // Mains tab shows type=2 assignments; Test Series tab shows type=4.
  const assignmentType = contentType === 'mains' ? 2 : 4;

  useEffect(() => {
    fetchCourseQuizzes(courseId);
    fetchCourseAssignments(courseId, assignmentType);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseId, assignmentType]);

  const renderQuizCard = ({item}: {item: Quiz}) => (
    <TouchableOpacity
      style={styles.card}
      activeOpacity={0.75}
      onPress={() =>
        navigation.getParent<any>()?.navigate('Quizzes', {
          screen: 'QuizStart',
          params: {quizId: item.id, courseId: item.courseId},
        })
      }>
      <View style={styles.cardLeft}>
        <View style={styles.iconBoxQuiz}>
          <Icon name="document-text-outline" size={22} color={C.primary} />
        </View>
        <View style={styles.cardInfo}>
          <Text style={styles.cardTitle} numberOfLines={2}>
            {item.title}
          </Text>
          <View style={styles.metaRow}>
            <View style={styles.metaItem}>
              <Icon name="help-circle-outline" size={13} color={C.textSecondary} />
              <Text style={styles.metaText}>{item.totalQuestions} Questions</Text>
            </View>
            <View style={styles.metaItem}>
              <Icon name="time-outline" size={13} color={C.textSecondary} />
              <Text style={styles.metaText}>{item.durationMinutes} min</Text>
            </View>
          </View>
        </View>
      </View>
      <Icon name="chevron-forward" size={18} color={C.textTertiary} />
    </TouchableOpacity>
  );

  const renderAssignmentCard = ({item}: {item: Assignment}) => {
    const overdue = new Date(item.dueDate) < new Date();
    const statusConfig = {
      NOT_SUBMITTED: {
        label: 'Not Submitted',
        bg: C.statusNotSubmittedBg,
        color: C.statusNotSubmitted,
      },
      PENDING_REVIEW: {
        label: 'Pending Review',
        bg: C.statusPendingBg,
        color: C.statusPending,
      },
      CHECKED: {
        label: 'Checked',
        bg: C.statusCheckedBg,
        color: C.statusChecked,
      },
    };
    const sc = statusConfig[item.status];
    return (
      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.75}
        onPress={() =>
          navigation.navigate('AssignmentDetail', {assignmentId: item.id})
        }>
        <View style={styles.cardLeft}>
          <View style={styles.iconBoxMains}>
            <Icon name="document-text-outline" size={22} color={C.warningDark} />
          </View>
          <View style={styles.cardInfo}>
            <Text style={styles.cardTitle} numberOfLines={2}>
              {item.title}
            </Text>
            <Text style={styles.cardSubject} numberOfLines={1}>
              {item.subject}
            </Text>
            <View style={styles.cardFooterRow}>
              <View style={styles.metaItem}>
                <Icon
                  name="calendar-outline"
                  size={13}
                  color={overdue ? C.error : C.textSecondary}
                />
                <Text
                  style={[styles.metaText, overdue && {color: C.error, fontWeight: '600'}]}>
                  Due{' '}
                  {new Date(item.dueDate).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                  })}
                </Text>
              </View>
              <View style={[styles.statusBadge, {backgroundColor: sc.bg}]}>
                <Text style={[styles.statusText, {color: sc.color}]}>
                  {sc.label}
                </Text>
              </View>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const isLoading =
    activeTab === 'quiz' ? loadingCourseQuizzes : loadingAssignments;
  const data = activeTab === 'quiz' ? courseQuizzes : courseAssignments;
  const emptyIcon =
    activeTab === 'quiz' ? 'clipboard-outline' : 'document-text-outline';
  const emptyLabel =
    activeTab === 'quiz' ? 'No tests available' : 'No assignments available';

  return (
    <View style={styles.container}>
      {contentType === 'test-series' && (
        <View style={styles.segmentBar}>
          <TouchableOpacity
            style={[styles.segment, activeTab === 'quiz' && styles.segmentActive]}
            onPress={() => setActiveTab('quiz')}>
            <Icon
              name="clipboard-outline"
              size={15}
              color={activeTab === 'quiz' ? C.primary : C.textSecondary}
            />
            <Text
              style={[
                styles.segmentText,
                activeTab === 'quiz' && styles.segmentTextActive,
              ]}>
              Tests
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.segment,
              activeTab === 'assignments' && styles.segmentActive,
            ]}
            onPress={() => setActiveTab('assignments')}>
            <Icon
              name="document-text-outline"
              size={15}
              color={activeTab === 'assignments' ? C.primary : C.textSecondary}
            />
            <Text
              style={[
                styles.segmentText,
                activeTab === 'assignments' && styles.segmentTextActive,
              ]}>
              Assignments
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={C.primary} />
        </View>
      ) : data.length === 0 ? (
        <View style={styles.centered}>
          <Icon name={emptyIcon} size={56} color="#D1D5DB" />
          <Text style={styles.emptyText}>{emptyLabel}</Text>
        </View>
      ) : activeTab === 'quiz' ? (
        <FlatList
          data={courseQuizzes}
          keyExtractor={item => String(item.id)}
          renderItem={renderQuizCard}
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            <Text style={styles.listHeader}>
              {courseQuizzes.length} Test
              {courseQuizzes.length !== 1 ? 's' : ''}
            </Text>
          }
        />
      ) : (
        <FlatList
          data={courseAssignments}
          keyExtractor={item => String(item.id)}
          renderItem={renderAssignmentCard}
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            <Text style={styles.listHeader}>
              {courseAssignments.length} Assignment
              {courseAssignments.length !== 1 ? 's' : ''}
            </Text>
          }
        />
      )}
    </View>
  );
}

function makeStyles(C: AppColors) {
  return StyleSheet.create({
    container: {flex: 1, backgroundColor: C.background},

    segmentBar: {
      flexDirection: 'row',
      margin: 16,
      backgroundColor: C.border,
      borderRadius: 12,
      padding: 4,
    },
    segment: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingVertical: 10,
      borderRadius: 10,
    },
    segmentActive: {
      backgroundColor: C.cardBg,
      elevation: 2,
      shadowColor: '#000',
      shadowOffset: {width: 0, height: 1},
      shadowOpacity: 0.08,
      shadowRadius: 2,
    },
    segmentText: {fontSize: 14, fontWeight: '500', color: C.textSecondary},
    segmentTextActive: {color: C.primary, fontWeight: '700'},

    list: {paddingHorizontal: 16, paddingBottom: 24},
    listHeader: {
      fontSize: 14,
      fontWeight: '600',
      color: C.textSecondary,
      marginBottom: 10,
      marginTop: 4,
    },

    centered: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 32,
    },
    emptyText: {
      fontSize: 16,
      fontWeight: '600',
      color: C.textTertiary,
      marginTop: 16,
      textAlign: 'center',
    },

    card: {
      backgroundColor: C.cardBg,
      borderRadius: 16,
      padding: 16,
      marginBottom: 12,
      flexDirection: 'row',
      alignItems: 'center',
      elevation: 2,
      shadowColor: '#000',
      shadowOffset: {width: 0, height: 1},
      shadowOpacity: 0.08,
      shadowRadius: 3,
    },
    cardLeft: {flexDirection: 'row', alignItems: 'flex-start', flex: 1},
    iconBoxQuiz: {
      width: 44,
      height: 44,
      borderRadius: 12,
      backgroundColor: C.primaryBg,
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: 12,
    },
    iconBoxMains: {
      width: 44,
      height: 44,
      borderRadius: 12,
      backgroundColor: C.warningBg,
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: 12,
    },
    cardInfo: {flex: 1},
    cardTitle: {
      fontSize: 15,
      fontWeight: '700',
      color: C.textPrimary,
      marginBottom: 6,
    },
    cardSubject: {
      fontSize: 12,
      color: C.primary,
      fontWeight: '500',
      marginBottom: 6,
    },
    metaRow: {flexDirection: 'row', gap: 12},
    cardFooterRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    metaItem: {flexDirection: 'row', alignItems: 'center', gap: 4},
    metaText: {fontSize: 12, color: C.textSecondary},
    statusBadge: {paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20},
    statusText: {fontSize: 11, fontWeight: '700'},
  });
}
