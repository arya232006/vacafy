import React, { useState } from "react";
import { View, Text, TextInput, Button, StyleSheet, FlatList, ActivityIndicator, Alert } from "react-native";
import { api } from "../api/client";

export default function BookingScreen({ navigation }: any) {
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [date, setDate] = useState("");
  const [city, setCity] = useState("");
  const [adults, setAdults] = useState("2");
  const [roomQty, setRoomQty] = useState("1");
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<any>(null);

  async function doSearchFlights() {
    if (!origin || !destination || !date) return Alert.alert("Enter origin, destination, date (YYYY-MM-DD)");
    setLoading(true);
    try {
      const res = await api.searchFlights(origin.toUpperCase(), destination.toUpperCase(), date, 1);
      setResults(res?.data ?? res);
    } catch (e: any) {
      Alert.alert("Flight search failed", e?.response?.data?.detail ?? e?.message);
    } finally {
      setLoading(false);
    }
  }

  async function doSearchHotels() {
    if (!city) return Alert.alert("Enter IATA city code, e.g., BOM, DEL, NYC");
    setLoading(true);
    try {
      // Provide simple defaults for date inputs if empty: today+45, +47
      const today = new Date();
      const defIn = new Date(today.getTime() + 45 * 24 * 60 * 60 * 1000)
        .toISOString()
        .slice(0, 10);
      const defOut = new Date(today.getTime() + 47 * 24 * 60 * 60 * 1000)
        .toISOString()
        .slice(0, 10);
      const res = await api.searchHotels(city.toUpperCase(), {
        adults: Number(adults) || undefined,
        roomQuantity: Number(roomQty) || undefined,
        checkInDate: checkIn || defIn,
        checkOutDate: checkOut || defOut,
      });
      setResults(res?.data ?? res);
    } catch (e: any) {
      Alert.alert("Hotel search failed", e?.response?.data?.detail ?? e?.message);
    } finally {
      setLoading(false);
    }
  }

  async function testPayment() {
    setLoading(true);
    try {
      const res = await api.createPaymentIntent(5000, "USD", "Test booking"); // $50
      const clientSecret = (res?.data ?? res)?.clientSecret;
      Alert.alert("PaymentIntent created", clientSecret ? clientSecret.slice(0, 24) + "..." : "no client secret");
    } catch (e: any) {
      Alert.alert("Payment failed", e?.response?.data?.detail ?? e?.message);
    } finally {
      setLoading(false);
    }
  }

  function summarizeHotel(item: any) {
    try {
      const hotel = item.hotel || {};
      const name = hotel.name || hotel?.hotel?.name || "Hotel";
      const offers = item.offers || [];
      const p = offers[0]?.price || {};
      // Prefer total/grandTotal; if missing, compute from perNight * nights when present
      let total: number | string | undefined = p?.total || p?.grandTotal;
      if (!total && p?.perNight) {
        const nights = Number(p?.nights || 1);
        const perNight = Number(p.perNight);
        if (Number.isFinite(perNight)) total = perNight * (Number.isFinite(nights) && nights > 0 ? nights : 1);
      }
      const currency = p?.currency || "";
      const priceText = total != null && total !== "" ? String(Math.round(Number(total))) : "";
      return `${name}${priceText ? ` - ${priceText} ${currency}` : ""}`;
    } catch {
      return JSON.stringify(item).slice(0, 200);
    }
  }

  function summarizeFlight(item: any) {
    try {
      const price = item.price?.grandTotal || item.price?.total || "";
      const currency = item.price?.currency || "";
      const itin = (item.itineraries?.[0]?.segments || []);
      const first = itin[0];
      const last = itin[itin.length - 1];
      const route = first && last ? `${first?.departure?.iataCode} → ${last?.arrival?.iataCode}` : "Flight";
      return `${route}${price ? ` - ${price} ${currency}` : ""}`;
    } catch {
      return JSON.stringify(item).slice(0, 200);
    }
  }

  function toList(results: any): { kind: "hotel" | "flight"; text: string; raw: any }[] {
    if (!results) return [];
    // Amadeus shapes: flights -> data: [offers]; hotels -> data: [hotel-offers]
    const data = Array.isArray(results?.data) ? results.data : (results?.result ?? []);
    if (!Array.isArray(data)) return [];
    // Heuristic: hotels have hotel key; flights have type === 'flight-offer'
    return data.map((it: any) => {
      const isFlight = (it.type === "flight-offer") || !!it.itineraries;
      const text = isFlight ? summarizeFlight(it) : summarizeHotel(it);
      return { kind: isFlight ? "flight" : "hotel", text, raw: it };
    });
  }

  const listItems = toList(results);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Booking</Text>

      <Text style={styles.section}>Flights</Text>
      <TextInput style={styles.input} placeholder="Origin (e.g., BOM)" value={origin} onChangeText={setOrigin} />
      <TextInput style={styles.input} placeholder="Destination (e.g., DEL)" value={destination} onChangeText={setDestination} />
      <TextInput style={styles.input} placeholder="Date (YYYY-MM-DD)" value={date} onChangeText={setDate} />
      <Button title="Search Flights" onPress={doSearchFlights} />

      <Text style={styles.section}>Hotels</Text>
      <TextInput style={styles.input} placeholder="City code (e.g., BOM)" value={city} onChangeText={setCity} />
      <View style={{ flexDirection: "row", gap: 8 }}>
        <TextInput style={[styles.input, { flex: 1 }]} placeholder="Adults (e.g., 2)" value={adults} onChangeText={setAdults} keyboardType="numeric" />
        <TextInput style={[styles.input, { flex: 1 }]} placeholder="Rooms (e.g., 1)" value={roomQty} onChangeText={setRoomQty} keyboardType="numeric" />
      </View>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <TextInput style={[styles.input, { flex: 1 }]} placeholder="Check-in YYYY-MM-DD" value={checkIn} onChangeText={setCheckIn} />
        <TextInput style={[styles.input, { flex: 1 }]} placeholder="Check-out YYYY-MM-DD" value={checkOut} onChangeText={setCheckOut} />
      </View>
      <Button title="Search Hotels" onPress={doSearchHotels} />

      <View style={{ height: 10 }} />
      <Button title="Test Payment ($50)" onPress={testPayment} />

      {/* Show attractions button if results exist and contain city info */}
      {listItems.length > 0 && (
        <View style={{ marginTop: 8 }}>
          <Button 
            title={`View ${(city || destination || origin || "City").toUpperCase()} Attractions`}
            onPress={() => navigation.navigate("Attractions")}
            color="#ff6b35"
          />
        </View>
      )}

      <View style={{ marginTop: 16, flex: 1 }}>
        {loading ? (
          <ActivityIndicator />
        ) : (
          <FlatList
            data={listItems}
            keyExtractor={(_, i) => String(i)}
            renderItem={({ item }) => (
              <Text
                style={styles.item}
                onPress={() => navigation.navigate("OfferDetails", { offer: item.raw, kind: item.kind })}
              >
                {item.kind === "flight" ? "✈️ " : "🏨 "}
                {item.text}
              </Text>
            )}
            ListEmptyComponent={() => <Text style={{ color: "#666" }}>No results yet.</Text>}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 12, backgroundColor: "#fff" },
  title: { fontSize: 22, fontWeight: "700", marginBottom: 12 },
  section: { marginTop: 16, marginBottom: 6, fontWeight: "700" },
  input: { borderWidth: 1, borderColor: "#ddd", padding: 10, borderRadius: 6, marginBottom: 8 },
  item: { padding: 8, borderBottomWidth: 1, borderBottomColor: "#eee", fontFamily: "monospace" },
});
