import AsyncStorage from "@react-native-async-storage/async-storage";
import { apiRequest } from "./api";

export type UserBadge = {
  _id?: string;
  id?: string;
  name: string;
  description: string;
  icon: string;
  requirementType?: string;
  requirementValue?: number;
  xpReward?: number;
  isActive?: boolean;
};

export type UserRanking = {
  global: number | null;
  city: number | null;
};

export type UserPrivacy = {
  profileVisibility?: "PUBLIC" | "FRIENDS_ONLY" | "PRIVATE";
  activityVisibility?: "PUBLIC" | "FRIENDS_ONLY" | "PRIVATE";
  allowMessagesFrom?: "EVERYONE" | "FRIENDS" | "NONE";
};

export type UserProfile = {
  id: string;
  publicId?: string;
  username?: string;
  name: string;
  email: string;
  bio?: string;
  avatar?: string;
  city: string;
  followersCount?: number;
  followingCount?: number;
  friendsCount?: number;
  privacy?: UserPrivacy;
  xp: number;
  level: number;
  adventureScore: number;
  completedQuests: number;
  badges: UserBadge[];
  ranking?: UserRanking;
};

export type LeaderboardPlayer = {
  rank: number;
  name: string;
  username?: string;
  publicId?: string;
  avatar?: string;
  city?: string;
  xp: number;
  level?: number;
  adventureScore?: number;
  badges?: UserBadge[];
  rankChange?: number;
  rankStatus?: "up" | "down" | "same" | "new";
};

export type LeaderboardResponse = {
  scope: string;
  city: string;
  count: number;
  leaderboard: LeaderboardPlayer[];
};

export const getStoredUser = async (): Promise<Partial<UserProfile> | null> => {
  try {
    const raw = await AsyncStorage.getItem("explorerUser");
    if (!raw) {
      return null;
    }
    return JSON.parse(raw);
  } catch (error) {
    console.error("Failed to parse stored explorerUser:", error);
    return null;
  }
};

export const fetchUserProfile = async (
  userId: string
): Promise<UserProfile | null> => {
  if (!userId) {
    return null;
  }

  try {
    const result = await apiRequest(`/api/users/${userId}`);

    if (result && result.profile) {
      return {
        id: String(result.profile.id || result.profile._id || userId),
        publicId: result.profile.publicId || undefined,
        username: result.profile.username || undefined,
        name: result.profile.name || "",
        email: result.profile.email || "",
        bio: result.profile.bio || "",
        avatar: result.profile.avatar || "default",
        city: result.profile.city || "",
        followersCount: typeof result.profile.followersCount === "number" ? result.profile.followersCount : 0,
        followingCount: typeof result.profile.followingCount === "number" ? result.profile.followingCount : 0,
        friendsCount: typeof result.profile.friendsCount === "number" ? result.profile.friendsCount : 0,
        privacy: result.profile.privacy,
        xp: typeof result.profile.xp === "number" ? result.profile.xp : 0,
        level:
          typeof result.profile.level === "number"
            ? result.profile.level
            : 1,
        adventureScore:
          typeof result.profile.adventureScore === "number"
            ? result.profile.adventureScore
            : 0,
        completedQuests:
          typeof result.profile.completedQuests === "number"
            ? result.profile.completedQuests
            : 0,
        badges: Array.isArray(result.profile.badges)
          ? result.profile.badges
          : [],
        ranking: result.profile.ranking || {
          global: null,
          city: null,
        },
      };
    }

    return null;
  } catch (error) {
    console.error(`Failed to fetch profile for user ${userId}:`, error);
    return null;
  }
};

export const fetchLeaderboard = async (
  city?: string
): Promise<LeaderboardResponse | null> => {
  try {
    const query = city ? `?city=${encodeURIComponent(city)}` : "";
    const result = await apiRequest(`/api/users/leaderboard${query}`);

    if (result && Array.isArray(result.leaderboard)) {
      return result as LeaderboardResponse;
    }

    return null;
  } catch (error) {
    console.error("Failed to fetch leaderboard:", error);
    return null;
  }
};

