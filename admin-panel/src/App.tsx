import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AdminAuthProvider } from "./context/AdminAuthContext";
import { AdminRoute } from "./components/AdminRoute";
import { LoginPage } from "./pages/LoginPage";
import { DashboardPage } from "./pages/DashboardPage";
import { PartnersPage } from "./pages/PartnersPage";
import { PartnerDetailPage } from "./pages/PartnerDetailPage";
import { SponsoredEventsPage } from "./pages/SponsoredEventsPage";
import { OutdoorQuestsPage } from "./pages/OutdoorQuestsPage";

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AdminAuthProvider>
        <Routes>
          {/* Public Authentication Route */}
          <Route path="/login" element={<LoginPage />} />

          {/* Protected Administrative Console Routes */}
          <Route
            path="/"
            element={
              <AdminRoute>
                <DashboardPage />
              </AdminRoute>
            }
          />
          <Route
            path="/partners"
            element={
              <AdminRoute>
                <PartnersPage />
              </AdminRoute>
            }
          />
          <Route
            path="/partners/:id"
            element={
              <AdminRoute>
                <PartnerDetailPage />
              </AdminRoute>
            }
          />
          <Route
            path="/sponsored-events"
            element={
              <AdminRoute>
                <SponsoredEventsPage />
              </AdminRoute>
            }
          />
          <Route
            path="/outdoor-quests"
            element={
              <AdminRoute>
                <OutdoorQuestsPage />
              </AdminRoute>
            }
          />

          {/* Catch-all Redirect */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AdminAuthProvider>
    </BrowserRouter>
  );
};

export default App;
