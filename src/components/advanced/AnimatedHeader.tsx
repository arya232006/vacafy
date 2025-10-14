// src/components/advanced/AnimatedHeader.tsx
import React from 'react';
import { View, Text, StatusBar, Platform } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Animated, { 
  useAnimatedStyle, 
  useSharedValue, 
  withTiming,
  interpolate,
  Extrapolate,
  SharedValue
} from 'react-native-reanimated';
import { AdvancedTheme } from '../../styles/advancedTheme';

const AnimatedLinearGradient = Animated.createAnimatedComponent(LinearGradient);

interface AnimatedHeaderProps {
  title: string;
  subtitle?: string;
  scrollY?: SharedValue<number>;
  height?: number;
  showBackButton?: boolean;
  rightComponent?: React.ReactNode;
  gradientColors?: string[];
  overlay?: boolean;
}

export default function AnimatedHeader({
  title,
  subtitle,
  scrollY,
  height = 200,
  showBackButton = false,
  rightComponent,
  gradientColors = AdvancedTheme.colors.primary.gradient,
  overlay = false,
}: AnimatedHeaderProps) {
  const opacity = useSharedValue(1);

  const headerAnimatedStyle = useAnimatedStyle(() => {
    if (!scrollY) return {};
    
    const headerOpacity = interpolate(
      scrollY.value,
      [0, height * 0.5, height],
      [1, 0.8, 0.6],
      Extrapolate.CLAMP
    );

    const translateY = interpolate(
      scrollY.value,
      [0, height],
      [0, -height * 0.3],
      Extrapolate.CLAMP
    );

    const scale = interpolate(
      scrollY.value,
      [0, height],
      [1, 1.1],
      Extrapolate.CLAMP
    );

    return {
      opacity: headerOpacity,
      transform: [
        { translateY },
        { scale }
      ],
    };
  });

  const titleAnimatedStyle = useAnimatedStyle(() => {
    if (!scrollY) return {};
    
    const titleOpacity = interpolate(
      scrollY.value,
      [0, height * 0.3, height * 0.7],
      [1, 1, 0],
      Extrapolate.CLAMP
    );

    const titleTranslateY = interpolate(
      scrollY.value,
      [0, height],
      [0, -20],
      Extrapolate.CLAMP
    );

    return {
      opacity: titleOpacity,
      transform: [{ translateY: titleTranslateY }],
    };
  });

  return (
    <>
      <StatusBar 
        barStyle="light-content" 
        backgroundColor="transparent" 
        translucent={Platform.OS === 'android'} 
      />
      
      <AnimatedLinearGradient
        colors={gradientColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          {
            height: height + (Platform.OS === 'android' ? StatusBar.currentHeight || 0 : 44),
            paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight || 0 : 44,
            borderBottomLeftRadius: AdvancedTheme.borderRadius['4xl'],
            borderBottomRightRadius: AdvancedTheme.borderRadius['4xl'],
            overflow: 'hidden',
            ...AdvancedTheme.shadows.large,
          },
          headerAnimatedStyle,
        ]}
      >
        {overlay && (
          <LinearGradient
            colors={['rgba(0,0,0,0.3)', 'transparent']}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
            }}
          />
        )}

        {/* Navigation Bar */}
        <View style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: AdvancedTheme.spacing.lg,
          paddingVertical: AdvancedTheme.spacing.md,
          height: 60,
        }}>
          {showBackButton && (
            <View style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              backgroundColor: 'rgba(255,255,255,0.2)',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <Text style={{
                color: '#ffffff',
                fontSize: 18,
                fontWeight: '600',
              }}>←</Text>
            </View>
          )}
          
          <View style={{ flex: 1 }} />
          
          {rightComponent && (
            <View>{rightComponent}</View>
          )}
        </View>

        {/* Title Section */}
        <Animated.View 
          style={[
            {
              flex: 1,
              justifyContent: 'center',
              alignItems: 'center',
              paddingHorizontal: AdvancedTheme.spacing.xl,
            },
            titleAnimatedStyle,
          ]}
        >
          <Text style={{
            fontSize: AdvancedTheme.typography.sizes['4xl'],
            fontWeight: 'bold' as const,
            color: '#ffffff',
            textAlign: 'center' as const,
            marginBottom: subtitle ? AdvancedTheme.spacing.sm : 0,
            letterSpacing: AdvancedTheme.typography.letterSpacing.tight,
            textShadowColor: 'rgba(0,0,0,0.3)',
            textShadowOffset: { width: 0, height: 2 },
            textShadowRadius: 4,
          }}>
            {title}
          </Text>
          
          {subtitle && (
            <Text style={{
              fontSize: AdvancedTheme.typography.sizes.lg,
              fontWeight: '500' as const,
              color: 'rgba(255,255,255,0.9)',
              textAlign: 'center' as const,
              letterSpacing: AdvancedTheme.typography.letterSpacing.wide,
            }}>
              {subtitle}
            </Text>
          )}
        </Animated.View>

        {/* Decorative Elements */}
        <View style={{
          position: 'absolute',
          top: '20%',
          right: -50,
          width: 100,
          height: 100,
          borderRadius: 50,
          backgroundColor: 'rgba(255,255,255,0.1)',
        }} />
        
        <View style={{
          position: 'absolute',
          bottom: '30%',
          left: -30,
          width: 60,
          height: 60,
          borderRadius: 30,
          backgroundColor: 'rgba(255,255,255,0.08)',
        }} />
      </AnimatedLinearGradient>
    </>
  );
}