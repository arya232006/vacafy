// src/components/advanced/PremiumButton.tsx
import React from 'react';
import { TouchableOpacity, Text, View, ActivityIndicator, ViewStyle } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { AdvancedTheme } from '../../styles/advancedTheme';

const AnimatedTouchableOpacity = Animated.createAnimatedComponent(TouchableOpacity);
const AnimatedLinearGradient = Animated.createAnimatedComponent(LinearGradient);

type ButtonVariant = 'primary' | 'secondary' | 'ai' | 'glass' | 'outline' | 'ghost' | 'gradient';
type ButtonSize = 'sm' | 'md' | 'lg' | 'xl';

interface PremiumButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  loading?: boolean;
  icon?: React.ReactNode;
  fullWidth?: boolean;
  style?: any;
}

export default function PremiumButton({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  icon,
  fullWidth = false,
  style,
}: PremiumButtonProps) {
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);

  const sizeConfig = {
    sm: { padding: 12, fontSize: 14, iconSize: 16 },
    md: { padding: 16, fontSize: 16, iconSize: 20 },
    lg: { padding: 20, fontSize: 18, iconSize: 24 },
    xl: { padding: 24, fontSize: 20, iconSize: 28 },
  };

  const config = sizeConfig[size];

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.95);
    opacity.value = withTiming(0.8, { duration: 100 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1);
    opacity.value = withTiming(1, { duration: 100 });
  };

  const getButtonContent = () => (
    <View style={{
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: config.padding,
      paddingVertical: config.padding * 0.75,
    }}>
      {loading ? (
        <ActivityIndicator 
          size="small" 
          color={variant === 'outline' || variant === 'ghost' ? AdvancedTheme.colors.primary[600] : '#ffffff'} 
        />
      ) : (
        <>
          {icon && (
            <View style={{ marginRight: title ? 8 : 0 }}>
              {icon}
            </View>
          )}
          {title && (
            <Text style={{
              fontSize: config.fontSize,
              fontWeight: '600',
              color: getTextColor(),
              letterSpacing: 0.5,
            }}>
              {title}
            </Text>
          )}
        </>
      )}
    </View>
  );

  const getTextColor = () => {
    switch (variant) {
      case 'outline':
      case 'ghost':
        return AdvancedTheme.colors.primary[600];
      case 'glass':
        return AdvancedTheme.colors.neutral[800];
      default:
        return '#ffffff';
    }
  };

  const getButtonStyle = (): ViewStyle => {
    const baseStyle: ViewStyle = {
      borderRadius: AdvancedTheme.borderRadius['2xl'],
      alignSelf: fullWidth ? 'stretch' : undefined,
      minWidth: size === 'sm' ? 80 : size === 'md' ? 100 : size === 'lg' ? 120 : 140,
      opacity: disabled ? 0.5 : 1,
    };

    switch (variant) {
      case 'outline':
        return {
          ...baseStyle,
          backgroundColor: 'transparent',
          borderWidth: 2,
          borderColor: AdvancedTheme.colors.primary[500],
          ...AdvancedTheme.shadows.minimal,
        } as ViewStyle;
      
      case 'ghost':
        return {
          ...baseStyle,
          backgroundColor: 'transparent',
        } as ViewStyle;
      
      case 'glass':
        return {
          ...baseStyle,
          ...AdvancedTheme.components.glassmorphism,
        } as ViewStyle;
      
      default:
        return {
          ...baseStyle,
          ...AdvancedTheme.shadows.medium,
        } as ViewStyle;
    }
  };

  const getGradientColors = () => {
    switch (variant) {
      case 'primary':
        return AdvancedTheme.colors.primary.gradient;
      case 'secondary':
        return AdvancedTheme.colors.secondary.gradient;
      case 'ai':
        return AdvancedTheme.colors.ai.premiumGradient;
      case 'gradient':
        return ['#667eea', '#764ba2', '#f093fb'];
      default:
        return AdvancedTheme.colors.primary.gradient;
    }
  };

  if (variant === 'outline' || variant === 'ghost' || variant === 'glass') {
    return (
      <AnimatedTouchableOpacity
        style={[getButtonStyle(), animatedStyle, style]}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={disabled || loading}
        activeOpacity={0.8}
      >
        {getButtonContent()}
      </AnimatedTouchableOpacity>
    );
  }

  return (
    <AnimatedTouchableOpacity
      style={[animatedStyle, style]}
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={disabled || loading}
      activeOpacity={1}
    >
      <AnimatedLinearGradient
        colors={getGradientColors()}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={getButtonStyle()}
      >
        {getButtonContent()}
      </AnimatedLinearGradient>
    </AnimatedTouchableOpacity>
  );
}