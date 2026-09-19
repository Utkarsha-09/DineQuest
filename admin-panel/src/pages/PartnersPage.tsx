import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../services/api";
import { Search, Filter, Store, ChevronRight } from "lucide-react";

interface PartnerListItem {
  id: string;
  businessName: string;
  ownerName: string;
  email: string;
  phone: string;
  category: string;
  city: string;
  status: "PENDING" | "APPROVED" | "REJECTED" | "SUSPENDED";
  isActive: boolean;
  isVerified: boolean;
  createdAt: string;
}

export const PartnersPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const currentStatus = searchParams.get("status") || "ALL";

  const [partners, setPartners] = useState<PartnerListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");

  const statusTabs = [
    { label: "All Establishments", value: "ALL" },
    { label: "Pending Review", value: "PENDING" },
    { label: "Active", value: "APPROVED" },
    { label: "Suspended", value: "SUSPENDED" },
    { label: "Rejected", value: "REJECTED" },
  ];

  const fetchPartners = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (currentStatus !== "ALL") params.append("status", currentStatus);
      if (selectedCategory !== "ALL") params.append("category", selectedCategory);
      if (searchTerm.trim()) params.append("search", searchTerm.trim());

      const res = await api.get(`/api/admin/partners?${params.toString()}`);
      setPartners(res.data?.partners || []);
    } catch (err) {
      console.error("Failed to fetch partners:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPartners();
  }, [currentStatus, selectedCategory]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchPartners();
  };

  const renderStatusPill = (status: PartnerListItem["status"]) => {
    switch (status) {
      case "PENDING":
        return (
          <span className="inline-flex items-center rounded-full border border-[#F6B94A]/40 bg-[#2A2415] px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-[#F6B94A]">
            PENDING
          </span>
        );
      case "APPROVED":
        return (
          <span className="inline-flex items-center rounded-full border border-[#22C55E]/40 bg-[#132E1B] px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-[#22C55E]">
            ACTIVE
          </span>
        );
      case "SUSPENDED":
        return (
          <span className="inline-flex items-center rounded-full border border-[#77736A]/40 bg-[#1D1C19] px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-[#B8B3A8]">
            SUSPENDED
          </span>
        );
      case "REJECTED":
        return (
          <span className="inline-flex items-center rounded-full border border-[#EF4444]/40 bg-[#2D1515] px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-[#EF4444]">
            REJECTED
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold tracking-tight text-[#F5F1E8]">Partner Establishments</h1>
        <p className="text-xs text-[#B8B3A8]">Manage merchant onboarding, active venues, and platform access</p>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-[#2A2925] space-x-1">
        {statusTabs.map((tab) => {
          const isActive = currentStatus === tab.value;
          return (
            <button
              key={tab.value}
              onClick={() => {
                const nextParams = new URLSearchParams(searchParams);
                if (tab.value === "ALL") {
                  nextParams.delete("status");
                } else {
                  nextParams.set("status", tab.value);
                }
                setSearchParams(nextParams);
              }}
              className={`border-b-2 px-4 py-2.5 text-xs font-semibold transition-colors ${
                isActive
                  ? "border-[#F6B94A] text-[#F6B94A]"
                  : "border-transparent text-[#77736A] hover:text-[#B8B3A8]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-[#77736A]" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by business, owner, city or email..."
            className="w-full rounded-lg border border-[#2A2925] bg-[#151514] py-2 pl-10 pr-4 text-xs text-[#F5F1E8] placeholder-[#77736A] focus:border-[#F6B94A] focus:outline-none"
          />
        </form>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 rounded-lg border border-[#2A2925] bg-[#151514] px-3 py-1.5">
            <Filter className="h-3.5 w-3.5 text-[#77736A]" />
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="bg-transparent text-xs text-[#B8B3A8] focus:outline-none"
            >
              <option value="ALL">All Categories</option>
              <option value="Cafe">Cafe</option>
              <option value="Restaurant">Restaurant</option>
              <option value="Sports">Sports</option>
              <option value="Outdoor">Outdoor</option>
              <option value="Activity">Activity</option>
              <option value="Other">Other</option>
            </select>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-[#2A2925] bg-[#151514]">
        {loading ? (
          <div className="flex h-48 items-center justify-center">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#F6B94A] border-t-transparent" />
          </div>
        ) : partners.length === 0 ? (
          <div className="p-12 text-center">
            <Store className="mx-auto mb-2 h-8 w-8 text-[#77736A]" />
            <p className="text-xs font-semibold text-[#F5F1E8]">No establishments found</p>
            <p className="mt-1 text-[11px] text-[#77736A]">No partner applications match the selected criteria.</p>
          </div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#2A2925] bg-[#111110] text-[10px] font-bold uppercase tracking-wider text-[#77736A]">
              <tr>
                <th className="px-6 py-3.5">Establishment</th>
                <th className="px-6 py-3.5">Owner & Contact</th>
                <th className="px-6 py-3.5">City</th>
                <th className="px-6 py-3.5">Status</th>
                <th className="px-6 py-3.5">Registered</th>
                <th className="px-6 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2A2925]">
              {partners.map((partner) => (
                <tr key={partner.id} className="transition-colors hover:bg-[#1D1C19]/60">
                  <td className="px-6 py-4">
                    <p className="font-semibold text-[#F5F1E8]">{partner.businessName}</p>
                    <span className="text-[10px] text-[#77736A]">{partner.category}</span>
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-[#B8B3A8]">{partner.ownerName}</p>
                    <p className="text-[10px] text-[#77736A]">{partner.email}</p>
                  </td>
                  <td className="px-6 py-4 text-[#B8B3A8]">{partner.city}</td>
                  <td className="px-6 py-4">{renderStatusPill(partner.status)}</td>
                  <td className="px-6 py-4 text-[#77736A]">
                    {new Date(partner.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <Link
                      to={`/partners/${partner.id}`}
                      className="inline-flex items-center gap-1 font-semibold text-[#F6B94A] hover:underline"
                    >
                      <span>Review</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
