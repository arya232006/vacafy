// src/screens/ComponentShowcaseScreen.tsx
import React, { useState } from 'react';
import {
  View,
  ScrollView,
  Alert,
  Dimensions,
  StatusBar,
} from 'react-native';
import Animated, { 
  useSharedValue,
  useAnimatedScrollHandler,
  FadeInDown,
  SlideInRight,
} from 'react-native-reanimated';
import { 
  PremiumButton,
  PremiumCard,
  AnimatedHeader,
  LoadingSpinner,
  FloatingActionButton,
} from '../components/advanced';
import { Typography } from '../components';
import { AdvancedTheme } from '../styles/advancedTheme';
import Icon from 'react-native-vector-icons/MaterialIcons';

const { width: screenWidth } = Dimensions.get('window');

export default function ComponentShowcaseScreen({ navigation }: any) {
  const [loading, setLoading] = useState(false);
  const scrollY = useSharedValue(0);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.value = event.contentOffset.y;
    },
  });

  const handleLoadingDemo = () => {
    setLoading(true);
    setTimeout(() => setLoading(false), 3000);
  };

  const SectionCard = ({ title, children, delay = 0 }: any) => (
    <Animated.View 
      entering={FadeInDown.delay(delay).duration(600)}
      style={{ marginBottom: 24 }}
    >
      <PremiumCard variant="default" size="lg">
        <Typography variant="h3" style={{ marginBottom: 16, color: AdvancedTheme.colors.neutral[900] }}>
          {title}
        </Typography>
        {children}
      </PremiumCard>
    </Animated.View>
  );

  return (
    <View style={{ 
      flex: 1, 
      backgroundColor: AdvancedTheme.colors.background.secondary 
    }}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      
      <AnimatedHeader
        title="Component Showcase"
        subtitle="Explore all premium UI components"
        scrollY={scrollY}
        height={220}
        gradientColors={AdvancedTheme.colors.ai.gradient}
        rightComponent={
          <PremiumButton
            title="Back"
            variant="glass"
            size="sm"
            onPress={() => navigation.goBack()}
          />
        }
      />

      <Animated.ScrollView
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        style={{ flex: 1 }}
        contentContainerStyle={{ 
          padding: AdvancedTheme.spacing.lg,
          paddingBottom: 120,
        }}
      >
        {/* Button Variants */}
        <SectionCard title="Premium Buttons" delay={200}>
          <View style={{ gap: 12 }}>
            <PremiumButton title="Primary Button" variant="primary" onPress={() => {}} />
            <PremiumButton title="Secondary Button" variant="secondary" onPress={() => {}} />
            <PremiumButton title="AI Button" variant="ai" onPress={() => {}} />
            <PremiumButton title="Glass Button" variant="glass" onPress={() => {}} />
            <PremiumButton title="Outline Button" variant="outline" onPress={() => {}} />
            <PremiumButton title="Ghost Button" variant="ghost" onPress={() => {}} />
            <PremiumButton title="Gradient Button" variant="gradient" onPress={() => {}} />
            
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
              <PremiumButton title="Small" variant="primary" size="sm" onPress={() => {}} />
              <PremiumButton title="Medium" variant="primary" size="md" onPress={() => {}} />
              <PremiumButton title="Large" variant="primary" size="lg" onPress={() => {}} />
            </View>
            
            <PremiumButton 
              title={loading ? "Loading..." : "Test Loading"} 
              variant="ai" 
              loading={loading}
              onPress={handleLoadingDemo}
            />
          </View>
        </SectionCard>

        {/* Card Variants */}
        <SectionCard title="Premium Cards" delay={400}>
          <View style={{ gap: 16 }}>
            <PremiumCard variant="default" size="md">
              <Typography variant="body">Default Card - Clean and minimal design</Typography>
            </PremiumCard>
            
            <PremiumCard variant="gradient" size="md">
              <Typography variant="body" style={{ color: 'white' }}>
                Gradient Card - Eye-catching with beautiful gradients
              </Typography>
            </PremiumCard>
            
            <PremiumCard variant="glass" size="md">
              <Typography variant="body">Glass Card - Modern glassmorphism effect</Typography>
            </PremiumCard>
            
            <PremiumCard variant="premium" size="md">
              <Typography variant="body">Premium Card - Luxury design with elevated shadows</Typography>
            </PremiumCard>
            
            <PremiumCard variant="ai" size="md">
              <Typography variant="body" style={{ color: 'white' }}>
                AI Card - Futuristic design for AI features
              </Typography>
            </PremiumCard>
            
            <PremiumCard variant="hero" size="lg">
              <Typography variant="h3" style={{ marginBottom: 8 }}>Hero Card</Typography>
              <Typography variant="body">
                Perfect for showcasing important content with extra visual impact
              </Typography>
            </PremiumCard>
            
            <PremiumCard variant="floating" size="md">
              <Typography variant="body">
                Floating Card - Dramatic shadows create a floating effect
              </Typography>
            </PremiumCard>
          </View>
        </SectionCard>

        {/* Loading Spinners */}
        <SectionCard title="Loading Animations" delay={600}>
          <View style={{ 
            flexDirection: 'row', 
            flexWrap: 'wrap', 
            gap: 24,
            justifyContent: 'center',
            alignItems: 'center',
            paddingVertical: 16,
          }}>
            <View style={{ alignItems: 'center' }}>
              <LoadingSpinner variant="spinner" size="md" />
              <Typography variant="caption" style={{ marginTop: 8 }}>Spinner</Typography>
            </View>
            
            <View style={{ alignItems: 'center' }}>
              <LoadingSpinner variant="dots" size="md" />
              <Typography variant="caption" style={{ marginTop: 8 }}>Dots</Typography>
            </View>
            
            <View style={{ alignItems: 'center' }}>
              <LoadingSpinner variant="pulse" size="md" />
              <Typography variant="caption" style={{ marginTop: 8 }}>Pulse</Typography>
            </View>
            
            <View style={{ alignItems: 'center' }}>
              <LoadingSpinner variant="wave" size="md" />
              <Typography variant="caption" style={{ marginTop: 8 }}>Wave</Typography>
            </View>
            
            <View style={{ alignItems: 'center' }}>
              <LoadingSpinner variant="gradient" size="md" />
              <Typography variant="caption" style={{ marginTop: 8 }}>Gradient</Typography>
            </View>
          </View>
        </SectionCard>

        {/* Interactive Elements */}
        <SectionCard title="Interactive Elements" delay={800}>
          <View style={{ gap: 16 }}>
            <PremiumCard 
              variant="glass" 
              size="md"
              onPress={() => Alert.alert('Card Pressed', 'This card is interactive!')}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Icon name="touch-app" size={24} color={AdvancedTheme.colors.primary[600]} />
                <Typography variant="body" style={{ marginLeft: 12 }}>
                  Tap this card - it has press animations!
                </Typography>
              </View>
            </PremiumCard>
            
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <PremiumButton 
                title="Success" 
                variant="primary" 
                onPress={() => Alert.alert('Success!', 'Button interaction works perfectly.')}
              />
              <PremiumButton 
                title="Info" 
                variant="secondary" 
                onPress={() => Alert.alert('Info', 'These buttons provide haptic feedback.')}
              />
            </View>
          </View>
        </SectionCard>

        {/* Color Showcase */}
        <SectionCard title="Color System" delay={1000}>
          <View style={{ gap: 12 }}>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{
                width: 40,
                height: 40,
                borderRadius: 8,
                backgroundColor: AdvancedTheme.colors.primary[500],
              }} />
              <View style={{
                width: 40,
                height: 40,
                borderRadius: 8,
                backgroundColor: AdvancedTheme.colors.secondary[500],
              }} />
              <View style={{
                width: 40,
                height: 40,
                borderRadius: 8,
                backgroundColor: AdvancedTheme.colors.ai.primary,
              }} />
              <View style={{
                width: 40,
                height: 40,
                borderRadius: 8,
                backgroundColor: AdvancedTheme.colors.success[500],
              }} />
              <View style={{
                width: 40,
                height: 40,
                borderRadius: 8,
                backgroundColor: AdvancedTheme.colors.warning[500],
              }} />
              <View style={{
                width: 40,
                height: 40,
                borderRadius: 8,
                backgroundColor: AdvancedTheme.colors.danger[500],
              }} />
            </View>
            <Typography variant="caption" style={{ color: AdvancedTheme.colors.neutral[600] }}>
              Primary • Secondary • AI • Success • Warning • Danger
            </Typography>
          </View>
        </SectionCard>
      </Animated.ScrollView>

      {/* Floating Action Buttons */}
      <FloatingActionButton
        icon="favorite"
        variant="danger"
        size="md"
        onPress={() => Alert.alert('Favorite', 'Added to favorites!')}
        position={{ bottom: 160, right: 24 }}
      />
      
      <FloatingActionButton
        icon="share"
        variant="success"
        size="sm"
        onPress={() => Alert.alert('Share', 'Share this showcase!')}
        position={{ bottom: 160, right: 80 }}
      />
    </View>
  );
}