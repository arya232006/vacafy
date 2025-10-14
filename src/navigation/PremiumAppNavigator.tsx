// src/navigation/PremiumAppNavigator.tsx
import React, { useState } from 'react';
import { NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { View } from 'react-native';

// Import your premium screens
import { 
  PremiumHomeScreen, 
  PremiumAuthScreen, 
  PremiumAttractionsScreen 
} from '../screens/premium';

// Import existing screens (you can upgrade these gradually)
import ReviewsScreen from '../screens/ReviewsScreen';
import OfferDetailsScreen from '../screens/OfferDetailsScreen';

// Import premium components
import { BottomNavigation, FloatingActionButton } from '../components/advanced';
import { AdvancedTheme } from '../styles/advancedTheme';

const Stack = createStackNavigator();
// Navigation ref to trigger navigation from BottomNavigation onPress handlers
export const premiumNavigationRef = createNavigationContainerRef();

export default function PremiumAppNavigator() {
  const [currentRoute, setCurrentRoute] = useState('Home');

  const navigationItems = [
    {
      key: 'Home',
      label: 'Home',
      icon: 'home',
      onPress: () => {
        // Navigate to Home
        try { (premiumNavigationRef as any)?.navigate('Home'); } catch {}
      }
    },
    {
      key: 'Explore',
      label: 'Explore',
      icon: 'explore',
      onPress: () => {
        // Map Explore to Attractions for now
        try { (premiumNavigationRef as any)?.navigate('Attractions'); } catch {}
      }
    },
    {
      key: 'Attractions',
      label: 'Attractions',
      icon: 'location-on',
      onPress: () => {
        // Navigate to Attractions
        try { (premiumNavigationRef as any)?.navigate('Attractions'); } catch {}
      }
    },
    {
      key: 'Profile',
      label: 'Profile',
      icon: 'person',
      onPress: () => {
        // Map Profile to Auth for now
        try { (premiumNavigationRef as any)?.navigate('Auth'); } catch {}
      }
    },
  ];

  return (
    <NavigationContainer
      onStateChange={(state) => {
        // Update current route based on navigation state
        const currentRouteName = state?.routes[state.index]?.name;
        if (currentRouteName) {
          setCurrentRoute(currentRouteName);
        }
      }}
      ref={premiumNavigationRef}
    >
      <View style={{ flex: 1 }}>
        <Stack.Navigator
          initialRouteName="Home"
          screenOptions={{
            headerShown: false,
            cardStyle: { backgroundColor: AdvancedTheme.colors.background.primary },
          }}
        >
          {/* Auth Screens */}
          <Stack.Screen 
            name="Auth" 
            component={PremiumAuthScreen}
            options={{
              animationTypeForReplace: 'push',
              gestureEnabled: false,
            }}
          />

          {/* Main App Screens */}
          <Stack.Screen 
            name="Home" 
            component={PremiumHomeScreen}
            options={{
              gestureEnabled: true,
              gestureDirection: 'horizontal',
            }}
          />
          
          <Stack.Screen 
            name="Attractions" 
            component={PremiumAttractionsScreen}
            options={{
              gestureEnabled: true,
              gestureDirection: 'horizontal',
            }}
          />

          {/* Existing screens (can be upgraded later) */}
          <Stack.Screen 
            name="Reviews" 
            component={ReviewsScreen}
            options={{
              gestureEnabled: true,
              gestureDirection: 'horizontal',
            }}
          />
          
          <Stack.Screen 
            name="OfferDetails" 
            component={OfferDetailsScreen}
            options={{
              gestureEnabled: true,
              gestureDirection: 'horizontal',
            }}
          />
        </Stack.Navigator>

        {/* Bottom Navigation - Only show on main screens */}
        {['Home', 'Explore', 'Attractions', 'Profile'].includes(currentRoute) && (
          <BottomNavigation
            items={navigationItems}
            activeKey={currentRoute}
            variant="premium"
          />
        )}

        {/* Floating Action Button - Show on specific screens */}
        {currentRoute === 'Home' && (
          <FloatingActionButton
            icon="add"
            variant="ai"
            size="lg"
            onPress={() => {
              // Handle quick action (e.g., create new trip)
              console.log('Quick action pressed');
            }}
            position={{ bottom: 100, right: 24 }}
          />
        )}

        {currentRoute === 'Attractions' && (
          <FloatingActionButton
            icon="search"
            variant="secondary"
            size="md"
            onPress={() => {
              // Handle search action
              console.log('Search action pressed');
            }}
            position={{ bottom: 100, right: 24 }}
          />
        )}
      </View>
    </NavigationContainer>
  );
}

// Usage example for integrating with your existing App.tsx:
/*
import PremiumAppNavigator from './src/navigation/PremiumAppNavigator';

export default function App() {
  return <PremiumAppNavigator />;
}
*/