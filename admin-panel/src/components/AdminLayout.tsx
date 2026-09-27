import React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAdminAuth } from "../context/AdminAuthContext";
import {
  LayoutDashboard,
  Store,
  ShieldCheck,
  LogOut,
  SlidersHorizontal,
  Sparkles,
  Compass,
} from "lucide-react";

export const AdminLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { admin, logout } = useAdminAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const navItems = [
    { label: "Dashboard", path: "/", icon: LayoutDashboard },
    { label: "Partner Applications", path: "/partners", icon: Store },
    { label: "Active Venues", path: "/partners?status=APPROVED", icon: ShieldCheck },
    { label: "Sponsored Events", path: "/sponsored-events", icon: Sparkles },
    { label: "Outdoor Quests", path: "/outdoor-quests", icon: Compass },
  ];

  return (
    <div className="flex min-h-screen bg-[#0D0D0C] text-[#F5F1E8]">
      {/* Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 flex w-64 flex-col border-r border-[#2A2925] bg-[#151514]">
        {/* Brand Header */}
        <div className="flex h-16 items-center justify-between border-b border-[#2A2925] px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F6B94A] font-bold text-[#0D0D0C]">
              DQ
            </div>
            <div>
              <span className="text-sm font-black tracking-wider text-[#F5F1E8]">DINEQUEST</span>
              <span className="block text-[10px] font-semibold tracking-widest text-[#F6B94A]">OPERATIONS</span>
            </div>
          </div>
          <span className="rounded bg-[#1D1C19] px-2 py-0.5 text-[9px] font-bold tracking-widest text-[#22C55E] border border-[#22C55E]/30">
            ONLINE
          </span>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1.5 p-4">
          <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-widest text-[#77736A]">
            Governance
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.path === "/"
                ? location.pathname === "/"
                : location.pathname + location.search === item.path ||
                  (item.path === "/partners" && location.pathname === "/partners" && !location.search);

            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-xs font-medium transition-colors ${
                  isActive
                    ? "bg-[#1D1C19] text-[#F6B94A] border border-[#F6B94A]/30 shadow-sm"
                    : "text-[#B8B3A8] hover:bg-[#1D1C19]/60 hover:text-[#F5F1E8]"
                }`}
              >
                <Icon className={`h-4 w-4 ${isActive ? "text-[#F6B94A]" : "text-[#77736A]"}`} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* User Card & Logout */}
        <div className="border-t border-[#2A2925] bg-[#111110] p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 overflow-hidden">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1D1C19] font-semibold text-[#F6B94A] border border-[#2A2925]">
                {admin?.name?.charAt(0) || "A"}
              </div>
              <div className="truncate">
                <p className="truncate text-xs font-semibold text-[#F5F1E8]">{admin?.name}</p>
                <p className="truncate text-[10px] text-[#77736A]">{admin?.email}</p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              title="Sign Out"
              className="rounded-lg p-2 text-[#77736A] transition-colors hover:bg-[#2D1515] hover:text-[#EF4444]"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col pl-64">
        {/* Top Header */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-[#2A2925] bg-[#0D0D0C]/80 px-8 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <SlidersHorizontal className="h-4 w-4 text-[#77736A]" />
            <span className="text-xs font-medium text-[#77736A]">DineQuest Operations Console</span>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 rounded-full border border-[#2A2925] bg-[#151514] px-3 py-1">
              <span className="h-1.5 w-1.5 rounded-full bg-[#22C55E]" />
              <span className="text-[11px] font-medium text-[#B8B3A8]">API Gateway: Connected (Port 5000)</span>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-8">{children}</main>
      </div>
    </div>
  );
};
