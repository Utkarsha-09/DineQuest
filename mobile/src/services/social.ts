import { apiRequest } from "./api";
import { UserBadge, UserPrivacy } from "./user";

export type SocialRelationship = {
  isSelf: boolean;
  isFollowing: boolean;
  isFollowedBy: boolean;
  isFriend: boolean;
};

export type PublicProfile = {
  publicId: string;
  username: string;
  name: string;
  bio?: string;
  avatar?: string;
  city?: string;
  xp?: number;
  level?: number;
  adventureScore?: number;
  followersCount: number;
  followingCount: number;
  friendsCount: number;
  badges?: UserBadge[];
  ranking?: {
    global: number | null;
    city: number | null;
  };
  completedQuests?: number | null;
  relationship: SocialRelationship;
  isPrivate?: boolean;
  createdAt?: string;
};

export type SocialFollowerUser = {
  publicId: string;
  username: string;
  name: string;
  avatar?: string;
  level?: number;
  adventureScore?: number;
  xp?: number;
  city?: string;
};

export type SocialUser = SocialFollowerUser;

export type FollowResponse = {
  message: string;
  isMutual: boolean;
  relationship: {
    isFollowing: boolean;
    isMutual: boolean;
    isFriend: boolean;
  };
  target: {
    publicId: string;
    username: string;
    name?: string;
  };
};

/**
 * Fetch a public explorer profile by publicId (dq_xxxxxxxx) or @username
 * Strictly sanitized: never returns or requires MongoDB _id
 */
export const fetchPublicProfile = async (
  identifier: string
): Promise<PublicProfile | null> => {
  if (!identifier) return null;

  try {
    const clean = identifier.trim().toLowerCase();
    const result = await apiRequest(`/api/users/public/${encodeURIComponent(clean)}`);

    if (result && result.publicProfile) {
      return result.publicProfile as PublicProfile;
    }

    return null;
  } catch (error) {
    console.error(`Failed to fetch public profile for ${identifier}:`, error);
    throw error;
  }
};

/**
 * Follow an explorer by publicId (dq_xxxxxxxx)
 */
export const followUser = async (
  publicId: string
): Promise<FollowResponse> => {
  const clean = publicId.trim().toLowerCase();
  return await apiRequest(`/api/social/follow/${encodeURIComponent(clean)}`, {
    method: "POST",
  });
};

/**
 * Unfollow an explorer by publicId (dq_xxxxxxxx)
 */
export const unfollowUser = async (
  publicId: string
): Promise<FollowResponse> => {
  const clean = publicId.trim().toLowerCase();
  return await apiRequest(`/api/social/unfollow/${encodeURIComponent(clean)}`, {
    method: "POST",
  });
};

/**
 * Fetch followers list for an explorer
 */
export const fetchFollowers = async (
  publicId: string,
  page: number = 1,
  limit: number = 50
): Promise<{ count: number; followers: SocialFollowerUser[] } | null> => {
  try {
    const clean = publicId.trim().toLowerCase();
    const result = await apiRequest(
      `/api/social/followers/${encodeURIComponent(clean)}?page=${page}&limit=${limit}`
    );
    return result;
  } catch (error) {
    console.error(`Failed to fetch followers for ${publicId}:`, error);
    return null;
  }
};

/**
 * Fetch following list for an explorer
 */
export const fetchFollowing = async (
  publicId: string,
  page: number = 1,
  limit: number = 50
): Promise<{ count: number; following: SocialFollowerUser[] } | null> => {
  try {
    const clean = publicId.trim().toLowerCase();
    const result = await apiRequest(
      `/api/social/following/${encodeURIComponent(clean)}?page=${page}&limit=${limit}`
    );
    return result;
  } catch (error) {
    console.error(`Failed to fetch following for ${publicId}:`, error);
    return null;
  }
};

/**
 * Fetch mutual friends list for an explorer
 */
export const fetchFriends = async (
  publicId?: string,
  page: number = 1,
  limit: number = 50
): Promise<{ count: number; friends: SocialFollowerUser[] } | null> => {
  if (!publicId) return { count: 0, friends: [] };
  try {
    const clean = publicId.trim().toLowerCase();
    const result = await apiRequest(
      `/api/social/friends/${encodeURIComponent(clean)}?page=${page}&limit=${limit}`
    );
    return result;
  } catch (error) {
    console.error(`Failed to fetch friends for ${publicId}:`, error);
    return null;
  }
};
