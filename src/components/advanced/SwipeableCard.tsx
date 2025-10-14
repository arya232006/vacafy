// src/components/advanced/SwipeableCard.tsx
import React from 'react';
import { View, Dimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  runOnJS,
  interpolate,
  Extrapolate,
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { AdvancedTheme } from '../../styles/advancedTheme';

const { width: screenWidth } = Dimensions.get('window');

interface SwipeAction {
  icon: string;
  color: string;
  backgroundColor: string;
  onPress: () => void;
}

interface SwipeableCardProps {
  children: React.ReactNode;
  leftAction?: SwipeAction;
  rightAction?: SwipeAction;
  onSwipeComplete?: (direction: 'left' | 'right') => void;
  swipeThreshold?: number;
  style?: any;
}

export const SwipeableCard: React.FC<SwipeableCardProps> = ({
  children,
  leftAction,
  rightAction,
  onSwipeComplete,
  swipeThreshold = screenWidth * 0.3,
  style,
}) => {
  const translateX = useSharedValue(0);
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);

  const handleSwipeComplete = (direction: 'left' | 'right') => {
    if (onSwipeComplete) {
      onSwipeComplete(direction);
    }
  };

  const resetCard = () => {
    translateX.value = withSpring(0);
    scale.value = withSpring(1);
    opacity.value = withSpring(1);
  };

  const panGesture = Gesture.Pan()
    .onBegin(() => {
      scale.value = withSpring(0.98);
    })
    .onChange((event) => {
      translateX.value = event.translationX;
      opacity.value = interpolate(
        Math.abs(translateX.value),
        [0, swipeThreshold],
        [1, 0.7],
        Extrapolate.CLAMP
      );
    })
    .onEnd(() => {
      const shouldSwipe = Math.abs(translateX.value) > swipeThreshold;
      if (shouldSwipe) {
        const direction: 'left' | 'right' = translateX.value > 0 ? 'right' : 'left';
        const targetX = direction === 'right' ? screenWidth : -screenWidth;
        translateX.value = withTiming(targetX, { duration: 300 });
        scale.value = withTiming(0.8, { duration: 300 });
        opacity.value = withTiming(0, { duration: 300 }, () => {
          runOnJS(handleSwipeComplete)(direction);
        });
        if (direction === 'right' && rightAction) runOnJS(rightAction.onPress)();
        else if (direction === 'left' && leftAction) runOnJS(leftAction.onPress)();
      } else {
        runOnJS(resetCard)();
      }
    });

  const cardStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { scale: scale.value },
      { 
        rotate: `${interpolate(
          translateX.value,
          [-screenWidth, 0, screenWidth],
          [-10, 0, 10],
          Extrapolate.CLAMP
        )}deg` 
      },
    ],
    opacity: opacity.value,
  }));

  const leftActionStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      translateX.value,
      [-swipeThreshold, -20, 0],
      [1, 0.8, 0],
      Extrapolate.CLAMP
    ),
    transform: [
      {
        scale: interpolate(
          translateX.value,
          [-swipeThreshold, 0],
          [1.2, 0.8],
          Extrapolate.CLAMP
        ),
      },
    ],
  }));

  const rightActionStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      translateX.value,
      [0, 20, swipeThreshold],
      [0, 0.8, 1],
      Extrapolate.CLAMP
    ),
    transform: [
      {
        scale: interpolate(
          translateX.value,
          [0, swipeThreshold],
          [0.8, 1.2],
          Extrapolate.CLAMP
        ),
      },
    ],
  }));

  return (
    <View style={[{ position: 'relative' }, style]}>
      {/* Left Action */}
      {leftAction && (
        <Animated.View
          style={[
            {
              position: 'absolute',
              left: 16,
              top: 0,
              bottom: 0,
              justifyContent: 'center',
              alignItems: 'center',
              zIndex: 1,
            },
            leftActionStyle,
          ]}
        >
          <View
            style={{
              width: 60,
              height: 60,
              borderRadius: 30,
              backgroundColor: leftAction.backgroundColor,
              justifyContent: 'center',
              alignItems: 'center',
              ...AdvancedTheme.shadows.lg,
            }}
          >
            <Icon name={leftAction.icon} size={24} color={leftAction.color} />
          </View>
        </Animated.View>
      )}

      {/* Right Action */}
      {rightAction && (
        <Animated.View
          style={[
            {
              position: 'absolute',
              right: 16,
              top: 0,
              bottom: 0,
              justifyContent: 'center',
              alignItems: 'center',
              zIndex: 1,
            },
            rightActionStyle,
          ]}
        >
          <View
            style={{
              width: 60,
              height: 60,
              borderRadius: 30,
              backgroundColor: rightAction.backgroundColor,
              justifyContent: 'center',
              alignItems: 'center',
              ...AdvancedTheme.shadows.lg,
            }}
          >
            <Icon name={rightAction.icon} size={24} color={rightAction.color} />
          </View>
        </Animated.View>
      )}

      {/* Card Content */}
      <GestureDetector gesture={panGesture}>
        <Animated.View style={cardStyle}>
          {children}
        </Animated.View>
      </GestureDetector>
    </View>
  );
};

export default SwipeableCard;