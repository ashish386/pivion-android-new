import React, {useEffect, useMemo} from 'react';
import {ActivityIndicator, FlatList, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/Ionicons';
import {useCourseStore} from '../store/courseStore';
import {useQuizStore} from '../store/quizStore';
import {useQuizSessionStore} from '../store/quizSessionStore';
import {QuizStackParamList, Quiz} from '../types';
import {useTheme} from '../theme/useTheme';
import {AppColors} from '../theme/colors';

type Props = NativeStackScreenProps<QuizStackParamList, 'QuizList'>;

export default function QuizListScreen({navigation}: Props) {
  const C = useTheme();
  const styles = useMemo(() => makeStyles(C), [C]);

  const purchasedCourseIds = useCourseStore(s => s.purchasedCourseIds);
  const courses = useCourseStore(s => s.courses);
  const quizzes = useQuizStore(s => s.quizzes);
  const quizzesTotal = useQuizStore(s => s.quizzesTotal);
  const quizzesHasMore = useQuizStore(s => s.quizzesHasMore);
  const quizzesLoadingMore = useQuizStore(s => s.quizzesLoadingMore);
  const loadingQuizzes = useQuizStore(s => s.loadingQuizzes);
  const fetchQuizzes = useQuizStore(s => s.fetchQuizzes);
  const loadMoreQuizzes = useQuizStore(s => s.loadMoreQuizzes);
  const attempts = useQuizStore(s => s.attempts);
  const activeSession = useQuizSessionStore(s => s.session);

  useEffect(() => {
    fetchQuizzes();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const availableQuizzes = quizzes;

  const getLatestAttempt = (quizId: number) => {
    const quizAttempts = attempts.filter(a => a.quizId === quizId);
    return quizAttempts.length > 0
      ? quizAttempts[quizAttempts.length - 1]
      : undefined;
  };

  const isResumable = (quizId: number): boolean => {
    if (
      !activeSession ||
      activeSession.quizId !== quizId ||
      activeSession.isSubmitted
    ) {
      return false;
    }
    const endMs =
      new Date(activeSession.serverStartTime).getTime() +
      activeSession.durationMinutes * 60 * 1000;
    return endMs > Date.now();
  };

  const getCourseTitle = (courseId: number) =>
    courses.find(c => c.id === courseId)?.title ?? '';

  const renderQuizCard = ({item}: {item: Quiz}) => {
    const latestAttempt = getLatestAttempt(item.id);
    const attempted = !!latestAttempt;
    const resumable = isResumable(item.id);

    const isPaid = item.type === 2;
    const isLocked = isPaid && !purchasedCourseIds.includes(item.courseId);

    let badgeStyle = styles.statusNew;
    let badgeTextStyle = styles.statusTextNew;
    let badgeLabel = 'New';
    if (resumable) {
      badgeStyle = styles.statusResume;
      badgeTextStyle = styles.statusTextResume;
      badgeLabel = 'Resume';
    } else if (attempted) {
      badgeStyle = styles.statusAttempted;
      badgeTextStyle = styles.statusTextAttempted;
      badgeLabel = 'Done';
    }

    const handlePress = () => {
      if (isLocked) {
        navigation.getParent<any>()?.navigate('Courses', {
          screen: 'CourseDetail',
          params: {courseId: item.courseId},
        });
        return;
      }
      navigation.navigate('QuizStart', {quizId: item.id, courseId: item.courseId});
    };

    return (
      <TouchableOpacity
        style={[styles.card, resumable && styles.cardResumable, isLocked && styles.cardLocked]}
        activeOpacity={0.75}
        onPress={handlePress}>
        <View style={styles.cardLeft}>
          <View
            style={[
              styles.iconContainer,
              resumable && styles.iconContainerResume,
            ]}>
            <Icon
              name={
                resumable ? 'play-circle-outline' : 'document-text-outline'
              }
              size={24}
              color={resumable ? C.warning : C.primary}
            />
          </View>
          <View style={styles.cardInfo}>
            <Text style={styles.cardTitle} numberOfLines={2}>
              {item.title}
            </Text>
            <Text style={styles.cardCourse} numberOfLines={1}>
              {getCourseTitle(item.courseId)}
            </Text>
            <View style={styles.cardMeta}>
              <View style={styles.metaItem}>
                <Icon
                  name="help-circle-outline"
                  size={14}
                  color={C.textSecondary}
                />
                <Text style={styles.metaText}>
                  {item.totalQuestions} Questions
                </Text>
              </View>
              <View style={styles.metaItem}>
                <Icon name="time-outline" size={14} color={C.textSecondary} />
                <Text style={styles.metaText}>{item.durationMinutes} min</Text>
              </View>
            </View>
          </View>
        </View>
        <View style={styles.cardRight}>
          <View style={[styles.statusBadge, badgeStyle]}>
            <Text style={[styles.statusText, badgeTextStyle]}>
              {badgeLabel}
            </Text>
          </View>
          {item.type != null && (
            <View style={[styles.typeBadge, isPaid ? styles.typeBadgePaid : styles.typeBadgeFree]}>
              {isLocked && (
                <Icon name="lock-closed" size={10} color="#E59200" style={styles.lockIcon} />
              )}
              <Text style={[styles.typeBadgeText, isPaid ? styles.typeBadgeTextPaid : styles.typeBadgeTextFree]}>
                {isPaid ? 'Paid' : 'Free'}
              </Text>
            </View>
          )}
          {attempted && !resumable && (
            <Text style={styles.scoreText}>
              {latestAttempt!.correctCount}/{item.totalQuestions}
            </Text>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  if (loadingQuizzes && availableQuizzes.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <ActivityIndicator size="large" color={C.primary} />
      </View>
    );
  }

  if (availableQuizzes.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Icon name="clipboard-outline" size={56} color="#D1D5DB" />
        <Text style={styles.emptyTitle}>No Quizzes Available</Text>
        <Text style={styles.emptySubtext}>
          Purchase a Test Series course to access quizzes.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={availableQuizzes}
        keyExtractor={item => String(item.id)}
        renderItem={renderQuizCard}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.listHeaderRow}>
            <Text style={styles.headerText}>
              Available Tests ({quizzesTotal || availableQuizzes.length})
            </Text>
            {activeSession && !activeSession.isSubmitted && (
              <View style={styles.inProgressChip}>
                <Icon name="radio-button-on" size={10} color={C.warning} />
                <Text style={styles.inProgressText}>In Progress</Text>
              </View>
            )}
          </View>
        }
        onEndReached={quizzesHasMore ? loadMoreQuizzes : undefined}
        onEndReachedThreshold={0.3}
        ListFooterComponent={
          quizzesLoadingMore ? (
            <ActivityIndicator
              size="small"
              color={C.primary}
              style={styles.footerLoader}
            />
          ) : null
        }
      />
    </View>
  );
}

function makeStyles(C: AppColors) {
  return StyleSheet.create({
    container: {flex: 1, backgroundColor: C.background},
    list: {paddingBottom: 24, paddingTop: 4},
    headerText: {
      fontSize: 18,
      fontWeight: '600',
      color: C.textPrimary,
    },
    card: {
      backgroundColor: C.cardBg,
      borderRadius: 16,
      marginHorizontal: 16,
      marginBottom: 12,
      padding: 16,
      flexDirection: 'row',
      alignItems: 'center',
      elevation: 2,
      shadowColor: '#000',
      shadowOffset: {width: 0, height: 1},
      shadowOpacity: 0.08,
      shadowRadius: 3,
    },
    cardLeft: {flexDirection: 'row', alignItems: 'flex-start', flex: 1},
    iconContainer: {
      width: 44,
      height: 44,
      borderRadius: 12,
      backgroundColor: C.primaryBg,
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: 12,
      marginTop: 2,
    },
    cardInfo: {flex: 1},
    cardTitle: {
      fontSize: 15,
      fontWeight: '700',
      color: C.textPrimary,
      marginBottom: 3,
    },
    cardCourse: {
      fontSize: 12,
      color: C.primary,
      fontWeight: '500',
      marginBottom: 6,
    },
    cardMeta: {flexDirection: 'row', gap: 12},
    metaItem: {flexDirection: 'row', alignItems: 'center', gap: 4},
    metaText: {fontSize: 12, color: C.textSecondary},
    cardRight: {alignItems: 'flex-end', gap: 6, marginLeft: 8},
    statusBadge: {paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20},
    statusNew: {backgroundColor: C.primaryBg},
    statusAttempted: {backgroundColor: C.successBg},
    statusResume: {backgroundColor: C.warningBg},
    statusText: {fontSize: 12, fontWeight: '600'},
    statusTextNew: {color: C.primary},
    statusTextAttempted: {color: C.success},
    statusTextResume: {color: C.warningDark},
    scoreText: {fontSize: 12, color: C.textSecondary},
    cardResumable: {
      borderWidth: 1.5,
      borderColor: C.warningDark + '33',
    },
    iconContainerResume: {backgroundColor: C.warningBg},
    emptyContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 32,
      backgroundColor: C.background,
    },
    emptyTitle: {
      fontSize: 18,
      fontWeight: '600',
      color: C.textSecondary,
      marginTop: 16,
      marginBottom: 8,
    },
    emptySubtext: {
      fontSize: 14,
      color: C.tabInactive,
      textAlign: 'center',
      lineHeight: 22,
    },
    listHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingTop: 20,
      paddingBottom: 12,
    },
    inProgressChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: C.warningBg,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: C.warningDark + '33',
    },
    inProgressText: {fontSize: 11, fontWeight: '700', color: C.warningDark},
    cardLocked: {opacity: 0.85},
    typeBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 20,
      gap: 3,
    },
    typeBadgeFree: {backgroundColor: C.primaryBg},
    typeBadgePaid: {backgroundColor: C.warningBg},
    lockIcon: {marginRight: 1},
    typeBadgeText: {fontSize: 11, fontWeight: '600'},
    typeBadgeTextFree: {color: C.primaryDark},
    typeBadgeTextPaid: {color: C.warningDark},
    footerLoader: {marginVertical: 16},
  });
}
