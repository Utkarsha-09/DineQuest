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

export interface VenueExperience {
  _id: string;
  name: string;
  category: string;
  address: string;
  city: string;
  description?: string;
  isActive: boolean;
}

export interface VenueActivity {
  _id: string;
  title: string;
  category: string;
  pricingType: string;
  price: number;
  durationMinutes?: number;
}

export interface VenueResponse {
  success: boolean;
  venue: VenueExperience | null;
  experiences: VenueExperience[];
  activities: VenueActivity[];
}

export interface PartnerQuestPayload {
  title: string;
  description: string;
  difficulty: "Easy" | "Medium" | "Hard";
  questType: "Daily" | "Weekend" | "Special";
  badgeName?: string;
  imageUrl?: string;
  bookingActivity?: string;
  experienceId?: string;
  startDate?: string;
  endDate?: string;
  publish?: boolean;
  isActive?: boolean;
}

export interface PartnerQuestItem {
  _id: string;
  title: string;
  description: string;
  experience: {
    _id: string;
    name: string;
    category?: string;
    address?: string;
    city?: string;
  } | string;
  partner?: string;
  xpReward: number;
  badgeName?: string;
  imageUrl?: string;
  difficulty: "Easy" | "Medium" | "Hard";
  questType: "Daily" | "Weekend" | "Special";
  isActive: boolean;
  bookingActivity?: {
    _id: string;
    title: string;
    category: string;
    pricingType?: string;
    price?: number;
  } | null;
  activeExplorers?: number;
  startDate?: string;
  endDate?: string | null;
  createdAt?: string;
  updatedAt?: string;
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

  // Quests for an Experience (Public view)
  getQuestsByExperience: async (experienceId: string): Promise<VenueQuest[]> => {
    const res = await axios.get(`${BASE_URL}/api/quests`, {
      params: { experience: experienceId },
    });
    return res.data.quests || [];
  },

  // ----------------------------------------------------
  // PARTNER VENUE & QUEST MANAGEMENT
  // ----------------------------------------------------

  // Get authenticated partner's venue and bookable activities
  getVenue: async (token: string): Promise<VenueResponse> => {
    const res = await axios.get(`${BASE_URL}/api/partners/venue`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return res.data;
  },

  // Get all quests owned by authenticated partner (both Live and Drafts)
  getPartnerQuests: async (
    token: string
  ): Promise<{ success: boolean; count: number; quests: PartnerQuestItem[] }> => {
    const res = await axios.get(`${BASE_URL}/api/partners/quests`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return {
      success: res.data.success,
      count: res.data.count || 0,
      quests: res.data.quests || [],
    };
  },

  // Create a new quest for partner's venue
  createQuest: async (
    payload: PartnerQuestPayload,
    token: string
  ): Promise<{ success: boolean; message: string; quest: PartnerQuestItem }> => {
    const res = await axios.post(`${BASE_URL}/api/partners/quests`, payload, {
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });
    return res.data;
  },

  // Update an existing partner quest
  updateQuest: async (
    id: string,
    payload: Partial<PartnerQuestPayload>,
    token: string
  ): Promise<{ success: boolean; message: string; quest: PartnerQuestItem }> => {
    const res = await axios.put(`${BASE_URL}/api/partners/quests/${id}`, payload, {
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });
    return res.data;
  },

  // Toggle or set quest live status (publish vs pause/draft)
  toggleQuestStatus: async (
    id: string,
    token: string,
    isActive?: boolean
  ): Promise<{ success: boolean; message: string; quest: { id: string; title: string; isActive: boolean } }> => {
    const res = await axios.patch(
      `${BASE_URL}/api/partners/quests/${id}/status`,
      isActive !== undefined ? { isActive } : {},
      {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      }
    );
    return res.data;
  },

  // ----------------------------------------------------
  // BOOKABLE EXPERIENCES & GROUP VERIFICATION
  // ----------------------------------------------------

  // Get list of bookings for authenticated partner
  getBookings: async (
    token: string,
    filters?: {
      date?: string;
      status?: string;
      activityId?: string;
      page?: number;
      limit?: number;
    }
  ): Promise<{
    bookings: PartnerBooking[];
    pagination: {
      page: number;
      limit: number;
      totalCount: number;
      totalPages: number;
    };
  }> => {
    const res = await axios.get(`${BASE_URL}/api/partner/bookings`, {
      headers: { Authorization: `Bearer ${token}` },
      params: filters,
    });
    return {
      bookings: res.data.bookings || [],
      pagination: res.data.pagination || {
        page: 1,
        limit: 20,
        totalCount: 0,
        totalPages: 0,
      },
    };
  },

  // Get single booking details and participant roster
  getBookingById: async (
    bookingId: string,
    token: string
  ): Promise<PartnerBookingDetailResponse> => {
    const res = await axios.get(`${BASE_URL}/api/partner/bookings/${bookingId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return res.data;
  },

  // Verify participant pass via QR secret or Fallback Code
  verifyParticipantPass: async (
    payload: { qrSecret?: string; code?: string },
    token: string
  ): Promise<PartnerParticipantVerificationResponse> => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    try {
      const response = await fetch(
        `${BASE_URL}/api/partner/bookings/verify-participant`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
          signal: controller.signal,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Pass verification failed");
      }

      return data;
    } finally {
      clearTimeout(timeoutId);
    }
  },
};

export interface PartnerBooking {
  _id: string;
  bookingReference: string;
  user: {
    _id: string;
    name: string;
    email?: string;
    phone?: string;
    city?: string;
  };
  activity: {
    _id: string;
    title: string;
    category: string;
    imageUrl?: string;
    slotDurationMinutes?: number;
    pricing?: {
      basePrice: number;
      pricingType: string;
      currency: string;
    };
    minMembers?: number;
    maxMembers?: number;
  };
  experience: {
    _id: string;
    name: string;
    address?: string;
    city?: string;
    latitude?: number;
    longitude?: number;
  };
  partner: string;
  bookingDate: string;
  startTime: string;
  endTime: string;
  startDateTime: string;
  endDateTime: string;
  numberOfMembers: number;
  totalPrice: number;
  paymentStatus: string;
  status:
    | "CONFIRMED"
    | "PARTIAL_CHECKIN"
    | "COMPLETED"
    | "CANCELLED"
    | "NO_SHOW";
  verifiedCount: number;
  firstVerifiedAt?: string | null;
  completedAt?: string | null;
  notes?: string;
  createdAt?: string;
}

export interface PartnerBookingParticipant {
  _id: string;
  booking: string;
  activity: string;
  partner: string;
  participantNumber: number;
  displayName: string;
  registeredUser?: {
    _id: string;
    name: string;
    city?: string;
    xp?: number;
    level?: number;
  } | null;
  status: "PENDING" | "VERIFIED" | "CANCELLED" | "EXPIRED";
  verifiedAt?: string | null;
  verificationMethod?: "QR_SCAN" | "PIN_ENTRY" | "STAFF_MANUAL" | null;
  xpAwarded: boolean;
  expiresAt: string;
}

export interface PartnerBookingDetailResponse {
  success: boolean;
  booking: PartnerBooking;
  participants: PartnerBookingParticipant[];
}

export interface PartnerParticipantVerificationResponse {
  success: boolean;
  message: string;
  booking: {
    id: string;
    bookingReference: string;
    status: "CONFIRMED" | "PARTIAL_CHECKIN" | "COMPLETED";
    numberOfMembers: number;
    verifiedCount: number;
    firstVerifiedAt?: string;
    completedAt?: string | null;
  };
  participant: {
    participantNumber: number;
    displayName: string;
    status: "VERIFIED";
    verificationMethod: "QR_SCAN" | "PIN_ENTRY";
    verifiedAt: string;
    xpAwarded: boolean;
  };
  questReward?: {
    alreadyCompleted: boolean;
    xpEarned: number;
    totalRewardXP: number;
    awardedBadges: any[];
  };
}
