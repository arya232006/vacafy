// src/components/advanced/FloatingActionButton.tsx
import React from 'react';
import { TouchableOpacity, View } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  interpolateColor,
  runOnJS,
} from 'react-native-reanimated';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { AdvancedTheme } from '../../styles/advancedTheme';

interface FloatingActionButtonProps {
  onPress: () => void;
  icon?: string;
  variant?: 'primary' | 'secondary' | 'ai' | 'success' | 'warning' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  position?: {
    bottom?: number;
    right?: number;
    left?: number;
    top?: number;
  };
  badge?: number;
  disabled?: boolean;
}

const AnimatedTouchableOpacity = Animated.createAnimatedComponent(TouchableOpacity);

export const FloatingActionButton: React.FC<FloatingActionButtonProps> = ({
  onPress,
  icon = 'add',
  variant = 'primary',
  size = 'md',
  position = { bottom: 24, right: 24 },
  badge,
  disabled = false,
}) => {
  const scale = useSharedValue(1);
  const rotation = useSharedValue(0);
  const pressed = useSharedValue(0);

  const sizeMap = {
    sm: 48,
    md: 56,
    lg: 64,
  };

  const iconSizeMap = {
    sm: 20,
    md: 24,
    lg: 28,
  };

  const gradientMap = {
    primary: AdvancedTheme.colors.primary.gradient,
    secondary: AdvancedTheme.colors.secondary.gradient,
    ai: AdvancedTheme.colors.ai.gradient,
    success: [AdvancedTheme.colors.success[400], AdvancedTheme.colors.success[600]],
    warning: [AdvancedTheme.colors.warning[400], AdvancedTheme.colors.warning[600]],
    danger: [AdvancedTheme.colors.danger[400], AdvancedTheme.colors.danger[600]],
  };

  const buttonSize = sizeMap[size];
  const iconSize = iconSizeMap[size];
  const gradientColors = gradientMap[variant];

  const animatedStyle = useAnimatedStyle(() => {
    const backgroundColor = interpolateColor(
      pressed.value,
      [0, 1],
      ['transparent', 'rgba(255, 255, 255, 0.1)']
    );

    return {
      transform: [
        { scale: scale.value },
        { rotate: `${rotation.value}deg` },
      ],
      backgroundColor,
    };
  });

  const shadowStyle = useAnimatedStyle(() => {
    const shadowOpacity = interpolateColor(
      pressed.value,
      [0, 1],
      [0.3, 0.5]
    );

    return {
      shadowOpacity: shadowOpacity as any,
      elevation: pressed.value === 1 ? 12 : 8,
    };
  });

  const handlePressIn = () => {
    scale.value = withSpring(0.95);
    pressed.value = withTiming(1, { duration: 100 });
    if (icon === 'add') {
      rotation.value = withSpring(45);
    }
  };

  const handlePressOut = () => {
    scale.value = withSpring(1);
    pressed.value = withTiming(0, { duration: 100 });
    if (icon === 'add') {
      rotation.value = withSpring(0);
    }
  };

  const handlePress = () => {
    if (!disabled) {
      runOnJS(onPress)();
    }
  };

  return (
    <AnimatedTouchableOpacity
      style={[
        {
          position: 'absolute',
          width: buttonSize,
          height: buttonSize,
          borderRadius: buttonSize / 2,
          justifyContent: 'center',
          alignItems: 'center',
          shadowColor: variant === 'primary' 
            ? AdvancedTheme.colors.primary[500]
            : variant === 'ai'
            ? AdvancedTheme.colors.ai.primary
            : '#000',
          shadowOffset: {
            width: 0,
            height: 4,
          },
          shadowRadius: 8,
          zIndex: 1000,
          ...position,
        },
        shadowStyle,
        animatedStyle,
      ]}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={handlePress}
      activeOpacity={0.9}
      disabled={disabled}
    >
      <LinearGradient
        colors={disabled ? ['#ccc', '#999'] : gradientColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          width: buttonSize,
          height: buttonSize,
          borderRadius: buttonSize / 2,
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <Icon 
          name={icon} 
          size={iconSize} 
          color={disabled ? '#666' : 'white'} 
        />
      </LinearGradient>

      {/* Badge */}
      {badge !== undefined && badge > 0 && (
        <View
          style={{
            position: 'absolute',
            top: -4,
            right: -4,
            backgroundColor: AdvancedTheme.colors.danger[500],
            borderRadius: 10,
            minWidth: 20,
            height: 20,
            justifyContent: 'center',
            alignItems: 'center',
            borderWidth: 2,
            borderColor: 'white',
          }}
        >
          <Animated.Text
            style={{
              color: 'white',
              fontSize: 10,
              fontWeight: 'bold',
            }}
          >
            {badge > 99 ? '99+' : badge}
          </Animated.Text>
        </View>
      )}
    </AnimatedTouchableOpacity>
  );
};

export default FloatingActionButton;