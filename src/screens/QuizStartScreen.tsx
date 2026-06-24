import React, {useEffect, useMemo, useState} from 'react';
import {
  ActivityIndicator,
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
import {QuizStackParamList} from '../types';
import {useTheme} from '../theme/useTheme';
import {AppColors} from '../theme/colors';

type Props = NativeStackScreenProps<QuizStackParamList, 'QuizStart'>;
type Language = 'en' | 'hi';

const INSTRUCTIONS_EN = [
  'Each question has only one correct answer.',
  'You can navigate between questions freely.',
  'Your progress is auto-saved if you exit.',
  'Timer starts as soon as you press Start.',
  'Unanswered questions will be counted as skipped.',
];

const INSTRUCTIONS_HI = [
  'प्रत्येक प्रश्न में केवल एक सही उत्तर है।',
  'आप प्रश्नों के बीच स्वतंत्र रूप से नेविगेट कर सकते हैं।',
  'बाहर जाने पर आपकी प्रगति ऑटो-सेव हो जाती है।',
  'Start दबाते ही टाइमर शुरू हो जाता है।',
  'अनुत्तरित प्रश्नों को छोड़ा हुआ माना जाएगा।',
];

export default function QuizStartScreen({route, navigation}: Props) {
  const {quizId, courseId} = route.params;
  const C = useTheme();
  const styles = useMemo(() => makeStyles(C), [C]);
  const [language, setLanguage] = useState<Language>('en');
  const [loadingQuiz, setLoadingQuiz] = useState(false);

  const quizzes = useQuizStore(s => s.quizzes);
  const courseQuizzes = useQuizStore(s => s.courseQuizzes);
  const fetchQuizById = useQuizStore(s => s.fetchQuizById);

  // Check both the global quiz list and the per-course quiz list.
  // CourseContentScreen stores quizzes in courseQuizzes, not quizzes.
  const quiz =
    quizzes.find(q => q.id === quizId) ??
    courseQuizzes.find(q => q.id === quizId);

  const activeSession = useQuizSessionStore(s => s.session);

  // If the quiz isn't in either store yet, fetch it by ID.
  useEffect(() => {
    if (!quiz) {
      setLoadingQuiz(true);
      fetchQuizById(quizId).finally(() => setLoadingQuiz(false));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quizId]);

  const isResumable = (() => {
    if (!activeSession || activeSession.quizId !== quizId || activeSession.isSubmitted) {
      return false;
    }
    const endMs =
      new Date(activeSession.serverStartTime).getTime() +
      activeSession.durationMinutes * 60 * 1000;
    return endMs > Date.now();
  })();

  if (loadingQuiz) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={C.primary} />
      </View>
    );
  }

  if (!quiz) {
    return (
      <View style={styles.center}>
        <Icon name="alert-circle-outline" size={48} color={C.textSecondary} />
        <Text style={styles.centerText}>Quiz not found.</Text>
      </View>
    );
  }

  const title = language === 'hi' && quiz.titleHi ? quiz.titleHi : quiz.title;
  const subject = language === 'hi' && quiz.subjectHi ? quiz.subjectHi : quiz.subject;
  const instructions = language === 'hi' ? INSTRUCTIONS_HI : INSTRUCTIONS_EN;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Language Selector */}
      <View style={styles.langRow}>
        <Text style={styles.langLabel}>Language / भाषा</Text>
        <View style={styles.langToggle}>
          <TouchableOpacity
            style={[styles.langBtn, language === 'en' && styles.langBtnActive]}
            onPress={() => setLanguage('en')}>
            <Text style={[styles.langBtnText, language === 'en' && styles.langBtnTextActive]}>
              English
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.langBtn, language === 'hi' && styles.langBtnActive]}
            onPress={() => setLanguage('hi')}>
            <Text style={[styles.langBtnText, language === 'hi' && styles.langBtnTextActive]}>
              हिंदी
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Quiz Info Card */}
      <View style={styles.card}>
        <View style={styles.iconBox}>
          <Icon name="document-text-outline" size={36} color={C.primary} />
        </View>
        <Text style={styles.quizTitle}>{title}</Text>
        <Text style={styles.quizSubject}>{subject}</Text>

        <View style={styles.divider} />

        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Icon name="help-circle-outline" size={24} color={C.primary} />
            <Text style={styles.statValue}>{quiz.totalQuestions}</Text>
            <Text style={styles.statLabel}>
              {language === 'hi' ? 'प्रश्न' : 'Questions'}
            </Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Icon name="time-outline" size={24} color={C.primary} />
            <Text style={styles.statValue}>{quiz.durationMinutes}</Text>
            <Text style={styles.statLabel}>
              {language === 'hi' ? 'मिनट' : 'Minutes'}
            </Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Icon name="trophy-outline" size={24} color={C.primary} />
            <Text style={styles.statValue}>{quiz.totalQuestions}</Text>
            <Text style={styles.statLabel}>
              {language === 'hi' ? 'अंक' : 'Marks'}
            </Text>
          </View>
        </View>
      </View>

      {/* Resume banner */}
      {isResumable && (
        <View style={styles.resumeBanner}>
          <Icon name="refresh-circle-outline" size={18} color={C.warningDark} />
          <Text style={styles.resumeText}>
            {language === 'hi'
              ? 'आपका पिछला सत्र जारी है। रिज्यूम करें।'
              : 'You have an active session. Resuming your progress.'}
          </Text>
        </View>
      )}

      {/* Instructions */}
      <View style={styles.instructCard}>
        <Text style={styles.instructTitle}>
          {language === 'hi' ? 'निर्देश' : 'Instructions'}
        </Text>
        {instructions.map((line, i) => (
          <View key={i} style={styles.instructItem}>
            <View style={styles.bullet} />
            <Text style={styles.instructText}>{line}</Text>
          </View>
        ))}
      </View>

      {/* Start / Resume Button */}
      <TouchableOpacity
        style={[styles.startBtn, isResumable && styles.startBtnResume]}
        onPress={() =>
          navigation.replace('QuizScreen', {quizId, courseId, language})
        }
        activeOpacity={0.85}>
        <Icon
          name={isResumable ? 'play-circle-outline' : 'rocket-outline'}
          size={22}
          color="#fff"
        />
        <Text style={styles.startBtnText}>
          {isResumable
            ? language === 'hi' ? 'जारी रखें' : 'Resume Test'
            : language === 'hi' ? 'परीक्षा शुरू करें' : 'Start Test'}
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

function makeStyles(C: AppColors) {
  return StyleSheet.create({
    container: {flex: 1, backgroundColor: C.background},
    content: {padding: 16, paddingBottom: 40},
    center: {flex: 1, justifyContent: 'center', alignItems: 'center'},
    centerText: {fontSize: 16, color: C.textSecondary},

    langRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 16,
    },
    langLabel: {fontSize: 14, color: C.textSecondary, fontWeight: '500'},
    langToggle: {
      flexDirection: 'row',
      backgroundColor: C.divider,
      borderRadius: 22,
      padding: 3,
    },
    langBtn: {
      paddingHorizontal: 16,
      paddingVertical: 7,
      borderRadius: 18,
    },
    langBtnActive: {backgroundColor: C.primary},
    langBtnText: {fontSize: 13, fontWeight: '600', color: C.textSecondary},
    langBtnTextActive: {color: '#fff'},

    card: {
      backgroundColor: C.cardBg,
      borderRadius: 20,
      padding: 24,
      marginBottom: 14,
      alignItems: 'center',
      elevation: 3,
      shadowColor: '#000',
      shadowOffset: {width: 0, height: 2},
      shadowOpacity: 0.09,
      shadowRadius: 6,
    },
    iconBox: {
      width: 68,
      height: 68,
      borderRadius: 20,
      backgroundColor: C.primaryBg,
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: 14,
    },
    quizTitle: {
      fontSize: 18,
      fontWeight: '700',
      color: C.textPrimary,
      textAlign: 'center',
      marginBottom: 6,
      lineHeight: 26,
    },
    quizSubject: {
      fontSize: 13,
      color: C.primary,
      fontWeight: '600',
      marginBottom: 18,
    },
    divider: {
      width: '100%',
      height: 1,
      backgroundColor: C.border,
      marginBottom: 18,
    },
    statsRow: {
      flexDirection: 'row',
      justifyContent: 'space-around',
      width: '100%',
    },
    statItem: {alignItems: 'center', flex: 1, gap: 5},
    statDivider: {width: 1, backgroundColor: C.border, marginVertical: 4},
    statValue: {fontSize: 22, fontWeight: '800', color: C.textPrimary},
    statLabel: {fontSize: 11, color: C.textSecondary, fontWeight: '500'},

    resumeBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: C.warningBg,
      borderRadius: 12,
      paddingHorizontal: 14,
      paddingVertical: 10,
      marginBottom: 14,
      borderWidth: 1,
      borderColor: C.warningDark + '33',
    },
    resumeText: {
      flex: 1,
      fontSize: 13,
      color: C.warningDark,
      fontWeight: '500',
    },

    instructCard: {
      backgroundColor: C.cardBg,
      borderRadius: 16,
      padding: 16,
      marginBottom: 24,
    },
    instructTitle: {
      fontSize: 15,
      fontWeight: '700',
      color: C.textPrimary,
      marginBottom: 12,
    },
    instructItem: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      marginBottom: 9,
      gap: 10,
    },
    bullet: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: C.primary,
      marginTop: 7,
    },
    instructText: {
      flex: 1,
      fontSize: 13,
      color: C.textSecondary,
      lineHeight: 20,
    },

    startBtn: {
      backgroundColor: C.primary,
      borderRadius: 16,
      paddingVertical: 17,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
      elevation: 4,
      shadowColor: C.primary,
      shadowOffset: {width: 0, height: 4},
      shadowOpacity: 0.35,
      shadowRadius: 10,
    },
    startBtnResume: {
      backgroundColor: C.warningDark,
      shadowColor: C.warningDark,
    },
    startBtnText: {
      fontSize: 16,
      fontWeight: '700',
      color: '#fff',
      letterSpacing: 0.5,
    },
  });
}
