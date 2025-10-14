// src/api/client.ts
import axios, { AxiosInstance } from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

/**
 * Adjust baseURL to match your backend (local device/emulator differences).
 * - Android emulator: use 10.0.2.2 for local host
 * - Genymotion: 10.0.3.2
 * - Physical device: use your machine IP (e.g. http://192.168.1.10:8000)
 */
function getBaseUrl() {
  // Use port 8811 to match the local backend started by uvicorn
  if (Platform.OS === "android") return "http://10.0.2.2:8811";
  return "http://localhost:8811";
}

const client: AxiosInstance = axios.create({
  baseURL: getBaseUrl(),
  timeout: 10000,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
});

// --- Token helpers ---
const TOKEN_KEY = "vacafy_token";

export async function loadAuthToken(): Promise<void> {
  try {
    const t = await AsyncStorage.getItem(TOKEN_KEY);
    if (t) {
      client.defaults.headers.common["Authorization"] = `Bearer ${t}`;
    }
  } catch (err) {
    console.warn("loadAuthToken failed", err);
  }
}

export async function setAuthToken(token: string | null): Promise<void> {
  try {
    if (token) {
      await AsyncStorage.setItem(TOKEN_KEY, token);
      client.defaults.headers.common["Authorization"] = `Bearer ${token}`;
    } else {
      await AsyncStorage.removeItem(TOKEN_KEY);
      delete client.defaults.headers.common["Authorization"];
    }
  } catch (err) {
    console.warn("setAuthToken failed", err);
  }
}

// --- API helper object ---
export const api = {
  // Authentication
  login: (username: string, password: string) =>
    client.post("/users/login", { username, password }),

  register: (username: string, email: string, password: string) =>
    client.post("/users/register", { username, email, password }),

  // Trips
  createTrip: (payload: any) => client.post("/trips/", payload),
  getTrips: () => client.get("/trips/"),

  // Recommendations
  getRecommendedTrips: (limit = 10, min_reviews = 1) =>
    client.get(`/trips/recommended?limit=${limit}&min_reviews=${min_reviews}`),

  // Reviews
  createReview: (payload: any) => client.post("/reviews/", payload),
  getReviewsForTrip: (tripId: string) => client.get(`/reviews/${tripId}`),

  // Booking (Amadeus + Stripe)
  searchFlights: (origin: string, destination: string, date: string, adults = 1) =>
    client.get(`/booking/flights`, { params: { origin, destination, date, adults } }),

  searchHotels: (
    city: string,
    opts?: {
      adults?: number;
      roomQuantity?: number;
      checkInDate?: string;
      checkOutDate?: string;
      currency?: string;
      // New optional filters (SerpApi)
      sort?: "LOWEST_PRICE" | "HIGHEST_RATING" | "MOST_REVIEWED";
      minPrice?: number;
      maxPrice?: number;
      rating?: 7 | 8 | 9; // 7=3.5+, 8=4.0+, 9=4.5+
      hotelClass?: string; // e.g., '3' or '4,5'
      idsLimit?: number; // up to 300
      pages?: number; // up to 5
      gl?: string; // country code e.g., 'us'
      hl?: string; // language code e.g., 'en'
      noCache?: boolean;
    }
  ) => {
    const params: any = { city };
    if (opts?.adults != null) params.adults = opts.adults;
    if (opts?.roomQuantity != null) params.roomQuantity = opts.roomQuantity;
    if (opts?.checkInDate) params.checkInDate = opts.checkInDate;
    if (opts?.checkOutDate) params.checkOutDate = opts.checkOutDate;
    if (opts?.currency) params.currency = opts.currency;
    if (opts?.sort) params.sort = opts.sort;
    if (opts?.minPrice != null) params.minPrice = opts.minPrice;
    if (opts?.maxPrice != null) params.maxPrice = opts.maxPrice;
    if (opts?.rating != null) params.rating = opts.rating;
    if (opts?.hotelClass) params.hotelClass = opts.hotelClass;
    if (opts?.idsLimit != null) params.idsLimit = opts.idsLimit;
    if (opts?.pages != null) params.pages = opts.pages;
    if (opts?.gl) params.gl = opts.gl;
    if (opts?.hl) params.hl = opts.hl;
    if (opts?.noCache != null) params.noCache = opts.noCache;
    return client.get(`/booking/hotels`, { params });
  },

  createPaymentIntent: (amount: number, currency = "USD", description?: string) =>
    client.post(`/booking/create-payment-intent`, { amount, currency, description }),

  getStripePublishableKey: () => client.get(`/booking/stripe-pk`),
  getPaymentsConfig: () => client.get(`/booking/payments-config`),

  // Razorpay
  getRazorpayConfig: () => client.get(`/booking/razorpay/config`),
  createRazorpayOrder: (amount: number, currency = "INR", receipt?: string, notes?: any) =>
    client.post(`/booking/razorpay/order`, { amount, currency, receipt, notes }),
  verifyRazorpaySignature: (order_id: string, payment_id: string, signature: string) =>
    client.post(`/booking/razorpay/verify`, { order_id, payment_id, signature }),

  // Attractions
  getAttractions: (city: string, options?: { 
    latitude?: number; 
    longitude?: number; 
    radius?: number; 
    pageSize?: number; 
    pretty?: boolean 
  }) => {
    const params: any = { city };
    if (options?.latitude) params.latitude = options.latitude;
    if (options?.longitude) params.longitude = options.longitude;
    if (options?.radius) params.radius = options.radius;
    if (options?.pageSize) params.page_size = options.pageSize;
    if (options?.pretty) params.pretty = options.pretty;
    return client.get(`/booking/attractions`, { params });
  },

  // AI
  aiGenerateItinerary: (payload: { destination: string; startDate: string; endDate: string; preferences?: string[]; budget?: string; rich?: boolean }) =>
    client.post(`/ai/itinerary`, payload),
  aiTripReviewsSummary: (tripId: string, rich = false) => client.get(`/ai/reviews/summary`, { params: { tripId, rich } }),
  aiUserRecommendations: (limit = 10, min_reviews = 1) => client.get(`/ai/recommendations`, { params: { limit, min_reviews } }),
  aiDestinationGuide: (city: string, rich = false) => client.get(`/ai/destination-guide`, { params: { city, rich } }),
  aiSimilarAttractions: (
    city: string,
    seed: string,
    limit = 10,
    options?: { latitude?: number; longitude?: number; radius?: number; pageSize?: number }
  ) => {
    const params: any = { city, seed, limit };
    if (options?.latitude != null) params.latitude = options.latitude;
    if (options?.longitude != null) params.longitude = options.longitude;
    if (options?.radius != null) params.radius = options.radius;
    if (options?.pageSize != null) params["page[limit]"] = options.pageSize;
    return client.get(`/ai/similar-attractions`, { params });
  },
};

export default client;
