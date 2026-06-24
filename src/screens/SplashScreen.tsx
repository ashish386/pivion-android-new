import React, {useEffect, useRef} from 'react';
import {Animated, Image, StyleSheet, Text, View} from 'react-native';

interface Props {
  onDone: () => void;
}

export default function SplashScreen({onDone}: Props) {
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.75)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 550,
        useNativeDriver: true,
      }),
      Animated.spring(scale, {
        toValue: 1,
        friction: 7,
        tension: 55,
        useNativeDriver: true,
      }),
    ]).start();

    const timer = setTimeout(() => {
      Animated.timing(opacity, {
        toValue: 0,
        duration: 380,
        useNativeDriver: true,
      }).start(() => onDone());
    }, 2300);

    return () => clearTimeout(timer);
  }, [onDone, opacity, scale]);

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.inner, {opacity, transform: [{scale}]}]}>
        <Image
          source={require('../assets/logo.png')}
          style={styles.logo}
          resizeMode="contain"
        />
        <Text style={styles.tagline}>Learn · Practice · Excel</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1e7a28',
    justifyContent: 'center',
    alignItems: 'center',
  },
  inner: {
    alignItems: 'center',
  },
  logo: {
    width: 190,
    height: 190,
    borderRadius: 95,
  },
  tagline: {
    marginTop: 20,
    fontSize: 14,
    color: 'rgba(255,255,255,0.72)',
    letterSpacing: 2.5,
    fontWeight: '500',
  },
});
