import { apiRequest } from "./api";

export type CanonicalCategory =
  | "FOOD"
  | "CAFE"
  | "OUTDOORS"
  | "CULTURE"
  | "SPORTS"
  | "EVENTS";

export interface DiscoveryItem {
  id: string;
  type: "QUEST" | "EXPERIENCE";
  contentType: "EXPERIENCE" | "EVENT" | "PROMO" | "OUTDOOR";
  typeLabel: string;
  title: string;
  description: string;
  image: string;
  category: CanonicalCategory | string;
  venueName: string;
  venueHandle: string;
  location: string;
  address: string;
  city: string;
  coordinates: {
    latitude: number;
    longitude: number;
  } | null;
  distance: string | null;
  distanceKm: number | null;
  xpReward: number;
  badgeName: string;
  difficulty: string;
  questType: string;
  isSponsored: boolean;
  sponsorName: string;
  isBookable: boolean;
  isCompleted?: boolean;
  bookingActivityId: string | null;
  questId: string | null;
  experienceId: string;
  verificationType: "PARTNER_DYNAMIC" | "LOCATION" | "EVENT_CODE";
  checkInRadiusMeters: number;
  bookingNotice?: string;
  pricing?: {
    basePrice: number;
    pricingType: "PER_SLOT" | "PER_PERSON" | "PER_HOUR";
    currency: string;
  } | null;
  startDate: string | null;
  endDate: string | null;
  expiresAt: string | null;
  actionType: "START_QUEST" | "BOOK_ACTIVITY" | "VIEW_DETAILS";
  ctaLabel: string;
}

export interface DiscoveryFeedResponse {
  success: boolean;
  count: number;
  total: number;
  page: number;
  totalPages: number;
  hasMore: boolean;
  items: DiscoveryItem[];
}

export interface DiscoveryMapResponse {
  success: boolean;
  count: number;
  hasCoordinates: boolean;
  center: { latitude: number; longitude: number } | null;
  radiusMeters: number | null;
  items: DiscoveryItem[];
}

export interface DiscoverySearchResponse {
  success: boolean;
  query: string;
  category: string;
  count: number;
  total: number;
  page: number;
  totalPages: number;
  items: DiscoveryItem[];
}

export interface DiscoveryFeedParams {
  category?: string;
  city?: string;
  type?: string;
  lat?: number;
  lng?: number;
  page?: number;
  limit?: number;
}

export interface DiscoveryMapParams {
  category?: string;
  city?: string;
  lat?: number;
  lng?: number;
  radius?: number;
}

export interface DiscoverySearchParams {
  q?: string;
  category?: string;
  city?: string;
  lat?: number;
  lng?: number;
  page?: number;
  limit?: number;
}

/**
 * Fetch unified discovery feed (for Discover reels and curated highlights).
 */
export async function fetchDiscoveryFeed(
  params: DiscoveryFeedParams = {}
): Promise<DiscoveryFeedResponse> {
  const queryParts: string[] = [];

  if (params.category && params.category !== "ALL") {
    queryParts.push(`category=${encodeURIComponent(params.category)}`);
  }
  if (params.city) {
    queryParts.push(`city=${encodeURIComponent(params.city)}`);
  }
  if (params.type) {
    queryParts.push(`type=${encodeURIComponent(params.type)}`);
  }
  if (typeof params.lat === "number" && typeof params.lng === "number") {
    queryParts.push(`lat=${params.lat}&lng=${params.lng}`);
  }
  if (params.page) {
    queryParts.push(`page=${params.page}`);
  }
  if (params.limit) {
    queryParts.push(`limit=${params.limit}`);
  }

  const qs = queryParts.length > 0 ? `?${queryParts.join("&")}` : "";
  return apiRequest(`/api/discovery/feed${qs}`);
}

/**
 * Fetch map-first discovery markers (proximity search with radius or citywide).
 */
export async function fetchDiscoveryMap(
  params: DiscoveryMapParams = {}
): Promise<DiscoveryMapResponse> {
  const queryParts: string[] = [];

  if (params.category && params.category !== "ALL") {
    queryParts.push(`category=${encodeURIComponent(params.category)}`);
  }
  if (params.city) {
    queryParts.push(`city=${encodeURIComponent(params.city)}`);
  }
  if (typeof params.lat === "number" && typeof params.lng === "number") {
    queryParts.push(`lat=${params.lat}&lng=${params.lng}`);
  }
  if (params.radius) {
    queryParts.push(`radius=${params.radius}`);
  }

  const qs = queryParts.length > 0 ? `?${queryParts.join("&")}` : "";
  return apiRequest(`/api/discovery/map${qs}`);
}

/**
 * Search discovery across quests, experiences, and bookable activities.
 */
export async function searchDiscovery(
  params: DiscoverySearchParams = {}
): Promise<DiscoverySearchResponse> {
  const queryParts: string[] = [];

  if (params.q) {
    queryParts.push(`q=${encodeURIComponent(params.q)}`);
  }
  if (params.category && params.category !== "ALL") {
    queryParts.push(`category=${encodeURIComponent(params.category)}`);
  }
  if (params.city) {
    queryParts.push(`city=${encodeURIComponent(params.city)}`);
  }
  if (typeof params.lat === "number" && typeof params.lng === "number") {
    queryParts.push(`lat=${params.lat}&lng=${params.lng}`);
  }
  if (params.page) {
    queryParts.push(`page=${params.page}`);
  }
  if (params.limit) {
    queryParts.push(`limit=${params.limit}`);
  }

  const qs = queryParts.length > 0 ? `?${queryParts.join("&")}` : "";
  return apiRequest(`/api/discovery/search${qs}`);
}
