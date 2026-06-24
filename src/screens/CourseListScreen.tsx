import React, {useEffect, useMemo, useState} from 'react';
import {
  ActivityIndicator,
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {useCourseStore} from '../store/courseStore';
import {CourseStackParamList} from '../types';
import SearchBar from '../components/SearchBar';
import CourseCard from '../components/CourseCard';
import FeaturedCourses from '../components/FeaturedCourses';
import {useTheme} from '../theme/useTheme';
import {AppColors} from '../theme/colors';

type Props = NativeStackScreenProps<CourseStackParamList, 'CourseList'>;

export default function CourseListScreen({navigation}: Props) {
  const C = useTheme();
  const styles = useMemo(() => makeStyles(C), [C]);

  const courses = useCourseStore(s => s.courses);
  const coursesHasMore = useCourseStore(s => s.coursesHasMore);
  const coursesLoadingMore = useCourseStore(s => s.coursesLoadingMore);
  const loading = useCourseStore(s => s.loading);
  const error = useCourseStore(s => s.error);
  const fetchCourses = useCourseStore(s => s.fetchCourses);
  const loadMoreCourses = useCourseStore(s => s.loadMoreCourses);

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  useEffect(() => {
    fetchCourses();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const navigateToDetail = (courseId: number) => {
    navigation.navigate('CourseDetail', {courseId});
  };

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(courses.map(c => c.examCategory)))],
    [courses],
  );

  const featuredCourses = useMemo(() => courses.slice(0, 4), [courses]);

  const filtered = useMemo(() => {
    return courses.filter(course => {
      const matchesSearch =
        !search ||
        course.title.toLowerCase().includes(search.toLowerCase()) ||
        course.exam.toLowerCase().includes(search.toLowerCase()) ||
        course.instructor.toLowerCase().includes(search.toLowerCase()) ||
        course.type.toLowerCase().includes(search.toLowerCase());
      const matchesCategory =
        selectedCategory === 'All' || course.examCategory === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [courses, search, selectedCategory]);

  if (loading && courses.length === 0) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={C.primary} />
      </View>
    );
  }

  if (error && courses.length === 0) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={fetchCourses}>
          <Text style={styles.retryText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const listHeader = (
    <>
      <FeaturedCourses courses={featuredCourses} onPress={navigateToDetail} />
      <SearchBar value={search} onChangeText={setSearch} />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}>
        {categories.map(cat => (
          <TouchableOpacity
            key={cat}
            style={[
              styles.chip,
              selectedCategory === cat && styles.chipActive,
            ]}
            onPress={() => setSelectedCategory(cat)}>
            <Text
              style={[
                styles.chipText,
                selectedCategory === cat && styles.chipTextActive,
              ]}>
              {cat}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={filtered}
        keyExtractor={item => String(item.id)}
        renderItem={({item}) => (
          <CourseCard course={item} onPress={() => navigateToDetail(item.id)} />
        )}
        ListHeaderComponent={listHeader}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <Text style={styles.empty}>No courses found</Text>
        }
        onEndReached={coursesHasMore ? loadMoreCourses : undefined}
        onEndReachedThreshold={0.3}
        ListFooterComponent={
          coursesLoadingMore ? (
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
    container: {
      flex: 1,
      backgroundColor: C.background,
    },
    center: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: C.background,
      gap: 16,
    },
    errorText: {fontSize: 15, color: C.error, textAlign: 'center', paddingHorizontal: 24},
    retryButton: {
      paddingHorizontal: 24,
      paddingVertical: 10,
      backgroundColor: C.primary,
      borderRadius: 8,
    },
    retryText: {color: '#fff', fontWeight: '600'},
    chips: {
      paddingHorizontal: 16,
      paddingBottom: 12,
      gap: 8,
    },
    chip: {
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: 20,
      backgroundColor: C.border,
    },
    chipActive: {
      backgroundColor: C.primary,
    },
    chipText: {
      fontSize: 14,
      fontWeight: '500',
      color: C.textSecondary,
    },
    chipTextActive: {
      color: '#fff',
    },
    list: {
      paddingBottom: 16,
    },
    empty: {
      textAlign: 'center',
      color: C.textTertiary,
      fontSize: 16,
      marginTop: 40,
    },
    footerLoader: {marginVertical: 16},
  });
}
