import React, { useEffect, useState } from "react";
import { api } from "../services/api";
import {
  Compass,
  Calendar,
  MapPin,
  PauseCircle,
  PlayCircle,
  Trash2,
  Edit3,
  Plus,
  Search,
  AlertTriangle,
  X,
  Award,
  Navigation,
} from "lucide-react";

interface ExperienceInfo {
  id?: string;
  name: string;
  category: string;
  address: string;
  city: string;
  latitude: number;
  longitude: number;
  isTemporary?: boolean;
  expiresAt?: string;
}

interface OutdoorQuestItem {
  id: string;
  title: string;
  description: string;
  difficulty: "Easy" | "Medium" | "Hard";
  xpReward: number;
  badgeName?: string;
  imageUrl?: string;
  verificationType: string;
  checkInRadiusMeters: number;
  isActive: boolean;
  startDate?: string;
  endDate?: string;
  computedStatus: "LIVE" | "SCHEDULED" | "PAUSED" | "EXPIRED";
  experience: ExperienceInfo | null;
  createdAt: string;
}

export const OutdoorQuestsPage: React.FC = () => {
  const [quests, setQuests] = useState<OutdoorQuestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [searchTerm, setSearchTerm] = useState("");
  const [stats, setStats] = useState({
    total: 0,
    live: 0,
    scheduled: 0,
    paused: 0,
    expired: 0,
  });

  // Modal states
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [selectedQuest, setSelectedQuest] = useState<OutdoorQuestItem | null>(null);

  // Form states - Create
  const [createForm, setCreateForm] = useState({
    title: "",
    description: "",
    category: "Outdoors" as "Outdoors" | "Culture" | "Sports",
    address: "",
    city: "Aurangabad",
    latitude: "19.8762",
    longitude: "75.3433",
    checkInRadiusMeters: 100,
    xpReward: 150,
    difficulty: "Medium" as "Easy" | "Medium" | "Hard",
    badgeName: "",
    imageUrl: "",
    startDate: "",
    endDate: "",
    publish: true,
  });

  // Form states - Edit
  const [editForm, setEditForm] = useState({
    title: "",
    description: "",
    category: "Outdoors" as "Outdoors" | "Culture" | "Sports",
    address: "",
    city: "",
    latitude: "",
    longitude: "",
    checkInRadiusMeters: 100,
    xpReward: 150,
    difficulty: "Medium" as "Easy" | "Medium" | "Hard",
    badgeName: "",
    imageUrl: "",
    startDate: "",
    endDate: "",
  });

  const [actionLoading, setActionLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const fetchQuests = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== "ALL") params.append("status", statusFilter);
      if (searchTerm.trim()) params.append("search", searchTerm.trim());

      const res = await api.get(`/api/admin/quests?${params.toString()}`);
      if (res.data?.success) {
        setQuests(res.data.quests || []);
        if (res.data.stats) {
          setStats(res.data.stats);
        }
      }
    } catch (err: any) {
      console.error("Failed to fetch outdoor quests:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQuests();
  }, [statusFilter]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setActionLoading(true);

    try {
      const payload: any = {
        title: createForm.title.trim(),
        description: createForm.description.trim(),
        category: createForm.category,
        address: createForm.address.trim(),
        city: createForm.city.trim(),
        latitude: Number(createForm.latitude),
        longitude: Number(createForm.longitude),
        checkInRadiusMeters: Number(createForm.checkInRadiusMeters),
        xpReward: Number(createForm.xpReward),
        difficulty: createForm.difficulty,
        badgeName: createForm.badgeName.trim() || undefined,
        imageUrl: createForm.imageUrl.trim() || undefined,
        publish: createForm.publish,
      };

      if (createForm.startDate) {
        payload.startDate = new Date(createForm.startDate).toISOString();
      }
      if (createForm.endDate) {
        payload.endDate = new Date(createForm.endDate).toISOString();
      }

      const res = await api.post("/api/admin/quests/outdoor", payload);

      if (res.data?.success) {
        setIsCreateOpen(false);
        fetchQuests();
      }
    } catch (err: any) {
      setFormError(err.response?.data?.message || err.message || "Failed to create outdoor quest");
    } finally {
      setActionLoading(false);
    }
  };

  const handleOpenEdit = (q: OutdoorQuestItem) => {
    setSelectedQuest(q);
    setEditForm({
      title: q.title,
      description: q.description,
      category: (q.experience?.category as any) || "Outdoors",
      address: q.experience?.address || "",
      city: q.experience?.city || "",
      latitude: q.experience?.latitude != null ? String(q.experience.latitude) : "",
      longitude: q.experience?.longitude != null ? String(q.experience.longitude) : "",
      checkInRadiusMeters: q.checkInRadiusMeters || 100,
      xpReward: q.xpReward,
      difficulty: q.difficulty,
      badgeName: q.badgeName || "",
      imageUrl: q.imageUrl || "",
      startDate: q.startDate ? new Date(q.startDate).toISOString().slice(0, 16) : "",
      endDate: q.endDate ? new Date(q.endDate).toISOString().slice(0, 16) : "",
    });
    setFormError(null);
    setIsEditOpen(true);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedQuest) return;

    setFormError(null);
    setActionLoading(true);

    try {
      const payload: any = {
        title: editForm.title.trim(),
        description: editForm.description.trim(),
        category: editForm.category,
        address: editForm.address.trim(),
        city: editForm.city.trim(),
        latitude: Number(editForm.latitude),
        longitude: Number(editForm.longitude),
        checkInRadiusMeters: Number(editForm.checkInRadiusMeters),
        xpReward: Number(editForm.xpReward),
        difficulty: editForm.difficulty,
        badgeName: editForm.badgeName.trim() || undefined,
        imageUrl: editForm.imageUrl.trim() || undefined,
        startDate: editForm.startDate ? new Date(editForm.startDate).toISOString() : undefined,
        endDate: editForm.endDate ? new Date(editForm.endDate).toISOString() : null,
      };

      const res = await api.put(`/api/admin/quests/${selectedQuest.id}`, payload);
      if (res.data?.success) {
        setIsEditOpen(false);
        fetchQuests();
      }
    } catch (err: any) {
      setFormError(err.response?.data?.message || err.message || "Failed to update quest");
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleStatus = async (q: OutdoorQuestItem) => {
    try {
      await api.patch(`/api/admin/quests/${q.id}/status`);
      fetchQuests();
    } catch (err: any) {
      alert(err.response?.data?.message || "Failed to toggle quest status");
    }
  };

  const handleDelete = async (q: OutdoorQuestItem) => {
    if (!confirm(`Are you sure you want to delete "${q.title}"?`)) return;
    try {
      await api.delete(`/api/admin/quests/${q.id}`);
      fetchQuests();
    } catch (err: any) {
      alert(err.response?.data?.message || "Failed to delete quest");
    }
  };

  const renderStatusBadge = (status: OutdoorQuestItem["computedStatus"]) => {
    switch (status) {
      case "LIVE":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#22C55E]/30 bg-[#162B1E] px-2.5 py-0.5 text-xs font-bold text-[#22C55E]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#22C55E]" />
            LIVE
          </span>
        );
      case "SCHEDULED":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#3B82F6]/30 bg-[#1E293B] px-2.5 py-0.5 text-xs font-bold text-[#60A5FA]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#60A5FA]" />
            SCHEDULED
          </span>
        );
      case "PAUSED":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F59E0B]/30 bg-[#2D2415] px-2.5 py-0.5 text-xs font-bold text-[#FBBF24]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#FBBF24]" />
            PAUSED
          </span>
        );
      case "EXPIRED":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#EF4444]/30 bg-[#2D1A1A] px-2.5 py-0.5 text-xs font-bold text-[#F87171]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#F87171]" />
            EXPIRED
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-[#F5F1E8]">
            Outdoor & Adventure Quests
          </h1>
          <p className="mt-1 text-sm text-[#B8B3A8]">
            Platform-managed GPS check-in quests for forts, trails, viewpoints, and nature spots.
          </p>
        </div>

        <button
          onClick={() => {
            setFormError(null);
            setIsCreateOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#22C55E] px-4 py-2.5 text-xs font-bold text-[#0D0D0C] shadow-lg shadow-[#22C55E]/10 transition-all hover:bg-[#16A34A]"
        >
          <Plus className="h-4 w-4" />
          Create Outdoor Quest
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <div className="rounded-xl border border-[#2A2925] bg-[#151514] p-3.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#77736A]">Total Quests</span>
          <p className="mt-1 text-2xl font-black text-[#F5F1E8]">{stats.total}</p>
        </div>
        <div className="rounded-xl border border-[#22C55E]/20 bg-[#151514] p-3.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#22C55E]">Live</span>
          <p className="mt-1 text-2xl font-black text-[#22C55E]">{stats.live}</p>
        </div>
        <div className="rounded-xl border border-[#3B82F6]/20 bg-[#151514] p-3.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#60A5FA]">Scheduled</span>
          <p className="mt-1 text-2xl font-black text-[#60A5FA]">{stats.scheduled}</p>
        </div>
        <div className="rounded-xl border border-[#F59E0B]/20 bg-[#151514] p-3.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#FBBF24]">Paused</span>
          <p className="mt-1 text-2xl font-black text-[#FBBF24]">{stats.paused}</p>
        </div>
        <div className="rounded-xl border border-[#EF4444]/20 bg-[#151514] p-3.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#F87171]">Expired</span>
          <p className="mt-1 text-2xl font-black text-[#F87171]">{stats.expired}</p>
        </div>
      </div>

      {/* Search & Status Filters */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-1.5">
          {["ALL", "LIVE", "SCHEDULED", "PAUSED", "EXPIRED"].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                statusFilter === st
                  ? "bg-[#22C55E] text-[#0D0D0C]"
                  : "border border-[#2A2925] bg-[#151514] text-[#B8B3A8] hover:border-[#22C55E]/40"
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#77736A]" />
          <input
            type="text"
            placeholder="Search by title, city..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && fetchQuests()}
            className="w-full rounded-xl border border-[#2A2925] bg-[#151514] py-2 pl-9 pr-4 text-xs text-[#F5F1E8] placeholder-[#77736A] focus:border-[#22C55E] focus:outline-none sm:w-64"
          />
        </div>
      </div>

      {/* Main List */}
      {loading ? (
        <div className="flex h-64 items-center justify-center rounded-2xl border border-[#2A2925] bg-[#151514]">
          <div className="text-center">
            <Compass className="mx-auto h-8 w-8 animate-spin text-[#22C55E]" />
            <p className="mt-2 text-xs text-[#B8B3A8]">Loading outdoor quests...</p>
          </div>
        </div>
      ) : quests.length === 0 ? (
        <div className="flex h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-[#2A2925] bg-[#151514] p-8 text-center">
          <Compass className="h-10 w-10 text-[#77736A]" />
          <h3 className="mt-3 text-sm font-bold text-[#F5F1E8]">No outdoor quests found</h3>
          <p className="mt-1 max-w-sm text-xs text-[#77736A]">
            Create a real-world outdoor adventure spot like a fort, viewpoint, or waterfall.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {quests.map((q) => (
            <div
              key={q.id}
              className="flex flex-col justify-between gap-4 rounded-xl border border-[#2A2925] bg-[#151514] p-4 transition-all hover:border-[#22C55E]/30 lg:flex-row lg:items-center"
            >
              {/* Quest Info */}
              <div className="flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  {renderStatusBadge(q.computedStatus)}

                  <span className="inline-flex items-center gap-1 rounded-md border border-[#22C55E]/30 bg-[#162B1E] px-2 py-0.5 text-[11px] font-bold text-[#22C55E]">
                    <Compass className="h-3 w-3" />
                    {q.experience?.category || "Outdoors"}
                  </span>

                  <span className="rounded-md border border-[#2A2925] bg-[#1D1C19] px-2 py-0.5 text-[10px] font-semibold text-[#B8B3A8]">
                    GPS Radius: {q.checkInRadiusMeters}m
                  </span>

                  <span className="rounded-md border border-[#2A2925] bg-[#1D1C19] px-2 py-0.5 text-[10px] font-semibold text-[#B8B3A8]">
                    {q.difficulty} • +{q.xpReward} XP
                  </span>

                  {q.badgeName && (
                    <span className="inline-flex items-center gap-1 rounded-md border border-[#EAB308]/30 bg-[#2D2415] px-2 py-0.5 text-[10px] font-semibold text-[#EAB308]">
                      <Award className="h-3 w-3" />
                      {q.badgeName}
                    </span>
                  )}
                </div>

                <div>
                  <h3 className="text-base font-bold text-[#F5F1E8]">{q.title}</h3>
                  <p className="mt-0.5 text-xs text-[#B8B3A8] line-clamp-2">{q.description}</p>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs text-[#77736A]">
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-[#22C55E]" />
                    {q.experience?.address}, {q.experience?.city}
                  </span>
                  <span className="flex items-center gap-1">
                    <Navigation className="h-3.5 w-3.5 text-[#60A5FA]" />
                    {q.experience?.latitude}, {q.experience?.longitude}
                  </span>
                  {q.endDate && (
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      Ends: {new Date(q.endDate).toLocaleDateString()}
                    </span>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 border-t border-[#2A2925] pt-3 lg:border-t-0 lg:pt-0">
                <button
                  onClick={() => handleToggleStatus(q)}
                  title={q.isActive ? "Pause Quest" : "Publish Quest"}
                  className="rounded-lg border border-[#2A2925] bg-[#1D1C19] p-2 text-[#B8B3A8] transition-colors hover:border-[#22C55E]/40 hover:text-[#22C55E]"
                >
                  {q.isActive ? <PauseCircle className="h-4 w-4" /> : <PlayCircle className="h-4 w-4" />}
                </button>

                <button
                  onClick={() => handleOpenEdit(q)}
                  title="Edit Quest"
                  className="rounded-lg border border-[#2A2925] bg-[#1D1C19] p-2 text-[#B8B3A8] transition-colors hover:border-[#22C55E]/40 hover:text-[#F5F1E8]"
                >
                  <Edit3 className="h-4 w-4" />
                </button>

                <button
                  onClick={() => handleDelete(q)}
                  title="Delete Quest"
                  className="rounded-lg border border-[#2A2925] bg-[#1D1C19] p-2 text-[#EF4444]/80 transition-colors hover:border-[#EF4444]/40 hover:text-[#EF4444]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* CREATE MODAL */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#2A2925] bg-[#151514] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#2A2925] pb-4">
              <div className="flex items-center gap-2">
                <Compass className="h-5 w-5 text-[#22C55E]" />
                <h2 className="text-lg font-bold text-[#F5F1E8]">Create Outdoor GPS Quest</h2>
              </div>
              <button
                onClick={() => setIsCreateOpen(false)}
                className="rounded-lg p-1.5 text-[#77736A] hover:bg-[#1D1C19] hover:text-[#F5F1E8]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {formError && (
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#EF4444]/30 bg-[#2D1A1A] p-3 text-xs text-[#F87171]">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleCreateSubmit} className="mt-4 space-y-4">
              {/* Title */}
              <div>
                <label className="block text-xs font-semibold text-[#B8B3A8]">Quest / Location Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Daulatabad Fort Summit"
                  value={createForm.title}
                  onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#2A2925] bg-[#111110] px-3 py-2 text-xs text-[#F5F1E8] focus:border-[#22C55E] focus:outline-none"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-semibold text-[#B8B3A8]">Description</label>
                <textarea
                  required
                  rows={3}
                  placeholder="Trek to the highest bastion and explore the historic hill fortress..."
                  value={createForm.description}
                  onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#2A2925] bg-[#111110] px-3 py-2 text-xs text-[#F5F1E8] focus:border-[#22C55E] focus:outline-none"
                />
              </div>

              {/* Category & City */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#B8B3A8]">Category</label>
                  <select
                    value={createForm.category}
                    onChange={(e) => setCreateForm({ ...createForm, category: e.target.value as any })}
                    className="mt-1 w-full rounded-xl border border-[#2A2925] bg-[#111110] px-3 py-2 text-xs text-[#F5F1E8] focus:border-[#22C55E] focus:outline-none"
                  >
                    <option value="Outdoors">Outdoors</option>
                    <option value="Culture">Culture</option>
                    <option value="Sports">Sports</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#B8B3A8]">City</label>
                  <input
                    type="text"
                    required
                    value={createForm.city}
                    onChange={(e) => setCreateForm({ ...createForm, city: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-[#2A2925] bg-[#111110] px-3 py-2 text-xs text-[#F5F1E8] focus:border-[#22C55E] focus:outline-none"
                  />
                </div>
              </div>

              {/* Address */}
              <div>
                <label className="block text-xs font-semibold text-[#B8B3A8]">Address / Landmark</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. MH SH 22, Daulatabad"
                  value={createForm.address}
                  onChange={(e) => setCreateForm({ ...createForm, address: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#2A2925] bg-[#111110] px-3 py-2 text-xs text-[#F5F1E8] focus:border-[#22C55E] focus:outline-none"
                />
              </div>

              {/* GPS Coordinates & Radius */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#B8B3A8]">Latitude</label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={createForm.latitude}
                    onChange={(e) => setCreateForm({ ...createForm, latitude: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-[#2A2925] bg-[#111110] px-3 py-2 text-xs text-[#F5F1E8] focus:border-[#22C55E] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#B8B3A8]">Longitude</label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={createForm.longitude}
                    onChange={(e) => setCreateForm({ ...createForm, longitude: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-[#2A2925] bg-[#111110] px-3 py-2 text-xs text-[#F5F1E8] focus:border-[#22C55E] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#B8B3A8]">Radius (m)</label>
                  <input
                    type="number"
                    min={10}
                    max={2000}
                    required
                    value={createForm.checkInRadiusMeters}
                    onChange={(e) => setCreateForm({ ...createForm, checkInRadiusMeters: Number(e.target.value) })}
                    className="mt-1 w-full rounded-xl border border-[#2A2925] bg-[#111110] px-3 py-2 text-xs text-[#F5F1E8] focus:border-[#22C55E] focus:outline-none"
                  />
                </div>
              </div>

              {/* XP, Difficulty & Badge */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#B8B3A8]">XP Reward</label>
                  <input
                    type="number"
                    min={10}
                    max={1000}
                    value={createForm.xpReward}
                    onChange={(e) => setCreateForm({ ...createForm, xpReward: Number(e.target.value) })}
                    className="mt-1 w-full rounded-xl border border-[#2A2925] bg-[#111110] px-3 py-2 text-xs text-[#F5F1E8] focus:border-[#22C55E] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#B8B3A8]">Difficulty</label>
                  <select
                    value={createForm.difficulty}
                    onChange={(e) => setCreateForm({ ...createForm, difficulty: e.target.value as any })}
                    className="mt-1 w-full rounded-xl border border-[#2A2925] bg-[#111110] px-3 py-2 text-xs text-[#F5F1E8] focus:border-[#22C55E] focus:outline-none"
                  >
                    <option value="Easy">Easy</option>
                    <option value="Medium">Medium</option>
                    <option value="Hard">Hard</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#B8B3A8]">Badge Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Fort Conqueror"
                    value={createForm.badgeName}
                    onChange={(e) => setCreateForm({ ...createForm, badgeName: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-[#2A2925] bg-[#111110] px-3 py-2 text-xs text-[#F5F1E8] focus:border-[#22C55E] focus:outline-none"
                  />
                </div>
              </div>

              {/* Schedule (Optional) */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#B8B3A8]">Start Date (Optional)</label>
                  <input
                    type="datetime-local"
                    value={createForm.startDate}
                    onChange={(e) => setCreateForm({ ...createForm, startDate: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-[#2A2925] bg-[#111110] px-3 py-2 text-xs text-[#F5F1E8] focus:border-[#22C55E] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#B8B3A8]">End Date (Optional)</label>
                  <input
                    type="datetime-local"
                    value={createForm.endDate}
                    onChange={(e) => setCreateForm({ ...createForm, endDate: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-[#2A2925] bg-[#111110] px-3 py-2 text-xs text-[#F5F1E8] focus:border-[#22C55E] focus:outline-none"
                  />
                </div>
              </div>

              {/* Form Buttons */}
              <div className="flex justify-end gap-2.5 border-t border-[#2A2925] pt-4">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="rounded-xl border border-[#2A2925] bg-[#151514] px-4 py-2 text-xs font-semibold text-[#B8B3A8] hover:bg-[#1D1C19]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="rounded-xl bg-[#22C55E] px-5 py-2 text-xs font-bold text-[#0D0D0C] hover:bg-[#16A34A] disabled:opacity-50"
                >
                  {actionLoading ? "Creating..." : "Create Quest"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT MODAL */}
      {isEditOpen && selectedQuest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#2A2925] bg-[#151514] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#2A2925] pb-4">
              <div className="flex items-center gap-2">
                <Edit3 className="h-5 w-5 text-[#22C55E]" />
                <h2 className="text-lg font-bold text-[#F5F1E8]">Edit Outdoor Quest</h2>
              </div>
              <button
                onClick={() => setIsEditOpen(false)}
                className="rounded-lg p-1.5 text-[#77736A] hover:bg-[#1D1C19] hover:text-[#F5F1E8]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {formError && (
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#EF4444]/30 bg-[#2D1A1A] p-3 text-xs text-[#F87171]">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleEditSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#B8B3A8]">Quest / Location Title</label>
                <input
                  type="text"
                  required
                  value={editForm.title}
                  onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#2A2925] bg-[#111110] px-3 py-2 text-xs text-[#F5F1E8] focus:border-[#22C55E] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#B8B3A8]">Description</label>
                <textarea
                  required
                  rows={3}
                  value={editForm.description}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#2A2925] bg-[#111110] px-3 py-2 text-xs text-[#F5F1E8] focus:border-[#22C55E] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#B8B3A8]">Category</label>
                  <select
                    value={editForm.category}
                    onChange={(e) => setEditForm({ ...editForm, category: e.target.value as any })}
                    className="mt-1 w-full rounded-xl border border-[#2A2925] bg-[#111110] px-3 py-2 text-xs text-[#F5F1E8] focus:border-[#22C55E] focus:outline-none"
                  >
                    <option value="Outdoors">Outdoors</option>
                    <option value="Culture">Culture</option>
                    <option value="Sports">Sports</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#B8B3A8]">City</label>
                  <input
                    type="text"
                    required
                    value={editForm.city}
                    onChange={(e) => setEditForm({ ...editForm, city: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-[#2A2925] bg-[#111110] px-3 py-2 text-xs text-[#F5F1E8] focus:border-[#22C55E] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#B8B3A8]">Address / Landmark</label>
                <input
                  type="text"
                  required
                  value={editForm.address}
                  onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#2A2925] bg-[#111110] px-3 py-2 text-xs text-[#F5F1E8] focus:border-[#22C55E] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#B8B3A8]">Latitude</label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={editForm.latitude}
                    onChange={(e) => setEditForm({ ...editForm, latitude: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-[#2A2925] bg-[#111110] px-3 py-2 text-xs text-[#F5F1E8] focus:border-[#22C55E] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#B8B3A8]">Longitude</label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={editForm.longitude}
                    onChange={(e) => setEditForm({ ...editForm, longitude: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-[#2A2925] bg-[#111110] px-3 py-2 text-xs text-[#F5F1E8] focus:border-[#22C55E] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#B8B3A8]">Radius (m)</label>
                  <input
                    type="number"
                    min={10}
                    max={2000}
                    required
                    value={editForm.checkInRadiusMeters}
                    onChange={(e) => setEditForm({ ...editForm, checkInRadiusMeters: Number(e.target.value) })}
                    className="mt-1 w-full rounded-xl border border-[#2A2925] bg-[#111110] px-3 py-2 text-xs text-[#F5F1E8] focus:border-[#22C55E] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#B8B3A8]">XP Reward</label>
                  <input
                    type="number"
                    min={10}
                    max={1000}
                    value={editForm.xpReward}
                    onChange={(e) => setEditForm({ ...editForm, xpReward: Number(e.target.value) })}
                    className="mt-1 w-full rounded-xl border border-[#2A2925] bg-[#111110] px-3 py-2 text-xs text-[#F5F1E8] focus:border-[#22C55E] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#B8B3A8]">Difficulty</label>
                  <select
                    value={editForm.difficulty}
                    onChange={(e) => setEditForm({ ...editForm, difficulty: e.target.value as any })}
                    className="mt-1 w-full rounded-xl border border-[#2A2925] bg-[#111110] px-3 py-2 text-xs text-[#F5F1E8] focus:border-[#22C55E] focus:outline-none"
                  >
                    <option value="Easy">Easy</option>
                    <option value="Medium">Medium</option>
                    <option value="Hard">Hard</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#B8B3A8]">Badge Name</label>
                  <input
                    type="text"
                    value={editForm.badgeName}
                    onChange={(e) => setEditForm({ ...editForm, badgeName: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-[#2A2925] bg-[#111110] px-3 py-2 text-xs text-[#F5F1E8] focus:border-[#22C55E] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2.5 border-t border-[#2A2925] pt-4">
                <button
                  type="button"
                  onClick={() => setIsEditOpen(false)}
                  className="rounded-xl border border-[#2A2925] bg-[#151514] px-4 py-2 text-xs font-semibold text-[#B8B3A8] hover:bg-[#1D1C19]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="rounded-xl bg-[#22C55E] px-5 py-2 text-xs font-bold text-[#0D0D0C] hover:bg-[#16A34A] disabled:opacity-50"
                >
                  {actionLoading ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default OutdoorQuestsPage;
