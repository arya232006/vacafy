import React, { useMemo, useState } from "react";
import { View, Text, StyleSheet, Button, Alert, ScrollView, ActivityIndicator, TouchableOpacity } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { api } from "../api/client";
import { useStripe } from "@stripe/stripe-react-native";
import RazorpayCheckout from "react-native-razorpay";

export default function OfferDetailsScreen({ route, navigation }: any) {
  const { offer, kind } = route.params || {};
  const [busy, setBusy] = useState(false);
  const [showRaw, setShowRaw] = useState(false);
  const { initPaymentSheet, presentPaymentSheet } = useStripe();
  // AI itinerary state
  const [itLoading, setItLoading] = useState(false);
  const [itError, setItError] = useState<string | null>(null);
  const [itinerary, setItinerary] = useState<any[] | null>(null);
  const [showItinerary, setShowItinerary] = useState(false);
  const [itMode, setItMode] = useState<string | undefined>(undefined);
  // Similar attractions state
  const [simOpen, setSimOpen] = useState(false);
  const [simLoading, setSimLoading] = useState(false);
  const [simError, setSimError] = useState<string | null>(null);
  const [similar, setSimilar] = useState<any[] | null>(null);

  // Derive destination & date bounds for itinerary
  const destinationCity = useMemo(() => {
    if (kind === "flight") {
      try {
        const segs = offer?.itineraries?.[0]?.segments || [];
        const last = segs[segs.length - 1];
        return last?.arrival?.iataCode || null;
      } catch {
        return null;
      }
    }
    if (kind === "hotel") {
      return offer?.hotel?.cityCode || offer?.cityCode || null;
    }
    if (kind === "attraction") {
      return offer?.location?.cityCode || offer?.cityCode || null;
    }
    return null;
  }, [kind, offer]);

  const dateRange = useMemo(() => {
    if (kind === "flight") {
      const dep = offer?.itineraries?.[0]?.segments?.[0]?.departure?.at;
      const segs = offer?.itineraries?.[0]?.segments || [];
      const arr = segs[segs.length - 1]?.arrival?.at;
      return { start: dep, end: arr };
    }
    if (kind === "hotel") {
      const first = Array.isArray(offer?.offers) ? offer.offers[0] : undefined;
      return { start: first?.checkInDate, end: first?.checkOutDate };
    }
    if (kind === "attraction") {
      // Single-day attraction: use today as fallback
      const today = new Date();
      const iso = today.toISOString().split("T")[0];
      return { start: iso, end: iso };
    }
    return { start: undefined, end: undefined };
  }, [kind, offer]);

  async function loadItinerary() {
    if (!destinationCity || !dateRange.start || !dateRange.end) {
      setItError("Not enough info to build itinerary");
      return;
    }
    setItLoading(true);
    setItError(null);
    try {
      const payload = {
        destination: destinationCity,
        startDate: dateRange.start,
        endDate: dateRange.end,
        preferences: kind === "hotel" ? ["relax", "sightseeing"] : undefined,
        rich: true,
      } as any;
      const res = await api.aiGenerateItinerary(payload);
      const data = (res?.data ?? res) as any;
      let days: any[] = [];
      if (Array.isArray(data?.days)) days = data.days;
      else if (data?.itinerary && typeof data.itinerary === "string") {
        days = [{ day: 1, summary: data.itinerary }];
      }
      setItMode(data?.mode);
      setItinerary(days);
    } catch (e: any) {
      setItError(e?.response?.data?.detail || e?.message || "Failed to load itinerary");
    } finally {
      setItLoading(false);
    }
  }

  async function loadSimilarAttractions() {
    if (simLoading || similar) return;
    const city = destinationCity;
    const seed = offer?.name || offer?.hotel?.name || "experience";
    if (!city || !seed) {
      setSimError("Missing city or seed");
      return;
    }
    setSimLoading(true);
    setSimError(null);
    try {
      const res = await api.aiSimilarAttractions(city, seed, 8);
      const data = (res?.data ?? res) as any;
      if (Array.isArray(data?.items)) setSimilar(data.items);
      else if (Array.isArray(data)) setSimilar(data);
      else setSimilar([]);
    } catch (e: any) {
      setSimError(e?.response?.data?.detail || e?.message || "Failed to load similar attractions");
    } finally {
      setSimLoading(false);
    }
  }

  const amountInfo = (() => {
    if (kind === "flight") {
      const price = offer?.price?.grandTotal || offer?.price?.total;
      const currency = offer?.price?.currency || "USD";
      return { amount: Math.round(Number(price) * 100) || 5000, currency };
    }
    if (kind === "hotel") {
      const price = offer?.offers?.[0]?.price?.grandTotal || offer?.offers?.[0]?.price?.total;
      const currency = offer?.offers?.[0]?.price?.currency || "USD";
      return { amount: Math.round(Number(price) * 100) || 5000, currency };
    }
    if (kind === "attraction") {
      const price = offer?.price || 25; // Default price for attractions
      const currency = offer?.currency || "USD";
      return { amount: Math.round(Number(price) * 100) || 2500, currency };
    }
    return { amount: 5000, currency: "USD" };
  })();

  // Helpers for UI formatting
  const fmtDateTime = (s?: string) => {
    if (!s) return "";
    try {
      const d = new Date(s);
      // Fallback if s isn't ISO
      if (isNaN(d.getTime())) return s;
      return `${d.toDateString()} ${d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
    } catch {
      return s;
    }
  };

  const flightCard = useMemo(() => {
    if (kind !== "flight" || !offer) return null;
    const currency = offer?.price?.currency;
    const total = offer?.price?.grandTotal || offer?.price?.total;
    const itineraries = Array.isArray(offer?.itineraries) ? offer.itineraries : [];
    return (
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Flight Summary</Text>
        <Text style={styles.price}>{total ? `${total} ${currency}` : ""}</Text>
        {itineraries.map((it: any, idx: number) => (
          <View key={`iti-${idx}`} style={styles.itinerary}>
            <Text style={styles.itiTitle}>Itinerary {idx + 1}</Text>
            {Array.isArray(it?.segments) && it.segments.map((seg: any, j: number) => (
              <View key={`seg-${j}`} style={styles.segment}>
                <Text style={styles.line}>{seg?.carrierCode || ""} {seg?.number || ""}</Text>
                <Text style={styles.line}>
                  {seg?.departure?.iataCode} → {seg?.arrival?.iataCode}
                </Text>
                <Text style={styles.small}>
                  {fmtDateTime(seg?.departure?.at)}  —  {fmtDateTime(seg?.arrival?.at)}
                </Text>
                {seg?.duration && <Text style={styles.small}>Duration: {seg.duration}</Text>}
              </View>
            ))}
            {it?.duration && <Text style={styles.small}>Total duration: {it.duration}</Text>}
          </View>
        ))}
      </View>
    );
  }, [kind, offer]);

  const hotelCard = useMemo(() => {
    if (kind !== "hotel" || !offer) return null;
    const hotel = offer?.hotel || {};
    const first = Array.isArray(offer?.offers) ? offer.offers[0] : undefined;
    const currency = first?.price?.currency;
    const total = first?.price?.grandTotal || first?.price?.total;
    const checkIn = first?.checkInDate;
    const checkOut = first?.checkOutDate;
    const roomType = first?.room?.type || first?.room?.description?.text;
    const guests = first?.guests?.adults ? `${first.guests.adults} adults` : undefined;
    const addr = hotel?.address || {};
    const addressLine = [addr?.lines?.join(", "), addr?.postalCode, addr?.cityName || addr?.cityName, addr?.countryCode]
      .filter(Boolean)
      .join(", ");
    return (
      <View style={styles.card}>
        <Text style={styles.cardTitle}>{hotel?.name || "Hotel"}</Text>
        {addressLine ? <Text style={styles.small}>{addressLine}</Text> : null}
        {hotel?.rating ? <Text style={styles.small}>Rating: {hotel.rating}/5</Text> : null}
        <View style={styles.divider} />
        <Text style={styles.line}>{roomType || "Room"}{guests ? ` • ${guests}` : ""}</Text>
        <Text style={styles.small}>{checkIn ? fmtDateTime(checkIn) : ""} → {checkOut ? fmtDateTime(checkOut) : ""}</Text>
        <Text style={styles.price}>{total ? `${total} ${currency}` : ""}</Text>
      </View>
    );
  }, [kind, offer]);

  const attractionCard = useMemo(() => {
    if (kind !== "attraction" || !offer) return null;
    const price = offer?.price ? `${offer.price} ${offer.currency || "USD"}` : "Price varies";
    const rating = offer?.rating ? `⭐ ${offer.rating}` : "";
    const location = offer?.location?.address || "Location not specified";
    
    return (
      <View style={styles.card}>
        <Text style={styles.cardTitle}>{offer?.name || "Attraction"}</Text>
        {offer?.category && <Text style={styles.small}>{offer.category}</Text>}
        <Text style={styles.line}>{offer?.description}</Text>
        <View style={styles.divider} />
        <View style={styles.attractionMeta}>
          {rating && <Text style={styles.rating}>{rating}</Text>}
          <Text style={styles.price}>{price}</Text>
        </View>
        {offer?.duration && <Text style={styles.small}>Duration: {offer.duration}</Text>}
        <Text style={styles.small}>{location}</Text>
      </View>
    );
  }, [kind, offer]);

  async function book() {
    try {
      setBusy(true);
      // Prefer Razorpay if available
      let razorpayAvailable = false;
      try {
        const rz = await api.getRazorpayConfig();
        razorpayAvailable = !!((rz?.data ?? rz)?.available);
      } catch {}

      if (razorpayAvailable) {
        // Razorpay flow
        const amountINR = amountInfo.currency === "INR"
          ? amountInfo.amount
          : Math.max(100, amountInfo.amount); // simplistic; ideally convert currency backend-side
        const order = await api.createRazorpayOrder(amountINR, "INR", `vacafy_${kind}`);
        const payload = (order?.data ?? order) as any;
        const orderId = payload?.id;
        const keyInfo = await api.getRazorpayConfig();
        const keyId = (keyInfo?.data ?? keyInfo)?.keyId;
        if (!orderId || !keyId) throw new Error("Razorpay not configured correctly");

        const options: any = {
          key: keyId,
          amount: amountINR,
          currency: "INR",
          name: "Vacafy",
          description: `${kind} booking`,
          order_id: orderId,
          prefill: {},
          theme: { color: "#0b5cff" },
        };
        const result = await RazorpayCheckout.open(options);
        // result: { razorpay_order_id, razorpay_payment_id, razorpay_signature }
        const ok = await api.verifyRazorpaySignature(
          result?.razorpay_order_id,
          result?.razorpay_payment_id,
          result?.razorpay_signature
        );
        const valid = !!((ok?.data ?? ok)?.valid);
        if (valid) {
          // Payment success - show suggestion to explore attractions
          postBookingSuggestAttractions();
        } else {
          Alert.alert("Payment", "Verification failed");
        }
      } else {
        // Try Stripe if available
        let stripeAvailable = false;
        try {
          const cfg = await api.getPaymentsConfig();
          stripeAvailable = !!((cfg?.data ?? cfg)?.stripeAvailable);
        } catch {}

        if (stripeAvailable) {
          const res = await api.createPaymentIntent(amountInfo.amount, amountInfo.currency, `${kind} booking`);
          const clientSecret = (res?.data ?? res)?.clientSecret;
          if (!clientSecret) throw new Error("No clientSecret returned");
          const { error: initError } = await initPaymentSheet({
            paymentIntentClientSecret: clientSecret,
            merchantDisplayName: "Vacafy",
            allowsDelayedPaymentMethods: true,
          });
          if (initError) throw new Error(initError.message);
          const { error: presentError } = await presentPaymentSheet();
          if (presentError) {
            Alert.alert("Payment", presentError.message);
          } else {
            // Payment success - show suggestion to explore attractions
            postBookingSuggestAttractions();
          }
        } else {
          // Mock pay fallback - treat as success
          postBookingSuggestAttractions(true);
        }
      }
    } catch (e: any) {
      Alert.alert("Payment failed", e?.response?.data?.detail ?? e?.message);
    } finally {
      setBusy(false);
    }
  }

  function postBookingSuggestAttractions(mock?: boolean) {
    const city = getCityCodeForAttractions();
    const successTitle = mock ? "Booking Successful (Mock)" : "Booking Successful";
    if (city) {
      // Persist last booked destination city for Home widget
      try {
        AsyncStorage.setItem("lastAttractionsCity", city);
      } catch {}
      Alert.alert(
        successTitle,
        `Want to explore top attractions in ${city}?`,
        [
          { text: "Not now", style: "cancel" },
          {
            text: "Show me",
            onPress: () => navigation.navigate("Attractions", { city, autoSearch: true }),
          },
        ]
      );
    } else {
      Alert.alert(successTitle, "Payment completed.");
    }
  }

  // Extract city code for attraction suggestions
  function getCityCodeForAttractions() {
    if (kind === "flight") {
      // Try to get destination city from flight segments
      const segments = offer?.itineraries?.[0]?.segments;
      return segments?.[segments.length - 1]?.arrival?.iataCode?.slice(0, 3);
    }
    if (kind === "hotel") {
      // Extract city from hotel location if available
      return offer?.hotel?.cityCode || offer?.cityCode;
    }
    return null;
  }

  const attractionCityCode = getCityCodeForAttractions();

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>{kind === "flight" ? "Flight Offer" : kind === "hotel" ? "Hotel Offer" : "Attraction"}</Text>
      {kind === "flight" ? flightCard : kind === "hotel" ? hotelCard : attractionCard}
      <View style={{ height: 8 }} />
      <Button
        title={busy ? "Creating Payment…" : `Book (${(amountInfo.amount/100).toFixed(2)} ${amountInfo.currency})`}
        onPress={book}
        disabled={busy}
      />

      {/* AI Itinerary Section (only for flight/hotel for now) */}
      {(kind === "flight" || kind === "hotel") && (
        <View style={styles.aiBox}>
          <Text style={styles.aiTitle}>AI Itinerary</Text>
          {!showItinerary && (
            <Button
              title={itLoading ? "Loading…" : itinerary ? "Show Itinerary" : "Generate Itinerary"}
              onPress={() => {
                if (!itinerary) loadItinerary();
                setShowItinerary(true);
              }}
              disabled={itLoading}
              color="#0b5cff"
            />
          )}
          {showItinerary && (
            <TouchableOpacity onPress={() => setShowItinerary(false)}>
              <Text style={styles.hideLink}>Hide Itinerary</Text>
            </TouchableOpacity>
          )}
          {itLoading && <ActivityIndicator style={{ marginTop: 8 }} />}
          {itError && <Text style={styles.error}>{itError}</Text>}
          {showItinerary && !itLoading && itinerary && itinerary.length > 0 && (
            <View style={styles.dayList}>
              {itinerary.map((d: any, idx: number) => (
                <View key={idx} style={styles.dayItem}>
                  <Text style={styles.dayTitle}>Day {d.day || idx + 1}</Text>
                  {d.summary && <Text style={styles.daySummary}>{d.summary}</Text>}
                  {Array.isArray(d.activities) && d.activities.map((a: any, i: number) => (
                    <Text key={i} style={styles.activity}>• {a.time ? `${a.time} ` : ""}{a.name || a.title || a.activity || a}</Text>
                  ))}
                  {d.notes && <Text style={styles.notes}>{d.notes}</Text>}
                </View>
              ))}
              {itMode && <Text style={styles.modeTag}>mode: {itMode}</Text>}
            </View>
          )}
        </View>
      )}
      
      {/* Show attractions suggestion for flights/hotels */}
      {(kind === "flight" || kind === "hotel") && attractionCityCode && (
        <View style={{ height: 8 }}>
          <Button
            title={`Explore ${attractionCityCode} Attractions`}
            onPress={() => navigation.navigate("Attractions", { city: attractionCityCode, autoSearch: true })}
            color="#ff6b35"
          />
        </View>
      )}

      {/* Similar attractions (for hotel/attraction context) */}
      {destinationCity && (kind === "hotel" || kind === "attraction") && (
        <View style={styles.aiBox}>
          <Text style={styles.aiTitle}>Similar Attractions Nearby</Text>
          {!simOpen && (
            <Button
              title={simLoading ? "Loading…" : similar ? "Show List" : "Find Similar"}
              onPress={() => {
                if (!similar) loadSimilarAttractions();
                setSimOpen(true);
              }}
              disabled={simLoading}
              color="#0b5cff"
            />
          )}
          {simOpen && (
            <TouchableOpacity onPress={() => setSimOpen(false)}>
              <Text style={styles.hideLink}>Hide Similar</Text>
            </TouchableOpacity>
          )}
          {simLoading && <ActivityIndicator style={{ marginTop: 8 }} />}
          {simError && <Text style={styles.error}>{simError}</Text>}
          {simOpen && !simLoading && similar && similar.length > 0 && (
            <View style={styles.simList}>
              {similar.map((s: any, idx: number) => (
                <View key={idx} style={styles.simItem}>
                  <Text style={styles.simName}>{s.name || s.title || s.id || `Attraction ${idx+1}`}</Text>
                  {s.category && <Text style={styles.simCategory}>{s.category}</Text>}
                  {s.description && <Text style={styles.simDesc}>{truncate(s.description, 140)}</Text>}
                </View>
              ))}
              {similar.length === 0 && <Text style={styles.small}>No similar attractions found.</Text>}
            </View>
          )}
        </View>
      )}
      
      <View style={{ height: 8 }} />
      <Button
        title={showRaw ? "Hide Raw JSON" : "Show Raw JSON"}
        onPress={() => setShowRaw((s) => !s)}
        color="#666"
      />
      {showRaw && (
        <>
          <View style={{ height: 8 }} />
          <Text style={styles.mono}>{JSON.stringify(offer, null, 2)}</Text>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 12 },
  title: { fontSize: 18, fontWeight: "700", marginBottom: 8 },
  mono: { fontFamily: "monospace", fontSize: 12, color: "#222" },
  card: {
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "#ddd",
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  cardTitle: { fontSize: 16, fontWeight: "700", marginBottom: 6 },
  price: { fontSize: 16, fontWeight: "700", marginTop: 6 },
  itinerary: { marginTop: 8, paddingTop: 4, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: "#eee" },
  itiTitle: { fontWeight: "700", marginBottom: 4 },
  segment: { marginBottom: 8 },
  line: { fontSize: 14 },
  small: { fontSize: 12, color: "#666", marginTop: 2 },
  divider: { height: 1, backgroundColor: "#eee", marginVertical: 8 },
  attractionMeta: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  rating: { fontSize: 14, color: "#ff6b35" },
  aiBox: {
    marginTop: 16,
    padding: 12,
    backgroundColor: "#f2f7ff",
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "#c9e1ff",
  },
  aiTitle: { fontSize: 15, fontWeight: "700", marginBottom: 6 },
  hideLink: { color: "#0b5cff", marginTop: 8, fontSize: 13 },
  error: { color: "#c00", marginTop: 6, fontSize: 12 },
  dayList: { marginTop: 8 },
  dayItem: { marginBottom: 12, paddingBottom: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: "#dde6f2" },
  dayTitle: { fontWeight: "700", marginBottom: 4 },
  daySummary: { fontSize: 13, marginBottom: 4 },
  activity: { fontSize: 12, color: "#333", marginLeft: 4 },
  notes: { fontSize: 12, fontStyle: "italic", marginTop: 4, color: "#555" },
  modeTag: { fontSize: 10, color: "#666", marginTop: 8, textAlign: "right" },
  simList: { marginTop: 8 },
  simItem: { marginBottom: 10, paddingBottom: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: "#dde6f2" },
  simName: { fontWeight: "600" },
  simCategory: { fontSize: 11, color: "#555", marginTop: 2 },
  simDesc: { fontSize: 12, color: "#333", marginTop: 2 },
});

// Simple truncate helper
function truncate(str: string, max: number) {
  if (!str) return str;
  return str.length > max ? str.slice(0, max - 1) + "…" : str;
}
