// src/components/advanced/LoadingSpinner.tsx
import React, { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  interpolate,
  withSequence,
} from 'react-native-reanimated';
import LinearGradient from 'react-native-linear-gradient';
import { AdvancedTheme } from '../../styles/advancedTheme';

const AnimatedLinearGradient = Animated.createAnimatedComponent(LinearGradient);

type LoadingVariant = 'spinner' | 'dots' | 'pulse' | 'wave' | 'gradient';
type LoadingSize = 'sm' | 'md' | 'lg' | 'xl';

interface LoadingSpinnerProps {
  variant?: LoadingVariant;
  size?: LoadingSize;
  color?: string;
  gradientColors?: string[];
}

export default function LoadingSpinner({
  variant = 'gradient',
  size = 'md',
  color = AdvancedTheme.colors.primary[500],
  gradientColors = AdvancedTheme.colors.primary.gradient,
}: LoadingSpinnerProps) {
  const rotation = useSharedValue(0);
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);

  const sizeConfig = {
    sm: 24,
    md: 40,
    lg: 60,
    xl: 80,
  };

  const spinnerSize = sizeConfig[size];

  useEffect(() => {
    if (variant === 'spinner' || variant === 'gradient') {
      rotation.value = withRepeat(
        withTiming(360, { duration: 1000 }),
        -1,
        false
      );
    }
    
    if (variant === 'pulse') {
      scale.value = withRepeat(
        withSequence(
          withTiming(1.2, { duration: 500 }),
          withTiming(1, { duration: 500 })
        ),
        -1,
        false
      );
    }
  }, [variant]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { rotate: `${rotation.value}deg` },
      { scale: scale.value },
    ],
    opacity: opacity.value,
  }));

  const renderSpinner = () => (
    <Animated.View
      style={[
        {
          width: spinnerSize,
          height: spinnerSize,
          borderRadius: spinnerSize / 2,
          borderWidth: 3,
          borderColor: 'transparent',
          borderTopColor: color,
          borderRightColor: color,
        },
        animatedStyle,
      ]}
    />
  );

  const renderGradientSpinner = () => (
    <Animated.View style={[{ width: spinnerSize, height: spinnerSize }, animatedStyle]}>
      <LinearGradient
        colors={gradientColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          width: spinnerSize,
          height: spinnerSize,
          borderRadius: spinnerSize / 2,
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <View
          style={{
            width: spinnerSize - 6,
            height: spinnerSize - 6,
            borderRadius: (spinnerSize - 6) / 2,
            backgroundColor: AdvancedTheme.colors.background.primary,
          }}
        />
      </LinearGradient>
    </Animated.View>
  );

  const renderDots = () => {
    const dot1 = useSharedValue(0);
    const dot2 = useSharedValue(0);
    const dot3 = useSharedValue(0);

    useEffect(() => {
      const animateDots = () => {
        dot1.value = withSequence(
          withTiming(1, { duration: 300 }),
          withTiming(0.3, { duration: 300 })
        );
        setTimeout(() => {
          dot2.value = withSequence(
            withTiming(1, { duration: 300 }),
            withTiming(0.3, { duration: 300 })
          );
        }, 150);
        setTimeout(() => {
          dot3.value = withSequence(
            withTiming(1, { duration: 300 }),
            withTiming(0.3, { duration: 300 })
          );
        }, 300);
      };

      animateDots();
      const interval = setInterval(animateDots, 900);
      return () => clearInterval(interval);
    }, []);

    const dot1Style = useAnimatedStyle(() => ({
      opacity: interpolate(dot1.value, [0, 1], [0.3, 1]),
      transform: [{ scale: interpolate(dot1.value, [0, 1], [0.8, 1.2]) }],
    }));

    const dot2Style = useAnimatedStyle(() => ({
      opacity: interpolate(dot2.value, [0, 1], [0.3, 1]),
      transform: [{ scale: interpolate(dot2.value, [0, 1], [0.8, 1.2]) }],
    }));

    const dot3Style = useAnimatedStyle(() => ({
      opacity: interpolate(dot3.value, [0, 1], [0.3, 1]),
      transform: [{ scale: interpolate(dot3.value, [0, 1], [0.8, 1.2]) }],
    }));

    const dotSize = spinnerSize / 4;

    return (
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Animated.View
          style={[
            {
              width: dotSize,
              height: dotSize,
              borderRadius: dotSize / 2,
              backgroundColor: color,
              marginHorizontal: 2,
            },
            dot1Style,
          ]}
        />
        <Animated.View
          style={[
            {
              width: dotSize,
              height: dotSize,
              borderRadius: dotSize / 2,
              backgroundColor: color,
              marginHorizontal: 2,
            },
            dot2Style,
          ]}
        />
        <Animated.View
          style={[
            {
              width: dotSize,
              height: dotSize,
              borderRadius: dotSize / 2,
              backgroundColor: color,
              marginHorizontal: 2,
            },
            dot3Style,
          ]}
        />
      </View>
    );
  };

  const renderPulse = () => (
    <Animated.View
      style={[
        {
          width: spinnerSize,
          height: spinnerSize,
          borderRadius: spinnerSize / 2,
          backgroundColor: color,
        },
        animatedStyle,
      ]}
    />
  );

  const renderWave = () => {
    const wave1 = useSharedValue(0);
    const wave2 = useSharedValue(0);
    const wave3 = useSharedValue(0);

    useEffect(() => {
      wave1.value = withRepeat(
        withTiming(1, { duration: 600 }),
        -1,
        true
      );
      setTimeout(() => {
        wave2.value = withRepeat(
          withTiming(1, { duration: 600 }),
          -1,
          true
        );
      }, 200);
      setTimeout(() => {
        wave3.value = withRepeat(
          withTiming(1, { duration: 600 }),
          -1,
          true
        );
      }, 400);
    }, []);

    const barHeight = spinnerSize;
    const barWidth = spinnerSize / 6;

    const wave1Style = useAnimatedStyle(() => ({
      height: interpolate(wave1.value, [0, 1], [barHeight * 0.3, barHeight]),
    }));

    const wave2Style = useAnimatedStyle(() => ({
      height: interpolate(wave2.value, [0, 1], [barHeight * 0.3, barHeight]),
    }));

    const wave3Style = useAnimatedStyle(() => ({
      height: interpolate(wave3.value, [0, 1], [barHeight * 0.3, barHeight]),
    }));

    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', height: barHeight }}>
        <Animated.View
          style={[
            {
              width: barWidth,
              backgroundColor: color,
              borderRadius: barWidth / 2,
              marginHorizontal: 1,
            },
            wave1Style,
          ]}
        />
        <Animated.View
          style={[
            {
              width: barWidth,
              backgroundColor: color,
              borderRadius: barWidth / 2,
              marginHorizontal: 1,
            },
            wave2Style,
          ]}
        />
        <Animated.View
          style={[
            {
              width: barWidth,
              backgroundColor: color,
              borderRadius: barWidth / 2,
              marginHorizontal: 1,
            },
            wave3Style,
          ]}
        />
      </View>
    );
  };

  const renderLoading = () => {
    switch (variant) {
      case 'spinner':
        return renderSpinner();
      case 'dots':
        return renderDots();
      case 'pulse':
        return renderPulse();
      case 'wave':
        return renderWave();
      case 'gradient':
        return renderGradientSpinner();
      default:
        return renderSpinner();
    }
  };

  return (
    <View style={{
      alignItems: 'center',
      justifyContent: 'center',
      padding: AdvancedTheme.spacing.md,
    }}>
      {renderLoading()}
    </View>
  );
}