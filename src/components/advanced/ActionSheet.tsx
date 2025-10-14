// src/components/advanced/ActionSheet.tsx
import React from 'react';
import { View, Modal, TouchableWithoutFeedback, Dimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  runOnJS,
} from 'react-native-reanimated';
import { BlurView } from '@react-native-community/blur';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { Typography } from '../Typography';
import { PremiumButton } from './PremiumButton';
import { AdvancedTheme } from '../../styles/advancedTheme';

const { height: screenHeight } = Dimensions.get('window');

interface ActionItem {
  id: string;
  label: string;
  icon?: string;
  onPress: () => void;
  variant?: 'default' | 'danger' | 'success' | 'warning';
  disabled?: boolean;
}

interface ActionSheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  actions: ActionItem[];
  cancelLabel?: string;
  variant?: 'default' | 'premium';
}

export const ActionSheet: React.FC<ActionSheetProps> = ({
  visible,
  onClose,
  title,
  subtitle,
  actions,
  cancelLabel = 'Cancel',
  variant = 'premium',
}) => {
  const translateY = useSharedValue(screenHeight);
  const backdropOpacity = useSharedValue(0);
  const scale = useSharedValue(0.9);

  React.useEffect(() => {
    if (visible) {
      translateY.value = withSpring(0, {
        damping: 20,
        stiffness: 200,
      });
      backdropOpacity.value = withTiming(1, { duration: 300 });
      scale.value = withSpring(1);
    } else {
      translateY.value = withTiming(screenHeight, { duration: 250 });
      backdropOpacity.value = withTiming(0, { duration: 250 });
      scale.value = withTiming(0.9);
    }
  }, [visible]);

  const handleClose = () => {
    translateY.value = withTiming(screenHeight, { duration: 250 }, () => {
      runOnJS(onClose)();
    });
    backdropOpacity.value = withTiming(0, { duration: 250 });
  };

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  const containerStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));

  const getVariantColors = (actionVariant: string) => {
    switch (actionVariant) {
      case 'danger':
        return {
          color: AdvancedTheme.colors.danger[600],
          backgroundColor: AdvancedTheme.colors.danger[50],
        };
      case 'success':
        return {
          color: AdvancedTheme.colors.success[600],
          backgroundColor: AdvancedTheme.colors.success[50],
        };
      case 'warning':
        return {
          color: AdvancedTheme.colors.warning[600],
          backgroundColor: AdvancedTheme.colors.warning[50],
        };
      default:
        return {
          color: AdvancedTheme.colors.neutral[700],
          backgroundColor: AdvancedTheme.colors.neutral[50],
        };
    }
  };

  const renderActionItem = (action: ActionItem, index: number) => {
    const colors = getVariantColors(action.variant || 'default');
    const itemScale = useSharedValue(1);

    const handlePress = () => {
      itemScale.value = withSpring(0.95, {}, () => {
        itemScale.value = withSpring(1);
      });
      
      setTimeout(() => {
        action.onPress();
        handleClose();
      }, 100);
    };

    const itemStyle = useAnimatedStyle(() => ({
      transform: [{ scale: itemScale.value }],
    }));

    return (
      <Animated.View
        key={action.id}
        style={[
          {
            marginBottom: 8,
          },
          itemStyle,
        ]}
      >
        <PremiumButton
          title={action.label}
          variant="ghost"
          size="lg"
          fullWidth
          disabled={action.disabled}
          onPress={handlePress}
          style={{
            backgroundColor: colors.backgroundColor,
            borderColor: 'transparent',
            justifyContent: 'flex-start',
            paddingHorizontal: 20,
          }}
        />
      </Animated.View>
    );
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
    >
      {/* Backdrop */}
      <TouchableWithoutFeedback onPress={handleClose}>
        <Animated.View
          style={[
            {
              flex: 1,
              backgroundColor: 'rgba(0, 0, 0, 0.5)',
            },
            backdropStyle,
          ]}
        >
          <BlurView
            style={{ flex: 1 }}
            blurType="dark"
            blurAmount={10}
          />
        </Animated.View>
      </TouchableWithoutFeedback>

      {/* Action Sheet Container */}
      <Animated.View
        style={[
          {
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            paddingHorizontal: 16,
            paddingBottom: 34, // Safe area bottom
          },
          containerStyle,
        ]}
      >
        {/* Main Actions */}
        <View
          style={{
            backgroundColor: variant === 'premium' ? 'transparent' : 'white',
            borderRadius: 20,
            padding: 16,
            marginBottom: 8,
            overflow: 'hidden',
          }}
        >
          {variant === 'premium' && (
            <BlurView
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
              }}
              blurType="light"
              blurAmount={20}
            />
          )}

          {variant === 'premium' && (
            <LinearGradient
              colors={['rgba(255, 255, 255, 0.2)', 'rgba(255, 255, 255, 0.1)']}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
              }}
            />
          )}

          {/* Header */}
          {(title || subtitle) && (
            <View style={{ marginBottom: 16, alignItems: 'center' }}>
              {title && (
                <Typography
                  variant="h3"
                  style={{
                    color: variant === 'premium' ? 'white' : AdvancedTheme.colors.neutral[900],
                    textAlign: 'center',
                    marginBottom: 4,
                  }}
                >
                  {title}
                </Typography>
              )}
              {subtitle && (
                <Typography
                  variant="body"
                  style={{
                    color: variant === 'premium' 
                      ? 'rgba(255, 255, 255, 0.8)' 
                      : AdvancedTheme.colors.neutral[600],
                    textAlign: 'center',
                  }}
                >
                  {subtitle}
                </Typography>
              )}
            </View>
          )}

          {/* Action Items */}
          {actions.map(renderActionItem)}
        </View>

        {/* Cancel Button */}
        <View
          style={{
            backgroundColor: variant === 'premium' ? 'transparent' : 'white',
            borderRadius: 20,
            overflow: 'hidden',
          }}
        >
          {variant === 'premium' && (
            <BlurView
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
              }}
              blurType="light"
              blurAmount={20}
            />
          )}

          <PremiumButton
            title={cancelLabel}
            variant={variant === 'premium' ? 'glass' : 'ghost'}
            size="lg"
            fullWidth
            onPress={handleClose}
            style={{
              backgroundColor: variant === 'premium' 
                ? 'rgba(255, 255, 255, 0.1)' 
                : AdvancedTheme.colors.neutral[50],
              margin: 16,
            }}
          />
        </View>
      </Animated.View>
    </Modal>
  );
};

export default ActionSheet;