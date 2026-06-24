import React, {useMemo} from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {Course} from '../types';
import {useTheme} from '../theme/useTheme';
import {AppColors} from '../theme/colors';

interface Props {
  courses: Course[];
  onPress: (courseId: number) => void;
}

export default function FeaturedCourses({courses: items, onPress}: Props) {
  const C = useTheme();
  const styles = useMemo(() => makeStyles(C), [C]);

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Featured Courses</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scroll}>
        {items.map(course => (
          <TouchableOpacity
            key={course.id}
            style={styles.card}
            activeOpacity={0.7}
            onPress={() => onPress(course.id)}>
            <Image source={{uri: course.image}} style={styles.image} />
            <View style={styles.overlay}>
              <Text style={styles.typeBadge}>{course.type}</Text>
            </View>
            <View style={styles.info}>
              <Text style={styles.exam}>{course.exam}</Text>
              <Text style={styles.title} numberOfLines={1}>
                {course.title}
              </Text>
              <Text style={styles.instructor}>{course.instructor}</Text>
              <Text style={styles.price}>₹{course.price.toLocaleString('en-IN')}</Text>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

function makeStyles(C: AppColors) {
  return StyleSheet.create({
    container: {
      paddingTop: 12,
    },
    heading: {
      fontSize: 18,
      fontWeight: '700',
      color: C.textPrimary,
      paddingHorizontal: 16,
      marginBottom: 12,
    },
    scroll: {
      paddingHorizontal: 16,
      gap: 14,
      paddingBottom: 4,
    },
    card: {
      width: 220,
      backgroundColor: C.cardBg,
      borderRadius: 14,
      overflow: 'hidden',
      elevation: 3,
      shadowColor: '#000',
      shadowOffset: {width: 0, height: 2},
      shadowOpacity: 0.1,
      shadowRadius: 4,
    },
    image: {
      width: '100%',
      height: 120,
      backgroundColor: C.border,
    },
    overlay: {
      position: 'absolute',
      top: 8,
      left: 8,
    },
    typeBadge: {
      fontSize: 11,
      fontWeight: '600',
      color: '#fff',
      backgroundColor: 'rgba(7,94,84,0.9)',
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 6,
      overflow: 'hidden',
    },
    info: {
      padding: 10,
    },
    exam: {
      fontSize: 11,
      fontWeight: '600',
      color: C.primary,
      marginBottom: 2,
    },
    title: {
      fontSize: 14,
      fontWeight: '600',
      color: C.textPrimary,
      marginBottom: 2,
    },
    instructor: {
      fontSize: 12,
      color: C.textSecondary,
      marginBottom: 4,
    },
    price: {
      fontSize: 15,
      fontWeight: '700',
      color: C.primary,
    },
  });
}
