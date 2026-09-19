import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../services/api";
import {
  Clock,
  Store,
  PauseCircle,
  ArrowRight,
  ShieldCheck,
  RefreshCw,
} from "lucide-react";

interface StatsData {
  partners: {
    pending: number;
    approved: number;
    rejected: number;
    suspended: number;
    total: number;
  };
  users: {
    explorers: number;
    admins: number;
    total: number;
  };
  auditLogs: {
    totalActions: number;
  };
}

interface PendingPartner {
  id: string;
  businessName: string;
  ownerName: string;
  category: string;
  city: string;
  createdAt: string;
}

export const DashboardPage: React.FC = () => {
  const [stats, setStats] = useState<StatsData | null>(null);
  const [pendingQueue, setPendingQueue] = useState<PendingPartner[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchDashboardData = async () => {
    try {
      const [statsRes, pendingRes] = await Promise.all([
        api.get("/api/admin/stats"),
        api.get("/api/admin/partners?status=PENDING&limit=5"),
      ]);

      setStats(statsRes.data?.stats);
      setPendingQueue(pendingRes.data?.partners || []);
    } catch (err) {
      console.error("Failed to load dashboard data:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchDashboardData();
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#F6B94A] border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#F5F1E8]">Executive Dashboard</h1>
          <p className="text-xs text-[#B8B3A8]">Platform operations, partner health, and registration queue</p>
        </div>

        <button
          onClick={handleRefresh}
          disabled={refreshing}
          className="flex items-center gap-2 rounded-lg border border-[#2A2925] bg-[#151514] px-3.5 py-2 text-xs font-semibold text-[#B8B3A8] transition-colors hover:bg-[#1D1C19] hover:text-[#F5F1E8]"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin text-[#F6B94A]" : ""}`} />
          <span>Refresh Live Data</span>
        </button>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Pending Review Card */}
        <div className="rounded-xl border border-[#F6B94A]/30 bg-[#1D1C19] p-5 shadow-lg shadow-[#F6B94A]/5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#F6B94A]">Pending Review</span>
            <Clock className="h-4 w-4 text-[#F6B94A]" />
          </div>
          <p className="mt-3 text-3xl font-black text-[#F5F1E8]">{stats?.partners.pending ?? 0}</p>
          <div className="mt-3 flex items-center justify-between text-[11px]">
            <span className="text-[#B8B3A8]">Applications waiting</span>
            <Link to="/partners?status=PENDING" className="font-semibold text-[#F6B94A] hover:underline">
              Review Queue →
            </Link>
          </div>
        </div>

        {/* Active Partners */}
        <div className="rounded-xl border border-[#2A2925] bg-[#151514] p-5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#22C55E]">Active Venues</span>
            <Store className="h-4 w-4 text-[#22C55E]" />
          </div>
          <p className="mt-3 text-3xl font-black text-[#F5F1E8]">{stats?.partners.approved ?? 0}</p>
          <p className="mt-3 text-[11px] text-[#77736A]">Operational establishments</p>
        </div>

        {/* Suspended Partners */}
        <div className="rounded-xl border border-[#2A2925] bg-[#151514] p-5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#B8B3A8]">Suspended</span>
            <PauseCircle className="h-4 w-4 text-[#77736A]" />
          </div>
          <p className="mt-3 text-3xl font-black text-[#F5F1E8]">{stats?.partners.suspended ?? 0}</p>
          <p className="mt-3 text-[11px] text-[#77736A]">Temporarily deactivated</p>
        </div>

        {/* Total Registry */}
        <div className="rounded-xl border border-[#2A2925] bg-[#151514] p-5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#77736A]">Total Registered</span>
            <ShieldCheck className="h-4 w-4 text-[#77736A]" />
          </div>
          <p className="mt-3 text-3xl font-black text-[#F5F1E8]">{stats?.partners.total ?? 0}</p>
          <p className="mt-3 text-[11px] text-[#77736A]">All-time venue records</p>
        </div>
      </div>

      {/* Pending Applications Section */}
      <div className="rounded-xl border border-[#2A2925] bg-[#151514] p-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-[#F5F1E8]">Urgent Action Queue</h2>
            <p className="text-[11px] text-[#77736A]">Partner onboarding applications requiring administrative review</p>
          </div>
          <Link
            to="/partners?status=PENDING"
            className="flex items-center gap-1.5 text-xs font-semibold text-[#F6B94A] hover:underline"
          >
            <span>View All Applications</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {pendingQueue.length === 0 ? (
          <div className="rounded-lg border border-[#2A2925] bg-[#1D1C19]/50 p-8 text-center">
            <ShieldCheck className="mx-auto mb-2 h-8 w-8 text-[#22C55E]" />
            <p className="text-xs font-semibold text-[#F5F1E8]">All caught up!</p>
            <p className="mt-1 text-[11px] text-[#77736A]">Zero partner applications are currently pending review.</p>
          </div>
        ) : (
          <div className="divide-y divide-[#2A2925] overflow-hidden rounded-lg border border-[#2A2925] bg-[#1D1C19]">
            {pendingQueue.map((partner) => (
              <div
                key={partner.id}
                className="flex items-center justify-between p-4 transition-colors hover:bg-[#151514]"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-xs text-[#F5F1E8]">{partner.businessName}</span>
                    <span className="rounded bg-[#2A2925] px-2 py-0.5 text-[10px] text-[#B8B3A8]">
                      {partner.category}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-[#77736A]">
                    Owner: {partner.ownerName} • {partner.city} • Applied:{" "}
                    {new Date(partner.createdAt).toLocaleDateString()}
                  </p>
                </div>

                <Link
                  to={`/partners/${partner.id}`}
                  className="rounded-lg border border-[#F6B94A]/40 bg-[#F6B94A]/10 px-3.5 py-1.5 text-xs font-semibold text-[#F6B94A] transition-colors hover:bg-[#F6B94A] hover:text-[#0D0D0C]"
                >
                  Review Application
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
