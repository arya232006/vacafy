// src/components/advanced/PullToRefresh.tsx
import React from 'react';
import { View, Dimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  useAnimatedScrollHandler,
  withSpring,
  withTiming,
  interpolate,
  Extrapolate,
  runOnJS,
} from 'react-native-reanimated';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { Typography } from '../Typography';
import { AdvancedTheme } from '../../styles/advancedTheme';

const { height: screenHeight } = Dimensions.get('window');

interface PullToRefreshProps {
  children: React.ReactNode;
  onRefresh: () => Promise<void> | void;
  refreshing?: boolean;
  pullDistance?: number;
  refreshThreshold?: number;
}

export const PullToRefresh: React.FC<PullToRefreshProps> = ({
  children,
  onRefresh,
  refreshing = false,
  pullDistance = 120,
  refreshThreshold = 80,
}) => {
  const scrollY = useSharedValue(0);
  const pullProgress = useSharedValue(0);
  const refreshScale = useSharedValue(0);
  const rotation = useSharedValue(0);
  const isRefreshing = useSharedValue(false);

  React.useEffect(() => {
    if (refreshing) {
      isRefreshing.value = true;
      refreshScale.value = withSpring(1);
      rotation.value = withTiming(360, { duration: 1000 });
    } else {
      isRefreshing.value = false;
      refreshScale.value = withSpring(0);
      rotation.value = 0;
    }
  }, [refreshing]);

  const handleRefresh = async () => {
    if (isRefreshing.value) return;
    
    isRefreshing.value = true;
    refreshScale.value = withSpring(1);
    
    try {
      await onRefresh();
    } finally {
      isRefreshing.value = false;
      refreshScale.value = withSpring(0);
      pullProgress.value = withSpring(0);
    }
  };

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.value = event.contentOffset.y;
      
      if (event.contentOffset.y < 0 && !isRefreshing.value) {
        const progress = Math.min(Math.abs(event.contentOffset.y) / refreshThreshold, 1);
        pullProgress.value = progress;
        
        if (progress >= 1 && !isRefreshing.value) {
          runOnJS(handleRefresh)();
        }
      }
    },
  });

  const refreshIndicatorStyle = useAnimatedStyle(() => {
    const translateY = interpolate(
      pullProgress.value,
      [0, 1],
      [-60, 20],
      Extrapolate.CLAMP
    );

    const scale = interpolate(
      pullProgress.value,
      [0, 0.5, 1],
      [0.5, 0.8, 1],
      Extrapolate.CLAMP
    );

    const opacity = interpolate(
      pullProgress.value,
      [0, 0.3, 1],
      [0, 0.5, 1],
      Extrapolate.CLAMP
    );

    return {
      transform: [
        { translateY },
        { scale: refreshScale.value > 0 ? refreshScale.value : scale },
        { rotate: `${rotation.value}deg` },
      ],
      opacity: refreshScale.value > 0 ? 1 : opacity,
    };
  });

  const backgroundStyle = useAnimatedStyle(() => {
    const opacity = interpolate(
      pullProgress.value,
      [0, 1],
      [0, 0.1],
      Extrapolate.CLAMP
    );

    return { opacity };
  });

  const textStyle = useAnimatedStyle(() => {
    const translateY = interpolate(
      pullProgress.value,
      [0, 1],
      [-20, 50],
      Extrapolate.CLAMP
    );

    const opacity = interpolate(
      pullProgress.value,
      [0, 0.5, 1],
      [0, 0.7, 1],
      Extrapolate.CLAMP
    );

    return {
      transform: [{ translateY }],
      opacity,
    };
  });

  const getMessage = () => {
    if (refreshing) return 'Refreshing...';
    if (pullProgress.value >= 1) return 'Release to refresh';
    return 'Pull to refresh';
  };

  return (
    <View style={{ flex: 1 }}>
      {/* Background Gradient */}
      <Animated.View
        style={[
          {
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: 200,
            zIndex: 1,
          },
          backgroundStyle,
        ]}
      >
        <LinearGradient
          colors={AdvancedTheme.colors.primary.gradient}
          style={{ flex: 1 }}
        />
      </Animated.View>

      {/* Refresh Indicator */}
      <Animated.View
        style={[
          {
            position: 'absolute',
            top: 40,
            left: 0,
            right: 0,
            alignItems: 'center',
            zIndex: 2,
          },
          refreshIndicatorStyle,
        ]}
      >
        <View
          style={{
            width: 50,
            height: 50,
            borderRadius: 25,
            backgroundColor: 'white',
            justifyContent: 'center',
            alignItems: 'center',
            ...AdvancedTheme.shadows.lg,
          }}
        >
          <Icon
            name={refreshing ? 'refresh' : 'keyboard-arrow-down'}
            size={24}
            color={AdvancedTheme.colors.primary[500]}
          />
        </View>

        <Animated.View style={[{ marginTop: 8 }, textStyle]}>
          <Typography
            variant="caption"
            style={{
              color: 'white',
              fontWeight: '600',
              textAlign: 'center',
            }}
          >
            {getMessage()}
          </Typography>
        </Animated.View>
      </Animated.View>

      {/* Content */}
      <Animated.ScrollView
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        style={{ flex: 1 }}
        contentContainerStyle={{ minHeight: screenHeight }}
        bounces={true}
        showsVerticalScrollIndicator={false}
      >
        {children}
      </Animated.ScrollView>
    </View>
  );
};

export default PullToRefresh;