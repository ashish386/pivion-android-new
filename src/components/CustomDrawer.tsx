import React, {useCallback, useEffect, useMemo, useRef} from 'react';
import {
  Animated,
  Dimensions,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {useAuthStore} from '../store/authStore';
import {useTheme} from '../theme/useTheme';
import {AppColors} from '../theme/colors';

const DRAWER_WIDTH = Dimensions.get('window').width * 0.75;

interface Props {
  visible: boolean;
  onClose: () => void;
  onNavigate: (screen: string) => void;
}

export default function CustomDrawer({visible, onClose, onNavigate}: Props) {
  const C = useTheme();
  const styles = useMemo(() => makeStyles(C), [C]);

  const translateX = useRef(new Animated.Value(-DRAWER_WIDTH)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const user = useAuthStore(s => s.user);
  const logout = useAuthStore(s => s.logout);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(translateX, {
        toValue: visible ? 0 : -DRAWER_WIDTH,
        duration: 250,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: visible ? 0.5 : 0,
        duration: 250,
        useNativeDriver: true,
      }),
    ]).start();
  }, [visible, translateX, opacity]);

  const handleNav = useCallback(
    (screen: string) => {
      onClose();
      onNavigate(screen);
    },
    [onClose, onNavigate],
  );

  const handleLogout = useCallback(() => {
    onClose();
    logout();
  }, [onClose, logout]);

  if (!visible) {
    return null;
  }

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose}>
        <Animated.View style={[styles.overlay, {opacity}]} />
      </Pressable>
      <Animated.View style={[styles.drawer, {transform: [{translateX}]}]}>
        <View style={styles.header}>
          <View style={styles.avatar}>
            <Icon name="person" size={32} color={C.primary} />
          </View>
          <Text style={styles.name}>{user?.name}</Text>
          <Text style={styles.email}>{user?.email}</Text>
        </View>

        <View style={styles.menu}>
          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => handleNav('Home')}>
            <Icon name="home-outline" size={22} color={C.textSecondary} />
            <Text style={styles.menuText}>Home</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => handleNav('Courses')}>
            <Icon name="book-outline" size={22} color={C.textSecondary} />
            <Text style={styles.menuText}>Courses</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => handleNav('Quizzes')}>
            <Icon name="clipboard-outline" size={22} color={C.textSecondary} />
            <Text style={styles.menuText}>Quizzes</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => handleNav('Assignments')}>
            <Icon name="pencil-outline" size={22} color={C.textSecondary} />
            <Text style={styles.menuText}>Test Series</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => handleNav('Profile')}>
            <Icon name="person-outline" size={22} color={C.textSecondary} />
            <Text style={styles.menuText}>Profile</Text>
          </TouchableOpacity>

        </View>

        <View style={styles.footer}>
          <TouchableOpacity style={styles.logoutItem} onPress={handleLogout}>
            <Icon name="log-out-outline" size={22} color={C.errorText} />
            <Text style={styles.logoutText}>Logout</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    </View>
  );
}

function makeStyles(C: AppColors) {
  return StyleSheet.create({
    overlay: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: '#000',
    },
    drawer: {
      position: 'absolute',
      top: 0,
      bottom: 0,
      left: 0,
      width: DRAWER_WIDTH,
      backgroundColor: C.cardBg,
      elevation: 16,
      shadowColor: '#000',
      shadowOffset: {width: 2, height: 0},
      shadowOpacity: 0.25,
      shadowRadius: 8,
    },
    header: {
      paddingHorizontal: 20,
      paddingTop: 48,
      paddingBottom: 24,
      borderBottomWidth: 1,
      borderBottomColor: C.border,
    },
    avatar: {
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: C.primaryBg,
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: 12,
    },
    name: {
      fontSize: 18,
      fontWeight: '700',
      color: C.textPrimary,
    },
    email: {
      fontSize: 13,
      color: C.textSecondary,
      marginTop: 2,
    },
    menu: {
      flex: 1,
      paddingTop: 12,
      paddingHorizontal: 12,
    },
    menuItem: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      paddingVertical: 14,
      paddingHorizontal: 12,
      borderRadius: 10,
    },
    menuText: {
      fontSize: 16,
      fontWeight: '500',
      color: C.textSecondary,
    },
    footer: {
      paddingHorizontal: 12,
      paddingBottom: 32,
      borderTopWidth: 1,
      borderTopColor: C.border,
      paddingTop: 12,
    },
    logoutItem: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      paddingVertical: 14,
      paddingHorizontal: 12,
    },
    logoutText: {
      fontSize: 16,
      fontWeight: '500',
      color: C.errorText,
    },
  });
}
