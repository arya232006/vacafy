// src/components/advanced/FloatingMenu.tsx
import React from 'react';
import { View, TouchableOpacity, Dimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  runOnJS,
  interpolate,
  Extrapolate,
} from 'react-native-reanimated';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { Typography } from '../Typography';
import { AdvancedTheme } from '../../styles/advancedTheme';

const { width: screenWidth } = Dimensions.get('window');

interface MenuItem {
  id: string;
  label: string;
  icon: string;
  onPress: () => void;
  color?: string;
}

interface FloatingMenuProps {
  items: MenuItem[];
  mainIcon?: string;
  position?: {
    bottom?: number;
    right?: number;
    left?: number;
    top?: number;
  };
  variant?: 'primary' | 'secondary' | 'ai';
  size?: 'sm' | 'md' | 'lg';
}

const AnimatedTouchableOpacity = Animated.createAnimatedComponent(TouchableOpacity);

export const FloatingMenu: React.FC<FloatingMenuProps> = ({
  items,
  mainIcon = 'add',
  position = { bottom: 24, right: 24 },
  variant = 'primary',
  size = 'lg',
}) => {
  const [isOpen, setIsOpen] = React.useState(false);
  
  const rotation = useSharedValue(0);
  const scale = useSharedValue(1);
  const menuOpacity = useSharedValue(0);

  const sizeMap = {
    sm: { main: 48, item: 40, spacing: 60 },
    md: { main: 56, item: 44, spacing: 70 },
    lg: { main: 64, item: 48, spacing: 80 },
  };

  const dimensions = sizeMap[size];

  const gradientMap = {
    primary: AdvancedTheme.colors.primary.gradient,
    secondary: AdvancedTheme.colors.secondary.gradient,
    ai: AdvancedTheme.colors.ai.gradient,
  };

  const gradientColors = gradientMap[variant];

  const toggleMenu = () => {
    const newIsOpen = !isOpen;
    setIsOpen(newIsOpen);

    if (newIsOpen) {
      rotation.value = withSpring(45);
      menuOpacity.value = withTiming(1, { duration: 200 });
      scale.value = withSpring(1.1, {}, () => {
        scale.value = withSpring(1);
      });
    } else {
      rotation.value = withSpring(0);
      menuOpacity.value = withTiming(0, { duration: 200 });
      scale.value = withSpring(0.9, {}, () => {
        scale.value = withSpring(1);
      });
    }
  };

  const mainButtonStyle = useAnimatedStyle(() => ({
    transform: [
      { rotate: `${rotation.value}deg` },
      { scale: scale.value },
    ],
  }));

  const renderMenuItem = (item: MenuItem, index: number) => {
    const itemScale = useSharedValue(0);
    const itemOpacity = useSharedValue(0);

    React.useEffect(() => {
      if (isOpen) {
        const delay = index * 50;
        setTimeout(() => {
          itemScale.value = withSpring(1);
          itemOpacity.value = withTiming(1, { duration: 200 });
        }, delay);
      } else {
        itemScale.value = withSpring(0);
        itemOpacity.value = withTiming(0, { duration: 150 });
      }
    }, [isOpen]);

    const itemStyle = useAnimatedStyle(() => {
      const translateY = interpolate(
        itemScale.value,
        [0, 1],
        [20, -(dimensions.spacing * (index + 1))],
        Extrapolate.CLAMP
      );

      return {
        transform: [
          { translateY },
          { scale: itemScale.value },
        ],
        opacity: itemOpacity.value,
      };
    });

    const handlePress = () => {
      itemScale.value = withSpring(0.9, {}, () => {
        itemScale.value = withSpring(1);
      });
      
      setTimeout(() => {
        item.onPress();
        toggleMenu();
      }, 100);
    };

    return (
      <Animated.View
        key={item.id}
        style={[
          {
            position: 'absolute',
            alignItems: 'center',
          },
          itemStyle,
        ]}
      >
        {/* Label */}
        <View
          style={{
            backgroundColor: 'rgba(0, 0, 0, 0.8)',
            paddingHorizontal: 12,
            paddingVertical: 6,
            borderRadius: 16,
            marginBottom: 8,
            right: dimensions.item + 16,
          }}
        >
          <Typography
            variant="caption"
            style={{ color: 'white', fontWeight: '500' }}
          >
            {item.label}
          </Typography>
        </View>

        {/* Button */}
        <AnimatedTouchableOpacity
          style={{
            width: dimensions.item,
            height: dimensions.item,
            borderRadius: dimensions.item / 2,
            justifyContent: 'center',
            alignItems: 'center',
            backgroundColor: item.color || AdvancedTheme.colors.neutral[100],
            ...AdvancedTheme.shadows.lg,
          }}
          onPress={handlePress}
          activeOpacity={0.8}
        >
          <Icon
            name={item.icon}
            size={20}
            color={AdvancedTheme.colors.neutral[700]}
          />
        </AnimatedTouchableOpacity>
      </Animated.View>
    );
  };

  return (
    <View
      style={{
        position: 'absolute',
        ...position,
        width: dimensions.main,
        height: dimensions.main,
        zIndex: 1000,
      }}
    >
      {/* Menu Items */}
      {items.map(renderMenuItem)}

      {/* Backdrop */}
      <Animated.View
        style={[
          {
            position: 'absolute',
            top: -500,
            left: -500,
            right: -500,
            bottom: -500,
            backgroundColor: 'rgba(0, 0, 0, 0.3)',
            borderRadius: 1000,
          },
          useAnimatedStyle(() => ({
            opacity: menuOpacity.value * 0.5,
            transform: [{ scale: menuOpacity.value * 2 + 1 }],
          })),
        ]}
        pointerEvents={isOpen ? 'auto' : 'none'}
      />

      {/* Main Button */}
      <AnimatedTouchableOpacity
        style={[
          {
            width: dimensions.main,
            height: dimensions.main,
            borderRadius: dimensions.main / 2,
            justifyContent: 'center',
            alignItems: 'center',
            shadowColor: variant === 'primary' 
              ? AdvancedTheme.colors.primary[500]
              : variant === 'ai'
              ? AdvancedTheme.colors.ai.primary
              : AdvancedTheme.colors.secondary[500],
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.3,
            shadowRadius: 8,
            elevation: 8,
          },
          mainButtonStyle,
        ]}
        onPress={toggleMenu}
        activeOpacity={0.9}
      >
        <LinearGradient
          colors={gradientColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            width: dimensions.main,
            height: dimensions.main,
            borderRadius: dimensions.main / 2,
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          <Icon name={mainIcon} size={28} color="white" />
        </LinearGradient>
      </AnimatedTouchableOpacity>
    </View>
  );
};

export default FloatingMenu;