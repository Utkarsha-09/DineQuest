import React from "react";
import { Navigate } from "react-router-dom";
import { useAdminAuth } from "../context/AdminAuthContext";
import { AdminLayout } from "./AdminLayout";

export const AdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { admin, token, loading } = useAdminAuth();

  if (loading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#0D0D0C] text-[#F5F1E8]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#F6B94A] border-t-transparent" />
          <span className="text-xs uppercase tracking-widest text-[#B8B3A8]">Verifying Admin Authorization...</span>
        </div>
      </div>
    );
  }

  if (!token || !admin || admin.role !== "ADMIN") {
    return <Navigate to="/login" replace />;
  }

  return <AdminLayout>{children}</AdminLayout>;
};
