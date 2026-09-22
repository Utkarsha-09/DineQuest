import { io, Socket } from "socket.io-client";
import { BASE_URL } from "@/config/api";
import { ActiveParticipant } from "./partnerApi";

type QuestStartedCallback = (session: ActiveParticipant) => void;
type QuestCompletedCallback = (data: { sessionId: string; participant: any; reward: any }) => void;
type ConnectionStatusCallback = (connected: boolean) => void;

export type BookingParticipantVerifiedPayload = {
  message: string;
  bookingId: string;
  bookingReference: string;
  verifiedCount: number;
  numberOfMembers: number;
  status: "CONFIRMED" | "PARTIAL_CHECKIN" | "COMPLETED";
  participant: {
    participantNumber: number;
    displayName: string;
    status: string;
    verificationMethod: string;
    verifiedAt: string;
  };
};

export type BookingCompletedPayload = {
  message: string;
  bookingId: string;
  bookingReference: string;
  status: "COMPLETED";
  completedAt: string;
};

type BookingParticipantVerifiedCallback = (data: BookingParticipantVerifiedPayload) => void;
type BookingCompletedCallback = (data: BookingCompletedPayload) => void;

class PartnerSocketService {
  private socket: Socket | null = null;
  private token: string | null = null;
  private onQuestStartedListeners: Set<QuestStartedCallback> = new Set();
  private onQuestCompletedListeners: Set<QuestCompletedCallback> = new Set();
  private onBookingParticipantVerifiedListeners: Set<BookingParticipantVerifiedCallback> = new Set();
  private onBookingCompletedListeners: Set<BookingCompletedCallback> = new Set();
  private onConnectionStatusListeners: Set<ConnectionStatusCallback> = new Set();

  public connect(token: string) {
    if (this.socket && this.socket.connected && this.token === token) {
      return;
    }

    this.disconnect();
    this.token = token;

    try {
      this.socket = io(BASE_URL, {
        transports: ["websocket"],
        autoConnect: true,
        reconnection: true,
        reconnectionAttempts: 10,
        reconnectionDelay: 2000,
      });

      this.socket.on("connect", () => {
        console.log("Partner Socket connected:", this.socket?.id);
        this.notifyStatus(true);
        if (this.token) {
          this.socket?.emit("partner:join", this.token);
        }
      });

      this.socket.on("partner:joined", (data) => {
        console.log("Partner socket joined private room:", data);
      });

      this.socket.on("partner:error", (data) => {
        console.error("Partner socket error:", data);
      });

      this.socket.on("quest:started", (data) => {
        console.log("WebSocket quest:started received:", data);
        const session = data?.session;
        if (session) {
          this.onQuestStartedListeners.forEach((cb) => cb(session));
        }
      });

      this.socket.on("quest:completed", (data) => {
        console.log("WebSocket quest:completed received:", data);
        if (data?.sessionId) {
          this.onQuestCompletedListeners.forEach((cb) => cb(data));
        }
      });

      this.socket.on("booking:participant_verified", (data) => {
        console.log("WebSocket booking:participant_verified received:", data);
        if (data?.bookingId) {
          this.onBookingParticipantVerifiedListeners.forEach((cb) => cb(data));
        }
      });

      this.socket.on("booking:completed", (data) => {
        console.log("WebSocket booking:completed received:", data);
        if (data?.bookingId) {
          this.onBookingCompletedListeners.forEach((cb) => cb(data));
        }
      });

      this.socket.on("disconnect", () => {
        console.log("Partner Socket disconnected");
        this.notifyStatus(false);
      });

      this.socket.on("connect_error", (error) => {
        console.warn("Partner Socket connection error:", error.message);
        this.notifyStatus(false);
      });
    } catch (err) {
      console.error("Error setting up Partner Socket:", err);
      this.notifyStatus(false);
    }
  }

  public disconnect() {
    if (this.socket) {
      this.socket.removeAllListeners();
      this.socket.disconnect();
      this.socket = null;
    }
    this.token = null;
    this.notifyStatus(false);
  }

  public isConnected(): boolean {
    return !!this.socket?.connected;
  }

  public onQuestStarted(callback: QuestStartedCallback): () => void {
    this.onQuestStartedListeners.add(callback);
    return () => {
      this.onQuestStartedListeners.delete(callback);
    };
  }

  public onQuestCompleted(callback: QuestCompletedCallback): () => void {
    this.onQuestCompletedListeners.add(callback);
    return () => {
      this.onQuestCompletedListeners.delete(callback);
    };
  }

  public onParticipantVerified(callback: BookingParticipantVerifiedCallback): () => void {
    this.onBookingParticipantVerifiedListeners.add(callback);
    return () => {
      this.onBookingParticipantVerifiedListeners.delete(callback);
    };
  }

  public onBookingCompleted(callback: BookingCompletedCallback): () => void {
    this.onBookingCompletedListeners.add(callback);
    return () => {
      this.onBookingCompletedListeners.delete(callback);
    };
  }

  public onConnectionStatus(callback: ConnectionStatusCallback): () => void {
    this.onConnectionStatusListeners.add(callback);
    // Send immediate initial status
    callback(this.isConnected());
    return () => {
      this.onConnectionStatusListeners.delete(callback);
    };
  }

  private notifyStatus(connected: boolean) {
    this.onConnectionStatusListeners.forEach((cb) => cb(connected));
  }
}

export const partnerSocket = new PartnerSocketService();
