// App.tsx
import React, { useEffect, useState, useMemo } from "react";
import { View, ActivityIndicator, Text } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import client, { api, setAuthToken } from "./src/api/client";
// Import premium screens
import { 
  PremiumAuthScreen, 
  PremiumHomeScreen, 
  PremiumAttractionsScreen 
} from "./src/screens/premium";
// Import remaining original screens (to be upgraded later)
import ReviewsScreen from "./src/screens/ReviewsScreen";
import ExploreScreen from "./src/screens/ExploreScreen";
import BookingScreen from "./src/screens/BookingScreen";
import OfferDetailsScreen from "./src/screens/OfferDetailsScreen";
// Import demo screen
import AdvancedComponentsDemo from "./src/screens/AdvancedComponentsDemo";


import { AuthContext } from "./src/context/AuthContext"; // <-- use the shared context
import { StripeProvider } from "@stripe/stripe-react-native";

// NOTE: TOKEN_KEY must match the key used in src/api/client.ts
const TOKEN_KEY = "vacafy_token";

const Stack = createNativeStackNavigator();

function AuthStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Landing" component={LandingPage} />
      <Stack.Screen name="Auth" component={PremiumAuthScreen} />
    </Stack.Navigator>
  );
}

function MainStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Home" component={PremiumHomeScreen} />
      <Stack.Screen name="Explore" component={ExploreScreen} />
      <Stack.Screen name="Reviews" component={ReviewsScreen} />
      <Stack.Screen name="Booking" component={BookingScreen} />
      <Stack.Screen name="Attractions" component={PremiumAttractionsScreen} />
      <Stack.Screen name="OfferDetails" component={OfferDetailsScreen} />
      <Stack.Screen name="ComponentDemo" component={AdvancedComponentsDemo} />
    </Stack.Navigator>
  );
}

export default function App() {
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true); // app startup restore
  const [authBusy, setAuthBusy] = useState(false); // during signIn/signOut
  const [stripePk, setStripePk] = useState<string | null>(null);
  const [paymentsReady, setPaymentsReady] = useState<boolean>(false);

  // restore token on startup (safer)
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        // Try to fetch Stripe publishable key (optional)
        try {
          const resp = await api.getStripePublishableKey();
          const pk = (resp?.data ?? resp)?.publishableKey;
          if (mounted) setStripePk(pk || null);
        } catch {
          if (mounted) setStripePk(null);
        }
        // Also fetch payments-config to know if payments are available
        try {
          const resp2 = await api.getPaymentsConfig();
          const ok = !!((resp2?.data ?? resp2)?.stripeAvailable);
          if (mounted) setPaymentsReady(ok);
        } catch {
          if (mounted) setPaymentsReady(false);
        }
        const stored = await AsyncStorage.getItem(TOKEN_KEY);
        if (!mounted) return;

        if (stored) {
          setToken(stored);
          // ensure client header is set as well (use setAuthToken if available)
          try {
            await setAuthToken(stored);
          } catch (e) {
            // fallback: set header directly if setAuthToken not available or fails
            try {
              (client.defaults.headers as any).common = {
                ...(client.defaults.headers as any).common,
                Authorization: `Bearer ${stored}`,
              };
            } catch {}
          }
        } else {
          setToken(null);
        }
      } catch (err) {
        console.warn("Failed to restore token from storage", err);
        setToken(null);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const signIn = async (username: string, password: string) => {
    setAuthBusy(true);
    try {
      const res = await api.login(username, password);
      // support both axios response and direct payload shapes
      const payload = (res && (res.data ?? res)) as any;
      const newToken = payload?.access_token ?? payload?.token ?? payload?.accessToken;
      if (!newToken) {
        throw new Error("Login succeeded but no token returned");
      }
      // persist and set header
      await setAuthToken(newToken);
      setToken(newToken);
    } catch (err: any) {
      console.error("Login failed", err?.response?.data ?? err?.message);
      throw err; // rethrow so UI (AuthScreen) can surface error
    } finally {
      setAuthBusy(false);
    }
  };

  const signOut = async () => {
    setAuthBusy(true);
    try {
      await setAuthToken(null);
      setToken(null);
    } finally {
      setAuthBusy(false);
    }
  };

  const authContextValue = useMemo(
    () => ({
      token,
      loading: loading || authBusy,
      signIn,
      signOut,
    }),
    [token, loading, authBusy]
  );

  if (loading) {
    // Splash while restoring token
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator size="large" />
        <Text style={{ marginTop: 12 }}>Starting Vacafy...</Text>
      </View>
    );
  }

  const appTree = (
      <AuthContext.Provider value={authContextValue}>
        <NavigationContainer>
          {token ? <MainStack /> : <AuthStack />}
        </NavigationContainer>
      </AuthContext.Provider>
  );

  if (stripePk) {
    return <StripeProvider publishableKey={stripePk}>{appTree}</StripeProvider>;
  }
  // No Stripe: run the app normally; screens can provide mock pay flow
  return appTree;
}
