import React, { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAdminAuth } from "../context/AdminAuthContext";
import { ShieldAlert, Lock, Mail, ArrowRight } from "lucide-react";

export const LoginPage: React.FC = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const { login } = useAdminAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const isExpired = new URLSearchParams(location.search).get("expired") === "true";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await login(email, password);
      navigate("/");
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      if (axiosErr.response?.data?.message) {
        setError(axiosErr.response.data.message);
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Unable to authenticate. Please verify network connectivity.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#0D0D0C] p-6 text-[#F5F1E8]">
      <div className="w-full max-w-md">
        {/* Brand Header */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#F6B94A] font-black text-[#0D0D0C] shadow-lg shadow-[#F6B94A]/10">
            DQ
          </div>
          <h1 className="text-2xl font-black tracking-tight text-[#F5F1E8]">Platform Administration</h1>
          <p className="mt-1 text-xs text-[#B8B3A8]">DineQuest Operational Governance & Merchant Review</p>
        </div>

        {/* Expired Session Alert */}
        {isExpired && !error && (
          <div className="mb-6 flex items-center gap-3 rounded-lg border border-[#F6B94A]/30 bg-[#1D1C19] p-3 text-xs text-[#F6B94A]">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span>Your administrative session has expired. Please sign in again.</span>
          </div>
        )}

        {/* Error Alert */}
        {error && (
          <div className="mb-6 flex items-center gap-3 rounded-lg border border-[#EF4444]/30 bg-[#2D1515] p-3 text-xs text-[#EF4444]">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Login Form */}
        <div className="rounded-2xl border border-[#2A2925] bg-[#151514] p-8 shadow-2xl">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-widest text-[#77736A]">
                Administrator Email
              </label>
              <div className="relative mt-2">
                <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-[#77736A]" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@dinequest.com"
                  className="w-full rounded-lg border border-[#2A2925] bg-[#1D1C19] py-2.5 pl-10 pr-4 text-xs text-[#F5F1E8] placeholder-[#77736A] transition-colors focus:border-[#F6B94A] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-widest text-[#77736A]">
                Password
              </label>
              <div className="relative mt-2">
                <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-[#77736A]" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full rounded-lg border border-[#2A2925] bg-[#1D1C19] py-2.5 pl-10 pr-4 text-xs text-[#F5F1E8] placeholder-[#77736A] transition-colors focus:border-[#F6B94A] focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#F6B94A] py-3 text-xs font-bold uppercase tracking-wider text-[#0D0D0C] transition-all hover:bg-[#FFE0A3] disabled:opacity-50"
            >
              <span>{loading ? "Authenticating..." : "Sign In to Operations"}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-6 border-t border-[#2A2925] pt-4 text-center text-[10px] text-[#77736A]">
            Authorized internal personnel only. All access attempts are logged.
          </div>
        </div>
      </div>
    </div>
  );
};
