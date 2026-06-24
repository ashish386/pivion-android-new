import React, {useEffect, useMemo, useState} from 'react';
import {
  ActivityIndicator,
  FlatList,
  Linking,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/Ionicons';
import {useAssignmentStore} from '../../store/assignmentStore';
import {useCourseStore} from '../../store/courseStore';
import {Assignment, AssignmentStackParamList, Submission} from '../../types';
import {useTheme} from '../../theme/useTheme';
import {AppColors} from '../../theme/colors';

type Props = NativeStackScreenProps<AssignmentStackParamList, 'AssignmentList'>;

type Tab = 'assignments' | 'submissions';

function StatusBadge({
  status,
  styles,
}: {
  status: 'NOT_SUBMITTED' | 'PENDING_REVIEW' | 'CHECKED';
  styles: ReturnType<typeof makeStyles>;
}) {
  if (status === 'NOT_SUBMITTED') {
    return (
      <View style={[styles.badge, styles.badgeNotSubmitted]}>
        <Text style={[styles.badgeText, styles.badgeTextNotSubmitted]}>Not Submitted</Text>
      </View>
    );
  }
  if (status === 'PENDING_REVIEW') {
    return (
      <View style={[styles.badge, styles.badgePending]}>
        <Text style={[styles.badgeText, styles.badgeTextPending]}>Pending Review</Text>
      </View>
    );
  }
  return (
    <View style={[styles.badge, styles.badgeChecked]}>
      <Text style={[styles.badgeText, styles.badgeTextChecked]}>Checked</Text>
    </View>
  );
}

function AssignmentCard({
  item,
  isLocked,
  onPress,
  styles,
  C,
}: {
  item: Assignment;
  isLocked: boolean;
  onPress: () => void;
  styles: ReturnType<typeof makeStyles>;
  C: AppColors;
}) {
  const overdue = new Date(item.dueDate) < new Date();
  const isPaid = item.type === 4;
  const isFree = item.type === 3;

  return (
    <TouchableOpacity
      style={[styles.card, isLocked && styles.cardLocked]}
      activeOpacity={0.75}
      onPress={onPress}>
      <View style={styles.cardHeader}>
        <View style={[styles.iconBox, isLocked && styles.iconBoxLocked]}>
          <Icon
            name={isLocked ? 'lock-closed-outline' : 'document-text-outline'}
            size={22}
            color={isLocked ? C.warningDark : C.primary}
          />
        </View>
        <View style={styles.cardMeta}>
          <Text style={styles.cardTitle} numberOfLines={2}>
            {item.title}
          </Text>
          <Text style={styles.cardSubject}>{item.subject} · {item.courseName}</Text>
        </View>
        <View style={styles.cardBadgeCol}>
          {item.fileUrl ? (
            <Icon name="attach-outline" size={20} color={C.textTertiary} />
          ) : null}
          {isPaid && (
            <View style={styles.typeBadgePaid}>
              {isLocked && (
                <Icon name="lock-closed" size={9} color="#E59200" />
              )}
              <Text style={styles.typeBadgeTextPaid}>Paid</Text>
            </View>
          )}
          {isFree && (
            <View style={styles.typeBadgeFree}>
              <Text style={styles.typeBadgeTextFree}>Free</Text>
            </View>
          )}
        </View>
      </View>

      <Text style={styles.cardDesc} numberOfLines={2}>
        {item.description}
      </Text>

      {isLocked ? (
        <View style={styles.lockedBanner}>
          <Icon name="lock-closed-outline" size={13} color={C.warningDark} />
          <Text style={styles.lockedBannerText}>Purchase course to access</Text>
          <Icon name="chevron-forward" size={13} color={C.warningDark} />
        </View>
      ) : (
        <View style={styles.cardFooter}>
          <View style={styles.dueDateRow}>
            <Icon
              name="calendar-outline"
              size={14}
              color={overdue ? C.error : C.textSecondary}
            />
            <Text style={[styles.dueText, overdue && styles.dueOverdue]}>
              Due {new Date(item.dueDate).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })}
            </Text>
          </View>
          <StatusBadge status={item.status} styles={styles} />
        </View>
      )}
    </TouchableOpacity>
  );
}

function SubmissionCard({
  item,
  styles,
  C,
}: {
  item: Submission;
  styles: ReturnType<typeof makeStyles>;
  C: AppColors;
}) {
  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={[styles.iconBox, {backgroundColor: C.successBg}]}>
          <Icon name="cloud-upload-outline" size={22} color={C.successDark} />
        </View>
        <View style={styles.cardMeta}>
          <Text style={styles.cardTitle} numberOfLines={2}>
            {item.assignmentTitle}
          </Text>
          <Text style={styles.cardSubject}>
            Submitted{' '}
            {new Date(item.submittedAt).toLocaleDateString('en-IN', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            })}
          </Text>
        </View>
        <StatusBadge status={item.status} styles={styles} />
      </View>

      {item.status === 'CHECKED' && (
        <View style={styles.checkedSection}>
          {item.marks != null && (
            <View style={styles.marksRow}>
              <Icon name="trophy-outline" size={16} color={C.warning} />
              <Text style={styles.marksText}>Marks: {item.marks}</Text>
            </View>
          )}
          {item.remarks ? (
            <Text style={styles.remarksText}>"{item.remarks}"</Text>
          ) : null}
          {item.evaluatedFileUrl ? (
            <TouchableOpacity
              style={styles.downloadBtn}
              onPress={() => Linking.openURL(item.evaluatedFileUrl!)}>
              <Icon name="download-outline" size={16} color={C.primary} />
              <Text style={styles.downloadBtnText}>Download Checked File</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      )}
    </View>
  );
}

export default function AssignmentListScreen({navigation}: Props) {
  const C = useTheme();
  const styles = useMemo(() => makeStyles(C), [C]);

  const [activeTab, setActiveTab] = useState<Tab>('assignments');

  const {
    assignments,
    assignmentsTotal,
    assignmentsHasMore,
    assignmentsLoadingMore,
    submissions,
    submissionsTotal,
    submissionsHasMore,
    submissionsLoadingMore,
    loading,
    submissionsLoading,
    error,
    fetchAssignments,
    loadMoreAssignments,
    fetchSubmissions,
    loadMoreSubmissions,
  } = useAssignmentStore();

  const purchasedCourseIds = useCourseStore(s => s.purchasedCourseIds);

  useEffect(() => {
    fetchAssignments();
    fetchSubmissions();
  }, [fetchAssignments, fetchSubmissions]);

  const isLoading =
    activeTab === 'assignments' ? loading : submissionsLoading;

  const handleAssignmentPress = (item: Assignment) => {
    const isPaid = item.type === 4;
    const hasAccess =
      !isPaid ||
      !item.courseId ||
      purchasedCourseIds.includes(item.courseId);

    if (!hasAccess && item.courseId) {
      // Navigate to the course detail so user can purchase
      navigation.getParent<any>()?.navigate('Courses', {
        screen: 'CourseDetail',
        params: {courseId: item.courseId},
      });
      return;
    }

    navigation.navigate('AssignmentDetail', {assignmentId: item.id});
  };

  const renderEmpty = (message: string, icon: string) => (
    <View style={styles.emptyContainer}>
      <Icon name={icon} size={56} color="#D1D5DB" />
      <Text style={styles.emptyTitle}>{message}</Text>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Top segment toggle */}
      <View style={styles.segmentBar}>
        <TouchableOpacity
          style={[
            styles.segment,
            activeTab === 'assignments' && styles.segmentActive,
          ]}
          onPress={() => setActiveTab('assignments')}>
          <Text
            style={[
              styles.segmentText,
              activeTab === 'assignments' && styles.segmentTextActive,
            ]}>
            Assignments
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.segment,
            activeTab === 'submissions' && styles.segmentActive,
          ]}
          onPress={() => setActiveTab('submissions')}>
          <Text
            style={[
              styles.segmentText,
              activeTab === 'submissions' && styles.segmentTextActive,
            ]}>
            My Submissions
          </Text>
        </TouchableOpacity>
      </View>

      {error ? (
        <View style={styles.emptyContainer}>
          <Icon name="cloud-offline-outline" size={48} color={C.error} />
          <Text style={[styles.emptyTitle, {color: C.error}]}>{error}</Text>
          <TouchableOpacity
            style={styles.retryBtn}
            onPress={activeTab === 'assignments' ? fetchAssignments : fetchSubmissions}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : isLoading ? (
        <View style={styles.emptyContainer}>
          <ActivityIndicator size="large" color={C.primary} />
        </View>
      ) : activeTab === 'assignments' ? (
        <FlatList
          data={assignments}
          keyExtractor={item => String(item.id)}
          renderItem={({item}) => {
            const isPaid = item.type === 4;
            const isLocked =
              isPaid && !!item.courseId && !purchasedCourseIds.includes(item.courseId);
            return (
              <AssignmentCard
                item={item}
                isLocked={isLocked}
                onPress={() => handleAssignmentPress(item)}
                styles={styles}
                C={C}
              />
            );
          }}
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            <Text style={styles.listHeader}>
              {assignmentsTotal} Assignment{assignmentsTotal !== 1 ? 's' : ''}
            </Text>
          }
          ListEmptyComponent={renderEmpty(
            'No assignments yet',
            'document-outline',
          )}
          onEndReached={assignmentsHasMore ? loadMoreAssignments : undefined}
          onEndReachedThreshold={0.3}
          ListFooterComponent={
            assignmentsLoadingMore ? (
              <ActivityIndicator
                size="small"
                color={C.primary}
                style={styles.footerLoader}
              />
            ) : null
          }
        />
      ) : (
        <FlatList
          data={submissions}
          keyExtractor={item => String(item.id)}
          renderItem={({item}) => <SubmissionCard item={item} styles={styles} C={C} />}
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            <Text style={styles.listHeader}>
              {submissionsTotal} Submission{submissionsTotal !== 1 ? 's' : ''}
            </Text>
          }
          ListEmptyComponent={renderEmpty(
            'No submissions yet',
            'cloud-upload-outline',
          )}
          onEndReached={submissionsHasMore ? loadMoreSubmissions : undefined}
          onEndReachedThreshold={0.3}
          ListFooterComponent={
            submissionsLoadingMore ? (
              <ActivityIndicator
                size="small"
                color={C.primary}
                style={styles.footerLoader}
              />
            ) : null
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
      paddingVertical: 10,
      borderRadius: 10,
      alignItems: 'center',
    },
    segmentActive: {
      backgroundColor: C.cardBg,
      shadowColor: '#000',
      shadowOffset: {width: 0, height: 1},
      shadowOpacity: 0.08,
      shadowRadius: 2,
      elevation: 2,
    },
    segmentText: {fontSize: 14, fontWeight: '500', color: C.textSecondary},
    segmentTextActive: {color: C.primary, fontWeight: '700'},

    list: {paddingHorizontal: 16, paddingBottom: 24},
    listHeader: {
      fontSize: 16,
      fontWeight: '600',
      color: C.textSecondary,
      marginBottom: 12,
      marginTop: 4,
    },

    card: {
      backgroundColor: C.cardBg,
      borderRadius: 16,
      padding: 16,
      marginBottom: 12,
      elevation: 2,
      shadowColor: '#000',
      shadowOffset: {width: 0, height: 1},
      shadowOpacity: 0.08,
      shadowRadius: 3,
    },
    cardLocked: {
      borderWidth: 1,
      borderColor: C.warningDark + '33',
    },
    cardHeader: {flexDirection: 'row', alignItems: 'flex-start', gap: 12},
    iconBox: {
      width: 44,
      height: 44,
      borderRadius: 12,
      backgroundColor: C.primaryBg,
      justifyContent: 'center',
      alignItems: 'center',
    },
    iconBoxLocked: {
      backgroundColor: C.warningBg,
    },
    cardMeta: {flex: 1},
    cardBadgeCol: {alignItems: 'flex-end', gap: 4},
    cardTitle: {fontSize: 15, fontWeight: '700', color: C.textPrimary, marginBottom: 3},
    cardSubject: {fontSize: 12, color: C.primary, fontWeight: '500'},
    cardDesc: {
      fontSize: 13,
      color: C.textSecondary,
      marginTop: 10,
      lineHeight: 20,
    },
    cardFooter: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: 12,
    },
    dueDateRow: {flexDirection: 'row', alignItems: 'center', gap: 4},
    dueText: {fontSize: 12, color: C.textSecondary},
    dueOverdue: {color: C.error, fontWeight: '600'},

    lockedBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginTop: 10,
      backgroundColor: C.warningBg,
      borderRadius: 8,
      paddingHorizontal: 10,
      paddingVertical: 7,
    },
    lockedBannerText: {
      flex: 1,
      fontSize: 12,
      fontWeight: '600',
      color: C.warningDark,
    },

    typeBadgePaid: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 3,
      backgroundColor: C.warningBg,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 20,
    },
    typeBadgeTextPaid: {fontSize: 11, fontWeight: '700', color: C.warningDark},
    typeBadgeFree: {
      backgroundColor: C.primaryBg,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 20,
    },
    typeBadgeTextFree: {fontSize: 11, fontWeight: '700', color: C.primaryDark},

    badge: {paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20},
    badgeText: {fontSize: 11, fontWeight: '700'},
    badgeNotSubmitted: {backgroundColor: C.statusNotSubmittedBg},
    badgeTextNotSubmitted: {color: C.statusNotSubmitted},
    badgePending: {backgroundColor: C.statusPendingBg},
    badgeTextPending: {color: C.statusPending},
    badgeChecked: {backgroundColor: C.statusCheckedBg},
    badgeTextChecked: {color: C.statusChecked},

    checkedSection: {
      marginTop: 12,
      paddingTop: 12,
      borderTopWidth: 1,
      borderTopColor: C.divider,
      gap: 6,
    },
    marksRow: {flexDirection: 'row', alignItems: 'center', gap: 6},
    marksText: {fontSize: 14, fontWeight: '700', color: C.textPrimary},
    remarksText: {fontSize: 13, color: C.textSecondary, fontStyle: 'italic'},
    downloadBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginTop: 4,
      alignSelf: 'flex-start',
      backgroundColor: C.primaryBg,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 8,
    },
    downloadBtnText: {fontSize: 13, fontWeight: '600', color: C.primary},

    emptyContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 32,
      paddingTop: 60,
    },
    emptyTitle: {
      fontSize: 16,
      fontWeight: '600',
      color: C.textTertiary,
      marginTop: 16,
      textAlign: 'center',
    },
    retryBtn: {
      marginTop: 16,
      paddingHorizontal: 24,
      paddingVertical: 10,
      backgroundColor: C.primaryBg,
      borderRadius: 8,
    },
    retryText: {fontSize: 14, fontWeight: '600', color: C.primary},
    footerLoader: {marginVertical: 16},
  });
}
