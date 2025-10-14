// src/components/advanced/GlassmorphicContainer.tsx
import React from 'react';
import { View, ViewStyle } from 'react-native';
import { BlurView } from '@react-native-community/blur';
import LinearGradient from 'react-native-linear-gradient';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { AdvancedTheme } from '../../styles/advancedTheme';

interface GlassmorphicContainerProps {
  children: React.ReactNode;
  intensity?: 'low' | 'medium' | 'high';
  tint?: 'light' | 'dark' | 'primary' | 'secondary';
  borderRadius?: number;
  style?: ViewStyle;
  animated?: boolean;
}

export const GlassmorphicContainer: React.FC<GlassmorphicContainerProps> = ({
  children,
  intensity = 'medium',
  tint = 'light',
  borderRadius = AdvancedTheme.borderRadius.xl,
  style,
  animated = true,
}) => {
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);

  const intensityMap = {
    low: { blur: 10, opacity: 0.1 },
    medium: { blur: 20, opacity: 0.15 },
    high: { blur: 30, opacity: 0.2 },
  };

  const tintMap = {
    light: {
      background: ['rgba(255, 255, 255, 0.25)', 'rgba(255, 255, 255, 0.1)'],
      border: 'rgba(255, 255, 255, 0.3)',
    },
    dark: {
      background: ['rgba(0, 0, 0, 0.25)', 'rgba(0, 0, 0, 0.1)'],
      border: 'rgba(255, 255, 255, 0.1)',
    },
    primary: {
      background: [
        `${AdvancedTheme.colors.primary[500]}25`,
        `${AdvancedTheme.colors.primary[500]}10`,
      ],
      border: `${AdvancedTheme.colors.primary[500]}30`,
    },
    secondary: {
      background: [
        `${AdvancedTheme.colors.secondary[500]}25`,
        `${AdvancedTheme.colors.secondary[500]}10`,
      ],
      border: `${AdvancedTheme.colors.secondary[500]}30`,
    },
  };

  const blurConfig = intensityMap[intensity];
  const colorConfig = tintMap[tint];

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  const handlePress = () => {
    if (!animated) return;
    
    scale.value = withSpring(0.98, {}, () => {
      scale.value = withSpring(1);
    });
  };

  const ContainerComponent = animated ? Animated.View : View;

  return (
    <ContainerComponent
      style={[
        {
          borderRadius,
          overflow: 'hidden',
          borderWidth: 1,
          borderColor: colorConfig.border,
          ...AdvancedTheme.shadows.lg,
        },
        style,
        animated && animatedStyle,
      ]}
      onTouchStart={handlePress}
    >
      {/* Blur Background */}
      <BlurView
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
        }}
        blurType={tint === 'dark' ? 'dark' : 'light'}
        blurAmount={blurConfig.blur}
      />

      {/* Gradient Overlay */}
      <LinearGradient
        colors={colorConfig.background}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
        }}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />

      {/* Border Highlight */}
      <View
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 1,
          backgroundColor: 'rgba(255, 255, 255, 0.5)',
          borderTopLeftRadius: borderRadius,
          borderTopRightRadius: borderRadius,
        }}
      />

      {/* Content */}
      <View style={{ position: 'relative', zIndex: 1 }}>
        {children}
      </View>
    </ContainerComponent>
  );
};

export default GlassmorphicContainer;