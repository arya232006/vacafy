// src/screens/PremiumHomeScreen.tsx
import React, { useContext, useEffect, useState } from "react";
import {
  View,
  FlatList,
  RefreshControl,
  TouchableOpacity,
  Alert,
  ScrollView,
  Dimensions,
  StatusBar,
} from "react-native";
import { AuthContext } from "../context/AuthContext";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { api } from "../api/client";
import { 
  PremiumButton, 
  PremiumCard, 
  AnimatedHeader,
  LoadingSpinner 
} from "../components/advanced";
import { Typography } from "../components";
import LinearGradient from 'react-native-linear-gradient';
import Animated, { 
  useSharedValue, 
  useAnimatedScrollHandler,
  useAnimatedStyle,
  interpolate,
  Extrapolate
} from 'react-native-reanimated';
import { AdvancedTheme } from "../styles/advancedTheme";

const { width: screenWidth } = Dimensions.get('window');

export default function PremiumHomeScreen({ navigation }: any) {
  const { token, signOut } = useContext(AuthContext);
  const [trips, setTrips] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [suggestCity, setSuggestCity] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState<boolean>(false);

  const scrollY = useSharedValue(0);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.value = event.contentOffset.y;
    },
  });

  async function loadTrips() {
    setLoading(true);
    try {
      const res = await api.getTrips();
      const data = res?.data ?? res;
      setTrips(Array.isArray(data) ? data : []);
    } catch (err: any) {
      console.error("Error fetching trips:", err);
      Alert.alert("Error", "Could not load trips. See console for details.");
      setTrips([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTrips();
    (async () => {
      try {
        const lastCity = await AsyncStorage.getItem("lastAttractionsCity");
        if (lastCity) {
          setSuggestCity(lastCity);
          await loadAttractionSuggestions(lastCity);
        }
      } catch {}
    })();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await loadTrips();
      if (suggestCity) {
        await loadAttractionSuggestions(suggestCity);
      }
    } finally {
      setRefreshing(false);
    }
  };

  async function loadAttractionSuggestions(city: string) {
    try {
      setLoadingSuggestions(true);
      const res = await api.getAttractions(city, { pageSize: 5, pretty: true });
      const data = res?.data ?? res;
      setSuggestions(data?.attractions ?? []);
    } catch (e) {
      setSuggestions([]);
    } finally {
      setLoadingSuggestions(false);
    }
  }

  const createDummyTrip = async () => {
    try {
      const payload = {
        destination: "Test Destination",
        startDate: new Date().toISOString().slice(0, 10),
        endDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
        activities: ["Sightseeing"],
        createdBy: "tester",
      };
      const res = await api.createTrip(payload);
      Alert.alert("Trip created", "A dummy trip was added.");
      await loadTrips();
    } catch (err: any) {
      console.error("Failed to create dummy trip", err);
      Alert.alert("Error", err?.response?.data?.detail ?? err?.message ?? "Could not create trip");
    }
  };

  const renderTripCard = ({ item, index }: { item: any; index: number }) => {
    const id = item.id ?? item._id;
    
    const cardAnimatedStyle = useAnimatedStyle(() => {
      const inputRange = [
        (index - 1) * 200,
        index * 200,
        (index + 1) * 200,
      ];
      
      const scale = interpolate(
        scrollY.value,
        inputRange,
        [0.8, 1, 0.8],
        Extrapolate.CLAMP
      );
      
      const opacity = interpolate(
        scrollY.value,
        inputRange,
        [0.6, 1, 0.6],
        Extrapolate.CLAMP
      );
      
      return {
        transform: [{ scale }],
        opacity,
      };
    });

    return (
      <Animated.View style={[{ marginBottom: 20 }, cardAnimatedStyle]}>
        <PremiumCard
          variant="premium"
          size="lg"
          onPress={() => navigation.navigate("Reviews", { tripId: id })}
        >
          <LinearGradient
            colors={['#667eea', '#764ba2']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: 4,
              borderRadius: 2,
            }}
          />
          
          <View style={{ marginTop: 8 }}>
            <Typography variant="h3" style={{ marginBottom: 8, color: AdvancedTheme.colors.neutral[900] }}>
              {item.destination ?? "Unknown destination"}
            </Typography>
            
            <Typography variant="body" style={{ marginBottom: 16, color: AdvancedTheme.colors.neutral[600] }}>
              {item.startDate ? `From: ${formatDate(item.startDate)}` : ""}
              {item.endDate ? ` → ${formatDate(item.endDate)}` : ""}
            </Typography>
            
            <View style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}>
              <View style={{
                backgroundColor: AdvancedTheme.colors.primary[50],
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 20,
              }}>
                <Typography variant="caption" style={{ color: AdvancedTheme.colors.primary[700] }}>
                  {item.activities?.length || 0} activities
                </Typography>
              </View>
              
              <PremiumButton 
                title="View Reviews" 
                variant="outline"
                size="sm"
                onPress={() => navigation.navigate("Reviews", { tripId: id })} 
              />
            </View>
          </View>
        </PremiumCard>
      </Animated.View>
    );
  };

  const renderSuggestionCard = ({ item }: { item: any }) => (
    <TouchableOpacity
      style={{
        width: 280,
        marginRight: 16,
      }}
      onPress={() => navigation.navigate("OfferDetails", { offer: item, kind: "attraction" })}
    >
      <PremiumCard variant="glass" size="md">
        <Typography variant="body" style={{ fontWeight: '600', marginBottom: 8 }} numberOfLines={1}>
          {item.name}
        </Typography>
        <View style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}>
          <Typography variant="caption" numberOfLines={1}>
            {item.rating ? `⭐ ${item.rating}` : ""}
          </Typography>
          <Typography variant="caption" style={{ fontWeight: '600' }}>
            {item.price ? `${item.price} ${item.currency || "USD"}` : "Price varies"}
          </Typography>
        </View>
      </PremiumCard>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={{
        flex: 1,
        backgroundColor: AdvancedTheme.colors.background.secondary,
      }}>
        <AnimatedHeader
          title="Vacafy"
          subtitle="Your Travel Companion"
          height={300}
          gradientColors={AdvancedTheme.colors.primary.gradient}
        />
        
        <View style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
        }}>
          <LoadingSpinner variant="gradient" size="lg" />
          <Typography variant="body" style={{ marginTop: 16, color: AdvancedTheme.colors.neutral[600] }}>
            Loading your trips...
          </Typography>
        </View>
      </View>
    );
  }

  return (
    <View style={{
      flex: 1,
      backgroundColor: AdvancedTheme.colors.background.secondary,
    }}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      
      <AnimatedHeader
        title="Welcome Back"
        subtitle="Ready for your next adventure?"
        scrollY={scrollY}
        height={250}
        gradientColors={AdvancedTheme.colors.primary.gradient}
        rightComponent={
          signOut ? (
            <PremiumButton
              title="Sign out"
              variant="glass"
              size="sm"
              onPress={() => signOut()}
            />
          ) : null
        }
      />

      <Animated.ScrollView
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        refreshControl={
          <RefreshControl 
            refreshing={refreshing} 
            onRefresh={onRefresh}
            tintColor={AdvancedTheme.colors.primary[500]}
            colors={[AdvancedTheme.colors.primary[500]]}
          />
        }
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 100 }}
      >
        {/* Quick Actions */}
        <View style={{
          paddingHorizontal: AdvancedTheme.spacing.lg,
          paddingVertical: AdvancedTheme.spacing.xl,
        }}>
          <PremiumCard variant="hero" size="lg">
            <View style={{
              flexDirection: 'row',
              justifyContent: 'space-around',
              alignItems: 'center',
              paddingVertical: AdvancedTheme.spacing.md,
            }}>
              <PremiumButton
                title="Explore"
                variant="glass"
                size="md"
                onPress={() => navigation.navigate("Explore")}
              />
              <PremiumButton
                title="Book"
                variant="glass"
                size="md"
                onPress={() => navigation.navigate("Booking")}
              />
              <PremiumButton
                title="Attractions"
                variant="glass"
                size="md"
                onPress={() => navigation.navigate("Attractions")}
              />
            </View>
          </PremiumCard>
        </View>

        {/* Suggested Attractions */}
        {suggestCity && (
          <View style={{
            paddingLeft: AdvancedTheme.spacing.lg,
            marginBottom: AdvancedTheme.spacing.xl,
          }}>
            <View style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingRight: AdvancedTheme.spacing.lg,
              marginBottom: AdvancedTheme.spacing.md,
            }}>
              <Typography variant="h3" style={{ color: AdvancedTheme.colors.neutral[900] }}>
                Popular in {suggestCity}
              </Typography>
              <PremiumButton
                title="View all"
                variant="ghost"
                size="sm"
                onPress={() => navigation.navigate("Attractions", { city: suggestCity, autoSearch: true })}
              />
            </View>

            {loadingSuggestions ? (
              <View style={{ paddingVertical: 20 }}>
                <LoadingSpinner variant="dots" size="md" />
              </View>
            ) : suggestions.length === 0 ? (
              <Typography variant="body" style={{ color: AdvancedTheme.colors.neutral[500], paddingHorizontal: 16 }}>
                No suggestions yet.
              </Typography>
            ) : (
              <FlatList
                data={suggestions}
                keyExtractor={(i) => i.id}
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ paddingRight: AdvancedTheme.spacing.lg }}
                renderItem={renderSuggestionCard}
              />
            )}
          </View>
        )}

        {/* Add Trip Button */}
        <View style={{
          paddingHorizontal: AdvancedTheme.spacing.lg,
          marginBottom: AdvancedTheme.spacing.lg,
        }}>
          <PremiumButton
            title="+ Create New Trip"
            variant="ai"
            size="lg"
            fullWidth
            onPress={createDummyTrip}
          />
        </View>

        {/* Your Trips */}
        <View style={{
          paddingHorizontal: AdvancedTheme.spacing.lg,
        }}>
          <Typography variant="h2" style={{ marginBottom: 16, color: AdvancedTheme.colors.neutral[900] }}>
            Your Trips
          </Typography>

          {trips.length === 0 ? (
            <PremiumCard variant="default" size="lg">
              <View style={{
                alignItems: 'center',
                paddingVertical: AdvancedTheme.spacing['3xl'],
              }}>
                <Typography variant="body" style={{ textAlign: 'center', color: AdvancedTheme.colors.neutral[600], marginBottom: AdvancedTheme.spacing.md }}>
                  No trips found. Create your first trip to get started!
                </Typography>
                <PremiumButton
                  title="Refresh"
                  variant="outline"
                  onPress={loadTrips}
                />
              </View>
            </PremiumCard>
          ) : (
            <FlatList
              data={trips}
              keyExtractor={(item) => (item.id ?? item._id ?? Math.random()).toString()}
              renderItem={renderTripCard}
              scrollEnabled={false}
              showsVerticalScrollIndicator={false}
            />
          )}
        </View>
      </Animated.ScrollView>
    </View>
  );
}

function formatDate(d: string | undefined) {
  if (!d) return "";
  try {
    const dt = new Date(d);
    return dt.toLocaleDateString();
  } catch {
    return String(d);
  }
}