// src/screens/ExploreScreen.tsx
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  ActivityIndicator,
  StyleSheet,
  Button,
  Alert,
  RefreshControl,
  TouchableOpacity,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { api } from "../api/client";

type TripItem = {
  id: string;
  destination?: string;
  startDate?: string;
  endDate?: string;
  activities?: string[];
  createdBy?: string;
  avgRating?: number;
  reviewCount?: number;
  score?: number;
};

export default function ExploreScreen() {
  const navigation = useNavigation<any>();
  const [items, setItems] = useState<TripItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  async function loadRecommended() {
    setLoading(true);
    try {
      const res = await api.getRecommendedTrips(20, 1);
      const data = res?.data ?? res;
      const list = Array.isArray(data) ? data : data?.items ?? [];
      setItems(list);
    } catch (err: any) {
      console.error("Failed to load recommendations", err?.response ?? err?.message);
      Alert.alert(
        "Error",
        err?.response?.data?.detail ?? err?.message ?? "Could not load recommendations"
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadRecommended();
  }, []);

  async function onRefresh() {
    setRefreshing(true);
    try {
      await loadRecommended();
    } finally {
      setRefreshing(false);
    }
  }

  function renderItem({ item }: { item: TripItem }) {
    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => navigation.navigate("Reviews", { tripId: item.id })}
      >
        <View style={styles.row}>
          <Text style={styles.title}>{item.destination ?? "Unknown destination"}</Text>
          <Text style={styles.score}>{(item.score ?? 0).toFixed(2)}</Text>
        </View>

        <Text style={styles.meta}>
          ⭐ {item.avgRating ?? "-"} · {item.reviewCount ?? 0} reviews
        </Text>
        <Text style={styles.dates}>
          {item.startDate ?? "-"} → {item.endDate ?? "-"}
        </Text>

        <View style={styles.actions}>
          <Button title="View Reviews" onPress={() => navigation.navigate("Reviews", { tripId: item.id })} />
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerText}>Explore & Discover</Text>
      </View>

      {/* Quick navigation to attractions and booking */}
      <View style={styles.quickActions}>
        <TouchableOpacity 
          style={styles.actionButton} 
          onPress={() => navigation.navigate("Attractions")}
        >
          <Text style={styles.actionButtonText}>🎯 Tourist Attractions</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={styles.actionButton} 
          onPress={() => navigation.navigate("Booking")}
        >
          <Text style={styles.actionButtonText}>✈️ Book Trips</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.sectionTitle}>Recommended Trips</Text>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" />
        </View>
      ) : items.length === 0 ? (
        <View style={styles.center}>
          <Text>No recommendations yet.</Text>
          <Button title="Reload" onPress={loadRecommended} />
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(i) => i.id}
          renderItem={renderItem}
          contentContainerStyle={{ padding: 12 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  header: {
    padding: 12,
    borderBottomWidth: 1,
    borderColor: "#eee",
  },
  headerText: { fontSize: 20, fontWeight: "600" },
  quickActions: {
    flexDirection: "row",
    padding: 12,
    gap: 8,
  },
  actionButton: {
    flex: 1,
    backgroundColor: "#f0f0f0",
    borderRadius: 8,
    padding: 12,
    alignItems: "center",
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#333",
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    paddingHorizontal: 12,
    paddingTop: 8,
    color: "#333",
  },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  card: {
    backgroundColor: "#fafafa",
    borderRadius: 8,
    padding: 12,
    marginVertical: 8,
    borderWidth: 1,
    borderColor: "#eee",
  },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title: { fontSize: 16, fontWeight: "700" },
  score: { fontSize: 14, fontWeight: "700", color: "#2b6cb0" },
  meta: { marginTop: 8, color: "#333" },
  dates: { marginTop: 6, color: "#666", fontSize: 12 },
  actions: { marginTop: 10, flexDirection: "row", justifyContent: "flex-end" },
});
