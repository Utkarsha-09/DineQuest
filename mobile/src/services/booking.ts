import { apiRequest } from "./api";

export interface BookableActivityItem {
  _id: string;
  title: string;
  description: string;
  category: "Turf" | "Resort" | "Trampoline" | "Adventure" | "Sports" | "Other";
  imageUrl?: string;
  minMembers: number;
  maxMembers: number;
  slotCapacity: number;
  slotDurationMinutes: number;
  bufferMinutes: number;
  pricing: {
    basePrice: number;
    pricingType: "PER_SLOT" | "PER_PERSON" | "PER_HOUR";
    currency: string;
  };
  associatedQuest?: {
    _id: string;
    title: string;
    xpReward: number;
  } | null;
  operatingHours?: Array<{
    dayOfWeek: number;
    openTime: string;
    closeTime: string;
  }>;
}

export interface ExperienceActivitiesResponse {
  success: boolean;
  experience: {
    _id: string;
    name: string;
    category: string;
    address: string;
    city: string;
    hasBookableActivities: boolean;
    bookingNotice?: string;
  };
  activities: BookableActivityItem[];
}

export interface ActivitySlot {
  startTime: string;
  endTime: string;
  startDateTime: string;
  endDateTime: string;
  status: "AVAILABLE" | "LIMITED" | "FULL";
  remainingCapacity: number;
  totalCapacity: number;
}

export interface ActivitySlotsResponse {
  success: boolean;
  activityId: string;
  date: string;
  dayOfWeek: number;
  isOpen: boolean;
  totalSlots: number;
  availableSlots: number;
  slots: ActivitySlot[];
}

export interface ParticipantCredential {
  _id?: string;
  participantNumber: number;
  displayName: string;
  qrSecret?: string;
  pin?: string;
  expiresAt: string;
  status: "PENDING" | "VERIFIED" | "CANCELLED" | "EXPIRED";
  verifiedAt?: string | null;
  verificationMethod?: "QR_SCAN" | "PIN_ENTRY" | "STAFF_MANUAL" | null;
  registeredUser?: {
    _id: string;
    name: string;
    city?: string;
  } | null;
}

export interface BookingDetail {
  _id: string;
  bookingReference: string;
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
  };
  experience: {
    _id: string;
    name: string;
    address?: string;
    city?: string;
    latitude?: number;
    longitude?: number;
  };
  partner?: {
    _id: string;
    businessName?: string;
    phone?: string;
  };
  bookingDate: string;
  startTime: string;
  endTime: string;
  startDateTime: string;
  endDateTime: string;
  numberOfMembers: number;
  totalPrice: number;
  paymentStatus: string;
  status: "CONFIRMED" | "PARTIAL_CHECKIN" | "COMPLETED" | "CANCELLED" | "NO_SHOW";
  verifiedCount?: number;
  notes?: string;
  createdAt: string;
  completedAt?: string | null;
}

export interface CreateBookingPayload {
  activityId: string;
  date: string;
  startTime: string;
  numberOfMembers: number;
  participants?: Array<{
    displayName: string;
    registeredUser?: string;
  }>;
  notes?: string;
}

export interface CreateBookingResponse {
  message: string;
  booking: BookingDetail;
  participants: ParticipantCredential[];
}

export interface MyBookingsResponse {
  bookings: BookingDetail[];
  pagination: {
    page: number;
    limit: number;
    totalCount: number;
    totalPages: number;
  };
}

export interface BookingDetailResponse {
  booking: BookingDetail;
  participants: ParticipantCredential[];
}

// ============================================================
// IN-MEMORY ACTIVE SESSION CREDENTIAL STORE
// Strictly in-memory to comply with zero-persistence security rules.
// Credentials are NEVER stored in AsyncStorage, SecureStore, or files.
// ============================================================
const sessionCredentialStore = new Map<string, ParticipantCredential[]>();

export const storeSessionCredentials = (
  bookingId: string,
  credentials: ParticipantCredential[]
) => {
  if (bookingId && Array.isArray(credentials)) {
    sessionCredentialStore.set(bookingId, credentials);
  }
};

export const getSessionCredentials = (
  bookingId: string
): ParticipantCredential[] | null => {
  return sessionCredentialStore.get(bookingId) || null;
};

export const clearSessionCredentials = (bookingId?: string) => {
  if (bookingId) {
    sessionCredentialStore.delete(bookingId);
  } else {
    sessionCredentialStore.clear();
  }
};

// ============================================================
// API CLIENT FUNCTIONS
// ============================================================

export const fetchExperienceActivities = async (
  experienceId: string
): Promise<ExperienceActivitiesResponse> => {
  return apiRequest(`/api/experiences/${experienceId}/activities`);
};

export const fetchActivitySlots = async (
  activityId: string,
  date: string
): Promise<ActivitySlotsResponse> => {
  const res: any = await apiRequest(`/api/activities/${activityId}/slots?date=${encodeURIComponent(date)}`);
  if (res && Array.isArray(res.slots)) {
    res.slots = res.slots.map((s: any) => {
      const total = s.totalCapacity ?? s.capacity ?? 1;
      const rem = s.remainingCapacity ?? s.remaining ?? (s.available === false ? 0 : total);
      let stat: "AVAILABLE" | "LIMITED" | "FULL" = s.status || (rem <= 0 ? "FULL" : rem <= 2 ? "LIMITED" : "AVAILABLE");
      if (s.available === false) stat = "FULL";
      return {
        ...s,
        totalCapacity: total,
        remainingCapacity: rem,
        status: stat,
      };
    });
  }
  return res;
};

export const createBooking = async (
  payload: CreateBookingPayload
): Promise<CreateBookingResponse> => {
  const result: CreateBookingResponse = await apiRequest("/api/bookings", {
    method: "POST",
    body: JSON.stringify(payload),
  });

  // Securely store credentials in memory for the active session
  if (result?.booking?._id && Array.isArray(result?.participants)) {
    storeSessionCredentials(result.booking._id, result.participants);
  }

  return result;
};

export const fetchMyBookings = async (params?: {
  status?: string;
  page?: number;
  limit?: number;
}): Promise<MyBookingsResponse> => {
  const searchParams = new URLSearchParams();
  if (params?.status && params.status !== "ALL") {
    searchParams.append("status", params.status);
  }
  if (params?.page) {
    searchParams.append("page", String(params.page));
  }
  if (params?.limit) {
    searchParams.append("limit", String(params.limit));
  }

  const query = searchParams.toString();
  const endpoint = `/api/bookings/my-bookings${query ? `?${query}` : ""}`;
  return apiRequest(endpoint);
};

export const fetchBookingById = async (
  bookingId: string
): Promise<BookingDetailResponse> => {
  return apiRequest(`/api/bookings/${bookingId}`);
};

export const cancelBooking = async (
  bookingId: string,
  reason?: string
): Promise<{ message: string; booking: BookingDetail }> => {
  return apiRequest(`/api/bookings/${bookingId}/cancel`, {
    method: "POST",
    body: JSON.stringify({ reason: reason || "User requested cancellation" }),
  });
};
