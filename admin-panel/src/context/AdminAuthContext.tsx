import React, { createContext, useContext, useState, useEffect } from "react";
import { api } from "../services/api";

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
  city?: string;
  username?: string;
}

interface AdminAuthContextType {
  admin: AdminUser | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AdminAuthContext = createContext<AdminAuthContextType | undefined>(undefined);

export const AdminAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initializeAuth = async () => {
      const savedToken = sessionStorage.getItem("dinequest_admin_token");
      const savedProfile = sessionStorage.getItem("dinequest_admin_profile");

      if (savedToken && savedProfile) {
        try {
          const parsed = JSON.parse(savedProfile) as AdminUser;
          if (parsed.role === "ADMIN") {
            setToken(savedToken);
            setAdmin(parsed);

            // Verify live session with backend
            const verifyRes = await api.get("/api/admin/me");
            if (verifyRes.data?.admin) {
              setAdmin(verifyRes.data.admin);
              sessionStorage.setItem("dinequest_admin_profile", JSON.stringify(verifyRes.data.admin));
            }
          } else {
            sessionStorage.removeItem("dinequest_admin_token");
            sessionStorage.removeItem("dinequest_admin_profile");
          }
        } catch {
          sessionStorage.removeItem("dinequest_admin_token");
          sessionStorage.removeItem("dinequest_admin_profile");
        }
      }
      setLoading(false);
    };

    initializeAuth();
  }, []);

  const login = async (email: string, password: string) => {
    // Reuse existing user authentication endpoint
    const response = await api.post("/api/users/login", {
      email: email.trim().toLowerCase(),
      password,
    });

    const { token: receivedToken, user } = response.data;

    if (!user || user.role !== "ADMIN") {
      throw new Error(
        "Access Denied: Administrator role required. This account does not possess operational privileges."
      );
    }

    const adminUser: AdminUser = {
      id: user.id || user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      city: user.city,
      username: user.username,
    };

    sessionStorage.setItem("dinequest_admin_token", receivedToken);
    sessionStorage.setItem("dinequest_admin_profile", JSON.stringify(adminUser));

    setToken(receivedToken);
    setAdmin(adminUser);
  };

  const logout = () => {
    sessionStorage.removeItem("dinequest_admin_token");
    sessionStorage.removeItem("dinequest_admin_profile");
    setToken(null);
    setAdmin(null);
  };

  return (
    <AdminAuthContext.Provider value={{ admin, token, loading, login, logout }}>
      {children}
    </AdminAuthContext.Provider>
  );
};

export const useAdminAuth = () => {
  const context = useContext(AdminAuthContext);
  if (!context) {
    throw new Error("useAdminAuth must be used within an AdminAuthProvider");
  }
  return context;
};
