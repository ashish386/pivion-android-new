import React, {useEffect, useMemo} from 'react';
import {FlatList, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Ionicons';
import {useAuthStore} from '../store/authStore';
import {useCourseStore} from '../store/courseStore';
import {useQuizStore} from '../store/quizStore';
import CourseCard from '../components/CourseCard';
import {useTheme} from '../theme/useTheme';
import {AppColors} from '../theme/colors';

export default function ProfileScreen() {
  const C = useTheme();
  const styles = useMemo(() => makeStyles(C), [C]);

  const user = useAuthStore(s => s.user);
  const logout = useAuthStore(s => s.logout);
  const purchasedCourseIds = useCourseStore(s => s.purchasedCourseIds);
  const fetchPurchasedCourseIds = useCourseStore(s => s.fetchPurchasedCourseIds);
  const courses = useCourseStore(s => s.courses);
  const attempts = useQuizStore(s => s.attempts);
  const quizzes = useQuizStore(s => s.quizzes);
  const navigation = useNavigation<any>();

  useEffect(() => {
    fetchPurchasedCourseIds();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const purchasedCourses = courses.filter(c =>
    purchasedCourseIds.includes(c.id),
  );

  const uniqueQuizCount = new Set(attempts.map(a => a.quizId)).size;
  const avgScore =
    attempts.length > 0
      ? Math.round(
          attempts.reduce((sum, a) => sum + a.score, 0) / attempts.length,
        )
      : 0;
  const recentAttempts = [...attempts]
    .sort(
      (a, b) =>
        new Date(b.attemptedAt).getTime() - new Date(a.attemptedAt).getTime(),
    )
    .slice(0, 3);

  const renderHeader = () => (
    <>
      {/* User Info */}
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Icon name="person" size={36} color={C.primary} />
        </View>
        <Text style={styles.name}>{user?.name}</Text>
        <Text style={styles.email}>{user?.email}</Text>
      </View>

      {/* Quiz Stats */}
      <View style={styles.statsSection}>
        <Text style={styles.sectionTitle}>Quiz Performance</Text>
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Icon name="checkmark-done-circle" size={28} color={C.primary} />
            <Text style={styles.statValue}>{uniqueQuizCount}</Text>
            <Text style={styles.statLabel}>Tests Done</Text>
          </View>
          <View style={styles.statCard}>
            <Icon name="trophy-outline" size={28} color={C.warning} />
            <Text style={styles.statValue}>
              {attempts.length > 0 ? `${avgScore}%` : '–'}
            </Text>
            <Text style={styles.statLabel}>Avg. Score</Text>
          </View>
          <View style={styles.statCard}>
            <Icon name="list-outline" size={28} color={C.success} />
            <Text style={styles.statValue}>{attempts.length}</Text>
            <Text style={styles.statLabel}>Attempts</Text>
          </View>
        </View>

        {recentAttempts.length > 0 && (
          <>
            <Text style={styles.recentTitle}>Recent Attempts</Text>
            {recentAttempts.map(attempt => {
              const quiz = quizzes.find(q => q.id === attempt.quizId);
              return (
                <View key={attempt.id} style={styles.attemptRow}>
                  <View style={styles.attemptIcon}>
                    <Icon name="document-text" size={18} color={C.primary} />
                  </View>
                  <View style={styles.attemptInfo}>
                    <Text style={styles.attemptTitle} numberOfLines={1}>
                      {quiz?.title ?? 'Quiz'}
                    </Text>
                    <Text style={styles.attemptDate}>
                      {new Date(attempt.attemptedAt).toLocaleDateString(
                        'en-IN',
                        {day: 'numeric', month: 'short', year: 'numeric'},
                      )}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.attemptScore,
                      {
                        backgroundColor:
                          attempt.score >= 40 ? C.successBg : C.errorBg,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.attemptScoreText,
                        {color: attempt.score >= 40 ? C.success : C.errorText},
                      ]}>
                      {attempt.score}%
                    </Text>
                  </View>
                </View>
              );
            })}
          </>
        )}
      </View>

      {/* Purchased Courses Header */}
      <Text style={styles.sectionTitle}>
        Purchased Courses ({purchasedCourses.length})
      </Text>
    </>
  );

  return (
    <View style={styles.container}>
      {purchasedCourses.length > 0 ? (
        <FlatList
          data={purchasedCourses}
          keyExtractor={item => String(item.id)}
          renderItem={({item}) => (
            <CourseCard
              course={item}
              onPress={() =>
                navigation.navigate('Courses', {
                  screen: 'CourseDetail',
                  params: {courseId: item.id},
                })
              }
            />
          )}
          ListHeaderComponent={renderHeader}
          ListFooterComponent={
            <TouchableOpacity style={styles.logoutButton} onPress={logout}>
              <Icon name="log-out-outline" size={20} color={C.errorText} />
              <Text style={styles.logoutText}>Logout</Text>
            </TouchableOpacity>
          }
          contentContainerStyle={styles.list}
        />
      ) : (
        <FlatList
          data={[]}
          renderItem={null}
          ListHeaderComponent={renderHeader}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Icon name="book-outline" size={48} color="#D1D5DB" />
              <Text style={styles.emptyText}>No courses purchased yet</Text>
            </View>
          }
          ListFooterComponent={
            <TouchableOpacity style={styles.logoutButton} onPress={logout}>
              <Icon name="log-out-outline" size={20} color={C.errorText} />
              <Text style={styles.logoutText}>Logout</Text>
            </TouchableOpacity>
          }
          contentContainerStyle={styles.list}
        />
      )}
    </View>
  );
}

function makeStyles(C: AppColors) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: C.background,
    },
    header: {
      alignItems: 'center',
      paddingVertical: 32,
      backgroundColor: C.cardBg,
      borderBottomWidth: 1,
      borderBottomColor: C.border,
    },
    avatar: {
      width: 72,
      height: 72,
      borderRadius: 36,
      backgroundColor: C.primaryBg,
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: 12,
    },
    name: {
      fontSize: 22,
      fontWeight: '700',
      color: C.textPrimary,
    },
    email: {
      fontSize: 14,
      color: C.textSecondary,
      marginTop: 4,
    },
    statsSection: {
      backgroundColor: C.cardBg,
      marginTop: 8,
      paddingHorizontal: 16,
      paddingVertical: 20,
      borderBottomWidth: 1,
      borderBottomColor: C.border,
    },
    statsRow: {
      flexDirection: 'row',
      gap: 10,
      marginBottom: 16,
    },
    statCard: {
      flex: 1,
      backgroundColor: C.background,
      borderRadius: 12,
      padding: 14,
      alignItems: 'center',
      gap: 6,
      borderWidth: 1,
      borderColor: C.border,
    },
    statValue: {
      fontSize: 20,
      fontWeight: '800',
      color: C.textPrimary,
    },
    statLabel: {
      fontSize: 11,
      color: C.textSecondary,
      textAlign: 'center',
    },
    recentTitle: {
      fontSize: 14,
      fontWeight: '600',
      color: C.textSecondary,
      marginBottom: 10,
    },
    attemptRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingVertical: 10,
      borderTopWidth: 1,
      borderTopColor: C.divider,
    },
    attemptIcon: {
      width: 36,
      height: 36,
      borderRadius: 10,
      backgroundColor: C.primaryBg,
      justifyContent: 'center',
      alignItems: 'center',
    },
    attemptInfo: {flex: 1},
    attemptTitle: {fontSize: 13, fontWeight: '600', color: C.textPrimary},
    attemptDate: {fontSize: 12, color: C.textTertiary, marginTop: 2},
    attemptScore: {paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8},
    attemptScoreText: {fontSize: 13, fontWeight: '700'},
    sectionTitle: {
      fontSize: 18,
      fontWeight: '600',
      color: C.textPrimary,
      paddingHorizontal: 16,
      paddingTop: 20,
      paddingBottom: 12,
    },
    list: {
      paddingBottom: 16,
    },
    emptyContainer: {
      justifyContent: 'center',
      alignItems: 'center',
      paddingVertical: 60,
    },
    emptyText: {
      fontSize: 16,
      color: C.textTertiary,
      marginTop: 12,
    },
    logoutButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      marginHorizontal: 16,
      marginTop: 16,
      marginBottom: 32,
      paddingVertical: 14,
      backgroundColor: C.errorBg,
      borderRadius: 12,
    },
    logoutText: {
      fontSize: 16,
      fontWeight: '600',
      color: C.errorText,
    },
  });
}
