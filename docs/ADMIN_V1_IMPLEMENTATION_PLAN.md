# DineQuest Admin Panel V1 — Technical Implementation Plan (Updated)

**Author**: Senior Systems Architect & Lead Engineer
**Date**: September 19, 2026
**Status**: APPROVED WITH ARCHITECTURAL CORRECTIONS — READY FOR IMPLEMENTATION
**Product**: DineQuest Admin Web Panel (Product 3 of 3)
**Target Directory**: `admin-panel/`

---

## Executive Summary

The DineQuest ecosystem comprises three focused products:
1. **Explorer App** (`mobile/`): Real-world quest discovery, geofenced visits, social discovery.
2. **Partner App** (`partner-app/`): Venue merchant operations, QR/PIN visit validation, live telemetry.
3. **Admin Panel** (`admin-panel/`): Centralized web platform governance, partner application reviews, establishment activation, and operational lifecycle management.

```
DineQuest/
├── backend/            # Central Node.js / Express API & WebSocket Server
├── mobile/             # Explorer Consumer Mobile App (React Native / Expo)
├── partner-app/        # Merchant Partner Mobile App (React Native / Expo)
├── admin-panel/        # Operations Admin Web Application (React / Vite)
└── docs/               # Architecture, Security & Specifications
```

This plan incorporates all architectural corrections:
- Directory set explicitly to **`admin-panel/`** (not `admin/`).
- **Zero redundant admin authentication system**: Direct reuse of existing `POST /api/users/login` + RBAC (`role: "ADMIN"`).
- **Semantically separated Approval vs. Verification**: Approval governs operational activation (`status = "APPROVED"`, `isActive = true`), leaving `isVerified` decoupled.
- **Zero public admin endpoints**: All `/api/admin/*` endpoints strictly require `authenticate` + `requireRole("ADMIN")`.
- **Operator-provisioned Admin accounts**: Exclusively created via `node backend/scripts/create-admin.js` (no self-registration).
- **Targeted V1 Audit Logging**: Dedicated tracking of administrative actions (actor, target, action, timestamp).
- **Explicit CORS / Port Architecture**: Documented environment configuration for local and staging origins.

---

## A. Admin Architecture

### 1. Architectural Topology
- **Application Type**: Client-Side Single-Page Application (SPA) built with React, Vite, and TypeScript.
- **Location**: Standalone directory `admin-panel/` at the repository root.
- **Network Role**: Communicates via stateless REST JSON API with the existing DineQuest Express backend on port `5000`.
- **Zero Cross-Contamination**: Isolated dependencies, bundler, and tsconfig from the mobile apps (`mobile/` and `partner-app/`).

### 2. Platform Ecosystem Separation
```
+-----------------------------------------------------------------------------------------+
|                                    DineQuest Platform                                   |
+--------------------------+------------------------------+-------------------------------+
|       Explorer App       |         Partner App          |          Admin Panel          |
|      (mobile/ Expo)      |     (partner-app/ Expo)      |       (admin-panel/ Web)      |
+-------------+------------+--------------+---------------+---------------+---------------+
              |                           |                               |
              | Consumer Quests           | Merchant Verification         | Platform Operations
              | /api/quests, etc.         | /api/partners/*               | /api/admin/*
              v                           v                               v
+-----------------------------------------------------------------------------------------+
|                                Express.js API Gateway                                   |
|               Rate Limiting • CORS • Request Logger • Error Handler                     |
+-----------------------------------------------------------------------------------------+
                                          |
                                          v
+-----------------------------------------------------------------------------------------+
|                                MongoDB Atlas Database                                   |
|                  Users (Role: USER/ADMIN) • Partners • Quests                           |
+-----------------------------------------------------------------------------------------+
```

---

## B. Recommended Web Stack

| Layer | Selection | Technical Justification |
| :--- | :--- | :--- |
| **Workspace Directory** | **`admin-panel/`** | Clean naming convention distinguishing the web operational panel from mobile apps. |
| **Bundler & Runtime** | **Vite + React 18** | Sub-second HMR, optimized static compilation to `dist/`, zero SSR baggage, ideal for secure enterprise dashboards. |
| **Language** | **TypeScript 5.x** | Static type safety, shared API contracts, consistent with the rest of the DineQuest codebase. |
| **Styling** | **Tailwind CSS** | Fast, responsive UI construction using DineQuest dark luxury Nocturne palette tokens (`#0D0D0C`, `#151514`, `#1D1C19`, `#F6B94A`). |
| **Iconography** | **Lucide React** | Clean, modern operational symbols (ShieldCheck, AlertCircle, Store, Check, XCircle, PauseCircle, LogOut). |
| **Client Routing** | **React Router DOM v6** | Declarative route structure with guarded layouts (`<AdminRoute>`), nested routes, and clean redirect handling. |
| **HTTP Client** | **Axios** | Configured instance with automatic JWT injection, response interceptors for 401/403 errors, and unified error handling. |

---

## C. Admin Authentication Flow (Reusing Existing RBAC)

**No redundant authentication endpoint or parallel password validation logic will be created.** The Admin Panel directly leverages the established DineQuest User authentication system.

```
Admin Operator                  Admin Web Panel                  Backend API (/api)              MongoDB
      |                                |                                  |                         |
      |-- 1. Enter Credentials ------->|                                  |                         |
      |   (email + password)           |-- 2. POST /api/users/login ----->|                         |
      |                                |      { email, password }         |-- 3. findOne(email) --->|
      |                                |                                  |<-- User doc with role --|
      |                                |                                  |-- 4. bcrypt.compare()   |
      |                                |                                  |-- 5. Sign JWT           |
      |                                |                                  |      { userId, role }   |
      |                                |<-- 6. 200 OK + JWT + user -------|                         |
      |                                |                                  |                         |
      |                                |-- 7. Client Gate: Check          |                         |
      |                                |      user.role === "ADMIN"       |                         |
      |                                |      (If not ADMIN -> Purge      |                         |
      |                                |       & Display 403 Alert)       |                         |
      |                                |                                  |                         |
      |-- 8. Authenticated in State ---|                                  |                         |
      |<-- 9. Render Dashboard --------|                                  |                         |
```

### Detailed Steps:
1. **Submission**: Operator inputs email and password on the Admin Panel login screen (`/login`).
2. **Standard Auth Endpoint**: The web app sends `POST /api/users/login`.
3. **Backend Password & Token Issuance**:
   - `userController.loginUser` validates the bcrypt password hash.
   - Issues a JWT containing `{ userId: user._id, role: user.role }`.
   - Returns `{ token, user: { id, name, email, role, ... } }`.
4. **Client-Side Role Gate**:
   - `AdminAuthContext` inspects `user.role`.
   - If `user.role !== "ADMIN"`: The token is rejected immediately, session is cleared, and an error is displayed: `"Access Denied: Administrator privileges required."`
   - If `user.role === "ADMIN"`: The token and user profile are securely stored in browser session storage, activating the authenticated administrative state.
5. **Session Rehydration**: On page reload, the client validates the active token by calling `GET /api/admin/me`. If invalid or role is not ADMIN, session terminates.

---

## D. Route Protection

### 1. Frontend Route Guard (`<AdminRoute />`)
```tsx
export const AdminRoute = ({ children }: { children: React.ReactNode }) => {
  const { admin, token, loading } = useAdminAuth();

  if (loading) return <LoadingScreen />;
  if (!token || !admin || admin.role !== "ADMIN") {
    return <Navigate to="/login" replace />;
  }

  return <AdminLayout>{children}</AdminLayout>;
};
```

### 2. Backend Route Guard (Zero Public Endpoints)
Every administrative route in `backend/src/routes/adminRoutes.js` is protected by the existing middleware:
```javascript
const express = require("express");
const router = express.Router();
const { authenticate, requireRole } = require("../middleware/authMiddleware");

// ENFORCE STRICT ADMIN PRIVILEGES ACROSS ALL SUBROUTES
router.use(authenticate, requireRole("ADMIN"));

// Protected subroutes:
router.get("/me", getAdminProfile);
router.get("/stats", getPlatformStats);
router.get("/partners", listPartners);
router.get("/partners/:id", getPartnerDetails);
router.patch("/partners/:id/approve", approvePartner);
router.patch("/partners/:id/reject", rejectPartner);
router.patch("/partners/:id/suspend", suspendPartner);
router.patch("/partners/:id/reactivate", reactivatePartner);

module.exports = router;
```
- **Unauthenticated requests**: Return HTTP `401 Unauthorized`.
- **Non-admin users** (e.g. Explorers with `role: "USER"` or Partners with `role: "PARTNER"`): Return HTTP `403 Forbidden` (`"Forbidden: insufficient permissions"`).

---

## E. Dashboard Structure

The Admin Dashboard provides high-level platform status and an immediate action queue:

```
+--------------------------------------------------------------------------------------------------+
|  DINEQUEST ADMIN               [Overview]   [Partner Applications]   [Venues]   [Admin: Operator] |
+--------------------------------------------------------------------------------------------------+
|                                                                                                  |
|  EXECUTIVE OVERVIEW                                                                              |
|  +---------------------+  +---------------------+  +---------------------+  +------------------+ |
|  | PENDING REVIEW      |  | ACTIVE VENUES       |  | SUSPENDED VENUES    |  | REJECTED         | |
|  |         2           |  |         1           |  |         0           |  |        0         | |
|  | Requires Action     |  | Operational         |  | Flagged / Inactive  |  | Not Approved     | |
|  +---------------------+  +---------------------+  +---------------------+  +------------------+ |
|                                                                                                  |
|  URGENT: PENDING PARTNER APPLICATIONS                                               [View All]   |
|  +--------------------------------------------------------------------------------------------+  |
|  | Business Name       | Owner          | Category   | City    | Submitted     | Action       |  |
|  |---------------------+----------------+------------+---------+---------------+--------------|  |
|  | Queen cafe          | Muskan Shaikh  | Cafe       | Delhi   | 2 hours ago   | [Review App] |  |
|  +--------------------------------------------------------------------------------------------+  |
|                                                                                                  |
|  OPERATIONAL SUMMARY                                                                             |
|  - Platform Core: Online 🟢                                                                      |
|  - Active MongoDB Replica Set: Synced 🟢                                                         |
|  - Socket.IO Realtime Engine: Active ⚡                                                          |
+--------------------------------------------------------------------------------------------------+
```

---

## F. Partner Application Management

### 1. Applications Registry (`/partners`)
- **Status Tabs**:
  - `ALL`: Comprehensive directory of all registered venues.
  - `PENDING`: Unreviewed applications (**primary operational queue**).
  - `APPROVED`: Active, operational venues.
  - `SUSPENDED`: Temporarily deactivated establishments.
  - `REJECTED`: Applications turned down by administration.
- **Search & Filter Controls**:
  - Real-time text search: filters by `businessName`, `ownerName`, `email`, `city`.
  - Category dropdown: `Cafe`, `Restaurant`, `Sports`, `Outdoor`, `Activity`, `Other`.
  - Sort order: `Newest First` (default), `Oldest First`, `Name (A-Z)`.

### 2. Partner Detail View (`/partners/:id`)
Deep inspection modal / dedicated view containing:
- **Establishment Dossier**: Business name, Category, Description, Full address, City, Latitude & Longitude coordinates.
- **Merchant Contact**: Owner name, Email, Phone number.
- **Timestamps**: Registration submission date, Last updated date.
- **Current Operational Status**: Prominent status pill (`PENDING`, `APPROVED`, `SUSPENDED`, `REJECTED`).
- **Administrative Action Controls**: Contextually rendered based on current status.

---

## G. Partner Approval vs. Verification & Lifecycle Rules

### 1. Explicit Semantic Decoupling
To maintain proper architectural boundaries:
- **`status` & `isActive`**: Govern platform access and operational permissions.
- **`isVerified`**: Represents establishment identity/document authenticity verification.
- **Approval does NOT automatically equate to `isVerified = true`**:
  - Approving a partner sets `status = "APPROVED"` and `isActive = true`.
  - The `isVerified` flag remains untouched or is managed as an independent identity attribute.
- **Reactivation does NOT blindly set `isVerified = true`**:
  - Reactivating a suspended partner restores `status = "APPROVED"` and `isActive = true`.
  - Existing verification status is preserved exactly as it was.

### 2. Complete State Transition Matrix

```
                      +-----------------------------+
                      |     Partner Submits App     |
                      |   status: PENDING           |
                      |   isActive: false           |
                      |   isVerified: false         |
                      +--------------+--------------+
                                     |
               +---------------------+---------------------+
               | (Admin Reviews)                           |
               v                                           v
       [Action: APPROVE]                           [Action: REJECT]
       status: "APPROVED"                          status: "REJECTED"
       isActive: true                              isActive: false
       (isVerified preserved)                      (isActive revoked)
       Partner CAN log in                          Login blocked (403)
               |
               v
       [Action: SUSPEND]
       status: "SUSPENDED"
       isActive: false
       Login blocked (403)
               |
               v
     [Action: REACTIVATE]
     status: "APPROVED"
     isActive: true
     (isVerified preserved)
     Partner CAN log in
```

| Current Status | Target Action | Resulting `status` | Resulting `isActive` | Partner Login Allowed? |
| :--- | :--- | :--- | :---: | :---: |
| **PENDING** | **APPROVE** | `APPROVED` | `true` | **YES** |
| **PENDING** | **REJECT** | `REJECTED` | `false` | **NO** (403 Rejection notice) |
| **APPROVED** | **SUSPEND** | `SUSPENDED` | `false` | **NO** (403 Suspension notice) |
| **SUSPENDED** | **REACTIVATE**| `APPROVED` | `true` | **YES** |
| **REJECTED** | **APPROVE** | `APPROVED` | `true` | **YES** (Administrative override) |

---

## H. Required Backend APIs

Mounted at `/api/admin` in `backend/server.js`:

| HTTP Method | Route Path | Protection | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/admin/me` | `authenticate`, `requireRole("ADMIN")` | Returns current admin profile. |
| `GET` | `/api/admin/stats` | `authenticate`, `requireRole("ADMIN")` | Returns platform counts (pending, approved, etc.). |
| `GET` | `/api/admin/partners` | `authenticate`, `requireRole("ADMIN")` | Returns filtered/paginated partner list. |
| `GET` | `/api/admin/partners/:id` | `authenticate`, `requireRole("ADMIN")` | Returns full partner establishment details. |
| `PATCH` | `/api/admin/partners/:id/approve` | `authenticate`, `requireRole("ADMIN")` | Sets `status: "APPROVED"`, `isActive: true`. |
| `PATCH` | `/api/admin/partners/:id/reject` | `authenticate`, `requireRole("ADMIN")` | Sets `status: "REJECTED"`, `isActive: false`. |
| `PATCH` | `/api/admin/partners/:id/suspend` | `authenticate`, `requireRole("ADMIN")` | Sets `status: "SUSPENDED"`, `isActive: false`. |
| `PATCH` | `/api/admin/partners/:id/reactivate` | `authenticate`, `requireRole("ADMIN")` | Sets `status: "APPROVED"`, `isActive: true`. |

---

## I. Existing APIs Reused Directly

1. **`POST /api/users/login`**:
   - Used directly by Admin Panel for authentication.
   - Validates email and password, checks bcrypt hash, signs JWT with `userId` and `role`.
2. **`GET /api/health`**:
   - System health check for header status.
3. **`backend/src/middleware/authMiddleware.js`**:
   - Direct reuse of `authenticate` and `requireRole("ADMIN")`.

---

## J. Required Backend Changes

1. **`backend/src/controllers/adminController.js`** *(NEW)*:
   - Contains handlers: `getAdminProfile`, `getPlatformStats`, `listPartners`, `getPartnerDetails`, `approvePartner`, `rejectPartner`, `suspendPartner`, `reactivatePartner`.
   - Excludes sensitive fields (`.select("-password")`).
2. **`backend/src/routes/adminRoutes.js`** *(NEW)*:
   - Applies `router.use(authenticate, requireRole("ADMIN"))`.
   - Routes requests to `adminController`.
3. **`backend/server.js`** *(MODIFY)*:
   - Mounts `app.use("/api/admin", adminRoutes)`.
   - Verifies CORS allowed origins include the admin web URL.

---

## K. Admin UI Components (`admin-panel/`)

- **Layout**:
  - `AdminLayout`: Header, navigation links, breadcrumbs, user info, logout.
  - `AdminHeader`: Brand emblem, environment indicator, current admin name.
- **Operational Elements**:
  - `MetricCard`: Numeric card with title, value, icon, and contextual color badge.
  - `StatusPill`: Nocturne-styled status indicator (Pending = Amber, Approved = Emerald, Suspended = Muted, Rejected = Red).
  - `PartnerTable`: Responsive tabular list with sortable headers, hover states, and action triggers.
  - `PartnerDetailModal`: Side-over drawer or modal displaying full application details.
  - `ConfirmDialog`: Two-step confirmation for destructive actions (Reject, Suspend).
  - `ToastContainer`: Success and error notifications for state mutations.

---

## L. Data Tables, Cards, and Filters

### Table Specification
- Columns:
  1. **Establishment**: `businessName` (bold warm ivory) + `category` tag.
  2. **Owner**: `ownerName`.
  3. **Contact**: `email` and `phone`.
  4. **Location**: `city`.
  5. **Status**: `StatusPill` component.
  6. **Submitted Date**: Relative time formatted (e.g. `"3 hours ago"`).
  7. **Actions**: `[Review Application]` CTA.

### Responsive Behavior
- Desktop: Full 7-column data table.
- Mobile / Tablet: Adaptive card layout preserving all metadata and quick-action buttons.

---

## M. Loading, Error, and Empty States

1. **Loading**:
   - Skeleton row placeholders with pulsating surface `#1D1C19`.
   - Button spinners on actions (`"Approving..."`, `"Updating..."`).
2. **Error**:
   - API error banner with retry trigger.
   - Network failure toasts.
3. **Empty States**:
   - Pending queue empty: Checkmark icon with `"All caught up! Zero partner applications pending review."`
   - Search empty: `"No establishments match your search query."`

---

## N. Security Requirements

1. **Zero Credential Exposure**:
   - Passwords and hashes are strictly stripped from all admin query results via `.select("-password")`.
   - No JWT secrets or database connection strings in client code.
2. **Double-Layered RBAC**:
   - Client-side: `<AdminRoute>` prevents view rendering if role is not ADMIN.
   - Server-side: `requireRole("ADMIN")` strictly blocks unauthorized requests at the API gateway with HTTP 403.
3. **Operator Bootstrap Only**:
   - No self-registration UI for admins.
   - Initial accounts provisioned solely via `node backend/scripts/create-admin.js`.
4. **Session Hygiene**:
   - Stored in browser `sessionStorage` (cleared upon tab closure or explicit logout).
   - Invalidation interceptor clears storage and redirects on any 401/403 API response.

---

## O. Targeted V1 Audit Logging

Rather than building an oversized complex audit subsystem, V1 implements **precise, structured audit logging** for all administrative mutations.

Each administrative action records:
- **`adminId`**: ID of the acting administrator.
- **`adminEmail`**: Email of the acting administrator.
- **`partnerId`**: Target partner establishment ID.
- **`businessName`**: Target partner business name.
- **`action`**: `APPROVE`, `REJECT`, `SUSPEND`, or `REACTIVATE`.
- **`timestamp`**: ISO-8601 string.
- **`ip`**: Client IP address.

### Example Structured Output
```json
{
  "timestamp": "2026-09-19T15:30:00.000Z",
  "level": "INFO",
  "event": "ADMIN_AUDIT",
  "action": "APPROVE",
  "adminId": "6a87ed08aa8965b99a6cc111",
  "adminEmail": "admin@dinequest.com",
  "partnerId": "6aae481c95d9c4e62acf09ad",
  "partnerBusiness": "Queen cafe",
  "ip": "127.0.0.1"
}
```
Logged to server stdout / structured log stream, readily queryable in CloudWatch / Datadog / Papertrail.

---

## P. Initial Admin Account Provisioning

- **Mechanism**: The existing script `backend/scripts/create-admin.js` will be utilized.
- **Command**:
  ```bash
  node backend/scripts/create-admin.js --email admin@dinequest.com --password <SECURE_PASSWORD> --name "DineQuest Admin"
  ```
- **Integrity**: Verifies that the user exists in `users` collection with `role: "ADMIN"`. If the user already exists, promotes their role to `ADMIN`.
- **No Self-Registration**: No `/register` or sign-up screen exists in `admin-panel/`.

---

## Q. CORS & Environment-Based Port Architecture

### Backend CORS Review (`backend/server.js`)
Currently, `backend/server.js` contains:
```javascript
const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(",").map((origin) => origin.trim())
  : [
      "http://localhost:3000",
      "http://localhost:8081",
      "http://127.0.0.1:8081",
      "http://localhost:19006",
    ];
```
- In **development** (`NODE_ENV !== "production"`), requests with matching origins or local tools are permitted.
- In **production**, `ALLOWED_ORIGINS` in `backend/.env` strictly controls access.
- **Admin Panel Configuration**:
  - `admin-panel/vite.config.ts` will configure the local development server to run on **Port 3000**:
    ```typescript
    server: {
      port: 3000,
      strictPort: true
    }
    ```
  - For staging/production deployment, the admin domain (e.g., `https://admin.dinequest.com`) must be appended to `ALLOWED_ORIGINS` in `backend/.env`.

---

## R. V1 vs. V2 Scope

| Feature Area | V1 Scope (Current) | V2 Scope (Future Roadmap) |
| :--- | :--- | :--- |
| **Authentication** | Existing `/api/users/login` + `ADMIN` role gate | MFA / TOTP enforcement |
| **Partner Lifecycle** | Review, Approve, Reject, Suspend, Reactivate | Batch approvals, automated business registry APIs |
| **Partner Attributes** | Activation & status transitions | Document upload review & KYC verification workflows |
| **Analytics** | Core counts (Pending, Approved, Suspended, Total) | Interactive revenue, check-in, and visitor charts |
| **Content Moderation** | Out of scope | Explorer report review, review moderation |
| **Audit Logs** | Structured server-side logging | In-app visual audit log search & export |

---

## S. Exact Files Expected to Change

### 1. Backend Additions & Updates
- **`backend/src/controllers/adminController.js`** *(NEW)*: Admin operations controller.
- **`backend/src/routes/adminRoutes.js`** *(NEW)*: Protected admin router.
- **`backend/server.js`** *(MODIFY)*: Mount `/api/admin` router.

### 2. Admin Web Application *(NEW WORKSPACE: `admin-panel/`)*
- `admin-panel/package.json`
- `admin-panel/vite.config.ts`
- `admin-panel/tsconfig.json`
- `admin-panel/index.html`
- `admin-panel/src/main.tsx`
- `admin-panel/src/App.tsx`
- `admin-panel/src/context/AdminAuthContext.tsx`
- `admin-panel/src/services/adminApi.ts`
- `admin-panel/src/pages/LoginPage.tsx`
- `admin-panel/src/pages/DashboardPage.tsx`
- `admin-panel/src/pages/PartnersPage.tsx`
- `admin-panel/src/pages/PartnerDetailPage.tsx`
- `admin-panel/src/components/AdminLayout.tsx`
- `admin-panel/src/components/AdminHeader.tsx`
- `admin-panel/src/components/MetricCard.tsx`
- `admin-panel/src/components/StatusPill.tsx`
- `admin-panel/src/components/PartnerTable.tsx`
- `admin-panel/src/components/ConfirmModal.tsx`

### 3. Preserved Workspaces & Tooling
- `mobile/`: **Zero changes**.
- `partner-app/`: **Zero changes**.
- Native Google Maps/Android configs: **Zero changes**.
- `backend/scripts/approve-partner.js`: **Preserved** as fallback operator tool.
- `backend/scripts/create-admin.js`: **Preserved** as operator account provisioning tool.

---

## T. Implementation Order & Verification Strategy

```
Phase 1: Backend Admin API Implementation
  ├── 1. Implement backend/src/controllers/adminController.js
  ├── 2. Implement backend/src/routes/adminRoutes.js
  ├── 3. Mount router in backend/server.js
  └── 4. Test endpoints via automated API tests (auth gate, list, approve, reject, suspend)

Phase 2: Admin Panel Scaffolding
  ├── 5. Initialize admin-panel/ workspace (Vite + React + TS + Tailwind)
  ├── 6. Configure Nocturne theme tokens & Vite port 3000
  └── 7. Implement Axios API client & AdminAuthContext

Phase 3: Admin Web Views & Actions
  ├── 8. Build Login page & <AdminRoute> guard
  ├── 9. Build Executive Dashboard with status metric cards
  ├── 10. Build Partner Applications table & filters
  └── 11. Build Partner Detail inspection view with Approve/Reject/Suspend actions

Phase 4: End-to-End Verification Walkthrough
  ├── 12. Create test partner application via Partner Mobile App (Status: PENDING)
  ├── 13. Open Admin Web Panel on Port 3000 -> Verify pending card increments
  ├── 14. Review details in Admin Panel -> Click "Approve Partner"
  ├── 15. Verify database state (Status: APPROVED, isActive: true)
  ├── 16. Log in via Partner Mobile App on physical Vivo 1933 device -> Confirm successful entry
  └── 17. Document complete results in docs/ADMIN_V1_WALKTHROUGH.md
```

---

## Status
- **Plan Updated**: Incorporates all 10 architectural decisions.
- **Source Code Modified**: **0 files**.
- **Packages Installed**: **0**.
- **Git Commits**: **0**.

Awaiting final approval before initiating Phase 1.
