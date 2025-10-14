// App.tsx - Simple test version
import React from "react";
import { View, Text } from "react-native";

export default function App() {
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "white" }}>
      <Text style={{ fontSize: 24, color: "black" }}>Vacafy App Test</Text>
      <Text style={{ fontSize: 16, color: "gray", marginTop: 10 }}>If you see this, the app is working!</Text>
    </View>
  );
}