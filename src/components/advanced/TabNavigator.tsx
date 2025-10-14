// src/components/advanced/TabNavigator.tsx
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

interface TabItem {
  key: string;
  label: string;
  icon?: string;
  component: React.ComponentType<any>;
  badge?: number;
}

interface TabNavigatorProps {
  tabs: TabItem[];
  initialTab?: string;
  onTabChange?: (tabKey: string) => void;
  variant?: 'default' | 'premium' | 'minimal';
  tabBarHeight?: number;
}

const AnimatedTouchableOpacity = Animated.createAnimatedComponent(TouchableOpacity);

export const TabNavigator: React.FC<TabNavigatorProps> = ({
  tabs,
  initialTab,
  onTabChange,
  variant = 'premium',
  tabBarHeight = 60,
}) => {
  const [activeTab, setActiveTab] = React.useState(initialTab || tabs[0]?.key);
  const activeIndex = tabs.findIndex(tab => tab.key === activeTab);
  
  const indicatorPosition = useSharedValue(0);
  const tabWidth = screenWidth / tabs.length;

  React.useEffect(() => {
    indicatorPosition.value = withSpring(activeIndex * tabWidth, {
      damping: 20,
      stiffness: 200,
    });
  }, [activeIndex, tabWidth]);

  const handleTabPress = (tabKey: string) => {
    setActiveTab(tabKey);
    onTabChange?.(tabKey);
  };

  const renderTabBar = () => {
    const indicatorStyle = useAnimatedStyle(() => ({
      transform: [{ translateX: indicatorPosition.value }],
    }));

    const getTabBarStyle = () => {
      switch (variant) {
        case 'premium':
          return {
            backgroundColor: 'transparent',
          };
        case 'minimal':
          return {
            backgroundColor: 'transparent',
            borderTopWidth: 1,
            borderTopColor: AdvancedTheme.colors.neutral[200],
          };
        default:
          return {
            backgroundColor: 'white',
            borderTopWidth: 1,
            borderTopColor: AdvancedTheme.colors.neutral[200],
            ...AdvancedTheme.shadows.lg,
          };
      }
    };

    return (
      <View style={{ height: tabBarHeight + 20 }}>
        {variant === 'premium' && (
          <LinearGradient
            colors={AdvancedTheme.colors.primary.gradient}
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
              height: tabBarHeight,
              paddingHorizontal: 8,
              paddingTop: 8,
              borderTopLeftRadius: variant === 'premium' ? 24 : 0,
              borderTopRightRadius: variant === 'premium' ? 24 : 0,
            },
            getTabBarStyle(),
          ]}
        >
          {/* Active Tab Indicator */}
          <Animated.View
            style={[
              {
                position: 'absolute',
                top: variant === 'premium' ? 12 : 8,
                width: tabWidth - 16,
                height: tabBarHeight - 16,
                backgroundColor: variant === 'premium' 
                  ? 'rgba(255, 255, 255, 0.2)'
                  : AdvancedTheme.colors.primary[100],
                borderRadius: 16,
                marginHorizontal: 8,
              },
              indicatorStyle,
            ]}
          />

          {tabs.map((tab, index) => {
            const isActive = tab.key === activeTab;
            const scale = useSharedValue(1);

            const animatedStyle = useAnimatedStyle(() => {
              const scaleValue = interpolate(
                indicatorPosition.value,
                [(index - 1) * tabWidth, index * tabWidth, (index + 1) * tabWidth],
                [0.9, 1.1, 0.9],
                Extrapolate.CLAMP
              );

              return {
                transform: [{ scale: scaleValue }],
              };
            });

            const handlePress = () => {
              scale.value = withSpring(0.9, {}, () => {
                scale.value = withSpring(1);
              });
              runOnJS(handleTabPress)(tab.key);
            };

            return (
              <AnimatedTouchableOpacity
                key={tab.key}
                style={[
                  {
                    flex: 1,
                    alignItems: 'center',
                    justifyContent: 'center',
                    paddingVertical: 8,
                  },
                  animatedStyle,
                ]}
                onPress={handlePress}
                activeOpacity={0.8}
              >
                {tab.icon && (
                  <View style={{ position: 'relative' }}>
                    <Icon
                      name={tab.icon}
                      size={24}
                      color={
                        isActive
                          ? variant === 'premium'
                            ? 'white'
                            : AdvancedTheme.colors.primary[600]
                          : variant === 'premium'
                          ? 'rgba(255, 255, 255, 0.6)'
                          : AdvancedTheme.colors.neutral[500]
                      }
                    />
                    
                    {/* Badge */}
                    {tab.badge && tab.badge > 0 && (
                      <View
                        style={{
                          position: 'absolute',
                          top: -4,
                          right: -8,
                          backgroundColor: AdvancedTheme.colors.danger[500],
                          borderRadius: 8,
                          minWidth: 16,
                          height: 16,
                          justifyContent: 'center',
                          alignItems: 'center',
                        }}
                      >
                        <Typography
                          variant="caption"
                          style={{
                            color: 'white',
                            fontSize: 10,
                            fontWeight: 'bold',
                          }}
                        >
                          {tab.badge > 99 ? '99+' : tab.badge}
                        </Typography>
                      </View>
                    )}
                  </View>
                )}

                <Typography
                  variant="caption"
                  style={{
                    color: isActive
                      ? variant === 'premium'
                        ? 'white'
                        : AdvancedTheme.colors.primary[600]
                      : variant === 'premium'
                      ? 'rgba(255, 255, 255, 0.6)'
                      : AdvancedTheme.colors.neutral[500],
                    marginTop: 4,
                    fontWeight: isActive ? '600' : '400',
                  }}
                >
                  {tab.label}
                </Typography>
              </AnimatedTouchableOpacity>
            );
          })}
        </View>
      </View>
    );
  };

  const renderContent = () => {
    const activeTabData = tabs.find(tab => tab.key === activeTab);
    if (!activeTabData) return null;

    const Component = activeTabData.component;
    return <Component />;
  };

  return (
    <View style={{ flex: 1 }}>
      {/* Content Area */}
      <View style={{ flex: 1 }}>
        {renderContent()}
      </View>

      {/* Tab Bar */}
      {renderTabBar()}
    </View>
  );
};

export default TabNavigator;