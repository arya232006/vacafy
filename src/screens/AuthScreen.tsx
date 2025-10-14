// src/screens/AuthScreen.tsx
import React, { useContext, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Button,
  StyleSheet,
  Alert,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { AuthContext } from "../context/AuthContext";
import { api } from "../api/client";

/** helper to format axios / FastAPI errors */
function formatApiError(err: any): string {
  const data = err?.response?.data;
  if (!data) return err?.message ?? String(err);

  // FastAPI validation detail array
  if (Array.isArray(data?.detail)) {
    return data.detail.map((d: any) => d.msg ?? JSON.stringify(d)).join(", ");
  }
  if (typeof data.detail === "string") return data.detail;
  if (typeof data.message === "string") return data.message;
  return JSON.stringify(data);
}

export default function AuthScreen() {
  // NOTE: AuthContext should provide signIn(token...) as in your App.tsx
  const { signIn, loading } = useContext(AuthContext);

  // keep separate state for the register form so UX is clearer
  const [loginUsername, setLoginUsername] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  const [regUsername, setRegUsername] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [registering, setRegistering] = useState(false);

  const onLogin = async () => {
    if (!loginUsername || !loginPassword) return Alert.alert("Please enter username and password");
    try {
      await signIn(loginUsername, loginPassword);
    } catch (err: any) {
      const msg = formatApiError(err);
      Alert.alert("Login failed", msg || err?.message || "Unknown error");
    }
  };

  const onRegister = async () => {
    if (!regUsername || !regEmail || !regPassword) {
      return Alert.alert("Please enter username, email and password to register");
    }
    setRegistering(true);
    try {
      // IMPORTANT: pass username, email, password to match client.ts / backend
      await api.register(regUsername, regEmail, regPassword);
      Alert.alert("Registered", "Account created. You can now log in.");
      // clear register fields
      setRegUsername("");
      setRegEmail("");
      setRegPassword("");
    } catch (err: any) {
      const msg = formatApiError(err);
      Alert.alert("Register failed", msg || err?.message || "Unknown error");
    } finally {
      setRegistering(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Vacafy — Sign in</Text>

      <TextInput
        style={styles.input}
        placeholder="Username"
        autoCapitalize="none"
        value={loginUsername}
        onChangeText={setLoginUsername}
      />

      <TextInput
        style={styles.input}
        placeholder="Password"
        secureTextEntry
        value={loginPassword}
        onChangeText={setLoginPassword}
      />

      <Button title={loading ? "Signing in..." : "Sign in"} onPress={onLogin} disabled={loading} />

      <View style={{ height: 18 }} />

      <Text style={{ marginBottom: 8, textAlign: "center" }}>Or create a new account</Text>

      <TextInput
        style={styles.input}
        placeholder="Username"
        autoCapitalize="none"
        value={regUsername}
        onChangeText={setRegUsername}
      />

      <TextInput
        style={styles.input}
        placeholder="Email"
        autoCapitalize="none"
        keyboardType="email-address"
        value={regEmail}
        onChangeText={setRegEmail}
      />

      <TextInput
        style={styles.input}
        placeholder="Password"
        secureTextEntry
        value={regPassword}
        onChangeText={setRegPassword}
      />

      <TouchableOpacity style={styles.registerBtn} onPress={onRegister} disabled={registering}>
        {registering ? <ActivityIndicator color="#fff" /> : <Text style={styles.registerText}>Register</Text>}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, justifyContent: "center" },
  title: { fontSize: 22, fontWeight: "700", marginBottom: 20, textAlign: "center" },
  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    padding: 12,
    marginBottom: 12,
    borderRadius: 8,
    backgroundColor: "#fff",
  },
  registerBtn: {
    backgroundColor: "#2b6cb0",
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  registerText: { color: "#fff", fontWeight: "600" },
});
