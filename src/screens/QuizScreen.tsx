import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/Ionicons';
import {useQuizStore} from '../store/quizStore';
import {useQuizSessionStore} from '../store/quizSessionStore';
import {useQuizTimer} from '../hooks/useQuizTimer';
import {QuizAnswer, QuizAttempt, QuizStackParamList} from '../types';
import {useTheme} from '../theme/useTheme';
import {AppColors} from '../theme/colors';

type Props = NativeStackScreenProps<QuizStackParamList, 'QuizScreen'>;

// ─── Legend ──────────────────────────────────────────────────────────────────

function LegendItem({color, label}: {color: string; label: string}) {
  return (
    <View style={legendStyles.item}>
      <View style={[legendStyles.dot, {backgroundColor: color}]} />
      <Text style={legendStyles.label}>{label}</Text>
    </View>
  );
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function buildFinalAnswers(
  sessionAnswers: Record<number, QuizAnswer>,
  questions: {id: number}[],
): QuizAnswer[] {
  return questions.map(q =>
    sessionAnswers[q.id] ?? {
      questionId: q.id,
      selectedOptionId: null,
      status: 'unanswered' as const,
    },
  );
}

// ─── Screen ──────────────────────────────────────────────────────────────────

export default function QuizScreen({route, navigation}: Props) {
  const {quizId, courseId, language: initialLanguage} = route.params;
  const C = useTheme();
  const styles = useMemo(() => makeStyles(C), [C]);
  const [selectedLanguage, setSelectedLanguage] = useState<'en' | 'hi'>(initialLanguage ?? 'en');

  const quizzes = useQuizStore(s => s.quizzes);
  const fetchQuizById = useQuizStore(s => s.fetchQuizById);
  const quiz = quizzes.find(q => q.id === quizId);

  // Session store
  const session = useQuizSessionStore(s => s.session);
  const starting = useQuizSessionStore(s => s.starting);
  const restoreOrStart = useQuizSessionStore(s => s.restoreOrStart);
  const saveAnswerToStore = useQuizSessionStore(s => s.saveAnswer);
  const clearAnswerFromStore = useQuizSessionStore(s => s.clearAnswer);
  const setCurrentQuestion = useQuizSessionStore(s => s.setCurrentQuestion);
  const submitSessionAction = useQuizSessionStore(s => s.submitSession);
  const clearSession = useQuizSessionStore(s => s.clearSession);

  // Quiz store (for persisting final attempts shown on result screen)
  const saveAttempt = useQuizStore(s => s.saveAttempt);

  const [fetchingQuiz, setFetchingQuiz] = useState(!quiz);
  const [initialized, setInitialized] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [restoredBanner, setRestoredBanner] = useState(false);

  // Guard against double auto-submit
  const autoSubmitFiredRef = useRef(false);

  // ── Quiz fallback fetch (also triggers when summary has no questions) ────────
  useEffect(() => {
    if (!quiz || quiz.questions.length === 0) {
      setFetchingQuiz(true);
      fetchQuizById(quizId).finally(() => setFetchingQuiz(false));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quizId]);

  const questionsReady = (quiz?.questions.length ?? 0) > 0;

  // ── Session init — only after full quiz (with questions) is in store ─────────
  useEffect(() => {
    if (!quiz || !questionsReady) {
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const {restored} = await restoreOrStart(
          quizId,
          courseId,
          quiz.durationMinutes,
        );
        if (!cancelled) {
          setInitialized(true);
          if (restored) {
            setRestoredBanner(true);
            setTimeout(() => setRestoredBanner(false), 2500);
          }
        }
      } catch {
        if (!cancelled) {
          setInitialized(true);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quizId, questionsReady]);

  // ── Derived state ───────────────────────────────────────────────────────────
  const currentIndex = session?.currentQuestionIndex ?? 0;
  const sessionAnswers = session?.answers ?? {};
  const totalQuestions = quiz?.questions.length ?? 0;
  const currentQuestion = quiz?.questions[currentIndex];
  const currentAnswer = currentQuestion
    ? sessionAnswers[currentQuestion.id]
    : undefined;

  // ── Core submit logic (shared by manual + auto submit) ──────────────────────
  const performSubmit = useCallback(
    async (autoTriggered = false) => {
      if (!quiz || !session || session.isSubmitted || isSubmitting) {
        return;
      }
      setIsSubmitting(true);

      const finalAnswers = buildFinalAnswers(session.answers, quiz.questions);
      const result = await submitSessionAction(finalAnswers);

      const attempt: QuizAttempt = {
        id: session.attemptId,
        quizId: quiz.id,
        courseId: session.courseId,
        attemptedAt: session.serverStartTime,
        answers: finalAnswers,
        score: result.score,
        totalQuestions: result.totalQuestions,
        correctCount: result.correctCount,
        wrongCount: result.wrongCount,
        skippedCount: result.skippedCount,
        timeTakenSeconds: result.timeTakenSeconds,
      };

      saveAttempt(attempt);
      setIsSubmitting(false);

      if (autoTriggered) {
        Alert.alert(
          'Time is Up!',
          'Your quiz has been automatically submitted.',
          [
            {
              text: 'See Results',
              onPress: () =>
                navigation.replace('QuizResult', {attemptId: attempt.id}),
            },
          ],
          {cancelable: false},
        );
      } else {
        navigation.replace('QuizResult', {attemptId: attempt.id});
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [quiz, session, isSubmitting],
  );

  // ── Auto-submit callback (called by timer hook) ─────────────────────────────
  const handleAutoSubmit = useCallback(() => {
    if (autoSubmitFiredRef.current) {
      return;
    }
    autoSubmitFiredRef.current = true;
    performSubmit(true);
  }, [performSubmit]);

  // ── Timer ───────────────────────────────────────────────────────────────────
  const activeSession =
    initialized && session?.quizId === quizId && !session.isSubmitted
      ? session
      : null;

  const {remainingSeconds, formattedTime} = useQuizTimer(
    activeSession,
    handleAutoSubmit,
  );

  const timerIsWarning = remainingSeconds > 0 && remainingSeconds <= 300; // < 5 min
  const timerIsUrgent = remainingSeconds > 0 && remainingSeconds <= 60; // < 1 min

  // ── Derived: is the current question already answered ───────────────────────
  const isCurrentAnswered = currentAnswer?.status === 'answered';

  // ── Answer handling ─────────────────────────────────────────────────────────
  const handleSelectOption = (optionId: string) => {
    if (!currentQuestion || session?.isSubmitted) {
      return;
    }
    saveAnswerToStore({
      questionId: currentQuestion.id,
      selectedOptionId: optionId,
      status: 'answered',
    });
  };

  // Clear Attempt — removes the saved answer for the current question
  const handleClearAttempt = () => {
    if (!currentQuestion || session?.isSubmitted) {
      return;
    }
    clearAnswerFromStore(currentQuestion.id);
  };

  // ── Navigation ──────────────────────────────────────────────────────────────
  const handlePrevious = () => {
    if (currentIndex > 0) {
      setCurrentQuestion(currentIndex - 1);
    }
  };

  const handleNext = () => {
    if (currentIndex < totalQuestions - 1) {
      setCurrentQuestion(currentIndex + 1);
    }
  };

  const getDotColor = (index: number): string => {
    if (index === currentIndex) {
      return C.primary;
    }
    const q = quiz!.questions[index];
    const ans = sessionAnswers[q.id];
    if (ans?.status === 'answered') {
      return C.success;
    }
    return '#D1D5DB';
  };

  // ── Manual submit (shows confirmation dialog) ────────────────────────────────
  const handleManualSubmit = useCallback(() => {
    const answeredCount = Object.values(sessionAnswers).filter(
      a => a.status === 'answered',
    ).length;
    const unattempted = totalQuestions - answeredCount;

    Alert.alert(
      'Submit Quiz',
      unattempted > 0
        ? `You have ${unattempted} unanswered question${unattempted > 1 ? 's' : ''}. Submit anyway?`
        : 'Are you sure you want to submit? You cannot change answers after submission.',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Submit',
          style: 'destructive',
          onPress: () => performSubmit(false),
        },
      ],
    );
  }, [sessionAnswers, totalQuestions, performSubmit]);

  // ── Exit (preserves session for restore) ────────────────────────────────────
  const handleExit = useCallback(() => {
    Alert.alert(
      'Exit Quiz',
      'Your progress is saved. You can resume this quiz later.',
      [
        {text: 'Stay', style: 'cancel'},
        {
          text: 'Exit',
          onPress: () => navigation.goBack(),
        },
      ],
    );
  }, [navigation]);

  // ── Guard: quiz not found or questions still loading ────────────────────────
  if (fetchingQuiz || !quiz || quiz.questions.length === 0) {
    return (
      <View style={styles.center}>
        {fetchingQuiz || (quiz && quiz.questions.length === 0) ? (
          <ActivityIndicator size="large" color={C.primary} />
        ) : (
          <Text style={styles.centerText}>Quiz not found.</Text>
        )}
      </View>
    );
  }

  // ── Loading while session initialises ────────────────────────────────────────
  if (!initialized || starting) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={C.primary} />
        <Text style={styles.loadingText}>Preparing quiz…</Text>
      </View>
    );
  }

  if (!currentQuestion) {
    return null;
  }

  const isLastQuestion = currentIndex === totalQuestions - 1;

  return (
    <View style={styles.container}>
      {/* ── Header ──────────────────────────────────────────────────── */}
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={handleExit} style={styles.exitButton}>
            <Icon name="close-outline" size={26} color="#fff" />
          </TouchableOpacity>

          <Text style={styles.questionCounter}>
            {currentIndex + 1} / {totalQuestions}
          </Text>

          <View style={styles.headerRight}>
            {/* Timer chip */}
            <View
              style={[
                styles.timerChip,
                timerIsWarning && styles.timerChipWarn,
                timerIsUrgent && styles.timerChipUrgent,
              ]}>
              <Icon
                name="time-outline"
                size={13}
                color={timerIsUrgent ? '#fff' : timerIsWarning ? C.timerWarning : C.textTertiary}
              />
              <Text
                style={[
                  styles.timerText,
                  timerIsWarning && styles.timerTextWarn,
                  timerIsUrgent && styles.timerTextUrgent,
                ]}>
                {formattedTime}
              </Text>
            </View>

            {/* Always-visible Submit button */}
            <TouchableOpacity
              style={[styles.submitChip, isSubmitting && {opacity: 0.6}]}
              onPress={handleManualSubmit}
              disabled={isSubmitting}>
              {isSubmitting ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.submitChipText}>Submit</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Subject sub-row */}
        <Text style={styles.quizSubject} numberOfLines={1}>
          {quiz.subject}
        </Text>
      </View>

      {/* ── Restored banner ─────────────────────────────────────────── */}
      {restoredBanner && (
        <View style={styles.restoredBanner}>
          <Icon name="refresh-circle-outline" size={16} color={C.primary} />
          <Text style={styles.restoredText}>Quiz session restored</Text>
        </View>
      )}

      {/* ── Question navigator dots ──────────────────────────────────── */}
      <View style={styles.progressContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.dotsRow}>
          {quiz.questions.map((_, idx) => (
            <TouchableOpacity
              key={idx}
              style={[
                styles.dot,
                {backgroundColor: getDotColor(idx)},
                idx === currentIndex && styles.dotActive,
              ]}
              onPress={() => setCurrentQuestion(idx)}>
              <Text
                style={[
                  styles.dotText,
                  idx === currentIndex && styles.dotTextActive,
                ]}>
                {idx + 1}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
        <View style={styles.legend}>
          <LegendItem color={C.success} label="Answered" />
          <LegendItem color={C.primary} label="Current" />
          <LegendItem color="#D1D5DB" label="Not Answered" />
        </View>
      </View>

      {/* ── Question & Options ───────────────────────────────────────── */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}>
        <View style={styles.questionCard}>
          {currentQuestion.textHi != null && (
            <View style={styles.langToggleRow}>
              <View style={styles.langToggle}>
                <TouchableOpacity
                  style={[styles.langBtn, selectedLanguage === 'en' && styles.langBtnActive]}
                  onPress={() => setSelectedLanguage('en')}>
                  <Text style={[styles.langBtnText, selectedLanguage === 'en' && styles.langBtnTextActive]}>
                    EN
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.langBtn, selectedLanguage === 'hi' && styles.langBtnActive]}
                  onPress={() => setSelectedLanguage('hi')}>
                  <Text style={[styles.langBtnText, selectedLanguage === 'hi' && styles.langBtnTextActive]}>
                    हिं
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
          <Text style={styles.questionText}>
            <Text style={styles.questionNumber}>Q{currentIndex + 1}.{'  '}</Text>
            {selectedLanguage === 'hi' && currentQuestion.textHi
              ? currentQuestion.textHi
              : currentQuestion.text}
          </Text>
        </View>

        <View style={styles.optionsContainer}>
          {currentQuestion.options.map(option => {
            const isSelected = currentAnswer?.selectedOptionId === option.id;
            const optionText =
              selectedLanguage === 'hi' && option.textHi
                ? option.textHi
                : option.text;
            return (
              <TouchableOpacity
                key={option.id}
                style={[
                  styles.optionCard,
                  isSelected && styles.optionCardSelected,
                ]}
                onPress={() => handleSelectOption(option.id)}
                activeOpacity={0.7}>
                <View
                  style={[
                    styles.optionRadio,
                    isSelected && styles.optionRadioSelected,
                  ]}>
                  {isSelected && <View style={styles.optionRadioDot} />}
                </View>
                <Text
                  style={[
                    styles.optionLabel,
                    isSelected && styles.optionLabelSelected,
                  ]}>
                  {option.id.toUpperCase()}. {optionText}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      {/* ── Bottom action bar ────────────────────────────────────────── */}
      <View style={styles.actionBar}>
        <TouchableOpacity
          style={[
            styles.btn,
            styles.btnSecondary,
            currentIndex === 0 && styles.btnDisabled,
          ]}
          onPress={handlePrevious}
          disabled={currentIndex === 0}>
          <Icon
            name="arrow-back-outline"
            size={18}
            color={currentIndex === 0 ? C.textTertiary : C.textSecondary}
          />
          <Text
            style={[
              styles.btnText,
              currentIndex === 0 && styles.btnTextDisabled,
            ]}>
            Prev
          </Text>
        </TouchableOpacity>

        {isCurrentAnswered && (
          <TouchableOpacity style={[styles.btn, styles.btnClear]} onPress={handleClearAttempt}>
            <Icon name="refresh-outline" size={18} color={C.error} />
            <Text style={styles.btnTextClear}>Clear Attempt</Text>
          </TouchableOpacity>
        )}

        {isLastQuestion ? (
          <TouchableOpacity
            style={[styles.btn, styles.btnSubmit]}
            onPress={handleManualSubmit}>
            <Text style={styles.btnTextSubmit}>Finish</Text>
            <Icon name="checkmark-circle-outline" size={18} color="#fff" />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={[styles.btn, styles.btnPrimary]} onPress={handleNext}>
            <Text style={styles.btnTextPrimary}>Next</Text>
            <Icon name="arrow-forward-outline" size={18} color="#fff" />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const legendStyles = StyleSheet.create({
  item: {flexDirection: 'row', alignItems: 'center', gap: 4},
  dot: {width: 8, height: 8, borderRadius: 4},
  label: {fontSize: 10, color: '#6B7280'},
});

function makeStyles(C: AppColors) {
  return StyleSheet.create({
    container: {flex: 1, backgroundColor: C.background},

    center: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: C.background,
      gap: 12,
    },
    centerText: {fontSize: 16, color: C.textSecondary},
    loadingText: {fontSize: 14, color: C.textTertiary},

    // Header
    header: {
      backgroundColor: C.headerBg,
      paddingHorizontal: 16,
      paddingTop: 48,
      paddingBottom: 10,
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    exitButton: {padding: 4},
    questionCounter: {fontSize: 14, fontWeight: '700', color: '#fff'},
    quizSubject: {
      fontSize: 12,
      color: 'rgba(255,255,255,0.70)',
      marginTop: 6,
      marginLeft: 4,
    },
    headerRight: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'flex-end',
      gap: 8,
    },

    // Timer
    timerChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: C.timerNormalBg,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: C.timerNormalBorder,
    },
    timerChipWarn: {
      backgroundColor: C.timerWarningBg,
      borderColor: C.timerWarningBorder,
    },
    timerChipUrgent: {
      backgroundColor: C.timerDangerBg,
      borderColor: C.timerDangerBg,
    },
    timerText: {fontSize: 13, fontWeight: '700', color: C.timerNormal},
    timerTextWarn: {color: C.timerWarning},
    timerTextUrgent: {color: '#fff'},

    // Submit chip in header
    submitChip: {
      backgroundColor: '#ffffff',
      paddingHorizontal: 14,
      paddingVertical: 6,
      borderRadius: 20,
    },
    submitChipText: {fontSize: 13, fontWeight: '700', color: C.headerBg},

    // Restored banner
    restoredBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: C.primaryBg,
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderBottomWidth: 1,
      borderBottomColor: C.primary + '44',
    },
    restoredText: {fontSize: 13, color: C.primary, fontWeight: '500'},

    // Dot navigator
    progressContainer: {
      backgroundColor: C.cardBg,
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: C.border,
    },
    dotsRow: {
      flexDirection: 'row',
      gap: 6,
      marginBottom: 8,
      paddingRight: 8,
    },
    dot: {
      width: 28,
      height: 28,
      borderRadius: 14,
      justifyContent: 'center',
      alignItems: 'center',
    },
    dotActive: {
      width: 32,
      height: 32,
      borderRadius: 16,
      borderWidth: 2,
      borderColor: C.primaryDark,
    },
    dotText: {fontSize: 11, fontWeight: '600', color: '#fff'},
    dotTextActive: {fontSize: 12, fontWeight: '800'},
    legend: {flexDirection: 'row', gap: 12, flexWrap: 'wrap'},

    // Question & options
    scroll: {flex: 1},
    scrollContent: {padding: 16, paddingBottom: 24},
    questionCard: {
      backgroundColor: C.cardBg,
      borderRadius: 16,
      padding: 20,
      marginBottom: 16,
      elevation: 2,
      shadowColor: '#000',
      shadowOffset: {width: 0, height: 1},
      shadowOpacity: 0.08,
      shadowRadius: 3,
    },
    langToggleRow: {
      alignItems: 'flex-end',
      marginBottom: 10,
    },
    questionNumber: {
      fontSize: 16,
      fontWeight: '800',
      color: C.primary,
    },
    langToggle: {
      flexDirection: 'row',
      backgroundColor: C.divider,
      borderRadius: 16,
      padding: 2,
    },
    langBtn: {
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 13,
    },
    langBtnActive: {backgroundColor: C.primary},
    langBtnText: {fontSize: 11, fontWeight: '700', color: C.textSecondary},
    langBtnTextActive: {color: '#fff'},
    questionText: {
      fontSize: 16,
      color: C.textPrimary,
      lineHeight: 26,
      fontWeight: '500',
    },
    optionsContainer: {gap: 10},
    optionCard: {
      backgroundColor: C.cardBg,
      borderRadius: 12,
      padding: 16,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      borderWidth: 2,
      borderColor: C.border,
      elevation: 1,
      shadowColor: '#000',
      shadowOffset: {width: 0, height: 1},
      shadowOpacity: 0.04,
      shadowRadius: 2,
    },
    optionCardSelected: {borderColor: C.primary, backgroundColor: C.primaryBg},
    optionRadio: {
      width: 20,
      height: 20,
      borderRadius: 10,
      borderWidth: 2,
      borderColor: '#D1D5DB',
      justifyContent: 'center',
      alignItems: 'center',
    },
    optionRadioSelected: {borderColor: C.primary},
    optionRadioDot: {
      width: 10,
      height: 10,
      borderRadius: 5,
      backgroundColor: C.primary,
    },
    optionLabel: {fontSize: 15, color: C.textSecondary, flex: 1, lineHeight: 22},
    optionLabelSelected: {color: C.primaryDark, fontWeight: '600'},

    // Action bar
    actionBar: {
      flexDirection: 'row',
      gap: 10,
      paddingHorizontal: 16,
      paddingVertical: 16,
      backgroundColor: C.cardBg,
      borderTopWidth: 1,
      borderTopColor: C.border,
    },
    btn: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingVertical: 13,
      borderRadius: 12,
    },
    btnSecondary: {
      backgroundColor: C.divider,
      borderWidth: 1,
      borderColor: C.border,
    },
    btnPrimary: {backgroundColor: C.primary},
    btnClear: {
      backgroundColor: C.errorBg,
      borderWidth: 1,
      borderColor: C.error + '44',
    },
    btnSubmit: {backgroundColor: C.success},
    btnDisabled: {backgroundColor: C.background, borderColor: C.divider},
    btnText: {fontSize: 15, fontWeight: '600', color: C.textSecondary},
    btnTextPrimary: {fontSize: 15, fontWeight: '600', color: '#fff'},
    btnTextClear: {fontSize: 14, fontWeight: '600', color: C.error},
    btnTextSubmit: {fontSize: 15, fontWeight: '600', color: '#fff'},
    btnTextDisabled: {color: '#D1D5DB'},
  });
}
