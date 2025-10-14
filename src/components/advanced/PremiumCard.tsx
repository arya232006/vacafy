// src/components/advanced/PremiumCard.tsx
import React from 'react';
import { View, ViewStyle } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { AdvancedTheme } from '../../styles/advancedTheme';

const AnimatedView = Animated.createAnimatedComponent(View);
const AnimatedLinearGradient = Animated.createAnimatedComponent(LinearGradient);

type CardVariant = 'default' | 'gradient' | 'glass' | 'premium' | 'ai' | 'hero' | 'floating';
type CardSize = 'sm' | 'md' | 'lg' | 'xl';

interface PremiumCardProps {
  children: React.ReactNode;
  variant?: CardVariant;
  size?: CardSize;
  onPress?: () => void;
  style?: ViewStyle;
  animateOnPress?: boolean;
  gradientColors?: string[];
}

export default function PremiumCard({
  children,
  variant = 'default',
  size = 'md',
  onPress,
  style,
  animateOnPress = true,
  gradientColors,
}: PremiumCardProps) {
  const scale = useSharedValue(1);
  const elevation = useSharedValue(variant === 'floating' ? 8 : 4);

  const sizeConfig = {
    sm: { padding: 12, borderRadius: 12 },
    md: { padding: 16, borderRadius: 16 },
    lg: { padding: 20, borderRadius: 20 },
    xl: { padding: 24, borderRadius: 24 },
  };

  const config = sizeConfig[size];

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    elevation: elevation.value,
  }));

  const handlePressIn = () => {
    if (animateOnPress && onPress) {
      scale.value = withSpring(0.98);
      elevation.value = withSpring(12);
    }
  };

  const handlePressOut = () => {
    if (animateOnPress && onPress) {
      scale.value = withSpring(1);
      elevation.value = withSpring(variant === 'floating' ? 8 : 4);
    }
  };

  const getCardStyle = (): ViewStyle => {
    const baseStyle: ViewStyle = {
      borderRadius: config.borderRadius,
      padding: config.padding,
      overflow: 'hidden',
    };

    switch (variant) {
      case 'glass':
        return {
          ...baseStyle,
          backgroundColor: 'rgba(255, 255, 255, 0.1)',
          borderWidth: 1,
          borderColor: 'rgba(255, 255, 255, 0.2)',
          ...AdvancedTheme.shadows.medium,
        };

      case 'premium':
        return {
          ...baseStyle,
          backgroundColor: AdvancedTheme.colors.neutral[0],
          borderWidth: 1,
          borderColor: AdvancedTheme.colors.neutral[200],
          ...AdvancedTheme.shadows.large,
        };

      case 'ai':
        return {
          ...baseStyle,
          backgroundColor: AdvancedTheme.colors.ai[50],
          borderWidth: 1,
          borderColor: AdvancedTheme.colors.ai[200],
          ...AdvancedTheme.shadows.colored.ai,
        };

      case 'hero':
        return {
          ...baseStyle,
          backgroundColor: 'transparent',
          borderRadius: AdvancedTheme.borderRadius['4xl'],
          ...AdvancedTheme.shadows.xl,
        };

      case 'floating':
        return {
          ...baseStyle,
          backgroundColor: AdvancedTheme.colors.neutral[0],
          ...AdvancedTheme.shadows.xl,
          position: 'absolute',
          zIndex: 1000,
        };

      case 'gradient':
        return {
          ...baseStyle,
          ...AdvancedTheme.shadows.large,
        };

      default:
        return {
          ...baseStyle,
          backgroundColor: AdvancedTheme.colors.neutral[0],
          ...AdvancedTheme.shadows.soft,
        };
    }
  };

  const getGradientColors = () => {
    if (gradientColors) return gradientColors;
    
    switch (variant) {
      case 'ai':
        return AdvancedTheme.colors.ai.gradient;
      case 'hero':
        return ['#667eea', '#764ba2'];
      case 'gradient':
        return ['#ffecd2', '#fcb69f'];
      default:
        return AdvancedTheme.colors.primary.gradient;
    }
  };

  const CardContent = ({ children }: { children: React.ReactNode }) => (
    <View style={{ flex: 1 }}>
      {children}
    </View>
  );

  if (variant === 'gradient' || variant === 'hero') {
    const Component = onPress ? Animated.createAnimatedComponent(LinearGradient) : LinearGradient;
    
    if (onPress) {
      return (
        <Component
          colors={getGradientColors()}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[getCardStyle(), animatedStyle, style]}
          onTouchStart={handlePressIn}
          onTouchEnd={handlePressOut}
        >
          <CardContent>{children}</CardContent>
        </Component>
      );
    }

    return (
      <LinearGradient
        colors={getGradientColors()}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[getCardStyle(), style]}
      >
        <CardContent>{children}</CardContent>
      </LinearGradient>
    );
  }

  if (onPress) {
    return (
      <AnimatedView
        style={[getCardStyle(), animatedStyle, style]}
        onTouchStart={handlePressIn}
        onTouchEnd={handlePressOut}
      >
        <CardContent>{children}</CardContent>
      </AnimatedView>
    );
  }

  return (
    <View style={[getCardStyle(), style]}>
      <CardContent>{children}</CardContent>
    </View>
  );
}