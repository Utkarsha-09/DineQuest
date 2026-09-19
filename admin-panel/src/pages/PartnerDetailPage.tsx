import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "../services/api";
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  PauseCircle,
  RotateCcw,
  Store,
  MapPin,
  Clock,
  AlertTriangle,
} from "lucide-react";

interface AuditEntry {
  id: string;
  action: string;
  adminEmail: string;
  previousStatus: string;
  newStatus: string;
  reason?: string;
  timestamp: string;
}

interface PartnerDetail {
  id: string;
  businessName: string;
  ownerName: string;
  email: string;
  phone: string;
  category: string;
  description?: string;
  address: string;
  city: string;
  latitude: number;
  longitude: number;
  status: "PENDING" | "APPROVED" | "REJECTED" | "SUSPENDED";
  isActive: boolean;
  isVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

export const PartnerDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [partner, setPartner] = useState<PartnerDetail | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reasonModal, setReasonModal] = useState<{
    action: "approve" | "reject" | "suspend" | "reactivate";
    title: string;
    description: string;
  } | null>(null);
  const [reasonText, setReasonText] = useState("");

  const fetchDetails = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(`/api/admin/partners/${id}`);
      setPartner(res.data?.partner || null);
      setAuditLogs(res.data?.auditLogs || []);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Failed to fetch partner details.");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetails();
  }, [id]);

  const executeAction = async () => {
    if (!reasonModal || !id) return;
    setActionLoading(true);
    setError(null);

    try {
      await api.patch(`/api/admin/partners/${id}/${reasonModal.action}`, {
        reason: reasonText.trim(),
      });
      setReasonModal(null);
      setReasonText("");
      await fetchDetails();
    } catch (err: unknown) {
      if (typeof err === "object" && err !== null && "response" in err) {
        const axiosErr = err as { response?: { data?: { message?: string } } };
        setError(axiosErr.response?.data?.message || "Failed to update partner state.");
      } else {
        setError("Network error while submitting action.");
      }
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#F6B94A] border-t-transparent" />
      </div>
    );
  }

  if (!partner) {
    return (
      <div className="rounded-xl border border-[#2A2925] bg-[#151514] p-12 text-center">
        <AlertTriangle className="mx-auto mb-2 h-8 w-8 text-[#EF4444]" />
        <h2 className="text-base font-bold text-[#F5F1E8]">Partner Not Found</h2>
        <p className="mt-1 text-xs text-[#77736A]">The requested establishment identifier does not exist.</p>
        <Link
          to="/partners"
          className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-[#F6B94A] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Return to Partner Directory</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Back button */}
      <Link
        to="/partners"
        className="inline-flex items-center gap-2 text-xs font-semibold text-[#77736A] transition-colors hover:text-[#F5F1E8]"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Partner Applications</span>
      </Link>

      {/* Error alert */}
      {error && (
        <div className="flex items-center gap-3 rounded-lg border border-[#EF4444]/30 bg-[#2D1515] p-3 text-xs text-[#EF4444]">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Profile Header Card */}
      <div className="rounded-xl border border-[#2A2925] bg-[#151514] p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#1D1C19] border border-[#2A2925] font-black text-[#F6B94A]">
              <Store className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-xl font-bold text-[#F5F1E8]">{partner.businessName}</h1>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold tracking-wider ${
                    partner.status === "APPROVED"
                      ? "border border-[#22C55E]/40 bg-[#132E1B] text-[#22C55E]"
                      : partner.status === "PENDING"
                      ? "border border-[#F6B94A]/40 bg-[#2A2415] text-[#F6B94A]"
                      : partner.status === "SUSPENDED"
                      ? "border border-[#77736A]/40 bg-[#1D1C19] text-[#B8B3A8]"
                      : "border border-[#EF4444]/40 bg-[#2D1515] text-[#EF4444]"
                  }`}
                >
                  {partner.status}
                </span>
              </div>
              <p className="mt-1 text-xs text-[#B8B3A8]">
                Category: {partner.category} • Location: {partner.city}
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            {partner.status === "PENDING" && (
              <>
                <button
                  onClick={() =>
                    setReasonModal({
                      action: "approve",
                      title: "Approve Establishment",
                      description: `Grant operational access to "${partner.businessName}". They will be authorized to sign in immediately.`,
                    })
                  }
                  className="flex items-center gap-1.5 rounded-lg bg-[#22C55E] px-3.5 py-2 text-xs font-bold text-[#0D0D0C] hover:bg-[#16A34A]"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Approve Application</span>
                </button>
                <button
                  onClick={() =>
                    setReasonModal({
                      action: "reject",
                      title: "Reject Application",
                      description: `Reject onboarding request from "${partner.businessName}". Partner will receive a rejection notice.`,
                    })
                  }
                  className="flex items-center gap-1.5 rounded-lg border border-[#EF4444]/40 bg-[#2D1515] px-3.5 py-2 text-xs font-bold text-[#EF4444] hover:bg-[#EF4444] hover:text-white"
                >
                  <XCircle className="h-4 w-4" />
                  <span>Reject</span>
                </button>
              </>
            )}

            {partner.status === "APPROVED" && (
              <button
                onClick={() =>
                  setReasonModal({
                    action: "suspend",
                    title: "Suspend Partner Account",
                    description: `Deactivate operational access for "${partner.businessName}". Partner login will be immediately revoked.`,
                  })
                }
                className="flex items-center gap-1.5 rounded-lg border border-[#F6B94A]/40 bg-[#2A2415] px-3.5 py-2 text-xs font-bold text-[#F6B94A] hover:bg-[#F6B94A] hover:text-[#0D0D0C]"
              >
                <PauseCircle className="h-4 w-4" />
                <span>Suspend Access</span>
              </button>
            )}

            {partner.status === "SUSPENDED" && (
              <button
                onClick={() =>
                  setReasonModal({
                    action: "reactivate",
                    title: "Reactivate Partner Account",
                    description: `Restore operational access for "${partner.businessName}". Partner will regain active login status.`,
                  })
                }
                className="flex items-center gap-1.5 rounded-lg bg-[#22C55E] px-3.5 py-2 text-xs font-bold text-[#0D0D0C] hover:bg-[#16A34A]"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Reactivate Partner</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Establishment Dossier Details */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {/* Contact Information */}
        <div className="rounded-xl border border-[#2A2925] bg-[#151514] p-6 space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#77736A]">
            Merchant Contact & Identity
          </h2>
          <div className="space-y-3 text-xs">
            <div>
              <span className="text-[#77736A]">Authorized Owner:</span>
              <p className="font-semibold text-[#F5F1E8]">{partner.ownerName}</p>
            </div>
            <div>
              <span className="text-[#77736A]">Contact Email:</span>
              <p className="font-semibold text-[#F5F1E8]">{partner.email}</p>
            </div>
            <div>
              <span className="text-[#77736A]">Contact Phone:</span>
              <p className="font-semibold text-[#F5F1E8]">{partner.phone || "Not provided"}</p>
            </div>
            <div>
              <span className="text-[#77736A]">Registration Date:</span>
              <p className="text-[#B8B3A8]">{new Date(partner.createdAt).toLocaleString()}</p>
            </div>
          </div>
        </div>

        {/* Location Information */}
        <div className="rounded-xl border border-[#2A2925] bg-[#151514] p-6 space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#77736A]">
            Location & Physical Coordinates
          </h2>
          <div className="space-y-3 text-xs">
            <div>
              <span className="text-[#77736A]">Operating City:</span>
              <p className="font-semibold text-[#F5F1E8]">{partner.city}</p>
            </div>
            <div>
              <span className="text-[#77736A]">Street Address:</span>
              <p className="font-semibold text-[#F5F1E8]">{partner.address}</p>
            </div>
            <div>
              <span className="text-[#77736A]">Geographic Coordinates:</span>
              <div className="mt-1 flex items-center gap-2 text-[#B8B3A8]">
                <MapPin className="h-3.5 w-3.5 text-[#F6B94A]" />
                <span>
                  {partner.latitude}, {partner.longitude}
                </span>
              </div>
            </div>
            <div>
              <span className="text-[#77736A]">Establishment Bio:</span>
              <p className="mt-0.5 text-xs text-[#B8B3A8]">{partner.description || "No description provided."}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Audit Trail Section */}
      <div className="rounded-xl border border-[#2A2925] bg-[#151514] p-6">
        <div className="mb-4 flex items-center gap-2">
          <Clock className="h-4 w-4 text-[#F6B94A]" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#F5F1E8]">
            Administrative Audit History
          </h2>
        </div>

        {auditLogs.length === 0 ? (
          <p className="text-xs text-[#77736A]">No administrative actions recorded for this venue yet.</p>
        ) : (
          <div className="divide-y divide-[#2A2925]">
            {auditLogs.map((log) => (
              <div key={log.id} className="py-3 text-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-[#F6B94A]">{log.action}</span>
                    <span className="text-[#77736A]">by {log.adminEmail}</span>
                  </div>
                  <span className="text-[10px] text-[#77736A]">
                    {new Date(log.timestamp).toLocaleString()}
                  </span>
                </div>
                {log.reason && (
                  <p className="mt-1 text-[11px] text-[#B8B3A8]">Note: &ldquo;{log.reason}&rdquo;</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Confirmation / Reason Modal */}
      {reasonModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[#2A2925] bg-[#151514] p-6 shadow-2xl">
            <h3 className="text-base font-bold text-[#F5F1E8]">{reasonModal.title}</h3>
            <p className="mt-1 text-xs text-[#B8B3A8]">{reasonModal.description}</p>

            <div className="mt-4">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#77736A]">
                Reason / Internal Audit Note (Optional)
              </label>
              <textarea
                value={reasonText}
                onChange={(e) => setReasonText(e.target.value)}
                placeholder="Enter operational justification..."
                rows={3}
                className="mt-1 w-full rounded-lg border border-[#2A2925] bg-[#1D1C19] p-2.5 text-xs text-[#F5F1E8] focus:border-[#F6B94A] focus:outline-none"
              />
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setReasonModal(null)}
                disabled={actionLoading}
                className="rounded-lg border border-[#2A2925] px-4 py-2 text-xs font-semibold text-[#B8B3A8] hover:bg-[#1D1C19]"
              >
                Cancel
              </button>
              <button
                onClick={executeAction}
                disabled={actionLoading}
                className="rounded-lg bg-[#F6B94A] px-4 py-2 text-xs font-bold text-[#0D0D0C] hover:bg-[#FFE0A3] disabled:opacity-50"
              >
                {actionLoading ? "Executing..." : "Confirm Action"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
