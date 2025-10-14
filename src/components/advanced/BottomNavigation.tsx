// src/components/advanced/BottomNavigation.tsx
import React from 'react';
import { View, TouchableOpacity, Dimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  interpolate,
  Extrapolate,
  runOnJS,
} from 'react-native-reanimated';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { Typography } from '../Typography';
import { AdvancedTheme } from '../../styles/advancedTheme';

const { width: screenWidth } = Dimensions.get('window');

interface NavigationItem {
  key: string;
  label: string;
  icon: string;
  onPress: () => void;
}

interface BottomNavigationProps {
  items: NavigationItem[];
  activeKey: string;
  variant?: 'default' | 'glass' | 'premium';
}

const AnimatedTouchableOpacity = Animated.createAnimatedComponent(TouchableOpacity);

export const BottomNavigation: React.FC<BottomNavigationProps> = ({
  items,
  activeKey,
  variant = 'premium',
}) => {
  const indicatorPosition = useSharedValue(0);
  const itemWidth = screenWidth / items.length;

  React.useEffect(() => {
    const activeIndex = items.findIndex(item => item.key === activeKey);
    indicatorPosition.value = withSpring(activeIndex * itemWidth, {
      damping: 20,
      stiffness: 200,
    });
  }, [activeKey, itemWidth]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: indicatorPosition.value }],
  }));

  const renderItem = (item: NavigationItem, index: number) => {
    const isActive = item.key === activeKey;
    const scale = useSharedValue(1);

    const animatedStyle = useAnimatedStyle(() => {
      const scaleValue = interpolate(
        indicatorPosition.value,
        [(index - 1) * itemWidth, index * itemWidth, (index + 1) * itemWidth],
        [0.8, 1.1, 0.8],
        Extrapolate.CLAMP
      );

      return {
        transform: [{ scale: scaleValue }],
      };
    });

    const iconAnimatedStyle = useAnimatedStyle(() => {
      const translateY = interpolate(
        indicatorPosition.value,
        [(index - 1) * itemWidth, index * itemWidth, (index + 1) * itemWidth],
        [0, -4, 0],
        Extrapolate.CLAMP
      );

      return {
        transform: [{ translateY }],
      };
    });

    const handlePress = () => {
      scale.value = withSpring(0.9, {}, () => {
        scale.value = withSpring(1);
      });
      runOnJS(item.onPress)();
    };

    return (
      <AnimatedTouchableOpacity
        key={item.key}
        style={[
          {
            flex: 1,
            alignItems: 'center',
            paddingVertical: 12,
          },
          animatedStyle,
        ]}
        onPress={handlePress}
        activeOpacity={0.8}
      >
        <Animated.View
          style={[
            {
              padding: 8,
              borderRadius: 12,
              backgroundColor: isActive 
                ? 'rgba(255, 255, 255, 0.2)' 
                : 'transparent',
            },
            iconAnimatedStyle,
          ]}
        >
          <Icon 
            name={item.icon} 
            size={24} 
            color={isActive ? 'white' : 'rgba(255, 255, 255, 0.6)'} 
          />
        </Animated.View>
        
        <Typography 
          variant="caption" 
          style={{ 
            color: isActive ? 'white' : 'rgba(255, 255, 255, 0.6)',
            marginTop: 4,
            fontWeight: isActive ? '600' : '400',
          }}
        >
          {item.label}
        </Typography>
      </AnimatedTouchableOpacity>
    );
  };

  const containerStyle = React.useMemo(() => {
    switch (variant) {
      case 'glass':
        return {
          backgroundColor: 'rgba(255, 255, 255, 0.1)',
          borderTopWidth: 1,
          borderTopColor: 'rgba(255, 255, 255, 0.2)',
        };
      case 'premium':
        return {
          backgroundColor: 'transparent',
        };
      default:
        return {
          backgroundColor: 'white',
          borderTopWidth: 1,
          borderTopColor: AdvancedTheme.colors.neutral[200],
        };
    }
  }, [variant]);

  return (
    <View style={{
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      paddingBottom: 20,
    }}>
      {variant === 'premium' && (
        <LinearGradient
          colors={AdvancedTheme.colors.primary.gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
          }}
        />
      )}

      <View
        style={[
          {
            flexDirection: 'row',
            paddingTop: 8,
            paddingHorizontal: 16,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            ...AdvancedTheme.shadows.xl,
          },
          containerStyle,
        ]}
      >
        {/* Active Indicator */}
        <Animated.View
          style={[
            {
              position: 'absolute',
              top: 0,
              width: itemWidth,
              height: 4,
              backgroundColor: variant === 'default' 
                ? AdvancedTheme.colors.primary[500]
                : 'rgba(255, 255, 255, 0.8)',
              borderRadius: 2,
            },
            indicatorStyle,
          ]}
        />

        {items.map(renderItem)}
      </View>
    </View>
  );
};

export default BottomNavigation;