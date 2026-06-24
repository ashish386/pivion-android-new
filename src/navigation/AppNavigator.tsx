import React, {createContext, useCallback, useContext, useEffect, useState} from 'react';
import {ActivityIndicator, Image, StyleSheet, TouchableOpacity, View} from 'react-native';
import {NavigationContainer} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import Icon from 'react-native-vector-icons/Ionicons';

import {useAuthStore} from '../store/authStore';
import {useCourseStore} from '../store/courseStore';
import {registerUnauthorizedHandler} from '../services/api';
import {
  AuthStackParamList,
  MainTabParamList,
  CourseStackParamList,
  MainStackParamList,
  QuizStackParamList,
  AssignmentStackParamList,
} from '../types';

import LoginScreen from '../screens/LoginScreen';
import SignupScreen from '../screens/SignupScreen';
import CourseListScreen from '../screens/CourseListScreen';
import CourseDetailScreen from '../screens/CourseDetailScreen';
import CourseContentScreen from '../screens/CourseContentScreen';
import ProfileScreen from '../screens/ProfileScreen';
import QuizListScreen from '../screens/QuizListScreen';
import QuizStartScreen from '../screens/QuizStartScreen';
import QuizScreen from '../screens/QuizScreen';
import QuizResultScreen from '../screens/QuizResultScreen';
import AssignmentListScreen from '../screens/assignments/AssignmentListScreen';
import AssignmentDetailScreen from '../screens/assignments/AssignmentDetailScreen';
// Re-used in CourseStack so detail is navigable from CourseContentScreen
import CustomDrawer from '../components/CustomDrawer';
import SplashScreen from '../screens/SplashScreen';

const DrawerContext = createContext({
  openDrawer: () => {},
});

export const useDrawer = () => useContext(DrawerContext);

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();
const CourseStack = createNativeStackNavigator<CourseStackParamList>();
const MainStack = createNativeStackNavigator<MainStackParamList>();
const QuizStack = createNativeStackNavigator<QuizStackParamList>();
const AssignmentStack = createNativeStackNavigator<AssignmentStackParamList>();

import {Colors} from '../theme/colors';

// Always use the primary green for headers regardless of scheme,
// matching the WhatsApp-style brand identity.
const HEADER_BG = Colors.light.headerBg;   // #075E54
const HEADER_TINT = Colors.light.headerText;

const headerStyle = {
  headerStyle: {backgroundColor: HEADER_BG},
  headerTintColor: HEADER_TINT,
  headerTitleStyle: {fontWeight: '600' as const},
};

function HeaderLeft() {
  const {openDrawer} = useDrawer();
  return (
    <View style={styles.headerLeft}>
      <TouchableOpacity onPress={openDrawer} style={styles.headerIcon}>
        <Icon name="menu-outline" size={26} color={HEADER_TINT} />
      </TouchableOpacity>
      <Image
        source={require('../assets/logo.png')}
        style={styles.headerLogo}
        resizeMode="contain"
      />
    </View>
  );
}


function CourseStackNavigator() {
  return (
    <CourseStack.Navigator screenOptions={headerStyle}>
      <CourseStack.Screen
        name="CourseList"
        component={CourseListScreen}
        options={{
          headerTitle: '',
          headerLeft: HeaderLeft,
        }}
      />
      <CourseStack.Screen
        name="CourseDetail"
        component={CourseDetailScreen}
        options={{title: 'Course Details'}}
      />
      <CourseStack.Screen
        name="CourseContent"
        component={CourseContentScreen}
        options={{title: 'Course Content'}}
      />
      <CourseStack.Screen
        name="AssignmentDetail"
        component={AssignmentDetailScreen as any}
        options={{title: 'Assignment Details'}}
      />
    </CourseStack.Navigator>
  );
}

function QuizStackNavigator() {
  return (
    <QuizStack.Navigator screenOptions={headerStyle}>
      <QuizStack.Screen
        name="QuizList"
        component={QuizListScreen}
        options={{
          headerTitle: '',
          headerLeft: HeaderLeft,
        }}
      />
      <QuizStack.Screen
        name="QuizStart"
        component={QuizStartScreen}
        options={{title: 'Test Details'}}
      />
      <QuizStack.Screen
        name="QuizScreen"
        component={QuizScreen}
        options={{
          headerShown: false,
          gestureEnabled: false,
        }}
      />
      <QuizStack.Screen
        name="QuizResult"
        component={QuizResultScreen}
        options={{
          title: 'Quiz Result',
          gestureEnabled: false,
          headerBackVisible: false,
        }}
      />
    </QuizStack.Navigator>
  );
}

function AssignmentStackNavigator() {
  return (
    <AssignmentStack.Navigator screenOptions={headerStyle}>
      <AssignmentStack.Screen
        name="AssignmentList"
        component={AssignmentListScreen}
        options={{
          headerTitle: '',
          headerLeft: HeaderLeft,
        }}
      />
      <AssignmentStack.Screen
        name="AssignmentDetail"
        component={AssignmentDetailScreen}
        options={{title: 'Assignment Details'}}
      />
    </AssignmentStack.Navigator>
  );
}

const courseTabOptions = {
  tabBarIcon: ({color, size}: {color: string; size: number}) => (
    <Icon name="book-outline" size={size} color={color} />
  ),
};

const quizTabOptions = {
  tabBarIcon: ({color, size}: {color: string; size: number}) => (
    <Icon name="clipboard-outline" size={size} color={color} />
  ),
};

const assignmentTabOptions = {
  tabBarIcon: ({color, size}: {color: string; size: number}) => (
    <Icon name="pencil-outline" size={size} color={color} />
  ),
};

const profileTabOptions = {
  headerShown: true as const,
  ...headerStyle,
  headerLeft: HeaderLeft,
  tabBarIcon: ({color, size}: {color: string; size: number}) => (
    <Icon name="person-outline" size={size} color={color} />
  ),
};

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        tabBarActiveTintColor: Colors.light.tabActive,
        tabBarInactiveTintColor: Colors.light.tabInactive,
        headerShown: false,
      }}>
      <Tab.Screen
        name="Courses"
        component={CourseStackNavigator}
        options={courseTabOptions}
      />
      <Tab.Screen
        name="Quizzes"
        component={QuizStackNavigator}
        options={quizTabOptions}
      />
      <Tab.Screen
        name="Assignments"
        component={AssignmentStackNavigator}
        options={{...assignmentTabOptions, tabBarLabel: 'Test Series'}}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={profileTabOptions}
      />
    </Tab.Navigator>
  );
}

function MainStackNavigator() {
  return (
    <MainStack.Navigator screenOptions={headerStyle}>
      <MainStack.Screen
        name="MainTabs"
        component={MainTabs}
        options={{headerShown: false}}
      />
    </MainStack.Navigator>
  );
}

function AuthStackNavigator() {
  return (
    <AuthStack.Navigator screenOptions={{headerShown: false}}>
      <AuthStack.Screen name="Login" component={LoginScreen} />
      <AuthStack.Screen name="Signup" component={SignupScreen} />
    </AuthStack.Navigator>
  );
}

const TAB_SCREENS = new Set(['Courses', 'Quizzes', 'Assignments', 'Profile']);

function MainWithDrawer() {
  const [drawerVisible, setDrawerVisible] = useState(false);
  const navigationRef = React.useRef<any>(null);

  useEffect(() => {
    registerUnauthorizedHandler(() => useAuthStore.getState().logout());
    useAuthStore.getState().validateToken();
    useCourseStore.getState().fetchPurchasedCourseIds();
  }, []);

  const openDrawer = useCallback(() => setDrawerVisible(true), []);
  const closeDrawer = useCallback(() => setDrawerVisible(false), []);

  const handleNavigate = useCallback((screen: string) => {
    if (screen === 'Home') {
      navigationRef.current?.navigate('MainTabs');
    } else if (TAB_SCREENS.has(screen)) {
      navigationRef.current?.navigate('MainTabs', {screen});
    } else {
      navigationRef.current?.navigate(screen);
    }
  }, []);

  return (
    <DrawerContext.Provider value={{openDrawer}}>
      <NavigationContainer ref={navigationRef}>
        <View style={styles.fill}>
          <MainStackNavigator />
          <CustomDrawer
            visible={drawerVisible}
            onClose={closeDrawer}
            onNavigate={handleNavigate}
          />
        </View>
      </NavigationContainer>
    </DrawerContext.Provider>
  );
}

export default function AppNavigator() {
  const {user, isHydrated} = useAuthStore();
  const [splashDone, setSplashDone] = useState(false);

  if (!splashDone) {
    return <SplashScreen onDone={() => setSplashDone(true)} />;
  }

  if (!isHydrated) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={Colors.light.primary} />
      </View>
    );
  }

  if (!user) {
    return (
      <NavigationContainer>
        <AuthStackNavigator />
      </NavigationContainer>
    );
  }

  return <MainWithDrawer />;
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  headerIcon: {
    paddingHorizontal: 8,
  },
  headerLeft: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 4,
  },
  headerLogo: {
    width: 34,
    height: 34,
    borderRadius: 17,
    marginLeft: 4,
  },
  badge: {
    position: 'absolute' as const,
    top: 0,
    right: 0,
    backgroundColor: '#FF3B30',
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
    paddingHorizontal: 3,
  },
  badgeText: {
    color: '#fff',
    fontSize: 9,
    fontWeight: '700' as const,
  },
});
