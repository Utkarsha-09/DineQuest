# DineQuest Partner App V1 Implementation Plan

## Executive Summary
This document establishes the production-readiness roadmap and architectural specification for bringing the **DineQuest Partner App** to a complete, production-ready V1 state. The Partner App enables dining venue operators and staff to monitor real-time quest participants at their venue, verify customer visits securely via 90-second dynamic QR codes or 6-digit manual PINs, view their venue's quest catalogue, and manage their venue profile.

All proposed enhancements cleanly integrate with the existing backend quest verification lifecycle (`POST /api/quest-completions/partner/verify`, Socket.IO room `partner:${partnerId}`, and ACID-backed quest completions) without requiring breaking changes to the backend or the Explorer mobile application.

---

## A. Current Architecture
- **Framework & SDK**: Expo SDK 57 (`expo: ^57.0.0`, `react: 19.2.3`, `react-native: 0.86.3`, `expo-router: ~57.0.21`).
- **Dependencies Present**:
  - `expo-camera: ~57.0.5` (modern `CameraView` API)
  - `expo-secure-store: ~57.0.4` (encrypted key-value storage)
  - `socket.io-client: ^4.8.3` (WebSocket transport)
  - `axios: ^1.19.0` (HTTP client)
- **Current Directory Structure**:
  - `app/_layout.tsx`: Basic Stack containing `(tabs)` and `modal`. Lacks authentication gating and global state provider.
  - `app/(tabs)/_layout.tsx`: Tab navigator defining 3 tabs: `index` (Home), `scanner` (Scanner), and `explore` (Explore).
  - `app/(tabs)/index.tsx`: Monolithic 1,173-line screen combining an inline login form and the dashboard into a single file with conditional rendering based on local `partner` state.
  - `app/(tabs)/scanner.tsx`: 593-line verification screen with camera barcode scanning and 6-digit PIN entry mode.
  - `app/(tabs)/explore.tsx`: 113-line unedited Expo boilerplate template.
  - `app/modal.tsx`: 30-line starter modal placeholder.
- **Architectural Bottlenecks**:
  1. **No Centralized Auth Context**: Session state (`token`, `partner`) is held in component-level `useState` in `index.tsx`. Navigating between tabs or reloading causes fragmented session states.
  2. **No Protected Navigation Boundaries**: Unauthenticated users can access the tab bar and scanner screen directly.
  3. **No Logout Capability**: Once authenticated, there is no UI pathway to log out or clear stored credentials.
  4. **Design Discrepancy**: `index.tsx` uses legacy purple `#7C3AED` theming, whereas `scanner.tsx` and the rest of the DineQuest ecosystem use the official `#0B0B0A` (dark) and `#CFFF3F` (lime) design system.
  5. **Broken Android Tab Icons**: `components/ui/icon-symbol.tsx` lacks mappings for `qrcode.viewfinder`, resulting in missing icons on Android.

---

## B. Current Screens & Routes

| Route | Current Status | Current Purpose / Issues | Target V1 Purpose |
| :--- | :--- | :--- | :--- |
| `app/_layout.tsx` | Partial / Template | Root Stack only; no auth provider or gate | Wrap in `PartnerAuthProvider`; gate `(auth)` vs `(tabs)` |
| `app/(auth)/login.tsx` | Missing | Login logic is embedded inside `(tabs)/index.tsx` | Dedicated, polished partner login screen |
| `app/(tabs)/index.tsx` | Monolithic (1,173 lines) | Dual Login + Dashboard screen; purple theme; no logout | Pure real-time Dashboard; active explorers queue |
| `app/(tabs)/scanner.tsx` | Functional (593 lines) | Verification screen with QR/PIN; works with backend | Verification hub with refined UI & success modal |
| `app/(tabs)/explore.tsx` | Template Boilerplate | Default Expo starter code | Replaced with `experiences.tsx` (Venue & Quests) |
| `app/(tabs)/profile.tsx` | Missing | No profile or logout screen exists | Partner profile, venue info, and secure logout |
| `app/modal.tsx` | Template Boilerplate | Default Expo modal code | Retired or repurposed for verification details |

---

## C. Current Backend / API Dependencies

The Partner App interacts with the following audited endpoints in `backend`:

1. **`POST /api/partners/login`**
   - **Auth**: Public (Rate-limited via `authLimiter`).
   - **Payload**: `{ email: string, password: string }`.
   - **Response**: `{ message: string, token: string, partner: { id, businessName, ownerName, email, category, city, isActive, isVerified } }`.
2. **`GET /api/partners/profile`**
   - **Auth**: Protected (`protectPartner` JWT Bearer).
   - **Response**: `{ partner: PartnerDoc }`.
3. **`GET /api/partners/active-participants`**
   - **Auth**: Protected (`protectPartner` JWT Bearer).
   - **Function**: Queries all `QuestSession` documents associated with any `Experience` owned by the authenticated partner with `status: "ACTIVE"` and `expiresAt > now`.
   - **Privacy Protection**: Explorer emails are stripped; only public explorer data (`id`, `name`, `city`, `xp`, `level`, `adventureScore`) is returned.
   - **Response**: `{ count: number, participants: Participant[] }`.
4. **`POST /api/quest-completions/partner/verify`**
   - **Auth**: Protected (`protectPartner` JWT Bearer).
   - **Payload**: `{ sessionId: string, verificationCode: string }` (where `verificationCode` is either the 64-char dynamic token or 6-digit PIN).
   - **Execution**: MongoDB ACID transaction verifying ownership (`experience.partner == partnerId`), code validity, expiration (<90s), and replay prevention (`isUsed: false`).
   - **Response**: `{ message, session, quest, participant, reward, achievements, completion }`.
5. **`GET /api/quests?experience=:experienceId`**
   - **Auth**: Public read.
   - **Function**: Fetches active quests configured under the partner's venue/experience.
6. **`GET /api/experiences/:experienceId`**
   - **Auth**: Public read.
   - **Function**: Fetches venue details.
7. **Socket.IO Gateway (`BASE_URL`)**
   - **Connection**: WebSocket transport with event `partner:join` transmitting JWT token.
   - **Events Emitted by Backend**:
     - `partner:joined`: Acknowledges successful room enrollment.
     - `quest:started`: Emitted to room `partner:${partnerId}` when an explorer starts a quest at this partner's venue.
     - `quest:completed`: Emitted to room `partner:${partnerId}` when a quest visit is verified.

---

## D. V1 Target Architecture

```mermaid
flowchart TD
    subgraph Root["App Root (app/_layout.tsx)"]
        AuthProvider["PartnerAuthProvider (Context)"]
        Storage["expo-secure-store (partnerToken)"]
        AuthProvider -->|Load Token| Storage
    end

    subgraph Routing["Route Gate"]
        AuthProvider -->|Unauthenticated| AuthStack["(auth)/login"]
        AuthProvider -->|Authenticated| TabNav["(tabs) Navigation"]
    end

    subgraph Tabs["Protected Partner Tabs"]
        Tab1["Dashboard (index.tsx)\n- Active Explorers List\n- Live Socket.IO Updates\n- Quick Verification CTA"]
        Tab2["Scanner (scanner.tsx)\n- Dynamic QR (CameraView)\n- 6-Digit PIN Fallback\n- Atomic Verification API"]
        Tab3["Venue & Quests (experiences.tsx)\n- Venue Information\n- Active Quests List\n- XP Reward Details"]
        Tab4["Profile (profile.tsx)\n- Partner Details\n- Connection Status\n- Secure Log Out"]
    end

    TabNav --> Tab1
    TabNav --> Tab2
    TabNav --> Tab3
    TabNav --> Tab4

    subgraph Backend["Backend Integration"]
        Tab1 <-->|GET /api/partners/active-participants\nSocket.io partner room| BE[DineQuest Backend :5000]
        Tab2 -->|POST /api/quest-completions/partner/verify| BE
        Tab3 -->|GET /api/quests?experience=:id| BE
        Tab4 -->|GET /api/partners/profile| BE
    end
```

### Key Architectural Tenets:
1. **Uncompromised Route Gating**: Authentication state determines navigation root. No tab navigation is mounted without a validated partner token.
2. **Encapsulated Auth Context**: `usePartnerAuth()` hook provides token, partner details, login, logout, and token auto-refresh across the application.
3. **Resilient Real-time Sync**: Socket.IO events (`quest:started`, `quest:completed`) update active participants instantly in memory, backed by auto-reconciliation via REST on socket reconnect or tab focus.
4. **Strict Offline & Fallback Handling**: If camera scanning fails or device permissions are denied, manual 6-digit PIN verification remains accessible with zero friction.
5. **Unified DineQuest Aesthetics**: 100% compliant with DineQuest Dark/Lime branding (`#0B0B0A` background, `#171715` cards, `#CFFF3F` primary accent, `#262622` borders, `#F5F1E8` typography).

---

## E. Screen-by-Screen Changes

### 1. `app/_layout.tsx` (Root Layout)
- **Role**: Application entry point.
- **Modifications**:
  - Mount `PartnerAuthProvider`.
  - Implement navigation gate: Render `<Stack>` with `(auth)` group and `(tabs)` group.
  - Automatically redirect to `/(auth)/login` if unauthenticated and to `/(tabs)` if authenticated.
  - Configure `StatusBar` with `style="light"`.

### 2. `app/(auth)/login.tsx` (Dedicated Login Screen)
- **Role**: Partner sign-in.
- **Features**:
  - DineQuest Partner branding header ("DINEQUEST PARTNER PORTAL").
  - Form inputs: Email address (autocapitalize none, email keyboard) and Password (secure text entry toggle).
  - Validation: Client-side field checks with clear error feedback.
  - Submit button with active loading spinner (`ActivityIndicator`).
  - Error alert with specific backend error messages (e.g., "Invalid email or password", "Partner account is inactive").
  - Auto-navigation to `/(tabs)` upon successful token resolution.

### 3. `app/(tabs)/_layout.tsx` (Tab Navigation)
- **Role**: Bottom tab bar navigation for authenticated partners.
- **Tab Definition**:
  1. **Dashboard** (`index`): Title "Dashboard", icon `house.fill` (MaterialIcon: `dashboard`).
  2. **Scanner** (`scanner`): Title "Verify", icon `qrcode.viewfinder` (MaterialIcon: `qr-code-scanner`).
  3. **Venue & Quests** (`experiences`): Title "Venue", icon `storefront.fill` (MaterialIcon: `storefront`).
  4. **Profile** (`profile`): Title "Profile", icon `person.crop.circle.fill` (MaterialIcon: `person`).
- **Styling**: Background `#0B0B0A`, active tint `#CFFF3F`, inactive tint `#77756F`, top border `#262622`.

### 4. `app/(tabs)/index.tsx` (Partner Dashboard)
- **Role**: Operational command center for venue staff.
- **Features**:
  - **Header**: Venue business name ("DineQuest Cafe"), category badge, and live WebSocket connection indicator (`LIVE` with green pulsing dot vs `OFFLINE`).
  - **Live Participant Metric Card**: Large count display of currently active explorers at the venue.
  - **Active Explorers Queue**:
    - List of explorers currently running an active quest for this venue.
    - Displays: Explorer avatar initial, name, hometown/city, quest title, XP reward, started timestamp.
    - Prominent CTA button on each card: **"VERIFY EXPLORER"** -> passes `sessionId` directly into the Scanner tab.
  - **Empty State**: Informative card explaining that explorers will appear automatically when they start a quest at this venue.
  - **Pull-to-Refresh**: Native `RefreshControl` calling `GET /api/partners/active-participants`.

### 5. `app/(tabs)/scanner.tsx` (Verification Hub)
- **Role**: Secure verification of explorer visits.
- **Features**:
  - **Dual Mode Switcher**: "Scan Dynamic QR" (default) / "Enter 6-Digit PIN".
  - **Camera View**: Modern `CameraView` with square scanning reticle, corner accents in `#CFFF3F`.
  - **QR Code Parser**: Handles JSON payloads (`{ sessionId, token }`) or plain token strings. If `sessionId` is passed via route params, uses that context directly.
  - **Manual PIN Entry**: 6-digit numeric input with monospace letter spacing and auto-submission upon 6th digit.
  - **Camera Permission Guard**: Friendly fallback explanation with direct button to switch to 6-digit PIN mode without blocking staff.
  - **Atomic Submission**: Calls `POST /api/quest-completions/partner/verify` with 15-second abort controller.
  - **Success Presentation**: Pop-up celebration modal detailing participant name, quest title, and XP awarded (`+100 XP`), with quick action to return to Dashboard.
  - **Error Presentation**: Granular error messages for expired tokens, expired 24h sessions, already-verified quests, or unauthorized venues.

### 6. `app/(tabs)/experiences.tsx` (Venue & Quests Management)
- **Role**: Replaces template `explore.tsx` to provide venue operators with visibility into their published DineQuest offerings.
- **Features**:
  - **Venue Overview Card**: Venue name, address, category, verification type (Dynamic QR + PIN).
  - **Active Quests Section**: Fetches and renders all quests attached to the partner's venue (`GET /api/quests?experience=:id`).
  - **Quest Detail Cards**: Title, difficulty badge (Easy/Medium/Hard), XP reward amount, quest type (Daily/Weekly/Special), description snippet.
  - **Live Explorer Count per Quest**: Cross-references active participants to show how many explorers are currently on each quest.

### 7. `app/(tabs)/profile.tsx` (Partner Settings & Logout)
- **Role**: Account management and staff session termination.
- **Features**:
  - **Partner Profile Card**: Business name, owner name, registered email, phone, operational city.
  - **Operational Information**: Account verification status badge, partner ID.
  - **App & Network Status**: Backend endpoint URL (`BASE_URL`), app version, active environment.
  - **Logout Action**: Prominent "LOG OUT" button with confirmation alert. Clears `expo-secure-store` and disconnects Socket.IO cleanly.

---

## F. Scanner & Verification Flow

```mermaid
sequenceDiagram
    autonumber
    actor Explorer as Explorer (Mobile App)
    actor Staff as Venue Staff (Partner App)
    participant Scanner as Scanner Screen
    participant Backend as DineQuest API (:5000)
    participant DB as MongoDB (ACID Transaction)
    participant Socket as Socket.IO Hub

    Explorer->>Backend: Tap "VERIFY VISIT" (POST /api/quest-sessions/:id/verification-token)
    Backend-->>Explorer: Dynamic Token (64-char) & 6-digit PIN (90s TTL)
    Explorer->>Staff: Shows dynamic QR or reads 6-digit PIN

    alt QR Code Scan Flow
        Staff->>Scanner: Points camera at Explorer QR code
        Scanner->>Scanner: CameraView detects QR ({ sessionId, token })
    else Manual PIN Flow
        Staff->>Scanner: Selects PIN mode, enters 6-digit PIN
    end

    Scanner->>Backend: POST /api/quest-completions/partner/verify\n{ sessionId, verificationCode } [Bearer partnerToken]

    Backend->>DB: completeQuestAtomic() [MongoDB Session Transaction]
    Note over DB: 1. Validate Partner owns Venue<br/>2. Validate Session status == ACTIVE<br/>3. Validate Dynamic Code & 90s TTL<br/>4. Burn code (isUsed: true)<br/>5. Set session status = COMPLETED<br/>6. Create QuestCompletion record<br/>7. Award XP & Badges to Explorer
    DB-->>Backend: Transaction Committed Successfully

    Backend->>Socket: Emit "quest:completed" to partner:${partnerId}
    Backend->>Socket: Emit "quest:verified" to user:${userId}
    Backend-->>Scanner: 200 OK with reward & participant details

    Scanner->>Staff: Render Verification Success Modal (+100 XP awarded)
    Socket-->>Explorer: Trigger Victory Celebration Screen in Mobile App
```

---

## G. Socket.IO Flow & Real-Time Synchronization

1. **Connection Lifecycle**:
   - Connection URL: `BASE_URL` using `transports: ["websocket"]`.
   - On `connect`: Emits `partner:join` passing the active JWT token.
   - On `disconnect`: Sets local `socketConnected` state to `false`.
   - On `reconnect`: Re-emits `partner:join` and automatically triggers a background fetch of `GET /api/partners/active-participants` to reconcile any missed events.
2. **Event Handling Matrix**:

| Event Name | Direction | Payload | Client Action |
| :--- | :--- | :--- | :--- |
| `partner:join` | Client -> Server | `token: string` | Registers socket in room `partner:${partnerId}` |
| `partner:joined` | Server -> Client | `{ partnerId, room }` | Updates UI connection status to `LIVE` |
| `partner:error` | Server -> Client | `{ message }` | Logs warning; displays subtle notification |
| `quest:started` | Server -> Client | `{ session: ParticipantSession }` | Prepends new participant to active explorers list with animation |
| `quest:completed` | Server -> Client | `{ sessionId, participant, reward }` | Removes verified participant from active explorers list |
| `disconnect` | Server -> Client | Reason string | Updates UI connection status to `OFFLINE` |

3. **Memory Leak Prevention**:
   - Centralized `PartnerSocketService` ensures a single active socket instance.
   - Listeners are attached via React lifecycle hooks (`useEffect`) and cleanly removed on unmount or logout.

---

## H. Auth & Session Flow

1. **Storage Mechanism**:
   - Uses `expo-secure-store` with key `partnerToken`.
2. **Boot-Up Sequence**:
   - `PartnerAuthProvider` mounts.
   - Reads `partnerToken` from `SecureStore`.
   - If token is missing: sets `isLoading = false`, `isAuthenticated = false`.
   - If token exists: executes `GET /api/partners/profile` with `Authorization: Bearer <token>`.
     - **Success (200)**: Populates `partner` profile, sets `isAuthenticated = true`.
     - **Failure (401 / 403)**: Purges `partnerToken` from `SecureStore`, sets `isAuthenticated = false`.
     - **Network Failure (Offline)**: Retains token, populates cached partner state if available, sets `isAuthenticated = true` to allow offline camera verification.
3. **Session Termination (Logout)**:
   - Purges `partnerToken` from `SecureStore`.
   - Clears `partner` state to `null`.
   - Emits socket disconnect.
   - Redirects to `/(auth)/login`.

---

## I. Resource Ownership & Security Model

The Partner App respects the strict backend role-based access control (RBAC):
1. **Venue Isolation**:
   - A partner can only view active participants for venues where `Experience.partner.equals(req.partner._id)`.
   - Any attempt to verify a session belonging to another venue fails at the database transaction layer with `403 Forbidden: You are not authorized to verify quests for this venue`.
2. **Privacy Protection**:
   - The backend explicitly sanitizes user data: Explorer email addresses and private social profiles are excluded. The Partner App only receives display name, city, XP, level, and adventure score.
3. **Replay & Tamper Protection**:
   - Verification tokens and PINs are single-use (`isUsed: true`) and expire after 90 seconds.
   - Only SHA-256 hashes are stored in the database; plaintext tokens are never persisted.
   - Concurrent verification attempts are rejected by MongoDB atomic locking (`findOneAndUpdate` on `dynamicVerification.isUsed: false`).

---

## J. Required Backend Integration Audit

| Functionality | Backend Route / Mechanism | Status | Changes Required |
| :--- | :--- | :--- | :--- |
| Partner Sign-in | `POST /api/partners/login` | Verified & Live | None |
| Partner Profile | `GET /api/partners/profile` | Verified & Live | None |
| Active Explorers | `GET /api/partners/active-participants` | Verified & Live | None |
| Visit Verification | `POST /api/quest-completions/partner/verify` | Verified & Live | None |
| Quests by Venue | `GET /api/quests?experience=:id` | Verified & Live | None |
| Venue Details | `GET /api/experiences/:id` | Verified & Live | None |
| Real-time Updates | Socket.IO room `partner:${partnerId}` | Verified & Live | None |

> [!NOTE]
> All required backend endpoints and WebSocket events are already implemented, tested, and active in the backend codebase. No backend modifications are required for Partner App V1.

---

## K. Existing Components to Reuse

1. **`components/haptic-tab.tsx`**: Provides haptic feedback on tab button presses.
2. **`components/ui/icon-symbol.tsx`**: Provides platform-adaptive icons (needs mapping updates for Android).
3. **`config/api.ts`**: Provides sanitized `BASE_URL`.

---

## L. New Components & Screens Required

1. **`context/PartnerAuthContext.tsx`**: React context provider managing authentication state, token storage, and session lifecycle.
2. **`services/partnerApi.ts`**: Centralized API service with request interceptors, authorization header injection, and timeout management.
3. **`services/partnerSocket.ts`**: Socket.IO lifecycle manager.
4. **`app/(auth)/login.tsx`**: Dedicated sign-in screen.
5. **`app/(tabs)/experiences.tsx`**: Venue and quests catalogue screen.
6. **`app/(tabs)/profile.tsx`**: Partner profile and settings screen.
7. **`components/VerificationSuccessModal.tsx`**: Celebration dialog with XP animation and session details.
8. **`components/ActiveParticipantCard.tsx`**: Modular card rendering active explorer details with a direct verification trigger.

---

## M. Package & Native Configuration Changes

### `partner-app/app.json` Configuration:
1. **Android Package Identifier**:
   - Add `"package": "com.dinequest.partner"` inside the `"android"` block.
2. **Camera Permissions**:
   - Add the `expo-camera` plugin configuration:
     ```json
     [
       "expo-camera",
       {
         "cameraPermission": "Allow DineQuest Partner to access your camera to scan explorer quest verification QR codes."
       }
     ]
     ```
3. **Application Branding**:
   - Set `"name": "DineQuest Partner"`.
   - Verify `"scheme": "partnerapp"`.

### `partner-app/components/ui/icon-symbol.tsx` Mapping:
Add missing MaterialIcon mappings for cross-platform rendering on Android:
- `qrcode.viewfinder` -> `qr-code-scanner`
- `storefront.fill` -> `storefront`
- `person.crop.circle.fill` -> `person`
- `dashboard.fill` -> `dashboard`

---

## N. Error, Loading, and Empty States

| Screen | Loading State | Empty State | Error State |
| :--- | :--- | :--- | :--- |
| **Login** | Button disabled with `ActivityIndicator` | N/A | Form inline error + Alert with backend message |
| **Dashboard** | Skeleton / Spinner in participant queue | "No Active Explorers" card with descriptive guidance | Connection banner: "Offline - Reconnecting to live updates..." |
| **Scanner** | "Verifying token atomically..." overlay | N/A | Alert: "Invalid or expired verification code", with "Scan Again" button |
| **Venue/Quests**| Centered `ActivityIndicator` | "No Active Quests Configured" card | Alert: "Unable to load venue quests. Pull to retry." |
| **Profile** | Profile card skeleton | N/A | Retry button if profile fetch fails |

---

## O. V1 vs. V2 Scope Boundary

### V1 Scope (Core Operational Focus):
- [x] Dedicated Partner authentication flow (login, token persistence, auto-login, logout).
- [x] Live Participant Dashboard with real-time Socket.IO sync (`quest:started`, `quest:completed`).
- [x] Camera-based dynamic QR scanning with reticle overlay.
- [x] 6-digit manual PIN verification fallback.
- [x] Atomic backend verification via ACID transaction.
- [x] Success celebration modal showing participant name, quest title, and XP awarded.
- [x] Venue information and active quests read-only catalogue.
- [x] Partner profile details and secure logout.
- [x] Android native package ID and camera permission declarations in `app.json`.
- [x] Unified DineQuest Dark/Lime branding.

### V2 Scope (Future Expansion — Out of Scope for V1):
- [ ] Self-service in-app quest creation and editing for partners.
- [ ] Multi-staff PIN accounts (e.g. manager vs. server permissions).
- [ ] Historical redemption analytics, revenue graphs, and daily XP reporting.
- [ ] BLE (Bluetooth Low Energy) beacon verification.
- [ ] Push notifications for new customer arrivals via Expo Notifications.

---

## P. Exact Files Expected to Change

```
partner-app/
├── app.json                                      # [MODIFY] Add android.package, camera plugin, app name
├── components/
│   └── ui/
│       └── icon-symbol.tsx                       # [MODIFY] Add missing Android icon mappings
├── context/
│   └── PartnerAuthContext.tsx                    # [NEW] Central auth & session context
├── services/
│   ├── partnerApi.ts                             # [NEW] Structured API client
│   └── partnerSocket.ts                          # [NEW] Encapsulated Socket.IO service
├── components/
│   ├── ActiveParticipantCard.tsx                 # [NEW] Active explorer list item component
│   └── VerificationSuccessModal.tsx              # [NEW] Verification confirmation modal
├── app/
│   ├── _layout.tsx                               # [MODIFY] Wrap in PartnerAuthProvider, gate routes
│   ├── (auth)/
│   │   └── login.tsx                             # [NEW] Dedicated Partner login screen
│   ├── (tabs)/
│   │   ├── _layout.tsx                           # [MODIFY] 4 tabs: Dashboard, Verify, Venue, Profile
│   │   ├── index.tsx                             # [MODIFY] Pure real-time Dashboard
│   │   ├── scanner.tsx                           # [MODIFY] Refined UI, unified theme, error handling
│   │   ├── experiences.tsx                       # [NEW] Venue info & active quests list
│   │   ├── explore.tsx                           # [DELETE] Remove obsolete template boilerplate
│   │   └── profile.tsx                           # [NEW] Profile & Logout screen
│   └── modal.tsx                                 # [RETIRE/CLEANUP] Remove or simplify starter modal
```

---

## Q. Implementation Order

```mermaid
flowchart LR
    Step1["1. Native Config & Icons\n(app.json, icon-symbol.tsx)"] --> Step2["2. Core Services & Auth Context\n(partnerApi, partnerSocket, Context)"]
    Step2 --> Step3["3. Route Gating & Login\n(_layout.tsx, (auth)/login.tsx)"]
    Step3 --> Step4["4. Dashboard Refactor\n(index.tsx, ActiveParticipantCard)"]
    Step4 --> Step5["5. Scanner Refinement\n(scanner.tsx, VerificationSuccessModal)"]
    Step5 --> Step6["6. Venue & Profile Screens\n(experiences.tsx, profile.tsx)"]
    Step6 --> Step7["7. Tab Navigation & Cleanup\n(_layout.tsx, delete explore.tsx)"]
```

1. **Step 1 — Native Configuration & Icon Mappings**:
   - Update `app.json` with `com.dinequest.partner` package name and `expo-camera` plugin.
   - Update `components/ui/icon-symbol.tsx` with MaterialIcon mappings for `qrcode.viewfinder`, `storefront.fill`, `person.crop.circle.fill`.
2. **Step 2 — Core Services & Authentication Context**:
   - Implement `services/partnerApi.ts` for standardized REST requests with auth token injection.
   - Implement `services/partnerSocket.ts` for centralized WebSocket connectivity.
   - Implement `context/PartnerAuthContext.tsx` with auto-login, token validation, and logout.
3. **Step 3 — Route Gating & Dedicated Login Screen**:
   - Update `app/_layout.tsx` to wrap children in `PartnerAuthProvider` and implement navigation gating.
   - Create `app/(auth)/login.tsx` with DineQuest dark/lime styling, input validation, and error alerts.
4. **Step 4 — Dashboard Screen Refactoring**:
   - Clean `app/(tabs)/index.tsx` of all inline login logic.
   - Build active explorer queue using `ActiveParticipantCard.tsx`.
   - Wire up real-time Socket.IO listeners (`quest:started`, `quest:completed`).
5. **Step 5 — Scanner Screen Refinement**:
   - Refactor `app/(tabs)/scanner.tsx` to use the unified auth context and API client.
   - Integrate `VerificationSuccessModal.tsx` for celebratory completion feedback.
   - Verify camera permission handling and 6-digit PIN fallback.
6. **Step 6 — Venue & Profile Screens**:
   - Create `app/(tabs)/experiences.tsx` to display venue info and active quests.
   - Create `app/(tabs)/profile.tsx` with partner details, backend status, and secure logout.
7. **Step 7 — Tab Navigation Update & Cleanup**:
   - Update `app/(tabs)/_layout.tsx` to register all 4 tabs with proper icons.
   - Remove obsolete `app/(tabs)/explore.tsx` and clean up `app/modal.tsx`.
   - Run full TypeScript compilation check (`npx tsc --noEmit`).

---

## R. Testing Strategy

### 1. Automated Verification
- Run `npx tsc --noEmit` inside `partner-app` to guarantee zero type errors.
- Run `npm run lint` to enforce formatting and lint compliance.

### 2. Physical Android Device & Live E2E Verification
Using the physical Vivo 1933 device and the active local development environment:
1. **Partner Login**:
   - Launch Partner App on device.
   - Sign in with verified partner credentials: `partner@dinequest.com`.
   - Confirm successful authentication and navigation to Dashboard.
2. **Active Participant Reception**:
   - On Explorer mobile app (running alongside), navigate to Cafe Aroma and start the quest "Discover Cafe Aroma".
   - Confirm immediate real-time appearance of the explorer in the Partner App Dashboard via WebSocket `quest:started`.
3. **Dynamic QR Verification**:
   - In Explorer app, tap "VERIFY VISIT" to generate 90-second dynamic QR code.
   - In Partner App, tap "VERIFY EXPLORER" on the dashboard card.
   - Scan the QR code using the camera viewfinder.
   - Verify that the backend commits the ACID transaction, burns the dynamic code, and returns HTTP 200.
   - Confirm celebratory modal renders on Partner App showing `+100 XP`.
   - Confirm Explorer app immediately transitions to Quest Completed screen.
4. **Manual 6-Digit PIN Verification Fallback**:
   - Start another quest session.
   - Switch Scanner to "Enter 6-Digit PIN" mode.
   - Enter the 6-digit PIN displayed on the explorer screen.
   - Confirm verification succeeds identically.
5. **Replay & Error Protection**:
   - Attempt to rescan the same QR code -> verify that "This verification code has already been used" or "Invalid or expired code" error appears.
6. **Logout & Session Restoration**:
   - Navigate to Profile tab -> tap "LOG OUT".
   - Confirm return to Login screen.
   - Restart the app -> confirm unauthenticated state is maintained.

---

## S. Production-Readiness Checklist

- [ ] **Zero Hardcoded Secrets**: All API endpoints resolve dynamically from `config/api.ts` (`EXPO_PUBLIC_API_URL`).
- [ ] **Android Package Defined**: `package: "com.dinequest.partner"` in `app.json`.
- [ ] **Camera Permissions Declared**: `expo-camera` plugin properly configured in `app.json`.
- [ ] **Safe-Area Compliance**: `SafeAreaView` wrapping all screens for notch and navigation bar padding.
- [ ] **Token Security**: Tokens stored strictly in `expo-secure-store`.
- [ ] **Privacy Sanitation**: Zero explorer email addresses exposed in the partner client.
- [ ] **Network Timeout Handling**: 15-second abort controller on verification requests prevents app hangs.
- [ ] **Reconnection Resiliency**: WebSocket reconnect triggers automatic REST re-synchronization of active participants.
- [ ] **TypeScript Clean**: `npx tsc --noEmit` passes with 0 errors.

---

## T. Risks & Dependencies

1. **Camera Permission Denial on Android**:
   - *Risk*: User denies camera permissions, disabling the QR scanner.
   - *Mitigation*: The app immediately presents a "Use 6-Digit PIN Instead" button, ensuring venue staff can complete verifications without camera access.
2. **Network Intermittency in Dense Venues**:
   - *Risk*: Poor Wi-Fi/cellular reception causes dropped WebSocket messages.
   - *Mitigation*: The dashboard features native pull-to-refresh, and tab focus automatically triggers a background REST fetch to reconcile participant lists.
3. **Dynamic QR Code Expiration (90-second TTL)**:
   - *Risk*: A customer shows a code that expires just as staff scans it.
   - *Mitigation*: The backend returns an explicit `SessionExpiredError` or `InvalidVerificationCodeError` prompting the staff to ask the customer to refresh their code.

---

# PARTNER ONBOARDING & REGISTRATION SPECIFICATION (V1 ADDITION)

## A. Partner Onboarding Requirement
- **Context & Problem**:
  The Partner Portal currently only supports sign-in for pre-existing venues. Prospective restaurants, cafes, and experience venues currently have no mobile-first pathway to apply, submit their business profile, and join the DineQuest partner network.
- **Product Objective**:
  Expand Partner V1 authentication to support a complete, self-service onboarding flow:
  ```
  PARTNER SIGN IN  +  BECOME A PARTNER / REGISTER
  ```
- **Guiding Security Principle ("Zero Immediate Privilege")**:
  Public registration must **NEVER** immediately grant active partner privileges or provide a session token. Newly registered venues are entered into a `PENDING` state and must undergo administrative review before being allowed to log in, view venue metrics, or verify quests.

---

## B. Registration Screen / Route
- **Screen & Route**:
  - `app/(auth)/register.tsx` within the unauthenticated `(auth)` route group.
- **Navigation Flow**:
  - `(auth)/login.tsx` features a distinct entry point below the sign-in form:
    > *"Own a dining venue or experience? Become a Partner →"*
  - Tapping this link routes to `/(auth)/register`.
  - `(auth)/register.tsx` includes a top back button and a bottom link:
    > *"Already have a partner account? Sign in →"*
- **Form Structure & User Experience**:
  The registration interface is designed with DineQuest dark/lime theming, clear field groupings, and defensive validation:
  1. **Business Profile**:
     - Business Name (`businessName`): e.g. "The Copper Chimney"
     - Venue Category (`category`): Dropdown / pill selector matching backend enum (`Restaurant`, `Cafe`, `Sports`, `Outdoor`, `Activity`, `Other`)
     - Short Description (`description`): Overview of the venue's culinary or experiential concept
  2. **Management & Contact**:
     - Owner / Representative Name (`ownerName`): Full legal/managerial name
     - Business Email (`email`): Normalized lowercase, uniqueness-checked
     - Phone Number (`phone`): Direct contact for verification
  3. **Location & Coordinates**:
     - Street Address (`address`): Full physical address
     - Operating City (`city`): City name (e.g. "Delhi", "Mumbai", "Aurangabad")
     - Latitude & Longitude (`latitude`, `longitude`): Required by backend geospatial index (`2dsphere`). Partner App provides quick preset coordinate helpers for supported cities or manual input.
  4. **Account Credentials**:
     - Password & Confirm Password (minimum 6 characters, masked with toggle).
  5. **Post-Submission Confirmation View**:
     - Once submitted, the screen transitions to an **Application Submitted 🎉** state.
     - Informs the applicant:
       > *"Your registration has been submitted successfully and is currently under review by the DineQuest team (typically 24–48 hours). You will receive access once approved."*
     - Button: *"Return to Sign In"*.

---

## C. Backend Registration API Requirement
- **Existing Endpoint Audit**:
  - `POST /api/partners/register` already exists in `backend/src/routes/partnerRoutes.js` and is rate-limited via `authLimiter`.
  - Current controller: `registerPartner` in `backend/src/controllers/partnerController.js`.
- **Identified Gap in Current Backend**:
  - In `backend/src/models/Partner.js`, `isActive` currently defaults to `true` (line 97).
  - Consequently, calling `POST /api/partners/register` currently creates an **active** partner account that can immediately log in via `POST /api/partners/login`!
- **Required Backend Updates**:
  1. **Add `status` Enum & Update Defaults**:
     ```javascript
     status: {
       type: String,
       enum: ["PENDING", "APPROVED", "REJECTED", "SUSPENDED"],
       default: "PENDING",
     },
     isActive: {
       type: Boolean,
       default: false, // Must be FALSE until approved!
     },
     isVerified: {
       type: Boolean,
       default: false,
     }
     ```
  2. **Controller Enforcement in `registerPartner`**:
     - Force `status: "PENDING"`, `isActive: false`, `isVerified: false` on record creation.
     - Prevent field injection: Discard any `status`, `role`, `isActive`, or `isVerified` passed in `req.body`.
     - Return HTTP `201 Created` with confirmation message:
       `"Partner registration submitted successfully. Your account is pending administrator review."`
     - **Do NOT issue a JWT token upon registration.**

---

## D. Partner Approval & Status Lifecycle

```mermaid
stateDiagram-v2
    [*] --> PENDING: POST /api/partners/register\n(isActive=false, isVerified=false)

    state PENDING {
        [*] --> InReview
        InReview --> AdminDecision
    }

    note right of PENDING
        Login Blocked:
        HTTP 403 Forbidden
        "Your registration is pending review"
    end note

    AdminDecision --> APPROVED: Admin Approves\n(isActive=true, isVerified=true)
    AdminDecision --> REJECTED: Admin Rejects\n(isActive=false, isVerified=false)

    state APPROVED {
        [*] --> ActiveOperation
        ActiveOperation --> VerifyQuests
    }

    note right of APPROVED
        Login Allowed:
        HTTP 200 OK
        Issues JWT Bearer Token
    end note

    APPROVED --> SUSPENDED: Admin Suspends\n(isActive=false)
    SUSPENDED --> APPROVED: Admin Reinstates\n(isActive=true)

    note right of REJECTED
        Login Blocked:
        HTTP 403 Forbidden
        "Application not approved"
    end note

    note right of SUSPENDED
        Login Blocked:
        HTTP 403 Forbidden
        "Account suspended"
    end note
```

---

## E. Admin Panel Dependency
- **Production Architecture**:
  Full self-service partner management connects directly to the DineQuest Admin Panel / Admin API:
  - `GET /api/admin/partners?status=PENDING`: Fetches queue of pending venue applications.
  - `PUT /api/admin/partners/:id/approve`: Atomically updates partner to `status: "APPROVED"`, `isActive: true`, `isVerified: true`.
  - `PUT /api/admin/partners/:id/reject`: Updates partner to `status: "REJECTED"`, `isActive: false`.
  - `PUT /api/admin/partners/:id/suspend`: Updates partner to `status: "SUSPENDED"`, `isActive: false`.
- **Developer / Staging CLI Tooling (V1 Immediate Operations)**:
  To allow testing and immediate onboarding validation without waiting for the full Admin Web GUI:
  - Add administrative CLI script `backend/scripts/approve-partner.js <email>` allowing operators to approve staging partner accounts from the terminal.

---

## F. Security Considerations
1. **Zero Privileged Access on Registration**:
   - Registration strictly creates a pending record. No JWT token, session cookie, or bearer credential is issued.
2. **Strict Field Whitelisting & Privilege Injection Defense**:
   - `req.body` is strictly destructured. Fields such as `status`, `role`, `isActive`, `isVerified`, `_id`, or `createdAt` are ignored.
3. **Denial-of-Service & Flood Protection**:
   - `POST /api/partners/register` is protected by `authLimiter` (IP-based window limit) to prevent automated registration spam.
4. **Credential Cryptography & Privacy**:
   - Passwords must be at least 6 characters and are salted and hashed using `bcrypt` (12 rounds).
   - Plaintext passwords are never logged, stored, or returned in API responses.
5. **PII & Data Protection**:
   - Uniqueness constraint on normalized lowercase email prevents duplicate accounts.
   - Database internal IDs and internal timestamps are omitted from public registration confirmation.

---

## G. Required Fields Matrix

| Field | Type | Required | Validation Rules | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `businessName` | String | **YES** | Min 2 chars, max 100 chars, trimmed | Venue display name |
| `ownerName` | String | **YES** | Min 2 chars, max 80 chars, trimmed | Venue manager / applicant name |
| `email` | String | **YES** | Valid email regex, lowercase, unique | Sign-in identifier & notifications |
| `phone` | String | NO | Valid phone format, trimmed | Contact phone for onboarding verification |
| `category` | String | **YES** | `["Restaurant", "Cafe", "Sports", "Outdoor", "Activity", "Other"]` | Experience & quest categorization |
| `description` | String | NO | Max 500 chars, trimmed | Venue description |
| `address` | String | **YES** | Min 5 chars, trimmed | Venue street address |
| `city` | String | **YES** | Min 2 chars, trimmed | Operating city |
| `latitude` | Number | **YES** | Valid float: -90.0 to +90.0 | Geospatial location for quest verification |
| `longitude` | Number | **YES** | Valid float: -180.0 to +180.0 | Geospatial location for quest verification |
| `password` | String | **YES** | Min 6 chars (bcrypt hashed) | Portal authentication secret |

---

## H. Login Behavior for Account States

When a user submits credentials to `POST /api/partners/login`, the backend evaluates credentials and account lifecycle state:

```javascript
// Step 1: Verify Email & Password Hash
// Step 2: Evaluate Account Status & Activation
```

| Lifecycle Status | `isActive` | API Response Code | API Response Message | Partner App UI Behavior |
| :--- | :--- | :--- | :--- | :--- |
| **APPROVED** | `true` | **`200 OK`** | `"Partner login successful 👋"` | Stores token, routes to Dashboard |
| **PENDING** | `false` | **`403 Forbidden`** | `"Your partner registration is pending administrator review. You will receive access once approved."` | Informative Alert explaining application is under review |
| **REJECTED** | `false` | **`403 Forbidden`** | `"Your partner registration application was not approved. Please contact DineQuest support."` | Alert with rejection notice & support contact |
| **SUSPENDED** | `false` | **`403 Forbidden`** | `"Your partner account has been suspended. Please contact DineQuest support."` | Alert indicating account suspension |
| **INVALID_CRED** | N/A | **`401 Unauthorized`** | `"Invalid email or password"` | Error alert: Check email and password |

---

## I. V1 vs. V2 Onboarding Scope

### V1 Onboarding Scope (Approved Baseline):
- [ ] Dedicated `app/(auth)/register.tsx` screen with DineQuest Dark/Lime branding.
- [ ] "Become a Partner" entry link on `app/(auth)/login.tsx`.
- [ ] Form input validation with category selector (`Restaurant`, `Cafe`, etc.).
- [ ] Location input with city coordinate presets for rapid partner testing.
- [ ] Submission to `POST /api/partners/register`.
- [ ] Post-submission "Application Pending Review" state.
- [ ] Backend Partner model updated with `status` enum (`PENDING`, `APPROVED`, `REJECTED`, `SUSPENDED`) and `isActive: false` default.
- [ ] Backend `loginPartner` controller updated to return specific 403 messages for `PENDING`, `REJECTED`, and `SUSPENDED` states.
- [ ] Backend CLI approval script (`backend/scripts/approve-partner.js`) for administrative activation.

### V2 Onboarding Scope (Future Enhancement):
- [ ] Business license and food safety document upload (`multipart/form-data`).
- [ ] Interactive Google Maps pin-drop widget for precise venue coordinate selection.
- [ ] Automated email/SMS transactional notifications on status approval or rejection.
- [ ] Full self-service Admin Web Portal with partner approval workflow UI.
- [ ] "Request Information" back-and-forth status loop for incomplete applications.
