import React, {useMemo, useState} from 'react';
import {ScrollView, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/Ionicons';
import {useQuizStore} from '../store/quizStore';
import {QuizStackParamList} from '../types';
import {useTheme} from '../theme/useTheme';
import {AppColors} from '../theme/colors';

type Props = NativeStackScreenProps<QuizStackParamList, 'QuizResult'>;

function StatCard({
  icon,
  iconColor,
  value,
  label,
  bg,
}: {
  icon: string;
  iconColor: string;
  value: number;
  label: string;
  bg: string;
}) {
  return (
    <View style={[statStyles.card, {backgroundColor: bg}]}>
      <Icon name={icon} size={24} color={iconColor} />
      <Text style={[statStyles.value, {color: iconColor}]}>{value}</Text>
      <Text style={statStyles.label}>{label}</Text>
    </View>
  );
}

export default function QuizResultScreen({route, navigation}: Props) {
  const {attemptId} = route.params;
  const C = useTheme();
  const styles = useMemo(() => makeStyles(C), [C]);

  const attempts = useQuizStore(s => s.attempts);
  const quizzes = useQuizStore(s => s.quizzes);
  const attempt = attempts.find(a => a.id === attemptId);
  const [reviewExpanded, setReviewExpanded] = useState(false);

  if (!attempt) {
    return (
      <View style={styles.center}>
        <Text style={styles.centerText}>Result not found.</Text>
      </View>
    );
  }

  const quiz = quizzes.find(q => q.id === attempt.quizId);
  if (!quiz) {
    return (
      <View style={styles.center}>
        <Text style={styles.centerText}>Quiz data not found.</Text>
      </View>
    );
  }

  const scorePercent = attempt.score;
  const isPassed = scorePercent >= 40;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}>
      {/* Score Card */}
      <View style={styles.scoreCard}>
        <Text style={styles.resultLabel}>
          {isPassed ? 'Congratulations!' : 'Keep Practicing!'}
        </Text>
        <View
          style={[
            styles.scoreCircle,
            {borderColor: isPassed ? C.success : C.error},
          ]}>
          <Text
            style={[
              styles.scoreNumber,
              {color: isPassed ? C.success : C.error},
            ]}>
            {scorePercent}%
          </Text>
          <Text style={styles.scoreSubLabel}>Score</Text>
        </View>
        <Text style={styles.quizTitle}>{quiz.title}</Text>
        <Text style={styles.quizMeta}>
          {attempt.correctCount}/{attempt.totalQuestions} correct
        </Text>
      </View>

      {/* Stats Row */}
      <View style={styles.statsRow}>
        <StatCard
          icon="checkmark-circle"
          iconColor={C.success}
          value={attempt.correctCount}
          label="Correct"
          bg={C.successBg}
        />
        <StatCard
          icon="close-circle"
          iconColor={C.error}
          value={attempt.wrongCount}
          label="Wrong"
          bg={C.errorBg}
        />
        <StatCard
          icon="play-skip-forward"
          iconColor={C.warning}
          value={attempt.skippedCount}
          label="Skipped"
          bg={C.warningBg}
        />
      </View>

      {/* Action Buttons */}
      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.btnRetake}
          onPress={() =>
            navigation.navigate('QuizStart', {
              quizId: quiz.id,
              courseId: attempt.courseId,
            })
          }>
          <Icon name="refresh-outline" size={18} color="#fff" />
          <Text style={styles.btnRetakeText}>Retake Quiz</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.btnHome}
          onPress={() => navigation.popToTop()}>
          <Text style={styles.btnHomeText}>Back to Quizzes</Text>
        </TouchableOpacity>
      </View>

      {/* Review Section */}
      <TouchableOpacity
        style={styles.reviewToggle}
        onPress={() => setReviewExpanded(!reviewExpanded)}>
        <Text style={styles.reviewToggleText}>
          {reviewExpanded ? 'Hide Review' : 'Review Answers'}
        </Text>
        <Icon
          name={reviewExpanded ? 'chevron-up-outline' : 'chevron-down-outline'}
          size={20}
          color={C.primary}
        />
      </TouchableOpacity>

      {reviewExpanded &&
        quiz.questions.map((q, idx) => {
          const ans = attempt.answers.find(a => a.questionId === q.id);
          const isCorrect = ans?.selectedOptionId === q.correctOptionId;
          const isSkipped =
            !ans || ans.status === 'skipped' || ans.status === 'unanswered';

          return (
            <View key={q.id} style={styles.reviewCard}>
              <View style={styles.reviewHeader}>
                <Text style={styles.reviewQNumber}>Q{idx + 1}.</Text>
                {isSkipped ? (
                  <View style={styles.reviewBadgeSkipped}>
                    <Text style={styles.reviewBadgeTextSkipped}>Skipped</Text>
                  </View>
                ) : isCorrect ? (
                  <View style={styles.reviewBadgeCorrect}>
                    <Text style={styles.reviewBadgeTextCorrect}>Correct</Text>
                  </View>
                ) : (
                  <View style={styles.reviewBadgeWrong}>
                    <Text style={styles.reviewBadgeTextWrong}>Wrong</Text>
                  </View>
                )}
              </View>
              <Text style={styles.reviewQText}>{q.text}</Text>

              {q.options.map(opt => {
                const isUserAnswer = ans?.selectedOptionId === opt.id;
                const isCorrectOption = opt.id === q.correctOptionId;

                let bgColor = C.background;
                let textColor = C.textSecondary;
                let fontWeight: '400' | '600' = '400';

                if (isCorrectOption) {
                  bgColor = C.successBg;
                  textColor = C.successDark;
                  fontWeight = '600';
                } else if (isUserAnswer && !isCorrect) {
                  bgColor = C.errorBg;
                  textColor = C.errorDark;
                  fontWeight = '600';
                }

                return (
                  <View
                    key={opt.id}
                    style={[styles.reviewOption, {backgroundColor: bgColor}]}>
                    <Text
                      style={[
                        styles.reviewOptionText,
                        {color: textColor, fontWeight},
                      ]}>
                      {opt.id.toUpperCase()}. {opt.text}
                      {isCorrectOption ? '  \u2713' : ''}
                      {isUserAnswer && !isCorrect ? '  \u2717' : ''}
                    </Text>
                  </View>
                );
              })}

              {q.explanation && (
                <View style={styles.explanationBox}>
                  <Icon
                    name="information-circle-outline"
                    size={16}
                    color={C.primary}
                  />
                  <Text style={styles.explanationText}>{q.explanation}</Text>
                </View>
              )}
            </View>
          );
        })}
    </ScrollView>
  );
}

const statStyles = StyleSheet.create({
  card: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 4,
  },
  value: {fontSize: 22, fontWeight: '800'},
  label: {fontSize: 12, color: '#6B7280', fontWeight: '500'},
});

function makeStyles(C: AppColors) {
  return StyleSheet.create({
    container: {flex: 1, backgroundColor: C.background},
    scrollContent: {paddingBottom: 40},
    center: {flex: 1, justifyContent: 'center', alignItems: 'center'},
    centerText: {fontSize: 16, color: C.textSecondary},
    scoreCard: {
      backgroundColor: C.headerBg,
      paddingVertical: 36,
      paddingHorizontal: 24,
      alignItems: 'center',
    },
    resultLabel: {
      fontSize: 18,
      fontWeight: '700',
      color: C.textTertiary,
      marginBottom: 20,
    },
    scoreCircle: {
      width: 120,
      height: 120,
      borderRadius: 60,
      borderWidth: 5,
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: 16,
      backgroundColor: '#111827',
    },
    scoreNumber: {fontSize: 32, fontWeight: '800'},
    scoreSubLabel: {fontSize: 12, color: C.textTertiary},
    quizTitle: {
      fontSize: 15,
      color: '#D1D5DB',
      textAlign: 'center',
      fontWeight: '500',
    },
    quizMeta: {
      fontSize: 13,
      color: C.textSecondary,
      marginTop: 6,
    },
    statsRow: {
      flexDirection: 'row',
      gap: 10,
      paddingHorizontal: 16,
      paddingVertical: 20,
    },
    actions: {gap: 10, paddingHorizontal: 16, marginBottom: 20},
    btnRetake: {
      backgroundColor: C.primary,
      borderRadius: 12,
      paddingVertical: 14,
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
      gap: 8,
    },
    btnRetakeText: {color: '#fff', fontSize: 16, fontWeight: '700'},
    btnHome: {
      backgroundColor: C.divider,
      borderRadius: 12,
      paddingVertical: 14,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: C.border,
    },
    btnHomeText: {color: C.textSecondary, fontSize: 16, fontWeight: '600'},
    reviewToggle: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: 16,
      paddingVertical: 16,
      backgroundColor: C.cardBg,
      marginBottom: 2,
      borderTopWidth: 1,
      borderBottomWidth: 1,
      borderColor: C.border,
    },
    reviewToggleText: {fontSize: 16, fontWeight: '600', color: C.primary},
    reviewCard: {
      backgroundColor: C.cardBg,
      marginHorizontal: 16,
      marginTop: 12,
      borderRadius: 12,
      padding: 16,
      elevation: 1,
      shadowColor: '#000',
      shadowOffset: {width: 0, height: 1},
      shadowOpacity: 0.06,
      shadowRadius: 2,
    },
    reviewHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginBottom: 10,
    },
    reviewQNumber: {fontSize: 14, fontWeight: '700', color: C.primary},
    reviewBadgeCorrect: {
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 8,
      backgroundColor: C.successBg,
    },
    reviewBadgeTextCorrect: {fontSize: 11, fontWeight: '600', color: C.success},
    reviewBadgeWrong: {
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 8,
      backgroundColor: C.errorBg,
    },
    reviewBadgeTextWrong: {fontSize: 11, fontWeight: '600', color: C.error},
    reviewBadgeSkipped: {
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 8,
      backgroundColor: C.warningBg,
    },
    reviewBadgeTextSkipped: {fontSize: 11, fontWeight: '600', color: C.warningDark},
    reviewQText: {
      fontSize: 14,
      color: C.textPrimary,
      lineHeight: 22,
      marginBottom: 12,
      fontWeight: '500',
    },
    reviewOption: {
      paddingVertical: 8,
      paddingHorizontal: 12,
      borderRadius: 8,
      marginBottom: 6,
    },
    reviewOptionText: {fontSize: 13},
    explanationBox: {
      flexDirection: 'row',
      gap: 6,
      paddingVertical: 10,
      paddingHorizontal: 12,
      backgroundColor: C.primaryBg,
      borderRadius: 8,
      marginTop: 8,
      alignItems: 'flex-start',
    },
    explanationText: {fontSize: 12, color: C.primaryDark, flex: 1, lineHeight: 18},
  });
}
