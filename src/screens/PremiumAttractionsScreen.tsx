// src/screens/PremiumAttractionsScreen.tsx
import React, { useState, useEffect } from "react";
import {
  View,
  FlatList,
  Alert,
  RefreshControl,
  Dimensions,
  StatusBar,
  TextInput,
} from "react-native";
import { api } from "../api/client";
import { Typography } from "../components";
import { 
  PremiumButton,
  PremiumCard,
  AnimatedHeader,
  LoadingSpinner
} from "../components/advanced";
import LinearGradient from 'react-native-linear-gradient';
import Animated, { 
  useSharedValue,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  interpolate,
  Extrapolate,
  FadeInDown,
  SlideInRight
} from 'react-native-reanimated';
import { AdvancedTheme } from "../styles/advancedTheme";
import Icon from 'react-native-vector-icons/MaterialIcons';
import AsyncStorage from "@react-native-async-storage/async-storage";

const { width: screenWidth } = Dimensions.get('window');

export default function PremiumAttractionsScreen({ route, navigation }: any) {
  const [city, setCity] = useState<string>("");
  const [attractions, setAttractions] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  const scrollY = useSharedValue(0);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.value = event.contentOffset.y;
    },
  });

  useEffect(() => {
    const cityFromRoute = route?.params?.city;
    const autoSearch = route?.params?.autoSearch;
    
    if (cityFromRoute) {
      setCity(cityFromRoute);
      if (autoSearch) {
        searchAttractions(cityFromRoute);
      }
    }
  }, [route?.params]);

  const searchAttractions = async (searchCity?: string) => {
    const targetCity = searchCity || city;
    if (!targetCity.trim()) {
      Alert.alert("Error", "Please enter a city name");
      return;
    }

    setLoading(true);
    try {
      const res = await api.getAttractions(targetCity, { pageSize: 20, pretty: true });
      const data = res?.data ?? res;
      setAttractions(data?.attractions ?? []);
      
      // Save to AsyncStorage for suggestions
      await AsyncStorage.setItem("lastAttractionsCity", targetCity);
    } catch (err: any) {
      console.error("Error fetching attractions:", err);
      Alert.alert("Error", "Could not load attractions. See console for details.");
      setAttractions([]);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    if (!city.trim()) return;
    setRefreshing(true);
    try {
      await searchAttractions();
    } finally {
      setRefreshing(false);
    }
  };

  const renderAttractionCard = ({ item, index }: { item: any; index: number }) => {
    const cardAnimatedStyle = useAnimatedStyle(() => {
      const inputRange = [
        (index - 1) * 180,
        index * 180,
        (index + 1) * 180,
      ];
      
      const scale = interpolate(
        scrollY.value,
        inputRange,
        [0.9, 1, 0.9],
        Extrapolate.CLAMP
      );
      
      const opacity = interpolate(
        scrollY.value,
        inputRange,
        [0.7, 1, 0.7],
        Extrapolate.CLAMP
      );
      
      const translateX = interpolate(
        scrollY.value,
        inputRange,
        [20, 0, -20],
        Extrapolate.CLAMP
      );
      
      return {
        transform: [{ scale }, { translateX }],
        opacity,
      };
    });

    return (
      <Animated.View 
        style={[
          { marginBottom: 16, marginHorizontal: 16 },
          cardAnimatedStyle
        ]}
      >
        <PremiumCard
          variant={index % 3 === 0 ? "gradient" : index % 3 === 1 ? "glass" : "premium"}
          size="lg"
          onPress={() => navigation.navigate("OfferDetails", { offer: item, kind: "attraction" })}
        >
          {/* Rating Badge */}
          {item.rating && (
            <View style={{
              position: 'absolute',
              top: 12,
              right: 12,
              backgroundColor: AdvancedTheme.colors.success[500],
              paddingHorizontal: 8,
              paddingVertical: 4,
              borderRadius: 12,
              flexDirection: 'row',
              alignItems: 'center',
              zIndex: 1,
              ...AdvancedTheme.shadows.colored.success.md,
            }}>
              <Icon name="star" size={14} color="white" />
              <Typography 
                variant="caption" 
                style={{ color: 'white', marginLeft: 4, fontWeight: 'bold' }}
              >
                {item.rating}
              </Typography>
            </View>
          )}

          <View style={{ padding: 4 }}>
            <Typography 
              variant="h3" 
              style={{ 
                marginBottom: 8,
                color: index % 3 === 0 ? 'white' : AdvancedTheme.colors.neutral[900]
              }}
              numberOfLines={2}
            >
              {item.name}
            </Typography>

            {item.shortDescription && (
              <Typography 
                variant="body" 
                style={{ 
                  marginBottom: 12,
                  color: index % 3 === 0 ? 'rgba(255,255,255,0.8)' : AdvancedTheme.colors.neutral[600]
                }}
                numberOfLines={3}
              >
                {item.shortDescription}
              </Typography>
            )}

            <View style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginTop: 8,
            }}>
              <View>
                {item.geoCode && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                    <Icon 
                      name="location-on" 
                      size={16} 
                      color={index % 3 === 0 ? 'rgba(255,255,255,0.7)' : AdvancedTheme.colors.neutral[500]} 
                    />
                    <Typography 
                      variant="caption" 
                      style={{ 
                        marginLeft: 4,
                        color: index % 3 === 0 ? 'rgba(255,255,255,0.7)' : AdvancedTheme.colors.neutral[500]
                      }}
                    >
                      {item.geoCode.latitude?.toFixed(2)}, {item.geoCode.longitude?.toFixed(2)}
                    </Typography>
                  </View>
                )}
                
                <Typography 
                  variant="h4" 
                  style={{ 
                    color: index % 3 === 0 ? 'white' : AdvancedTheme.colors.primary[600],
                    fontWeight: 'bold'
                  }}
                >
                  {item.price ? `${item.price} ${item.currency || "USD"}` : "Price varies"}
                </Typography>
              </View>

              <PremiumButton
                title="View Details"
                variant={index % 3 === 0 ? "glass" : "outline"}
                size="sm"
                onPress={() => navigation.navigate("OfferDetails", { offer: item, kind: "attraction" })}
              />
            </View>

            {/* Tags */}
            {item.tags && item.tags.length > 0 && (
              <View style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                marginTop: 12,
                gap: 6,
              }}>
                {item.tags.slice(0, 3).map((tag: string, tagIndex: number) => (
                  <View
                    key={tagIndex}
                    style={{
                      backgroundColor: index % 3 === 0 
                        ? 'rgba(255,255,255,0.2)' 
                        : AdvancedTheme.colors.primary[50],
                      paddingHorizontal: 8,
                      paddingVertical: 4,
                      borderRadius: 12,
                      borderWidth: 1,
                      borderColor: index % 3 === 0 
                        ? 'rgba(255,255,255,0.3)' 
                        : AdvancedTheme.colors.primary[200],
                    }}
                  >
                    <Typography 
                      variant="caption" 
                      style={{ 
                        color: index % 3 === 0 ? 'white' : AdvancedTheme.colors.primary[700],
                        fontSize: 10
                      }}
                    >
                      {tag}
                    </Typography>
                  </View>
                ))}
              </View>
            )}
          </View>
        </PremiumCard>
      </Animated.View>
    );
  };

  const EmptyState = () => (
    <Animated.View 
      entering={FadeInDown.delay(300).duration(800)}
      style={{
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 32,
        marginTop: 100,
      }}
    >
      <View style={{
        width: 120,
        height: 120,
        borderRadius: 60,
        backgroundColor: AdvancedTheme.colors.primary[50],
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 24,
        ...AdvancedTheme.shadows.colored.primary.lg,
      }}>
        <Icon name="explore" size={60} color={AdvancedTheme.colors.primary[500]} />
      </View>
      
      <Typography variant="h3" style={{ textAlign: 'center', marginBottom: 12 }}>
        {city ? "No attractions found" : "Discover Amazing Places"}
      </Typography>
      
      <Typography variant="body" style={{ textAlign: 'center', color: AdvancedTheme.colors.neutral[600], marginBottom: 24 }}>
        {city 
          ? `We couldn't find any attractions in ${city}. Try searching for a different city.`
          : "Enter a city name to explore popular attractions and hidden gems."
        }
      </Typography>

      {city && (
        <PremiumButton
          title="Search Again"
          variant="primary"
          onPress={() => searchAttractions()}
        />
      )}
    </Animated.View>
  );

  return (
    <View style={{ 
      flex: 1, 
      backgroundColor: AdvancedTheme.colors.background.secondary 
    }}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      
      <AnimatedHeader
        title="Explore Attractions"
        subtitle={city ? `Discovering ${city}` : "Find your next adventure"}
        scrollY={scrollY}
        height={200}
        gradientColors={AdvancedTheme.colors.secondary.gradient}
      />

      {/* Search Section */}
      <Animated.View 
        entering={SlideInRight.delay(200).duration(600)}
        style={{
          padding: AdvancedTheme.spacing.lg,
          backgroundColor: 'white',
          marginHorizontal: AdvancedTheme.spacing.lg,
          marginTop: -30,
          borderRadius: AdvancedTheme.borderRadius.xl,
          ...AdvancedTheme.shadows.lg,
          zIndex: 10,
        }}
      >
        <View style={{
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: AdvancedTheme.colors.neutral[50],
          borderRadius: AdvancedTheme.borderRadius.lg,
          paddingHorizontal: AdvancedTheme.spacing.md,
          marginBottom: AdvancedTheme.spacing.md,
          borderWidth: 1,
          borderColor: AdvancedTheme.colors.neutral[200],
        }}>
          <Icon name="location-city" size={20} color={AdvancedTheme.colors.neutral[500]} />
          <TextInput
            style={{ 
              flex: 1, 
              marginLeft: 12,
              paddingVertical: 12,
              fontSize: 16,
            }}
            placeholder="Enter city name (e.g., Paris, London)"
            value={city}
            onChangeText={setCity}
            onSubmitEditing={() => searchAttractions()}
          />
        </View>

        <PremiumButton
          title={loading ? "Searching..." : "Search Attractions"}
          variant="ai"
          size="lg"
          fullWidth
          disabled={loading || !city.trim()}
          onPress={() => searchAttractions()}
        />
      </Animated.View>

      {/* Results */}
      <View style={{ flex: 1, marginTop: AdvancedTheme.spacing.lg }}>
        {loading ? (
          <View style={{ 
            flex: 1, 
            justifyContent: 'center', 
            alignItems: 'center' 
          }}>
            <LoadingSpinner variant="gradient" size="lg" />
            <Typography variant="body" style={{ marginTop: 16, color: AdvancedTheme.colors.neutral[600] }}>
              Finding amazing attractions in {city}...
            </Typography>
          </View>
        ) : attractions.length === 0 ? (
          <EmptyState />
        ) : (
          <Animated.FlatList
            data={attractions}
            keyExtractor={(item) => item.id}
            renderItem={renderAttractionCard}
            onScroll={scrollHandler}
            scrollEventThrottle={16}
            refreshControl={
              <RefreshControl 
                refreshing={refreshing} 
                onRefresh={onRefresh}
                tintColor={AdvancedTheme.colors.secondary[500]}
                colors={[AdvancedTheme.colors.secondary[500]]}
              />
            }
            contentContainerStyle={{ 
              paddingBottom: 100,
              paddingTop: 8,
            }}
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>
    </View>
  );
}