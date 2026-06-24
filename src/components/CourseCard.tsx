import React, {useMemo} from 'react';
import {Image, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {Course} from '../types';
import {useTheme} from '../theme/useTheme';
import {AppColors} from '../theme/colors';

interface Props {
  course: Course;
  onPress: () => void;
}

export default function CourseCard({course, onPress}: Props) {
  const C = useTheme();
  const styles = useMemo(() => makeStyles(C), [C]);

  const detail = course.totalTests
    ? `${course.totalTests} Tests`
    : course.totalClasses
      ? `${course.totalClasses} Classes`
      : '';

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.7}>
      <Image source={{uri: course.image}} style={styles.image} />
      <View style={styles.badges}>
        <View style={styles.typeBadge}>
          <Text style={styles.typeText}>{course.type}</Text>
        </View>
        <View style={styles.examBadge}>
          <Text style={styles.examText}>{course.examCategory}</Text>
        </View>
      </View>
      <View style={styles.content}>
        <Text style={styles.title} numberOfLines={2}>
          {course.title}
        </Text>
        <Text style={styles.instructor}>{course.instructor}</Text>
        <View style={styles.meta}>
          {detail ? (
            <View style={styles.metaItem}>
              <Icon name="play-circle-outline" size={14} color="#6B7280" />
              <Text style={styles.metaText}>{detail}</Text>
            </View>
          ) : null}
          <View style={styles.metaItem}>
            <Icon name="calendar-outline" size={14} color="#6B7280" />
            <Text style={styles.metaText}>{course.validityDays} days</Text>
          </View>
        </View>
        <View style={styles.footer}>
          <Text style={styles.price}>₹{course.price.toLocaleString('en-IN')}</Text>
          <Text style={styles.exam}>{course.exam}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

function makeStyles(C: AppColors) {
  return StyleSheet.create({
    card: {
      backgroundColor: C.cardBg,
      borderRadius: 16,
      marginHorizontal: 16,
      marginBottom: 16,
      elevation: 3,
      shadowColor: '#000',
      shadowOffset: {width: 0, height: 2},
      shadowOpacity: 0.1,
      shadowRadius: 4,
      overflow: 'hidden',
    },
    image: {
      width: '100%',
      height: 150,
      backgroundColor: C.border,
    },
    badges: {
      position: 'absolute',
      top: 10,
      left: 10,
      flexDirection: 'row',
      gap: 6,
    },
    typeBadge: {
      backgroundColor: 'rgba(7,94,84,0.9)',
      borderRadius: 6,
      paddingHorizontal: 8,
      paddingVertical: 3,
    },
    typeText: {
      fontSize: 11,
      fontWeight: '600',
      color: '#fff',
    },
    examBadge: {
      backgroundColor: 'rgba(0,0,0,0.6)',
      borderRadius: 6,
      paddingHorizontal: 8,
      paddingVertical: 3,
    },
    examText: {
      fontSize: 11,
      fontWeight: '600',
      color: '#fff',
    },
    content: {
      padding: 14,
    },
    title: {
      fontSize: 16,
      fontWeight: '700',
      color: C.textPrimary,
      marginBottom: 4,
    },
    instructor: {
      fontSize: 13,
      color: C.textSecondary,
      marginBottom: 8,
    },
    meta: {
      flexDirection: 'row',
      gap: 16,
      marginBottom: 10,
    },
    metaItem: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    metaText: {
      fontSize: 12,
      color: C.textSecondary,
    },
    footer: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    price: {
      fontSize: 18,
      fontWeight: '700',
      color: C.primary,
    },
    exam: {
      fontSize: 12,
      fontWeight: '500',
      color: C.textTertiary,
    },
  });
}
