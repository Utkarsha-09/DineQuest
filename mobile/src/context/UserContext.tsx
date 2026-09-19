import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import {
  fetchUserProfile,
  getStoredUser,
  UserProfile,
} from "../services/user";

type UserContextType = {
  user: UserProfile | null;
  loading: boolean;
  refreshUser: () => Promise<void>;
  setUserFromLogin: (userData: any) => Promise<void>;
  logout: () => Promise<void>;
};

const UserContext = createContext<UserContextType | undefined>(undefined);

export function UserProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const loadUser = useCallback(async () => {
    try {
      const token = await AsyncStorage.getItem("explorerToken");

      if (!token) {
        setUser(null);
        setLoading(false);
        return;
      }

      const stored = await getStoredUser();

      if (stored && stored.id) {
        // Hydrate temporary user while fetching fresh profile
        setUser({
          id: String(stored.id),
          publicId: stored.publicId,
          username: stored.username,
          name: stored.name || "",
          email: stored.email || "",
          bio: stored.bio || "",
          avatar: stored.avatar || "default",
          city: stored.city || "",
          followersCount: typeof stored.followersCount === "number" ? stored.followersCount : 0,
          followingCount: typeof stored.followingCount === "number" ? stored.followingCount : 0,
          friendsCount: typeof stored.friendsCount === "number" ? stored.friendsCount : 0,
          privacy: stored.privacy,
          xp: typeof stored.xp === "number" ? stored.xp : 0,
          level: typeof stored.level === "number" ? stored.level : 1,
          adventureScore:
            typeof stored.adventureScore === "number"
              ? stored.adventureScore
              : 0,
          completedQuests:
            typeof stored.completedQuests === "number"
              ? stored.completedQuests
              : 0,
          badges: Array.isArray(stored.badges) ? stored.badges : [],
          ranking: stored.ranking,
        });

        // Fetch authoritative profile from backend
        const freshProfile = await fetchUserProfile(String(stored.id));

        if (freshProfile) {
          setUser(freshProfile);
          await AsyncStorage.setItem(
            "explorerUser",
            JSON.stringify(freshProfile)
          );
        }
      }
    } catch (error) {
      console.error("Failed to load user in UserContext:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const refreshUser = useCallback(async () => {
    try {
      const token = await AsyncStorage.getItem("explorerToken");

      if (!token) {
        setUser(null);
        return;
      }

      let userId = user?.id;

      if (!userId) {
        const stored = await getStoredUser();
        userId = stored?.id ? String(stored.id) : undefined;
      }

      if (!userId) {
        return;
      }

      const freshProfile = await fetchUserProfile(userId);

      if (freshProfile) {
        setUser(freshProfile);
        await AsyncStorage.setItem(
          "explorerUser",
          JSON.stringify(freshProfile)
        );
      }
    } catch (error) {
      console.error("Failed to refresh user profile:", error);
    }
  }, [user?.id]);

  const setUserFromLogin = useCallback(
    async (userData: any) => {
      try {
        const userId = String(userData.id || userData._id);

        const initialProfile: UserProfile = {
          id: userId,
          publicId: userData.publicId,
          username: userData.username,
          name: userData.name || "",
          email: userData.email || "",
          bio: userData.bio || "",
          avatar: userData.avatar || "default",
          city: userData.city || "",
          followersCount: typeof userData.followersCount === "number" ? userData.followersCount : 0,
          followingCount: typeof userData.followingCount === "number" ? userData.followingCount : 0,
          friendsCount: typeof userData.friendsCount === "number" ? userData.friendsCount : 0,
          privacy: userData.privacy,
          xp: typeof userData.xp === "number" ? userData.xp : 0,
          level: typeof userData.level === "number" ? userData.level : 1,
          adventureScore:
            typeof userData.adventureScore === "number"
              ? userData.adventureScore
              : 0,
          completedQuests:
            typeof userData.completedQuests === "number"
              ? userData.completedQuests
              : 0,
          badges: Array.isArray(userData.badges) ? userData.badges : [],
          ranking: userData.ranking,
        };

        setUser(initialProfile);

        // Fetch authoritative profile immediately with completedQuests & badges
        const freshProfile = await fetchUserProfile(userId);

        if (freshProfile) {
          setUser(freshProfile);
          await AsyncStorage.setItem(
            "explorerUser",
            JSON.stringify(freshProfile)
          );
        }
      } catch (error) {
        console.error("Failed to set user from login:", error);
      }
    },
    []
  );

  const logout = useCallback(async () => {
    try {
      await AsyncStorage.multiRemove(["explorerToken", "explorerUser"]);
      setUser(null);
      router.replace("/login");
    } catch (error) {
      console.error("Logout error in UserContext:", error);
      throw error;
    }
  }, [router]);

  return (
    <UserContext.Provider
      value={{
        user,
        loading,
        refreshUser,
        setUserFromLogin,
        logout,
      }}
    >
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  const context = useContext(UserContext);

  if (!context) {
    throw new Error("useUser must be used within a UserProvider");
  }

  return context;
}

