import React, {useEffect, useMemo, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {openRazorpay} from '../services/razorpay';
import Icon from 'react-native-vector-icons/Ionicons';
import {useAuthStore} from '../store/authStore';
import {useCourseStore} from '../store/courseStore';
import {apiRequest} from '../services/api';
import {CourseStackParamList} from '../types';
import {useTheme} from '../theme/useTheme';
import {AppColors} from '../theme/colors';

type Props = NativeStackScreenProps<CourseStackParamList, 'CourseDetail'>;

export default function CourseDetailScreen({route, navigation}: Props) {
  const {courseId} = route.params;
  const C = useTheme();
  const styles = useMemo(() => makeStyles(C), [C]);

  const courses = useCourseStore(s => s.courses);
  const fetchCourseById = useCourseStore(s => s.fetchCourseById);
  const course = courses.find(c => c.id === courseId);
  const user = useAuthStore(s => s.user);
  const token = useAuthStore(s => s.token);
  const {purchasedCourseIds, purchaseCourse, fetchPurchasedCourseIds} =
    useCourseStore();

  const [fetching, setFetching] = useState(!course);
  const [purchasing, setPurchasing] = useState(false);

  useEffect(() => {
    if (!course) {
      setFetching(true);
      fetchCourseById(courseId).finally(() => setFetching(false));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseId]);

  if (fetching) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={C.primary} />
      </View>
    );
  }

  if (!course) {
    return (
      <View style={styles.center}>
        <Text style={styles.notFoundText}>Course not found</Text>
      </View>
    );
  }

  const isPurchased = purchasedCourseIds.includes(course.id);

  const handlePurchase = async () => {
    if (purchasing) {return;}
    setPurchasing(true);
    try {
      // Step 1: Create Razorpay order on the server
      const orderData = await apiRequest<{
        orderId: string;
        amount: number;
        currency: string;
        key: string;
      }>('/payments/create-order', {
        method: 'POST',
        body: {courseId: course.id, amount: course.price},
        token,
      });

      if (!orderData.key || !orderData.orderId) {
        throw new Error('Invalid order response from server. Please contact support.');
      }

      // Step 2: Open Razorpay checkout (amount must be in paise as a string)
      const options = {
        description: course.title,
        currency: orderData.currency || 'INR',
        key: orderData.key,
        amount: String(Math.round(orderData.amount)),
        order_id: orderData.orderId,
        name: 'Pivion',
        prefill: {
          email: user?.email ?? '',
          name: user?.name ?? '',
        },
        theme: {color: '#075E54'},
      };

      const paymentData = await openRazorpay(options);

      // Step 3: Verify payment on the server
      await apiRequest('/payments/verify', {
        method: 'POST',
        body: {
          razorpay_order_id: paymentData.razorpay_order_id,
          razorpay_payment_id: paymentData.razorpay_payment_id,
          razorpay_signature: paymentData.razorpay_signature,
          courseId: course.id,
        },
        token,
      });

      // Step 4: Reflect locally and re-fetch purchased list
      purchaseCourse(course.id);
      await fetchPurchasedCourseIds();
      Alert.alert('Success', 'Course purchased successfully!');
    } catch (error: unknown) {
      // Razorpay dismiss has code 2 — ignore it
      if (
        error &&
        typeof error === 'object' &&
        'code' in error &&
        (error as {code: number}).code === 2
      ) {
        return;
      }
      const msg =
        error instanceof Error ? error.message : 'Payment failed. Try again.';
      Alert.alert('Payment Failed', msg);
    } finally {
      setPurchasing(false);
    }
  };

  const detail = course.totalTests
    ? `${course.totalTests} Mock Tests`
    : course.totalClasses
      ? `${course.totalClasses} Classes`
      : '';

  return (
    <ScrollView style={styles.container}>
      <Image source={{uri: course.image}} style={styles.image} />

      <View style={styles.content}>
        <View style={styles.badgeRow}>
          <View style={styles.typeBadge}>
            <Text style={styles.typeText}>{course.type}</Text>
          </View>
          <View style={styles.examBadge}>
            <Text style={styles.examBadgeText}>{course.examCategory}</Text>
          </View>
        </View>

        <Text style={styles.title}>{course.title}</Text>
        <Text style={styles.examName}>{course.exam}</Text>
        <Text style={styles.instructor}>by {course.instructor}</Text>

        <View style={styles.meta}>
          {detail ? (
            <View style={styles.metaItem}>
              <Icon name="play-circle-outline" size={18} color={C.textSecondary} />
              <Text style={styles.metaText}>{detail}</Text>
            </View>
          ) : null}
          <View style={styles.metaItem}>
            <Icon name="calendar-outline" size={18} color={C.textSecondary} />
            <Text style={styles.metaText}>{course.validityDays} days validity</Text>
          </View>
          <View style={styles.metaItem}>
            <Icon name="pricetag-outline" size={18} color={C.textSecondary} />
            <Text style={styles.metaText}>₹{course.price.toLocaleString('en-IN')}</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>About this course</Text>
        <Text style={styles.description}>{course.description}</Text>

        {Array.isArray(course.subjects) && course.subjects.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Subjects Covered</Text>
            <View style={styles.subjectList}>
              {course.subjects.map(subject => (
                <View key={subject} style={styles.subjectItem}>
                  <Icon name="checkmark-circle" size={18} color={C.primary} />
                  <Text style={styles.subjectText}>{subject}</Text>
                </View>
              ))}
            </View>
          </>
        )}

        {isPurchased ? (
          <>
            <View style={styles.purchasedBadge}>
              <Icon name="checkmark-circle" size={22} color={C.success} />
              <Text style={styles.purchasedText}>Purchased</Text>
            </View>
            <View style={styles.contentSection}>
              <Text style={styles.contentSectionTitle}>Course Content</Text>
              <View style={styles.contentChipsRow}>
                <TouchableOpacity
                  style={styles.contentChip}
                  activeOpacity={0.75}
                  onPress={() =>
                    navigation.navigate('CourseContent', {
                      courseId: course.id,
                      contentType: 'test-series',
                    })
                  }>
                  <Icon name="clipboard-outline" size={20} color={C.primary} />
                  <Text style={styles.contentChipText}>Test Series</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.contentChip, styles.contentChipMains]}
                  activeOpacity={0.75}
                  onPress={() =>
                    navigation.navigate('CourseContent', {
                      courseId: course.id,
                      contentType: 'mains',
                    })
                  }>
                  <Icon name="document-text-outline" size={20} color={C.warningDark} />
                  <Text style={[styles.contentChipText, {color: C.warningDark}]}>
                    Mains
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </>
        ) : (
          <TouchableOpacity
            style={[styles.buyButton, purchasing && styles.buyButtonDisabled]}
            onPress={handlePurchase}
            disabled={purchasing}>
            {purchasing ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buyButtonText}>
                Buy for ₹{course.price.toLocaleString('en-IN')}
              </Text>
            )}
          </TouchableOpacity>
        )}
      </View>
    </ScrollView>
  );
}

function makeStyles(C: AppColors) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: C.background,
    },
    center: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: C.background,
    },
    notFoundText: {fontSize: 16, color: C.textSecondary},
    image: {
      width: '100%',
      height: 220,
      backgroundColor: C.border,
    },
    content: {
      padding: 20,
      backgroundColor: C.cardBg,
    },
    badgeRow: {
      flexDirection: 'row',
      gap: 8,
      marginBottom: 12,
    },
    typeBadge: {
      backgroundColor: C.primaryBg,
      borderRadius: 6,
      paddingHorizontal: 10,
      paddingVertical: 4,
    },
    typeText: {
      fontSize: 12,
      fontWeight: '600',
      color: C.primary,
    },
    examBadge: {
      backgroundColor: C.divider,
      borderRadius: 6,
      paddingHorizontal: 10,
      paddingVertical: 4,
    },
    examBadgeText: {
      fontSize: 12,
      fontWeight: '600',
      color: C.textSecondary,
    },
    title: {
      fontSize: 22,
      fontWeight: '700',
      color: C.textPrimary,
      marginBottom: 4,
    },
    examName: {
      fontSize: 14,
      fontWeight: '600',
      color: C.primary,
      marginBottom: 4,
    },
    instructor: {
      fontSize: 15,
      color: C.textSecondary,
      marginBottom: 16,
    },
    meta: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 16,
      marginBottom: 24,
    },
    metaItem: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    metaText: {
      fontSize: 14,
      color: C.textSecondary,
    },
    sectionTitle: {
      fontSize: 18,
      fontWeight: '600',
      color: C.textPrimary,
      marginBottom: 8,
    },
    description: {
      fontSize: 15,
      color: C.textSecondary,
      lineHeight: 24,
      marginBottom: 20,
    },
    subjectList: {
      gap: 10,
      marginBottom: 28,
    },
    subjectItem: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    subjectText: {
      fontSize: 15,
      color: C.textSecondary,
    },
    buyButton: {
      backgroundColor: C.primary,
      borderRadius: 12,
      paddingVertical: 16,
      alignItems: 'center',
    },
    buyButtonText: {
      color: '#fff',
      fontSize: 17,
      fontWeight: '700',
    },
    buyButtonDisabled: {
      opacity: 0.6,
    },
    purchasedBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      backgroundColor: C.successBg,
      borderRadius: 12,
      paddingVertical: 16,
    },
    purchasedText: {
      fontSize: 17,
      fontWeight: '600',
      color: C.successDark,
    },
    contentSection: {marginTop: 20},
    contentSectionTitle: {
      fontSize: 15,
      fontWeight: '700',
      color: C.textPrimary,
      marginBottom: 12,
    },
    contentChipsRow: {flexDirection: 'row', gap: 12},
    contentChip: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      backgroundColor: C.primaryBg,
      borderRadius: 12,
      paddingVertical: 14,
      borderWidth: 1,
      borderColor: C.primary + '33',
    },
    contentChipMains: {
      backgroundColor: C.warningBg,
      borderColor: C.warningDark + '33',
    },
    contentChipText: {
      fontSize: 14,
      fontWeight: '700',
      color: C.primary,
    },
  });
}
