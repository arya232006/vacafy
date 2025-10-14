// src/context/AuthContext.tsx
import React from "react";

export type AuthContextType = {
  token: string | null;
  loading: boolean;
  signIn: (username: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
};

export const AuthContext = React.createContext<AuthContextType>({
  token: null,
  loading: true,
  signIn: async () => {},
  signOut: async () => {},
});
