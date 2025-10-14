// src/screens/ReviewsScreen.tsx
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  TextInput,
  Button,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from "react-native";
import { api } from "../api/client";

type Review = {
  _id?: string;
  tripId?: string;
  rating: number;
  comment: string;
};

export default function ReviewsScreen({ route }: any) {
  const { tripId } = route.params || {}; // get tripId from navigation
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [comment, setComment] = useState("");
  const [rating, setRating] = useState("5"); // keep as string for input

  async function loadReviews() {
    if (!tripId) return;
    setLoading(true);
    try {
      const res = await api.getReviewsForTrip(tripId);
      const data = res?.data ?? res;
      setReviews(Array.isArray(data) ? data : []);
    } catch (err: any) {
      console.error("Failed to fetch reviews", err?.response ?? err?.message);
      Alert.alert("Error", "Could not load reviews");
    } finally {
      setLoading(false);
    }
  }

  async function addReview() {
    if (!tripId) return Alert.alert("Error", "No trip ID provided");
    try {
      await api.createReview({
        tripId,
        rating: parseInt(rating, 10),
        comment,
      });
      setComment("");
      setRating("5");
      loadReviews(); // refresh list
    } catch (err: any) {
      console.error("Failed to add review", err?.response ?? err?.message);
      Alert.alert(
        "Error",
        err?.response?.data?.detail ?? err.message ?? "Could not add review"
      );
    }
  }

  useEffect(() => {
    loadReviews();
  }, [tripId]);

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Reviews for Trip {tripId}</Text>

      {loading ? (
        <ActivityIndicator size="large" />
      ) : reviews.length === 0 ? (
        <Text>No reviews yet.</Text>
      ) : (
        <FlatList
          data={reviews}
          keyExtractor={(item) => item._id ?? Math.random().toString()}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <Text style={styles.rating}>⭐ {item.rating}</Text>
              <Text>{item.comment}</Text>
            </View>
          )}
        />
      )}

      <View style={styles.form}>
        <TextInput
          style={styles.input}
          placeholder="Comment"
          value={comment}
          onChangeText={setComment}
        />
        <TextInput
          style={styles.input}
          placeholder="Rating (1-5)"
          keyboardType="numeric"
          value={rating}
          onChangeText={setRating}
        />
        <Button title="Add Review" onPress={addReview} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: "#fff" },
  header: { fontSize: 18, fontWeight: "600", marginBottom: 12 },
  card: {
    padding: 12,
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 6,
    marginBottom: 8,
  },
  rating: { fontWeight: "700", marginBottom: 4 },
  form: { marginTop: 16 },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    padding: 10,
    marginBottom: 8,
    borderRadius: 6,
  },
});
