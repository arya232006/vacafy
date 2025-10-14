// src/components/advanced/NeumorphicCard.tsx
import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  interpolateColor,
} from 'react-native-reanimated';
import LinearGradient from 'react-native-linear-gradient';
import { AdvancedTheme } from '../../styles/advancedTheme';

interface NeumorphicCardProps {
  children: React.ReactNode;
  variant?: 'raised' | 'pressed' | 'flat';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  onPress?: () => void;
  style?: any;
  backgroundColor?: string;
}

const AnimatedTouchableOpacity = Animated.createAnimatedComponent(TouchableOpacity);

export const NeumorphicCard: React.FC<NeumorphicCardProps> = ({
  children,
  variant = 'raised',
  size = 'md',
  onPress,
  style,
  backgroundColor = AdvancedTheme.colors.neutral[100],
}) => {
  const pressed = useSharedValue(0);

  const sizeMap = {
    sm: { padding: 12, borderRadius: 12 },
    md: { padding: 16, borderRadius: 16 },
    lg: { padding: 24, borderRadius: 20 },
    xl: { padding: 32, borderRadius: 24 },
  };

  const dimensions = sizeMap[size];

  const animatedStyle = useAnimatedStyle(() => {
    const scale = pressed.value === 1 ? 0.98 : 1;
    
    return {
      transform: [{ scale: withSpring(scale) }],
    };
  });

  const getShadowStyle = () => {
    const isPressed = variant === 'pressed';
    const isFlat = variant === 'flat';
    
    if (isFlat) {
      return {};
    }

    const shadowDistance = isPressed ? 2 : 8;
    const shadowOpacity = isPressed ? 0.1 : 0.2;

    return {
      // Light shadow (top-left)
      shadowColor: '#ffffff',
      shadowOffset: {
        width: isPressed ? -1 : -shadowDistance,
        height: isPressed ? -1 : -shadowDistance,
      },
      shadowOpacity: 0.8,
      shadowRadius: shadowDistance,
      
      // Dark shadow (bottom-right) - will be added as overlay
      elevation: isPressed ? 1 : 8,
    };
  };

  const getInnerShadowStyle = () => {
    if (variant === 'flat') return null;
    
    const isPressed = variant === 'pressed';
    
    return (
      <View
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          borderRadius: dimensions.borderRadius,
          shadowColor: '#000000',
          shadowOffset: {
            width: isPressed ? -2 : 8,
            height: isPressed ? -2 : 8,
          },
          shadowOpacity: isPressed ? 0.3 : 0.15,
          shadowRadius: isPressed ? 2 : 8,
          elevation: 0,
        }}
      />
    );
  };

  const handlePressIn = () => {
    pressed.value = 1;
  };

  const handlePressOut = () => {
    pressed.value = 0;
  };

  const ContainerComponent = onPress ? AnimatedTouchableOpacity : Animated.View;

  return (
    <ContainerComponent
      style={[
        {
          backgroundColor,
          borderRadius: dimensions.borderRadius,
          padding: dimensions.padding,
          position: 'relative',
        },
        getShadowStyle(),
        style,
        animatedStyle,
      ]}
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      activeOpacity={1}
    >
      {/* Inner Shadow Overlay */}
      {getInnerShadowStyle()}
      
      {/* Content */}
      <View style={{ zIndex: 1 }}>
        {children}
      </View>
      
      {/* Subtle Gradient Overlay */}
      {variant !== 'flat' && (
        <LinearGradient
          colors={[
            'rgba(255, 255, 255, 0.1)',
            'rgba(255, 255, 255, 0)',
            'rgba(0, 0, 0, 0.05)',
          ]}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            borderRadius: dimensions.borderRadius,
            opacity: variant === 'pressed' ? 0.3 : 0.7,
          }}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        />
      )}
    </ContainerComponent>
  );
};

export default NeumorphicCard;