// src/screens/AdvancedComponentsDemo.tsx
import React, { useState } from 'react';
import { View, Alert, ScrollView } from 'react-native';
import {
  PremiumButton,
  PremiumCard,
  SwipeableCard,
  AnimatedInput,
  PullToRefresh,
  NeumorphicCard,
  GlassmorphicContainer,
  ParallaxScrollView,
  TabNavigator,
  ActionSheet,
  FloatingMenu,
  FloatingActionButton,
} from '../components/advanced';
import { Typography } from '../components';
import { AdvancedTheme } from '../styles/advancedTheme';
import Icon from 'react-native-vector-icons/MaterialIcons';

export default function AdvancedComponentsDemo({ navigation }: any) {
  const [refreshing, setRefreshing] = useState(false);
  const [actionSheetVisible, setActionSheetVisible] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [inputError, setInputError] = useState('');

  const handleRefresh = async () => {
    setRefreshing(true);
    await new Promise<void>(resolve => setTimeout(resolve, 2000));
    setRefreshing(false);
    Alert.alert('Refreshed!', 'Content has been updated');
  };

  const handleSwipeLeft = () => {
    Alert.alert('Swiped Left', 'Archive action triggered');
  };

  const handleSwipeRight = () => {
    Alert.alert('Swiped Right', 'Favorite action triggered');
  };

  const validateInput = (value: string) => {
    if (value.length < 3) {
      setInputError('Minimum 3 characters required');
    } else {
      setInputError('');
    }
  };

  const actionSheetActions = [
    {
      id: '1',
      label: 'Edit Profile',
      icon: 'edit',
      onPress: () => Alert.alert('Edit', 'Edit profile selected'),
    },
    {
      id: '2',
      label: 'Share',
      icon: 'share',
      onPress: () => Alert.alert('Share', 'Share option selected'),
      variant: 'success' as const,
    },
    {
      id: '3',
      label: 'Delete',
      icon: 'delete',
      onPress: () => Alert.alert('Delete', 'Delete option selected'),
      variant: 'danger' as const,
    },
  ];

  const floatingMenuItems = [
    {
      id: '1',
      label: 'Camera',
      icon: 'camera-alt',
      onPress: () => Alert.alert('Camera', 'Camera opened'),
      color: AdvancedTheme.colors.primary[500],
    },
    {
      id: '2',
      label: 'Gallery',
      icon: 'photo-library',
      onPress: () => Alert.alert('Gallery', 'Gallery opened'),
      color: AdvancedTheme.colors.secondary[500],
    },
    {
      id: '3',
      label: 'Document',
      icon: 'description',
      onPress: () => Alert.alert('Document', 'Document picker opened'),
      color: AdvancedTheme.colors.ai.primary,
    },
  ];

  // Tab Navigator Example
  const ExploreTab = () => (
    <ScrollView style={{ flex: 1, padding: 16 }}>
      <Typography variant="h2" style={{ marginBottom: 16 }}>Explore Tab</Typography>
      <PremiumCard variant="gradient" size="lg">
        <Typography variant="body" style={{ color: 'white' }}>
          This is the explore tab content with a beautiful gradient card.
        </Typography>
      </PremiumCard>
    </ScrollView>
  );

  const FavoritesTab = () => (
    <ScrollView style={{ flex: 1, padding: 16 }}>
      <Typography variant="h2" style={{ marginBottom: 16 }}>Favorites Tab</Typography>
      <NeumorphicCard variant="raised" size="lg">
        <Typography variant="body">
          This is the favorites tab with a neumorphic design card.
        </Typography>
      </NeumorphicCard>
    </ScrollView>
  );

  const ProfileTab = () => (
    <ScrollView style={{ flex: 1, padding: 16 }}>
      <Typography variant="h2" style={{ marginBottom: 16 }}>Profile Tab</Typography>
      <GlassmorphicContainer intensity="high" tint="primary">
        <View style={{ padding: 20 }}>
          <Typography variant="body" style={{ color: 'white' }}>
            This is the profile tab with a glassmorphic container.
          </Typography>
        </View>
      </GlassmorphicContainer>
    </ScrollView>
  );

  const tabs = [
    { key: 'explore', label: 'Explore', icon: 'explore', component: ExploreTab },
    { key: 'favorites', label: 'Favorites', icon: 'favorite', component: FavoritesTab, badge: 3 },
    { key: 'profile', label: 'Profile', icon: 'person', component: ProfileTab },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: AdvancedTheme.colors.background.secondary }}>
      <ParallaxScrollView
        headerHeight={250}
        gradientColors={AdvancedTheme.colors.ai.gradient}
        headerComponent={
          <View style={{ alignItems: 'center', justifyContent: 'center', flex: 1 }}>
            <Icon name="widgets" size={60} color="white" style={{ marginBottom: 16 }} />
            <Typography variant="h1" style={{ color: 'white', textAlign: 'center' }}>
              Advanced Components
            </Typography>
            <Typography variant="body" style={{ color: 'rgba(255,255,255,0.8)', textAlign: 'center' }}>
              Premium UI components showcase
            </Typography>
          </View>
        }
      >
        <PullToRefresh onRefresh={handleRefresh} refreshing={refreshing}>
          <View style={{ padding: 16, paddingBottom: 100 }}>
            
            {/* Animated Input Section */}
            <View style={{ marginBottom: 32 }}>
              <Typography variant="h3" style={{ marginBottom: 16 }}>Animated Inputs</Typography>
              
              <AnimatedInput
                label="Email Address"
                icon="email"
                value={inputValue}
                onChangeText={(text) => {
                  setInputValue(text);
                  validateInput(text);
                }}
                error={inputError}
                placeholder="Enter your email"
                variant="premium"
              />
              
              <AnimatedInput
                label="Password"
                icon="lock"
                placeholder="Enter password"
                secureTextEntry
                variant="glass"
              />
            </View>

            {/* Swipeable Cards Section */}
            <View style={{ marginBottom: 32 }}>
              <Typography variant="h3" style={{ marginBottom: 16 }}>Swipeable Cards</Typography>
              
              <SwipeableCard
                leftAction={{
                  icon: 'archive',
                  color: 'white',
                  backgroundColor: AdvancedTheme.colors.warning[500],
                  onPress: handleSwipeLeft,
                }}
                rightAction={{
                  icon: 'favorite',
                  color: 'white',
                  backgroundColor: AdvancedTheme.colors.danger[500],
                  onPress: handleSwipeRight,
                }}
                style={{ marginBottom: 16 }}
              >
                <PremiumCard variant="premium" size="lg">
                  <Typography variant="h4" style={{ marginBottom: 8 }}>Swipe Me!</Typography>
                  <Typography variant="body">
                    Swipe left to archive or right to favorite this card.
                  </Typography>
                </PremiumCard>
              </SwipeableCard>
            </View>

            {/* Neumorphic Design Section */}
            <View style={{ marginBottom: 32 }}>
              <Typography variant="h3" style={{ marginBottom: 16 }}>Neumorphic Design</Typography>
              
              <View style={{ flexDirection: 'row', gap: 16, marginBottom: 16 }}>
                <NeumorphicCard variant="raised" size="md" style={{ flex: 1 }}>
                  <View style={{ alignItems: 'center' }}>
                    <Icon name="trending-up" size={32} color={AdvancedTheme.colors.success[500]} />
                    <Typography variant="caption" style={{ marginTop: 8 }}>Raised</Typography>
                  </View>
                </NeumorphicCard>
                
                <NeumorphicCard variant="pressed" size="md" style={{ flex: 1 }}>
                  <View style={{ alignItems: 'center' }}>
                    <Icon name="trending-down" size={32} color={AdvancedTheme.colors.danger[500]} />
                    <Typography variant="caption" style={{ marginTop: 8 }}>Pressed</Typography>
                  </View>
                </NeumorphicCard>
                
                <NeumorphicCard variant="flat" size="md" style={{ flex: 1 }}>
                  <View style={{ alignItems: 'center' }}>
                    <Icon name="trending-flat" size={32} color={AdvancedTheme.colors.neutral[500]} />
                    <Typography variant="caption" style={{ marginTop: 8 }}>Flat</Typography>
                  </View>
                </NeumorphicCard>
              </View>
            </View>

            {/* Glassmorphic Containers */}
            <View style={{ marginBottom: 32 }}>
              <Typography variant="h3" style={{ marginBottom: 16 }}>Glassmorphic Containers</Typography>
              
              <GlassmorphicContainer intensity="high" tint="primary" style={{ marginBottom: 16 }}>
                <View style={{ padding: 20 }}>
                  <Typography variant="h4" style={{ color: 'white', marginBottom: 8 }}>
                    Primary Glass
                  </Typography>
                  <Typography variant="body" style={{ color: 'rgba(255,255,255,0.8)' }}>
                    High intensity glassmorphism with primary tint
                  </Typography>
                </View>
              </GlassmorphicContainer>
              
              <GlassmorphicContainer intensity="medium" tint="dark">
                <View style={{ padding: 20 }}>
                  <Typography variant="h4" style={{ color: 'white', marginBottom: 8 }}>
                    Dark Glass
                  </Typography>
                  <Typography variant="body" style={{ color: 'rgba(255,255,255,0.8)' }}>
                    Medium intensity with dark tint
                  </Typography>
                </View>
              </GlassmorphicContainer>
            </View>

            {/* Tab Navigator Section */}
            <View style={{ marginBottom: 32 }}>
              <Typography variant="h3" style={{ marginBottom: 16 }}>Tab Navigator</Typography>
              
              <View style={{ height: 300, borderRadius: 16, overflow: 'hidden' }}>
                <TabNavigator
                  tabs={tabs}
                  variant="premium"
                  onTabChange={(tabKey) => console.log('Tab changed to:', tabKey)}
                />
              </View>
            </View>

            {/* Action Controls */}
            <View style={{ marginBottom: 32 }}>
              <Typography variant="h3" style={{ marginBottom: 16 }}>Interactive Controls</Typography>
              
              <PremiumButton
                title="Show Action Sheet"
                variant="ai"
                size="lg"
                fullWidth
                onPress={() => setActionSheetVisible(true)}
              />
            </View>

          </View>
        </PullToRefresh>
      </ParallaxScrollView>

      {/* Action Sheet */}
      <ActionSheet
        visible={actionSheetVisible}
        onClose={() => setActionSheetVisible(false)}
        title="Choose Action"
        subtitle="Select an option from the menu below"
        actions={actionSheetActions}
        variant="premium"
      />

      {/* Floating Menu */}
      <FloatingMenu
        items={floatingMenuItems}
        mainIcon="add"
        variant="ai"
        position={{ bottom: 24, right: 24 }}
      />

      {/* Additional Floating Action Button */}
      <FloatingActionButton
        icon="info"
        variant="secondary"
        size="md"
        onPress={() => Alert.alert('Info', 'This is an info button!')}
        position={{ bottom: 24, left: 24 }}
      />
    </View>
  );
}