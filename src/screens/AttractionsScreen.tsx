import React, { useEffect, useState } from "react";
import {
  View,
  TextInput,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Image,
} from "react-native";
import { api } from "../api/client";
import { extractDestinationGuide } from "../utils/aiParsing";
import { Button, Card, Heading1, Heading3, Body, Caption } from "../components";
import { AdvancedTheme } from "../styles/advancedTheme";

interface Attraction {
  id: string;
  name: string;
  description: string;
  category: string;
  rating?: number;
  price?: number;
  currency?: string;
  duration?: string;
  location: {
    latitude?: number;
    longitude?: number;
    address?: string;
  };
  pictures: string[];
  bookingLink?: string;
}

export default function AttractionsScreen({ navigation, route }: any) {
  const initialCity = route?.params?.city ? String(route.params.city).toUpperCase() : "LON";
  const autoSearch = !!route?.params?.autoSearch;
  const [city, setCity] = useState(initialCity);
  const [attractions, setAttractions] = useState<Attraction[]>([]);
  const [loading, setLoading] = useState(false);
  const [guide, setGuide] = useState<any>(null);
  const [guideLoading, setGuideLoading] = useState(false);

  async function searchAttractions(overrideCity?: string) {
    const cityToSearch = (overrideCity ?? city).trim().toUpperCase();
    if (!cityToSearch) {
      Alert.alert("Error", "Please enter a city code (e.g., LON, NYC, PAR)");
      return;
    }

    try {
      setLoading(true);
      const response = await api.getAttractions(cityToSearch, { pretty: true });
      const data = response?.data ?? response;
      setAttractions(data?.attractions || []);
    } catch (error: any) {
      Alert.alert("Error", error?.response?.data?.detail || error?.message || "Failed to search attractions");
    } finally {
      setLoading(false);
    }
  }

  async function loadGuide() {
    const code = city.trim().toUpperCase();
    if (!code) return Alert.alert("Guide", "Enter a city code first");
    try {
      setGuideLoading(true);
      const res = await api.aiDestinationGuide(code, true);
      const data = res?.data ?? res;
      setGuide(extractDestinationGuide(data));
    } catch (e: any) {
      Alert.alert("Guide Error", e?.response?.data?.detail || e?.message || "Failed to load guide");
    } finally {
      setGuideLoading(false);
    }
  }

  useEffect(() => {
    // If navigated with a city and autoSearch flag, perform initial search
    if (autoSearch && initialCity) {
      setCity(initialCity);
      // Fire and forget; no need to await in effect
      searchAttractions(initialCity);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function openAttractionDetails(attraction: Attraction) {
    navigation.navigate("OfferDetails", {
      offer: attraction,
      kind: "attraction",
    });
  }

  function renderAttraction({ item }: { item: Attraction }) {
    const price = item.price ? `${item.price} ${item.currency || "USD"}` : "Price varies";
    const rating = item.rating ? `⭐ ${item.rating}` : "";
    
    return (
      <Card
        variant="attraction"
  onPress={() => openAttractionDetails(item)}
  style={{ marginBottom: 16, overflow: 'hidden' }}
      >
        {item.pictures?.[0] && (
          <Image 
            source={{ uri: item.pictures[0] }} 
            style={{ width: '100%', height: 144, marginBottom: 12, borderRadius: 12 }}
            resizeMode="cover"
          />
        )}
  <Heading3 style={{ marginBottom: 4 }}>{item.name}</Heading3>
        {item.category && (
          <Caption style={{ marginBottom: 8, textTransform: 'uppercase', color: AdvancedTheme.colors.neutral[500] }}>
            {item.category}
          </Caption>
        )}
  <Body style={{ marginBottom: 12, lineHeight: 20 }} numberOfLines={2}>
          {item.description}
        </Body>
  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          {rating ? <Body style={{ color: AdvancedTheme.colors.secondary[500] }}>{rating}</Body> : null}
          <Body style={{ fontWeight: '700', color: AdvancedTheme.colors.primary[500] }}>{price}</Body>
        </View>
        {item.duration && <Caption>Duration: {item.duration}</Caption>}
      </Card>
    );
  }

  return (
  <View style={{ flex: 1, backgroundColor: AdvancedTheme.colors.background.secondary, padding: 16 }}>
  <Heading1 style={{ textAlign: 'center', marginBottom: 16 }}>Tourist Attractions</Heading1>
      
  <View style={{ flexDirection: 'row', marginBottom: 16 }}>
        <TextInput
          style={{ flex: 1, borderWidth: 1, borderColor: AdvancedTheme.colors.neutral[300], borderRadius: 12, padding: 12, backgroundColor: 'white' }}
          value={city}
          onChangeText={setCity}
          placeholder="City code (e.g., LON, NYC, PAR)"
          autoCapitalize="characters"
          maxLength={3}
        />
        <Button
          title={loading ? "Searching..." : "Search"}
          onPress={() => searchAttractions()}
          disabled={loading}
        />
      </View>

  <View style={{ flexDirection: 'row', marginBottom: 16 }}>
        <Button 
          title={guideLoading ? "Loading Guide..." : "AI Destination Guide"} 
          variant="ai"
          onPress={loadGuide} 
          disabled={guideLoading} 
        />
        {guide && <Button title="Clear Guide" variant="outline" onPress={() => setGuide(null)} />}
      </View>

      {guide && (
  <Card variant="ai" style={{ marginBottom: 16 }}>
          {guide.overview && <Body style={{ fontWeight: '600', marginBottom: 8, color: AdvancedTheme.colors.neutral[800] }}>{guide.overview}</Body>}
          {Array.isArray(guide.whenToVisit) && (
            <Caption style={{ marginTop: 4 }}>When to Visit: {guide.whenToVisit.map((w:any)=> w.season || w).slice(0,3).join(", ")}</Caption>
          )}
          {Array.isArray(guide.topAreas) && (
            <Caption style={{ marginTop: 4 }}>Top Areas: {guide.topAreas.map((a:any)=> a.name || a).slice(0,3).join(", ")}</Caption>
          )}
          {Array.isArray(guide.mustDo) && (
            <Caption style={{ marginTop: 4 }}>Must Do: {guide.mustDo.map((m:any)=> m.title || m).slice(0,3).join(", ")}</Caption>
          )}
        </Card>
      )}

      {loading && (
  <View style={{ alignItems: 'center', padding: 20 }}>
          <ActivityIndicator size="large" color="#0b5cff" />
          <Body style={{ marginTop: 8, color: AdvancedTheme.colors.neutral[600] }}>Finding attractions...</Body>
        </View>
      )}

      <FlatList
        data={attractions}
        keyExtractor={(item) => item.id}
        renderItem={renderAttraction}
        contentContainerStyle={{ paddingBottom: 20 }}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          !loading ? (
            <View style={{ alignItems: 'center', padding: 40 }}>
              <Body style={{ textAlign: 'center', color: AdvancedTheme.colors.neutral[600] }}>
                {city ? "No attractions found. Try a different city code." : "Enter a city code to search for attractions"}
              </Body>
            </View>
          ) : null
        }
      />
    </View>
  );
}

