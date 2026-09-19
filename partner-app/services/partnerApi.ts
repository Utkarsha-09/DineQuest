import axios from "axios";
import { BASE_URL } from "@/config/api";

export interface PartnerUser {
  id: string;
  businessName: string;
  ownerName: string;
  email: string;
  phone?: string;
  category?: string;
  city?: string;
  status?: "PENDING" | "APPROVED" | "REJECTED" | "SUSPENDED";
  isVerified?: boolean;
  isActive?: boolean;
}

export interface PartnerRegistrationPayload {
  businessName: string;
  ownerName: string;
  email: string;
  phone?: string;
  category: "Restaurant" | "Cafe" | "Sports" | "Outdoor" | "Activity" | "Other";
  description?: string;
  address: string;
  city: string;
  latitude: number;
  longitude: number;
  password: string;
}

export interface ActiveParticipant {
  sessionId: string;
  participant: {
    id: string;
    name: string;
    city?: string;
    xp?: number;
    level?: number;
    adventureScore?: number;
  } | null;
  quest: {
    id: string;
    title: string;
    description?: string;
    xpReward?: number;
    badgeName?: string;
    difficulty?: string;
    questType?: string;
  } | null;
  experience: {
    id: string;
    name: string;
    category?: string;
    address?: string;
    city?: string;
  } | null;
  status: string;
  verificationMethod?: string;
  startedAt?: string;
  expiresAt?: string;
}

export interface VerificationResult {
  message: string;
  session: {
    id: string;
    status: string;
    completedAt: string;
    qrVerifiedAt?: string;
  };
  quest: {
    id: string;
    title: string;
    experience?: string;
  };
  participant: {
    id: string;
    name: string;
    city?: string;
  };
  reward?: {
    questXP: number;
    badgeXP: number;
    totalXPEarned: number;
    totalXP: number;
    level: number;
    adventureScore?: number;
  };
  achievements?: any[];
  completion?: any;
}

export interface VenueQuest {
  _id: string;
  title: string;
  description: string;
  experience: string | { _id: string; name: string };
  xpReward: number;
  badgeName?: string;
  difficulty: "Easy" | "Medium" | "Hard";
  questType: string;
  isActive: boolean;
}

export const partnerApi = {
  // Register (Pending Approval)
  register: async (
    payload: PartnerRegistrationPayload
  ): Promise<{ message: string; partner: PartnerUser }> => {
    const res = await axios.post(`${BASE_URL}/api/partners/register`, {
      ...payload,
      email: payload.email.trim().toLowerCase(),
    });
    return res.data;
  },

  // Login
  login: async (email: string, password: string): Promise<{ token: string; partner: PartnerUser }> => {
    const res = await axios.post(`${BASE_URL}/api/partners/login`, {
      email: email.trim().toLowerCase(),
      password,
    });
    return res.data;
  },

  // Profile
  getProfile: async (token: string): Promise<{ partner: PartnerUser }> => {
    const res = await axios.get(`${BASE_URL}/api/partners/profile`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return res.data;
  },

  // Active Participants
  getActiveParticipants: async (token: string): Promise<ActiveParticipant[]> => {
    const res = await axios.get(`${BASE_URL}/api/partners/active-participants`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return res.data.participants || [];
  },

  // Verify Visit
  verifyQuestVisit: async (
    sessionId: string,
    verificationCode: string,
    token: string
  ): Promise<VerificationResult> => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    try {
      const response = await fetch(`${BASE_URL}/api/quest-completions/partner/verify`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          sessionId: sessionId.trim(),
          verificationCode: verificationCode.trim(),
        }),
        signal: controller.signal,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Quest verification failed");
      }

      return data;
    } finally {
      clearTimeout(timeoutId);
    }
  },

  // Quests for an Experience
  getQuestsByExperience: async (experienceId: string): Promise<VenueQuest[]> => {
    const res = await axios.get(`${BASE_URL}/api/quests`, {
      params: { experience: experienceId },
    });
    return res.data.quests || [];
  },
};
