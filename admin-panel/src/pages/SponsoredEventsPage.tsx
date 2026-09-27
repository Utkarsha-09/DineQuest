import React, { useEffect, useState } from "react";
import { api } from "../services/api";
import {
  Sparkles,
  Calendar,
  MapPin,
  KeyRound,
  PauseCircle,
  PlayCircle,
  Trash2,
  Edit3,
  Plus,
  Search,
  AlertTriangle,
  Copy,
  Check,
  X,
  Clock,
  History,
  Store,
  Layers,
  Award,
} from "lucide-react";

interface SponsoredEventItem {
  id: string;
  _id?: string;
  title: string;
  description: string;
  sponsorName: string;
  imageUrl?: string;
  difficulty: "Easy" | "Medium" | "Hard";
  questType: string;
  isSponsored: boolean;
  verificationType: "PARTNER_DYNAMIC" | "LOCATION" | "EVENT_CODE";
  checkInRadiusMeters?: number;
  hasEventCodeConfigured?: boolean;
  xpReward: number;
  badgeName?: string;
  startDate?: string;
  endDate?: string;
  isActive: boolean;
  computedStatus: "LIVE" | "SCHEDULED" | "EXPIRED" | "PAUSED";
  hostingType: "STANDALONE" | "PARTNER_HOSTED";
  experience?: {
    id: string;
    name: string;
    category: string;
    address: string;
    city: string;
    latitude: number;
    longitude: number;
    isTemporary?: boolean;
    expiresAt?: string;
    partner?: {
      id: string;
      businessName: string;
      city: string;
    } | null;
  } | null;
  auditLogs?: Array<{
    id: string;
    action: string;
    adminEmail: string;
    timestamp: string;
    reason: string;
    metadata?: Record<string, any>;
  }>;
  createdAt: string;
}

interface StatsData {
  total: number;
  live: number;
  scheduled: number;
  expired: number;
  paused: number;
  totalSponsoredXp: number;
}

interface PartnerOption {
  id: string;
  businessName: string;
  city: string;
  category: string;
}

export const SponsoredEventsPage: React.FC = () => {
  const [events, setEvents] = useState<SponsoredEventItem[]>([]);
  const [stats, setStats] = useState<StatsData>({
    total: 0,
    live: 0,
    scheduled: 0,
    expired: 0,
    paused: 0,
    totalSponsoredXp: 0,
  });
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [searchTerm, setSearchTerm] = useState("");

  // Modals state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isAuditOpen, setIsAuditOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<SponsoredEventItem | null>(null);

  // Secret passcode reveal modal (one-time)
  const [revealedPasscode, setRevealedPasscode] = useState<string | null>(null);
  const [passcodeNotice, setPasscodeNotice] = useState<string>("");
  const [copiedCode, setCopiedCode] = useState(false);

  // Partner venues for PARTNER_HOSTED mode
  const [partnerOptions, setPartnerOptions] = useState<PartnerOption[]>([]);
  const [, setLoadingPartners] = useState(false);

  // Form states - Create
  const [createForm, setCreateForm] = useState({
    title: "",
    description: "",
    sponsorName: "",
    imageUrl: "",
    hostingMode: "STANDALONE" as "STANDALONE" | "PARTNER_HOSTED",
    experienceId: "",
    category: "Pop-up",
    address: "",
    city: "Bangalore",
    latitude: "12.9716",
    longitude: "77.5946",
    startDate: new Date().toISOString().slice(0, 16),
    endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
    xpReward: 250,
    difficulty: "Medium" as "Easy" | "Medium" | "Hard",
    badgeName: "",
    verificationType: "LOCATION" as "PARTNER_DYNAMIC" | "LOCATION" | "EVENT_CODE",
    checkInRadiusMeters: 100,
    eventPasscode: "",
    publish: true,
  });

  // Form states - Edit
  const [editForm, setEditForm] = useState({
    title: "",
    description: "",
    sponsorName: "",
    imageUrl: "",
    xpReward: 250,
    difficulty: "Medium" as "Easy" | "Medium" | "Hard",
    badgeName: "",
    startDate: "",
    endDate: "",
    verificationType: "LOCATION" as "PARTNER_DYNAMIC" | "LOCATION" | "EVENT_CODE",
    checkInRadiusMeters: 100,
    rotatePasscode: false,
    newEventPasscode: "",
    address: "",
    city: "",
    latitude: "",
    longitude: "",
  });

  const [actionLoading, setActionLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const fetchEvents = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== "ALL") params.append("status", statusFilter);
      if (searchTerm.trim()) params.append("search", searchTerm.trim());

      const res = await api.get(`/api/admin/sponsored-events?${params.toString()}`);
      if (res.data?.success) {
        setEvents(res.data.events || []);
        if (res.data.stats) {
          setStats(res.data.stats);
        }
      }
    } catch (err: any) {
      console.error("Failed to fetch sponsored events:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchApprovedPartners = async () => {
    setLoadingPartners(true);
    try {
      const res = await api.get("/api/admin/partners?status=APPROVED&limit=100");
      if (res.data?.partners) {
        setPartnerOptions(
          res.data.partners.map((p: any) => ({
            id: p.id || p._id,
            businessName: p.businessName,
            city: p.city,
            category: p.category,
          }))
        );
      }
    } catch (err) {
      console.error("Failed to fetch partner options:", err);
    } finally {
      setLoadingPartners(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, [statusFilter]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setActionLoading(true);

    try {
      const payload: any = {
        title: createForm.title.trim(),
        description: createForm.description.trim(),
        sponsorName: createForm.sponsorName.trim(),
        imageUrl: createForm.imageUrl.trim() || undefined,
        hostingMode: createForm.hostingMode,
        startDate: new Date(createForm.startDate).toISOString(),
        endDate: new Date(createForm.endDate).toISOString(),
        xpReward: Number(createForm.xpReward),
        difficulty: createForm.difficulty,
        badgeName: createForm.badgeName.trim() || undefined,
        verificationType: createForm.verificationType,
        publish: createForm.publish,
      };

      if (createForm.hostingMode === "STANDALONE") {
        payload.category = createForm.category;
        payload.address = createForm.address.trim();
        payload.city = createForm.city.trim();
        payload.latitude = Number(createForm.latitude);
        payload.longitude = Number(createForm.longitude);
      } else {
        payload.experienceId = createForm.experienceId;
      }

      if (createForm.verificationType === "LOCATION") {
        payload.checkInRadiusMeters = Number(createForm.checkInRadiusMeters);
      } else if (createForm.verificationType === "EVENT_CODE") {
        if (createForm.eventPasscode.trim()) {
          payload.eventPasscode = createForm.eventPasscode.trim().toUpperCase();
        }
      }

      const res = await api.post("/api/admin/sponsored-events", payload);

      if (res.data?.success) {
        setIsCreateOpen(false);
        fetchEvents();

        // If an event code was generated or provided, show the one-time notice modal
        if (res.data.eventPasscode) {
          setRevealedPasscode(res.data.eventPasscode);
          setPasscodeNotice(
            res.data.oneTimePasscodeNotice ||
              "SECURITY NOTICE: This passcode has been hashed. It will never be shown again."
          );
        }
      }
    } catch (err: any) {
      setFormError(err.response?.data?.message || err.message || "Failed to create sponsored event");
    } finally {
      setActionLoading(false);
    }
  };

  const handleOpenEdit = (evt: SponsoredEventItem) => {
    setSelectedEvent(evt);
    setEditForm({
      title: evt.title,
      description: evt.description,
      sponsorName: evt.sponsorName,
      imageUrl: evt.imageUrl || "",
      xpReward: evt.xpReward,
      difficulty: evt.difficulty,
      badgeName: evt.badgeName || "",
      startDate: evt.startDate ? new Date(evt.startDate).toISOString().slice(0, 16) : "",
      endDate: evt.endDate ? new Date(evt.endDate).toISOString().slice(0, 16) : "",
      verificationType: evt.verificationType,
      checkInRadiusMeters: evt.checkInRadiusMeters || 100,
      rotatePasscode: false,
      newEventPasscode: "",
      address: evt.experience?.address || "",
      city: evt.experience?.city || "",
      latitude: evt.experience?.latitude ? String(evt.experience.latitude) : "",
      longitude: evt.experience?.longitude ? String(evt.experience.longitude) : "",
    });
    setFormError(null);
    setIsEditOpen(true);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEvent) return;

    setFormError(null);
    setActionLoading(true);

    try {
      const payload: any = {
        title: editForm.title.trim(),
        description: editForm.description.trim(),
        sponsorName: editForm.sponsorName.trim(),
        imageUrl: editForm.imageUrl.trim() || undefined,
        xpReward: Number(editForm.xpReward),
        difficulty: editForm.difficulty,
        badgeName: editForm.badgeName.trim() || undefined,
        startDate: editForm.startDate ? new Date(editForm.startDate).toISOString() : undefined,
        endDate: editForm.endDate ? new Date(editForm.endDate).toISOString() : undefined,
        verificationType: editForm.verificationType,
      };

      if (editForm.verificationType === "LOCATION") {
        payload.checkInRadiusMeters = Number(editForm.checkInRadiusMeters);
      }

      if (editForm.rotatePasscode) {
        payload.rotatePasscode = true;
        if (editForm.newEventPasscode.trim()) {
          payload.newEventPasscode = editForm.newEventPasscode.trim().toUpperCase();
        }
      }

      if (selectedEvent.hostingType === "STANDALONE") {
        if (editForm.address) payload.address = editForm.address.trim();
        if (editForm.city) payload.city = editForm.city.trim();
        if (editForm.latitude) payload.latitude = Number(editForm.latitude);
        if (editForm.longitude) payload.longitude = Number(editForm.longitude);
      }

      const res = await api.put(`/api/admin/sponsored-events/${selectedEvent.id || selectedEvent._id}`, payload);

      if (res.data?.success) {
        setIsEditOpen(false);
        fetchEvents();

        // If a new rotated passcode was returned
        if (res.data.rotatedEventPasscode) {
          setRevealedPasscode(res.data.rotatedEventPasscode);
          setPasscodeNotice(
            res.data.oneTimePasscodeNotice ||
              "SECURITY NOTICE: This rotated passcode has been hashed. It will never be shown again."
          );
        }
      }
    } catch (err: any) {
      setFormError(err.response?.data?.message || err.message || "Failed to update sponsored event");
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleStatus = async (evt: SponsoredEventItem) => {
    try {
      const newStatus = !evt.isActive;
      await api.patch(`/api/admin/sponsored-events/${evt.id || evt._id}/status`, {
        isActive: newStatus,
      });
      fetchEvents();
    } catch (err: any) {
      alert(err.response?.data?.message || "Failed to toggle status");
    }
  };

  const handleDelete = async (evt: SponsoredEventItem) => {
    if (
      !window.confirm(
        `Are you sure you want to deactivate sponsored event "${evt.title}"? This cannot be undone.`
      )
    ) {
      return;
    }

    try {
      await api.delete(`/api/admin/sponsored-events/${evt.id || evt._id}`);
      fetchEvents();
    } catch (err: any) {
      alert(err.response?.data?.message || "Failed to delete event");
    }
  };

  const handleViewAudit = async (evt: SponsoredEventItem) => {
    try {
      const res = await api.get(`/api/admin/sponsored-events/${evt.id || evt._id}`);
      if (res.data?.success) {
        setSelectedEvent(res.data.event);
        setIsAuditOpen(true);
      }
    } catch (err: any) {
      alert("Failed to load audit history");
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const renderStatusBadge = (status: SponsoredEventItem["computedStatus"]) => {
    switch (status) {
      case "LIVE":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#22C55E]/40 bg-[#132E1B] px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-[#22C55E]">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#22C55E]" />
            LIVE
          </span>
        );
      case "SCHEDULED":
        return (
          <span className="inline-flex items-center gap-1 rounded-full border border-[#3B82F6]/40 bg-[#15233B] px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-[#60A5FA]">
            <Clock className="h-3 w-3" />
            SCHEDULED
          </span>
        );
      case "PAUSED":
        return (
          <span className="inline-flex items-center gap-1 rounded-full border border-[#F6B94A]/40 bg-[#2A2415] px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-[#F6B94A]">
            <PauseCircle className="h-3 w-3" />
            PAUSED
          </span>
        );
      case "EXPIRED":
        return (
          <span className="inline-flex items-center gap-1 rounded-full border border-[#77736A]/40 bg-[#1D1C19] px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-[#77736A]">
            EXPIRED
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-[#F5F1E8]">Sponsored Events</h1>
            <span className="rounded-full bg-[#F6B94A]/20 px-2 py-0.5 text-[10px] font-bold text-[#F6B94A] border border-[#F6B94A]/40">
              ADMIN ONLY
            </span>
          </div>
          <p className="text-xs text-[#B8B3A8]">
            Create and govern temporary sponsored campaigns, pop-up events, and partner activations
          </p>
        </div>

        <button
          onClick={() => {
            fetchApprovedPartners();
            setFormError(null);
            setIsCreateOpen(true);
          }}
          className="flex items-center justify-center gap-2 rounded-lg bg-[#F6B94A] px-4 py-2 text-xs font-bold text-[#0D0D0C] shadow-md transition-all hover:bg-[#F6B94A]/90 hover:shadow-lg active:scale-95"
        >
          <Plus className="h-4 w-4" />
          <span>New Sponsored Event</span>
        </button>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <div className="rounded-xl border border-[#2A2925] bg-[#151514] p-4">
          <div className="flex items-center justify-between text-[#77736A]">
            <span className="text-[10px] font-bold uppercase tracking-wider">Total</span>
            <Layers className="h-4 w-4 text-[#F6B94A]" />
          </div>
          <p className="mt-2 text-2xl font-black text-[#F5F1E8]">{stats.total}</p>
          <span className="text-[10px] text-[#77736A]">{stats.totalSponsoredXp} XP in rewards</span>
        </div>

        <div className="rounded-xl border border-[#22C55E]/20 bg-[#151514] p-4">
          <div className="flex items-center justify-between text-[#22C55E]">
            <span className="text-[10px] font-bold uppercase tracking-wider">Live Now</span>
            <PlayCircle className="h-4 w-4" />
          </div>
          <p className="mt-2 text-2xl font-black text-[#22C55E]">{stats.live}</p>
          <span className="text-[10px] text-[#77736A]">Active on Explorer Map</span>
        </div>

        <div className="rounded-xl border border-[#3B82F6]/20 bg-[#151514] p-4">
          <div className="flex items-center justify-between text-[#60A5FA]">
            <span className="text-[10px] font-bold uppercase tracking-wider">Scheduled</span>
            <Calendar className="h-4 w-4" />
          </div>
          <p className="mt-2 text-2xl font-black text-[#60A5FA]">{stats.scheduled}</p>
          <span className="text-[10px] text-[#77736A]">Future start date</span>
        </div>

        <div className="rounded-xl border border-[#F6B94A]/20 bg-[#151514] p-4">
          <div className="flex items-center justify-between text-[#F6B94A]">
            <span className="text-[10px] font-bold uppercase tracking-wider">Paused</span>
            <PauseCircle className="h-4 w-4" />
          </div>
          <p className="mt-2 text-2xl font-black text-[#F6B94A]">{stats.paused}</p>
          <span className="text-[10px] text-[#77736A]">Temporarily halted</span>
        </div>

        <div className="rounded-xl border border-[#2A2925] bg-[#151514] p-4">
          <div className="flex items-center justify-between text-[#77736A]">
            <span className="text-[10px] font-bold uppercase tracking-wider">Expired</span>
            <Clock className="h-4 w-4" />
          </div>
          <p className="mt-2 text-2xl font-black text-[#B8B3A8]">{stats.expired}</p>
          <span className="text-[10px] text-[#77736A]">Auto-swept from feed</span>
        </div>
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-[#2A2925] bg-[#151514] p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1">
          {["ALL", "LIVE", "SCHEDULED", "PAUSED", "EXPIRED"].map((tab) => (
            <button
              key={tab}
              onClick={() => setStatusFilter(tab)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                statusFilter === tab
                  ? "bg-[#F6B94A] text-[#0D0D0C]"
                  : "text-[#B8B3A8] hover:bg-[#1D1C19] hover:text-[#F5F1E8]"
              }`}
            >
              {tab === "ALL" ? "All Events" : tab}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchEvents();
          }}
          className="relative min-w-[220px]"
        >
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#77736A]" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search event or sponsor..."
            className="w-full rounded-lg border border-[#2A2925] bg-[#111110] py-1.5 pl-9 pr-3 text-xs text-[#F5F1E8] placeholder-[#77736A] focus:border-[#F6B94A] focus:outline-none"
          />
        </form>
      </div>

      {/* Event Cards List */}
      {loading ? (
        <div className="flex items-center justify-center rounded-xl border border-[#2A2925] bg-[#151514] p-12">
          <div className="flex flex-col items-center gap-2">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#F6B94A] border-t-transparent" />
            <span className="text-xs text-[#B8B3A8]">Loading sponsored events...</span>
          </div>
        </div>
      ) : events.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#2A2925] bg-[#151514] p-12 text-center">
          <Sparkles className="h-8 w-8 text-[#77736A]" />
          <h3 className="mt-3 text-sm font-bold text-[#F5F1E8]">No Sponsored Events Found</h3>
          <p className="mt-1 text-xs text-[#77736A]">
            {statusFilter !== "ALL"
              ? `There are no ${statusFilter.toLowerCase()} sponsored events right now.`
              : "Launch your first sponsored campaign or pop-up event using the button above."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {events.map((evt) => (
            <div
              key={evt.id}
              className="flex flex-col justify-between gap-4 rounded-xl border border-[#2A2925] bg-[#151514] p-4 transition-all hover:border-[#F6B94A]/30 lg:flex-row lg:items-center"
            >
              {/* Event Info */}
              <div className="flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  {renderStatusBadge(evt.computedStatus)}

                  {/* Sponsor Name Badge */}
                  <span className="inline-flex items-center gap-1 rounded-md border border-[#F6B94A]/30 bg-[#2A2415] px-2 py-0.5 text-[11px] font-bold text-[#F6B94A]">
                    <Sparkles className="h-3 w-3" />
                    {evt.sponsorName}
                  </span>

                  {/* Hosting Type */}
                  <span className="rounded-md border border-[#2A2925] bg-[#1D1C19] px-2 py-0.5 text-[10px] font-semibold text-[#B8B3A8]">
                    {evt.hostingType === "STANDALONE" ? "Standalone Pop-Up" : "Partner-Hosted"}
                  </span>

                  {/* Verification Type */}
                  <span className="rounded-md border border-[#2A2925] bg-[#1D1C19] px-2 py-0.5 text-[10px] font-semibold text-[#B8B3A8]">
                    {evt.verificationType === "LOCATION" && `GPS Check-in (${evt.checkInRadiusMeters || 100}m)`}
                    {evt.verificationType === "EVENT_CODE" && "Secret Passcode"}
                    {evt.verificationType === "PARTNER_DYNAMIC" && "Partner Dynamic QR"}
                  </span>
                </div>

                <div>
                  <h3 className="text-base font-bold text-[#F5F1E8]">{evt.title}</h3>
                  <p className="line-clamp-2 text-xs text-[#B8B3A8]">{evt.description}</p>
                </div>

                {/* Details Footer */}
                <div className="flex flex-wrap items-center gap-4 text-xs text-[#77736A]">
                  <div className="flex items-center gap-1">
                    <Award className="h-3.5 w-3.5 text-[#F6B94A]" />
                    <span className="font-semibold text-[#F5F1E8]">{evt.xpReward} XP</span>
                    {evt.badgeName && <span className="text-[#B8B3A8]">({evt.badgeName})</span>}
                  </div>

                  {evt.experience && (
                    <div className="flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      <span>
                        {evt.experience.city} • {evt.experience.address}
                      </span>
                    </div>
                  )}

                  {evt.endDate && (
                    <div className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      <span>
                        Ends: {new Date(evt.endDate).toLocaleDateString()} at{" "}
                        {new Date(evt.endDate).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 border-t border-[#2A2925] pt-3 lg:border-t-0 lg:pt-0">
                {/* Publish / Pause Button */}
                {evt.computedStatus !== "EXPIRED" && (
                  <button
                    onClick={() => handleToggleStatus(evt)}
                    title={evt.isActive ? "Pause Event" : "Publish Event"}
                    className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      evt.isActive
                        ? "border-[#F6B94A]/30 bg-[#2A2415] text-[#F6B94A] hover:bg-[#F6B94A]/20"
                        : "border-[#22C55E]/30 bg-[#132E1B] text-[#22C55E] hover:bg-[#22C55E]/20"
                    }`}
                  >
                    {evt.isActive ? (
                      <>
                        <PauseCircle className="h-3.5 w-3.5" />
                        <span>Pause</span>
                      </>
                    ) : (
                      <>
                        <PlayCircle className="h-3.5 w-3.5" />
                        <span>Publish</span>
                      </>
                    )}
                  </button>
                )}

                {/* Edit Button */}
                <button
                  onClick={() => handleOpenEdit(evt)}
                  title="Edit Event"
                  className="rounded-lg border border-[#2A2925] bg-[#1D1C19] p-2 text-[#B8B3A8] transition-colors hover:bg-[#2A2925] hover:text-[#F5F1E8]"
                >
                  <Edit3 className="h-4 w-4" />
                </button>

                {/* Audit History */}
                <button
                  onClick={() => handleViewAudit(evt)}
                  title="View Audit Logs"
                  className="rounded-lg border border-[#2A2925] bg-[#1D1C19] p-2 text-[#B8B3A8] transition-colors hover:bg-[#2A2925] hover:text-[#F5F1E8]"
                >
                  <History className="h-4 w-4" />
                </button>

                {/* Soft Delete */}
                <button
                  onClick={() => handleDelete(evt)}
                  title="Deactivate / Delete"
                  className="rounded-lg border border-[#2A2925] bg-[#1D1C19] p-2 text-[#EF4444] transition-colors hover:bg-[#2D1515]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ==================================================== */}
      {/* ONE-TIME PASSCODE NOTIFICATION MODAL */}
      {/* ==================================================== */}
      {revealedPasscode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[#F6B94A] bg-[#151514] p-6 shadow-2xl">
            <div className="flex items-center gap-3 text-[#F6B94A]">
              <KeyRound className="h-6 w-6" />
              <h2 className="text-base font-bold text-[#F5F1E8]">Secret Event Passcode</h2>
            </div>

            <div className="mt-4 rounded-xl border border-[#F6B94A]/30 bg-[#2A2415] p-4 text-center">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#F6B94A]">
                Participant Check-in Code
              </span>
              <div className="mt-2 flex items-center justify-center gap-3">
                <span className="font-mono text-2xl font-black tracking-widest text-[#F5F1E8]">
                  {revealedPasscode}
                </span>
                <button
                  onClick={() => copyToClipboard(revealedPasscode)}
                  className="rounded-lg border border-[#F6B94A]/40 bg-[#1D1C19] p-2 text-[#F6B94A] transition-colors hover:bg-[#F6B94A] hover:text-[#0D0D0C]"
                >
                  {copiedCode ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-[#EF4444]/30 bg-[#2D1515]/60 p-3 text-xs text-[#EF4444]">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <p>
                {passcodeNotice ||
                  "SECURITY NOTICE: This passcode has been hashed with SHA-256 in the database. It is NEVER shown again and cannot be retrieved from the server."}
              </p>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setRevealedPasscode(null)}
                className="w-full rounded-lg bg-[#F6B94A] py-2.5 text-xs font-bold text-[#0D0D0C] transition-colors hover:bg-[#F6B94A]/90"
              >
                I Have Recorded This Passcode
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* CREATE SPONSORED EVENT MODAL */}
      {/* ==================================================== */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#2A2925] bg-[#151514] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#2A2925] pb-4">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-[#F6B94A]" />
                <h2 className="text-base font-bold text-[#F5F1E8]">Create Sponsored Event</h2>
              </div>
              <button
                onClick={() => setIsCreateOpen(false)}
                className="rounded-lg p-1 text-[#77736A] hover:bg-[#1D1C19] hover:text-[#F5F1E8]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {formError && (
              <div className="mt-4 rounded-lg border border-[#EF4444]/40 bg-[#2D1515] p-3 text-xs text-[#EF4444]">
                {formError}
              </div>
            )}

            <form onSubmit={handleCreateSubmit} className="mt-4 space-y-4">
              {/* Hosting Mode Selection */}
              <div>
                <label className="block text-xs font-semibold text-[#B8B3A8]">Hosting Mode</label>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setCreateForm({
                        ...createForm,
                        hostingMode: "STANDALONE",
                        verificationType: "LOCATION",
                      })
                    }
                    className={`flex flex-col items-center justify-center rounded-xl border p-3 text-xs font-bold transition-all ${
                      createForm.hostingMode === "STANDALONE"
                        ? "border-[#F6B94A] bg-[#2A2415] text-[#F6B94A]"
                        : "border-[#2A2925] bg-[#111110] text-[#77736A] hover:border-[#77736A]"
                    }`}
                  >
                    <MapPin className="h-5 w-5 mb-1" />
                    <span>Standalone Pop-Up</span>
                    <span className="text-[10px] font-normal opacity-80">Temporary venue with coordinates</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setCreateForm({
                        ...createForm,
                        hostingMode: "PARTNER_HOSTED",
                        verificationType: "PARTNER_DYNAMIC",
                      })
                    }
                    className={`flex flex-col items-center justify-center rounded-xl border p-3 text-xs font-bold transition-all ${
                      createForm.hostingMode === "PARTNER_HOSTED"
                        ? "border-[#F6B94A] bg-[#2A2415] text-[#F6B94A]"
                        : "border-[#2A2925] bg-[#111110] text-[#77736A] hover:border-[#77736A]"
                    }`}
                  >
                    <Store className="h-5 w-5 mb-1" />
                    <span>Partner-Hosted</span>
                    <span className="text-[10px] font-normal opacity-80">Linked to approved venue</span>
                  </button>
                </div>
              </div>

              {/* Title & Sponsor */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#B8B3A8]">Event Title *</label>
                  <input
                    type="text"
                    required
                    value={createForm.title}
                    onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })}
                    placeholder="e.g. Bangalore Street Food Fest"
                    className="mt-1 w-full rounded-lg border border-[#2A2925] bg-[#111110] px-3 py-2 text-xs text-[#F5F1E8] focus:border-[#F6B94A] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#B8B3A8]">Sponsor Brand *</label>
                  <input
                    type="text"
                    required
                    value={createForm.sponsorName}
                    onChange={(e) => setCreateForm({ ...createForm, sponsorName: e.target.value })}
                    placeholder="e.g. Red Bull, Swiggy, Pepsi"
                    className="mt-1 w-full rounded-lg border border-[#2A2925] bg-[#111110] px-3 py-2 text-xs text-[#F5F1E8] focus:border-[#F6B94A] focus:outline-none"
                  />
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-semibold text-[#B8B3A8]">Description *</label>
                <textarea
                  required
                  rows={3}
                  value={createForm.description}
                  onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                  placeholder="Detail the sponsored experience, perks, and objectives for explorers..."
                  className="mt-1 w-full rounded-lg border border-[#2A2925] bg-[#111110] px-3 py-2 text-xs text-[#F5F1E8] focus:border-[#F6B94A] focus:outline-none"
                />
              </div>

              {/* Partner Selection (if PARTNER_HOSTED) */}
              {createForm.hostingMode === "PARTNER_HOSTED" && (
                <div>
                  <label className="block text-xs font-semibold text-[#B8B3A8]">Select Approved Partner Venue *</label>
                  <select
                    required
                    value={createForm.experienceId}
                    onChange={(e) => setCreateForm({ ...createForm, experienceId: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-[#2A2925] bg-[#111110] px-3 py-2 text-xs text-[#F5F1E8] focus:border-[#F6B94A] focus:outline-none"
                  >
                    <option value="">-- Choose Venue --</option>
                    {partnerOptions.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.businessName} ({opt.category} - {opt.city})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Standalone Venue Coordinates (if STANDALONE) */}
              {createForm.hostingMode === "STANDALONE" && (
                <div className="space-y-3 rounded-xl border border-[#2A2925] bg-[#111110] p-3">
                  <span className="text-[11px] font-bold text-[#F6B94A]">Temporary Venue Coordinates</span>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-[11px] text-[#77736A]">Address *</label>
                      <input
                        type="text"
                        required
                        value={createForm.address}
                        onChange={(e) => setCreateForm({ ...createForm, address: e.target.value })}
                        placeholder="e.g. Central Mall Courtyard"
                        className="mt-1 w-full rounded-lg border border-[#2A2925] bg-[#151514] px-3 py-1.5 text-xs text-[#F5F1E8] focus:border-[#F6B94A] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#77736A]">City *</label>
                      <input
                        type="text"
                        required
                        value={createForm.city}
                        onChange={(e) => setCreateForm({ ...createForm, city: e.target.value })}
                        className="mt-1 w-full rounded-lg border border-[#2A2925] bg-[#151514] px-3 py-1.5 text-xs text-[#F5F1E8] focus:border-[#F6B94A] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#77736A]">Latitude *</label>
                      <input
                        type="number"
                        step="any"
                        required
                        value={createForm.latitude}
                        onChange={(e) => setCreateForm({ ...createForm, latitude: e.target.value })}
                        className="mt-1 w-full rounded-lg border border-[#2A2925] bg-[#151514] px-3 py-1.5 text-xs text-[#F5F1E8] focus:border-[#F6B94A] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#77736A]">Longitude *</label>
                      <input
                        type="number"
                        step="any"
                        required
                        value={createForm.longitude}
                        onChange={(e) => setCreateForm({ ...createForm, longitude: e.target.value })}
                        className="mt-1 w-full rounded-lg border border-[#2A2925] bg-[#151514] px-3 py-1.5 text-xs text-[#F5F1E8] focus:border-[#F6B94A] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Schedule: Start & End Dates */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#B8B3A8]">Start Date & Time *</label>
                  <input
                    type="datetime-local"
                    required
                    value={createForm.startDate}
                    onChange={(e) => setCreateForm({ ...createForm, startDate: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-[#2A2925] bg-[#111110] px-3 py-2 text-xs text-[#F5F1E8] focus:border-[#F6B94A] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#B8B3A8]">End Date & Time *</label>
                  <input
                    type="datetime-local"
                    required
                    value={createForm.endDate}
                    onChange={(e) => setCreateForm({ ...createForm, endDate: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-[#2A2925] bg-[#111110] px-3 py-2 text-xs text-[#F5F1E8] focus:border-[#F6B94A] focus:outline-none"
                  />
                </div>
              </div>

              {/* XP Reward & Difficulty */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-[#B8B3A8]">XP Reward (100 - 1000)</label>
                  <input
                    type="number"
                    min={100}
                    max={1000}
                    value={createForm.xpReward}
                    onChange={(e) => setCreateForm({ ...createForm, xpReward: Number(e.target.value) })}
                    className="mt-1 w-full rounded-lg border border-[#2A2925] bg-[#111110] px-3 py-2 text-xs text-[#F5F1E8] focus:border-[#F6B94A] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#B8B3A8]">Difficulty</label>
                  <select
                    value={createForm.difficulty}
                    onChange={(e) => setCreateForm({ ...createForm, difficulty: e.target.value as any })}
                    className="mt-1 w-full rounded-lg border border-[#2A2925] bg-[#111110] px-3 py-2 text-xs text-[#F5F1E8] focus:border-[#F6B94A] focus:outline-none"
                  >
                    <option value="Easy">Easy</option>
                    <option value="Medium">Medium</option>
                    <option value="Hard">Hard</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#B8B3A8]">Badge Reward (Optional)</label>
                  <input
                    type="text"
                    value={createForm.badgeName}
                    onChange={(e) => setCreateForm({ ...createForm, badgeName: e.target.value })}
                    placeholder="e.g. Festival Champion"
                    className="mt-1 w-full rounded-lg border border-[#2A2925] bg-[#111110] px-3 py-2 text-xs text-[#F5F1E8] focus:border-[#F6B94A] focus:outline-none"
                  />
                </div>
              </div>

              {/* Verification Type */}
              <div className="space-y-3 rounded-xl border border-[#2A2925] bg-[#111110] p-3">
                <label className="block text-xs font-semibold text-[#B8B3A8]">Verification Method *</label>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <label className="flex items-center gap-2 rounded-lg border border-[#2A2925] bg-[#151514] p-2.5 text-xs text-[#F5F1E8] cursor-pointer">
                    <input
                      type="radio"
                      name="verificationType"
                      value="LOCATION"
                      checked={createForm.verificationType === "LOCATION"}
                      onChange={() => setCreateForm({ ...createForm, verificationType: "LOCATION" })}
                      className="text-[#F6B94A]"
                    />
                    <span>GPS Check-In</span>
                  </label>

                  <label className="flex items-center gap-2 rounded-lg border border-[#2A2925] bg-[#151514] p-2.5 text-xs text-[#F5F1E8] cursor-pointer">
                    <input
                      type="radio"
                      name="verificationType"
                      value="EVENT_CODE"
                      checked={createForm.verificationType === "EVENT_CODE"}
                      onChange={() => setCreateForm({ ...createForm, verificationType: "EVENT_CODE" })}
                      className="text-[#F6B94A]"
                    />
                    <span>Secret Passcode</span>
                  </label>

                  {createForm.hostingMode === "PARTNER_HOSTED" && (
                    <label className="flex items-center gap-2 rounded-lg border border-[#2A2925] bg-[#151514] p-2.5 text-xs text-[#F5F1E8] cursor-pointer">
                      <input
                        type="radio"
                        name="verificationType"
                        value="PARTNER_DYNAMIC"
                        checked={createForm.verificationType === "PARTNER_DYNAMIC"}
                        onChange={() => setCreateForm({ ...createForm, verificationType: "PARTNER_DYNAMIC" })}
                        className="text-[#F6B94A]"
                      />
                      <span>Partner QR/PIN</span>
                    </label>
                  )}
                </div>

                {createForm.verificationType === "LOCATION" && (
                  <div>
                    <label className="block text-[11px] text-[#77736A]">Check-in Radius (10 - 1000 meters)</label>
                    <input
                      type="number"
                      min={10}
                      max={1000}
                      value={createForm.checkInRadiusMeters}
                      onChange={(e) => setCreateForm({ ...createForm, checkInRadiusMeters: Number(e.target.value) })}
                      className="mt-1 w-full rounded-lg border border-[#2A2925] bg-[#151514] px-3 py-1.5 text-xs text-[#F5F1E8] focus:border-[#F6B94A] focus:outline-none"
                    />
                  </div>
                )}

                {createForm.verificationType === "EVENT_CODE" && (
                  <div>
                    <label className="block text-[11px] text-[#77736A]">
                      Secret Passcode (Leave blank to auto-generate)
                    </label>
                    <input
                      type="text"
                      value={createForm.eventPasscode}
                      onChange={(e) => setCreateForm({ ...createForm, eventPasscode: e.target.value })}
                      placeholder="e.g. VIP-FEST-2026"
                      className="mt-1 w-full rounded-lg border border-[#2A2925] bg-[#151514] px-3 py-1.5 text-xs text-[#F5F1E8] uppercase focus:border-[#F6B94A] focus:outline-none"
                    />
                  </div>
                )}
              </div>

              {/* Publish Checkbox */}
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="publishImmediately"
                  checked={createForm.publish}
                  onChange={(e) => setCreateForm({ ...createForm, publish: e.target.checked })}
                  className="rounded border-[#2A2925] text-[#F6B94A]"
                />
                <label htmlFor="publishImmediately" className="text-xs text-[#B8B3A8]">
                  Publish immediately (Visible on map and active for check-in)
                </label>
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#2A2925]">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="rounded-lg border border-[#2A2925] px-4 py-2 text-xs font-semibold text-[#B8B3A8] hover:bg-[#1D1C19]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="rounded-lg bg-[#F6B94A] px-5 py-2 text-xs font-bold text-[#0D0D0C] hover:bg-[#F6B94A]/90 disabled:opacity-50"
                >
                  {actionLoading ? "Creating Event..." : "Create Sponsored Event"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* EDIT SPONSORED EVENT MODAL */}
      {/* ==================================================== */}
      {isEditOpen && selectedEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#2A2925] bg-[#151514] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#2A2925] pb-4">
              <div className="flex items-center gap-2">
                <Edit3 className="h-5 w-5 text-[#F6B94A]" />
                <h2 className="text-base font-bold text-[#F5F1E8]">Edit Sponsored Event</h2>
              </div>
              <button
                onClick={() => setIsEditOpen(false)}
                className="rounded-lg p-1 text-[#77736A] hover:bg-[#1D1C19] hover:text-[#F5F1E8]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {formError && (
              <div className="mt-4 rounded-lg border border-[#EF4444]/40 bg-[#2D1515] p-3 text-xs text-[#EF4444]">
                {formError}
              </div>
            )}

            <form onSubmit={handleEditSubmit} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#B8B3A8]">Event Title</label>
                  <input
                    type="text"
                    required
                    value={editForm.title}
                    onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-[#2A2925] bg-[#111110] px-3 py-2 text-xs text-[#F5F1E8] focus:border-[#F6B94A] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#B8B3A8]">Sponsor Name</label>
                  <input
                    type="text"
                    required
                    value={editForm.sponsorName}
                    onChange={(e) => setEditForm({ ...editForm, sponsorName: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-[#2A2925] bg-[#111110] px-3 py-2 text-xs text-[#F5F1E8] focus:border-[#F6B94A] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#B8B3A8]">Description</label>
                <textarea
                  rows={3}
                  value={editForm.description}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-[#2A2925] bg-[#111110] px-3 py-2 text-xs text-[#F5F1E8] focus:border-[#F6B94A] focus:outline-none"
                />
              </div>

              {/* Dates */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#B8B3A8]">Start Date & Time</label>
                  <input
                    type="datetime-local"
                    value={editForm.startDate}
                    onChange={(e) => setEditForm({ ...editForm, startDate: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-[#2A2925] bg-[#111110] px-3 py-2 text-xs text-[#F5F1E8] focus:border-[#F6B94A] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#B8B3A8]">End Date & Time</label>
                  <input
                    type="datetime-local"
                    value={editForm.endDate}
                    onChange={(e) => setEditForm({ ...editForm, endDate: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-[#2A2925] bg-[#111110] px-3 py-2 text-xs text-[#F5F1E8] focus:border-[#F6B94A] focus:outline-none"
                  />
                </div>
              </div>

              {/* XP & Radius */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#B8B3A8]">XP Reward (100 - 1000)</label>
                  <input
                    type="number"
                    min={100}
                    max={1000}
                    value={editForm.xpReward}
                    onChange={(e) => setEditForm({ ...editForm, xpReward: Number(e.target.value) })}
                    className="mt-1 w-full rounded-lg border border-[#2A2925] bg-[#111110] px-3 py-2 text-xs text-[#F5F1E8] focus:border-[#F6B94A] focus:outline-none"
                  />
                </div>

                {editForm.verificationType === "LOCATION" && (
                  <div>
                    <label className="block text-xs font-semibold text-[#B8B3A8]">Check-in Radius (meters)</label>
                    <input
                      type="number"
                      min={10}
                      max={1000}
                      value={editForm.checkInRadiusMeters}
                      onChange={(e) =>
                        setEditForm({ ...editForm, checkInRadiusMeters: Number(e.target.value) })
                      }
                      className="mt-1 w-full rounded-lg border border-[#2A2925] bg-[#111110] px-3 py-2 text-xs text-[#F5F1E8] focus:border-[#F6B94A] focus:outline-none"
                    />
                  </div>
                )}
              </div>

              {/* Passcode Rotation Section */}
              <div className="space-y-3 rounded-xl border border-[#2A2925] bg-[#111110] p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#F5F1E8]">Rotate Secret Passcode</span>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editForm.rotatePasscode}
                      onChange={(e) => setEditForm({ ...editForm, rotatePasscode: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-[#2A2925] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#F6B94A]"></div>
                  </label>
                </div>

                {editForm.rotatePasscode && (
                  <div>
                    <label className="block text-[11px] text-[#77736A]">
                      New Passcode (Leave empty to auto-generate)
                    </label>
                    <input
                      type="text"
                      value={editForm.newEventPasscode}
                      onChange={(e) => setEditForm({ ...editForm, newEventPasscode: e.target.value })}
                      placeholder="e.g. VIP-RELOAD-9999"
                      className="mt-1 w-full rounded-lg border border-[#2A2925] bg-[#151514] px-3 py-1.5 text-xs text-[#F5F1E8] uppercase focus:border-[#F6B94A] focus:outline-none"
                    />
                    <span className="mt-1 block text-[10px] text-[#F6B94A]">
                      Rotated passcodes will be shown ONCE in a secure modal upon save.
                    </span>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#2A2925]">
                <button
                  type="button"
                  onClick={() => setIsEditOpen(false)}
                  className="rounded-lg border border-[#2A2925] px-4 py-2 text-xs font-semibold text-[#B8B3A8] hover:bg-[#1D1C19]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="rounded-lg bg-[#F6B94A] px-5 py-2 text-xs font-bold text-[#0D0D0C] hover:bg-[#F6B94A]/90 disabled:opacity-50"
                >
                  {actionLoading ? "Saving Changes..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* AUDIT LOG DRAWER MODAL */}
      {/* ==================================================== */}
      {isAuditOpen && selectedEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#2A2925] bg-[#151514] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#2A2925] pb-4">
              <div className="flex items-center gap-2">
                <History className="h-5 w-5 text-[#F6B94A]" />
                <h2 className="text-base font-bold text-[#F5F1E8]">Audit Trail & History</h2>
              </div>
              <button
                onClick={() => setIsAuditOpen(false)}
                className="rounded-lg p-1 text-[#77736A] hover:bg-[#1D1C19] hover:text-[#F5F1E8]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-3">
              <h3 className="text-xs font-bold text-[#F5F1E8]">{selectedEvent.title}</h3>
              <span className="text-[10px] text-[#77736A]">Sponsor: {selectedEvent.sponsorName}</span>
            </div>

            <div className="mt-4 space-y-2.5">
              {!selectedEvent.auditLogs || selectedEvent.auditLogs.length === 0 ? (
                <p className="text-xs text-[#77736A]">No audit logs recorded for this event.</p>
              ) : (
                selectedEvent.auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="rounded-xl border border-[#2A2925] bg-[#111110] p-3 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#F6B94A]">{log.action}</span>
                      <span className="text-[10px] text-[#77736A]">
                        {new Date(log.timestamp).toLocaleString()}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#B8B3A8]">{log.reason}</p>
                    <div className="mt-2 flex items-center justify-between text-[10px] text-[#77736A]">
                      <span>Admin: {log.adminEmail}</span>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setIsAuditOpen(false)}
                className="rounded-lg border border-[#2A2925] px-4 py-2 text-xs font-semibold text-[#B8B3A8] hover:bg-[#1D1C19]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SponsoredEventsPage;
