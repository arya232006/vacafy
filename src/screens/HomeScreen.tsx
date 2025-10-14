// src/api/screens/HomeScreen.tsx
import React, { useContext, useEffect, useState } from "react";
import {
  View,
  FlatList,
  RefreshControl,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  StyleSheet,
} from "react-native";
import { AuthContext } from "../context/AuthContext";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { api } from "../api/client";
import { Button, Card, Heading2, Heading3, Body, Caption } from "../components";

export default function HomeScreen({ navigation }: any) {
  const { token, signOut } = useContext(AuthContext);
  const [trips, setTrips] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [suggestCity, setSuggestCity] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState<boolean>(false);

  async function loadTrips() {
    setLoading(true);
    try {
      const res = await api.getTrips();
      // accept both axios response (.data) or direct array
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
    // Load last booked destination city for suggestions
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

  // Add a dummy trip for quick testing
  const createDummyTrip = async () => {
    try {
      const payload = {
        destination: "Test Destination",
        startDate: new Date().toISOString().slice(0, 10), // YYYY-MM-DD
        endDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
        activities: ["Sightseeing"],
        createdBy: "tester",
      };
      const res = await api.createTrip(payload);
      // backend returns id/message; ignore response shape
      Alert.alert("Trip created", "A dummy trip was added.");
      await loadTrips();
    } catch (err: any) {
      console.error("Failed to create dummy trip", err);
      Alert.alert("Error", err?.response?.data?.detail ?? err?.message ?? "Could not create trip");
    }
  };

  const renderItem = ({ item }: { item: any }) => {
    const id = item.id ?? item._id;
    return (
      <Card 
        onPress={() => navigation.navigate("Reviews", { tripId: id })}
        variant="elevated"
        style={styles.tripCard}
      >
        <Heading3 style={styles.tripTitle}>{item.destination ?? "Unknown destination"}</Heading3>
        <Body style={styles.tripDates}>
          {item.startDate ? `From: ${formatDate(item.startDate)}` : ""}
          {item.endDate ? `  To: ${formatDate(item.endDate)}` : ""}
        </Body>
        <View style={styles.buttonContainer}>
          <Button 
            title="View Reviews" 
            variant="outline"
            size="sm"
            onPress={() => navigation.navigate("Reviews", { tripId: id })} 
          />
        </View>
      </Card>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#0b5cff" />
        <Body style={styles.loadingText}>Loading trips…</Body>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header row with Explore and optional Sign out */}
      <View style={styles.header}>
        <Heading2>Your Trips</Heading2>
        <View style={styles.headerButtons}>
          <Button title="Explore" variant="ghost" size="sm" onPress={() => navigation.navigate("Explore")} />
          <Button title="Booking" variant="ghost" size="sm" onPress={() => navigation.navigate("Booking")} />
          <Button title="Attractions" variant="ghost" size="sm" onPress={() => navigation.navigate("Attractions")} />
          {signOut ? <Button title="Sign out" variant="outline" size="sm" onPress={() => signOut()} /> : null}
        </View>
      </View>

      {/* Suggested attractions widget */}
      {suggestCity && (
        <Card variant="default" style={styles.suggestionsCard}>
          <View style={styles.suggestionsHeader}>
            <Heading3>Popular in {suggestCity}</Heading3>
            <Button 
              title="View all" 
              variant="ghost" 
              size="sm"
              onPress={() => navigation.navigate("Attractions", { city: suggestCity, autoSearch: true })} 
            />
          </View>
          {loadingSuggestions ? (
            <View style={styles.suggestionsLoading}>
              <ActivityIndicator color="#0b5cff" />
            </View>
          ) : suggestions.length === 0 ? (
            <Body style={styles.noSuggestions}>No suggestions yet.</Body>
          ) : (
            <FlatList
              data={suggestions}
              keyExtractor={(i) => i.id}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingVertical: 8 }}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.suggestionItem}
                  onPress={() => navigation.navigate("OfferDetails", { offer: item, kind: "attraction" })}
                >
                  <Body style={styles.suggestionName} numberOfLines={1}>{item.name}</Body>
                  <Caption numberOfLines={1}>
                    {item.rating ? `⭐ ${item.rating}  ·  ` : ""}
                    {item.price ? `${item.price} ${item.currency || "USD"}` : "Price varies"}
                  </Caption>
                </TouchableOpacity>
              )}
            />
          )}
        </Card>
      )}

      {/* Quick actions */}
      <View style={styles.quickActions}>
        <Button title="+ Add Dummy Trip" variant="secondary" onPress={createDummyTrip} />
      </View>

      <FlatList
        data={trips}
        keyExtractor={(item) => (item.id ?? item._id ?? Math.random()).toString()}
        renderItem={renderItem}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={() => (
          <View style={styles.emptyState}>
            <Body style={styles.emptyText}>No trips found. Try creating one or refresh.</Body>
            <Button title="Refresh" variant="outline" onPress={loadTrips} />
          </View>
        )}
      />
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

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: '#f9fafb',
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f9fafb',
  },
  loadingText: {
    marginTop: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  headerButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  tripCard: {
    marginBottom: 12,
  },
  tripTitle: {
    marginBottom: 8,
  },
  tripDates: {
    marginBottom: 12,
    color: '#6b7280',
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  suggestionsCard: {
    marginBottom: 16,
  },
  suggestionsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  suggestionsLoading: {
    padding: 12,
  },
  noSuggestions: {
    padding: 12,
    color: '#6b7280',
  },
  suggestionItem: {
    width: 224,
    padding: 12,
    backgroundColor: 'white',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    marginRight: 12,
  },
  suggestionName: {
    fontWeight: '600',
    marginBottom: 4,
  },
  quickActions: {
    marginBottom: 16,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  emptyText: {
    textAlign: 'center',
    marginBottom: 16,
  },
});
