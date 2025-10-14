// src/components/advanced/AnimatedInput.tsx
import React, { useState } from 'react';
import { View, TextInput, TextInputProps } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  interpolateColor,
} from 'react-native-reanimated';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { Typography } from '../Typography';
import { AdvancedTheme } from '../../styles/advancedTheme';

interface AnimatedInputProps extends TextInputProps {
  label?: string;
  icon?: string;
  error?: string;
  variant?: 'default' | 'glass' | 'premium';
  size?: 'sm' | 'md' | 'lg';
}

export const AnimatedInput: React.FC<AnimatedInputProps> = ({
  label,
  icon,
  error,
  variant = 'default',
  size = 'md',
  value,
  onFocus,
  onBlur,
  style,
  ...props
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const [hasValue, setHasValue] = useState(!!value);

  const focusAnimation = useSharedValue(0);
  const errorAnimation = useSharedValue(0);
  const scaleAnimation = useSharedValue(1);

  React.useEffect(() => {
    focusAnimation.value = withSpring(isFocused ? 1 : 0);
  }, [isFocused]);

  React.useEffect(() => {
    errorAnimation.value = withSpring(error ? 1 : 0);
  }, [error]);

  React.useEffect(() => {
    setHasValue(!!value);
  }, [value]);

  const sizeMap = {
    sm: { height: 44, fontSize: 14, padding: 12 },
    md: { height: 52, fontSize: 16, padding: 16 },
    lg: { height: 60, fontSize: 18, padding: 20 },
  };

  const dimensions = sizeMap[size];

  const containerStyle = useAnimatedStyle(() => {
    const borderColor = interpolateColor(
      focusAnimation.value,
      [0, 1],
      [
        error ? AdvancedTheme.colors.danger[300] : AdvancedTheme.colors.neutral[300],
        error ? AdvancedTheme.colors.danger[500] : AdvancedTheme.colors.primary[500]
      ]
    );

    const backgroundColor = interpolateColor(
      focusAnimation.value,
      [0, 1],
      [
        variant === 'glass' ? 'rgba(255, 255, 255, 0.1)' : AdvancedTheme.colors.neutral[50],
        variant === 'glass' ? 'rgba(255, 255, 255, 0.15)' : AdvancedTheme.colors.primary[50]
      ]
    );

    const shadowOpacity = focusAnimation.value * 0.1;

    return {
      borderColor,
      backgroundColor,
      shadowOpacity,
      transform: [{ scale: scaleAnimation.value }],
    };
  });

  const labelStyle = useAnimatedStyle(() => {
    const translateY = focusAnimation.value * -8;
    const scale = 1 - focusAnimation.value * 0.15;
    
    const color = interpolateColor(
      focusAnimation.value,
      [0, 1],
      [
        error ? AdvancedTheme.colors.danger[400] : AdvancedTheme.colors.neutral[600],
        error ? AdvancedTheme.colors.danger[600] : AdvancedTheme.colors.primary[600]
      ]
    );

    return {
      transform: [{ translateY }, { scale }],
      color,
    };
  });

  const errorStyle = useAnimatedStyle(() => {
    const translateY = errorAnimation.value * 4;
    const opacity = errorAnimation.value;

    return {
      transform: [{ translateY }],
      opacity,
    };
  });

  const handleFocus = (e: any) => {
    setIsFocused(true);
    scaleAnimation.value = withSpring(1.02);
    onFocus?.(e);
  };

  const handleBlur = (e: any) => {
    setIsFocused(false);
    scaleAnimation.value = withSpring(1);
    onBlur?.(e);
  };

  const getContainerStyle = () => {
    const baseStyle = {
      borderWidth: 2,
      borderRadius: AdvancedTheme.borderRadius.lg,
      shadowColor: AdvancedTheme.colors.primary[500],
      shadowOffset: { width: 0, height: 2 },
      shadowRadius: 8,
      elevation: 2,
    };

    switch (variant) {
      case 'glass':
        return {
          ...baseStyle,
          backgroundColor: 'rgba(255, 255, 255, 0.1)',
          borderColor: 'rgba(255, 255, 255, 0.2)',
        };
      case 'premium':
        return {
          ...baseStyle,
          ...AdvancedTheme.shadows.colored.primary,
        };
      default:
        return baseStyle;
    }
  };

  return (
    <View style={[{ marginBottom: 16 }, style]}>
      {/* Floating Label */}
      {label && (
        <Animated.View
          style={[
            {
              position: 'absolute',
              left: icon ? 48 : 16,
              top: (isFocused || hasValue) ? -8 : dimensions.height / 2 - 8,
              zIndex: 1,
              backgroundColor: variant === 'glass' ? 'rgba(255, 255, 255, 0.9)' : 'white',
              paddingHorizontal: 4,
              borderRadius: 4,
            },
            labelStyle,
          ]}
          pointerEvents="none"
        >
          <Typography variant="caption" style={{ fontWeight: '500' }}>
            {label}
          </Typography>
        </Animated.View>
      )}

      {/* Input Container */}
      <Animated.View
        style={[
          {
            height: dimensions.height,
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: dimensions.padding,
          },
          getContainerStyle(),
          containerStyle,
        ]}
      >
        {/* Icon */}
        {icon && (
          <Animated.View
            style={[
              { marginRight: 12 },
              useAnimatedStyle(() => ({
                transform: [{ scale: focusAnimation.value * 0.1 + 1 }],
              })),
            ]}
          >
            <Icon
              name={icon}
              size={20}
              color={
                isFocused
                  ? AdvancedTheme.colors.primary[500]
                  : AdvancedTheme.colors.neutral[500]
              }
            />
          </Animated.View>
        )}

        {/* Text Input */}
        <TextInput
          style={{
            flex: 1,
            fontSize: dimensions.fontSize,
            color: variant === 'glass' ? 'white' : AdvancedTheme.colors.neutral[900],
            fontFamily: AdvancedTheme.typography.fonts.body,
          }}
          value={value}
          onFocus={handleFocus}
          onBlur={handleBlur}
          placeholderTextColor={
            variant === 'glass'
              ? 'rgba(255, 255, 255, 0.5)'
              : AdvancedTheme.colors.neutral[400]
          }
          {...props}
        />
      </Animated.View>

      {/* Error Message */}
      {error && (
        <Animated.View style={[{ marginTop: 4, marginLeft: 4 }, errorStyle]}>
          <Typography
            variant="caption"
            style={{ color: AdvancedTheme.colors.danger[500] }}
          >
            {error}
          </Typography>
        </Animated.View>
      )}
    </View>
  );
};

export default AnimatedInput;