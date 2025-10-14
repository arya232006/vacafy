// src/components/advanced/ParallaxScrollView.tsx
import React from 'react';
import { View, Dimensions, ViewStyle } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  interpolate,
  Extrapolate,
} from 'react-native-reanimated';
import LinearGradient from 'react-native-linear-gradient';
import { AdvancedTheme } from '../../styles/advancedTheme';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

interface ParallaxLayer {
  component: React.ReactNode;
  speed?: number; // 0-1, where 1 = no parallax, 0 = fixed
  zIndex?: number;
}

interface ParallaxScrollViewProps {
  children: React.ReactNode;
  headerHeight?: number;
  headerComponent?: React.ReactNode;
  parallaxLayers?: ParallaxLayer[];
  gradientColors?: string[];
  onScroll?: (event: any) => void;
  style?: ViewStyle;
}

export const ParallaxScrollView: React.FC<ParallaxScrollViewProps> = ({
  children,
  headerHeight = 300,
  headerComponent,
  parallaxLayers = [],
  gradientColors = AdvancedTheme.colors.primary.gradient,
  onScroll,
  style,
}) => {
  const scrollY = useSharedValue(0);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.value = event.contentOffset.y;
      onScroll?.(event);
    },
  });

  // Header parallax effect
  const headerStyle = useAnimatedStyle(() => {
    const translateY = interpolate(
      scrollY.value,
      [0, headerHeight],
      [0, -headerHeight * 0.5],
      Extrapolate.CLAMP
    );

    const scale = interpolate(
      scrollY.value,
      [-100, 0],
      [1.2, 1],
      Extrapolate.CLAMP
    );

    const opacity = interpolate(
      scrollY.value,
      [0, headerHeight * 0.7],
      [1, 0],
      Extrapolate.CLAMP
    );

    return {
      transform: [{ translateY }, { scale }],
      opacity,
    };
  });

  // Gradient overlay style
  const gradientStyle = useAnimatedStyle(() => {
    const opacity = interpolate(
      scrollY.value,
      [0, headerHeight * 0.5],
      [0.3, 0.8],
      Extrapolate.CLAMP
    );

    return { opacity };
  });

  // Content style with fade-in effect
  const contentStyle = useAnimatedStyle(() => {
    const translateY = interpolate(
      scrollY.value,
      [0, headerHeight],
      [0, -headerHeight * 0.1],
      Extrapolate.CLAMP
    );

    return {
      transform: [{ translateY }],
    };
  });

  return (
    <View style={[{ flex: 1 }, style]}>
      {/* Fixed Header Background */}
      <Animated.View
        style={[
          {
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: headerHeight + 100, // Extra height for parallax
            zIndex: 0,
          },
          headerStyle,
        ]}
      >
        <LinearGradient
          colors={gradientColors}
          style={{ flex: 1 }}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        />

        {/* Gradient Overlay */}
        <Animated.View
          style={[
            {
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
            },
            gradientStyle,
          ]}
        >
          <LinearGradient
            colors={['transparent', 'rgba(0, 0, 0, 0.3)']}
            style={{ flex: 1 }}
          />
        </Animated.View>

        {/* Header Content */}
        {headerComponent && (
          <View
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            {headerComponent}
          </View>
        )}
      </Animated.View>

      {/* Parallax Layers */}
      {parallaxLayers.map((layer, index) => {
        const layerStyle = useAnimatedStyle(() => {
          const speed = layer.speed ?? 0.5;
          const translateY = interpolate(
            scrollY.value,
            [0, headerHeight],
            [0, -headerHeight * (1 - speed)],
            Extrapolate.CLAMP
          );

          return {
            transform: [{ translateY }],
          };
        });

        return (
          <Animated.View
            key={index}
            style={[
              {
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                height: headerHeight,
                zIndex: layer.zIndex ?? index + 1,
              },
              layerStyle,
            ]}
          >
            {layer.component}
          </Animated.View>
        );
      })}

      {/* Scrollable Content */}
      <Animated.ScrollView
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingTop: headerHeight,
        }}
        showsVerticalScrollIndicator={false}
        bounces={true}
      >
        <Animated.View style={contentStyle}>
          {/* Content Container with Rounded Top */}
          <View
            style={{
              backgroundColor: AdvancedTheme.colors.background.primary,
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              minHeight: screenHeight - headerHeight + 100,
              paddingTop: AdvancedTheme.spacing.xl,
              marginTop: -20, // Overlap with header
              ...AdvancedTheme.shadows.xl,
            }}
          >
            {children}
          </View>
        </Animated.View>
      </Animated.ScrollView>
    </View>
  );
};

export default ParallaxScrollView;