import React, { createContext, useContext, useEffect, useState } from "react";
import * as SecureStore from "expo-secure-store";
import { partnerApi, PartnerUser } from "@/services/partnerApi";
import { partnerSocket } from "@/services/partnerSocket";

const TOKEN_KEY = "partnerToken";

interface PartnerAuthContextType {
  partner: PartnerUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const PartnerAuthContext = createContext<PartnerAuthContextType | undefined>(undefined);

export function PartnerAuthProvider({ children }: { children: React.ReactNode }) {
  const [partner, setPartner] = useState<PartnerUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Initialize session from SecureStore on startup
  useEffect(() => {
    let isMounted = true;

    async function loadStoredSession() {
      try {
        const storedToken = await SecureStore.getItemAsync(TOKEN_KEY);
        if (!storedToken) {
          if (isMounted) setIsLoading(false);
          return;
        }

        // Validate token by fetching partner profile
        try {
          const profileData = await partnerApi.getProfile(storedToken);
          if (isMounted && profileData?.partner) {
            setToken(storedToken);
            setPartner(profileData.partner);
            partnerSocket.connect(storedToken);
          }
        } catch (apiErr: any) {
          console.warn("Stored partner token is invalid or expired:", apiErr?.message);
          await SecureStore.deleteItemAsync(TOKEN_KEY);
          if (isMounted) {
            setToken(null);
            setPartner(null);
          }
        }
      } catch (err) {
        console.error("Error reading partner session:", err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    loadStoredSession();

    return () => {
      isMounted = false;
    };
  }, []);

  const login = async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const data = await partnerApi.login(email, password);
      if (!data.token || !data.partner) {
        throw new Error("Invalid response from server");
      }

      await SecureStore.setItemAsync(TOKEN_KEY, data.token);
      setToken(data.token);
      setPartner(data.partner);
      partnerSocket.connect(data.token);
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    setIsLoading(true);
    try {
      partnerSocket.disconnect();
      await SecureStore.deleteItemAsync(TOKEN_KEY);
      setToken(null);
      setPartner(null);
    } catch (err) {
      console.error("Error during partner logout:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const refreshProfile = async () => {
    if (!token) return;
    try {
      const profileData = await partnerApi.getProfile(token);
      if (profileData?.partner) {
        setPartner(profileData.partner);
      }
    } catch (err) {
      console.warn("Failed to refresh partner profile:", err);
    }
  };

  return (
    <PartnerAuthContext.Provider
      value={{
        partner,
        token,
        isAuthenticated: !!token && !!partner,
        isLoading,
        login,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </PartnerAuthContext.Provider>
  );
}

export function usePartnerAuth(): PartnerAuthContextType {
  const context = useContext(PartnerAuthContext);
  if (!context) {
    throw new Error("usePartnerAuth must be used within a PartnerAuthProvider");
  }
  return context;
}
