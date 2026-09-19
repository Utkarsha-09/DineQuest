# DineQuest Partner V1 — NOCTURNE Design System

## 1. Visual Identity & Design Philosophy

The **NOCTURNE** design system establishes a focused, premium, operational identity for the DineQuest Partner application. Inspired by modern discovery and editorial aesthetics combined with the demands of a high-throughput hospitality and venue management tool, NOCTURNE delivers a restrained, dark, and tactile user experience.

### Core Character
- **Atmosphere**: Predominantly dark, atmospheric, and high-contrast.
- **Tone**: Professional hospitality, operational command center, understated luxury.
- **Accents**: Warm amber/gold primary accent (`#F6B94A`) paired with a champagne highlight (`#FFE0A3`), used exclusively for calls to action, active navigation states, and critical highlights.
- **Strict Exclusions**: Complete eradication of neon green / lime (`#CFFF3F`) and purple (`#7C3AED`) to separate Partner operations clearly from the playful explorer feed.

---

## 2. Color System Tokens

Centralized in `partner-app/constants/nocturne.ts`:

| Token | Hex Value | Semantic Usage |
| :--- | :--- | :--- |
| `colors.bg` | `#0D0D0C` | Root screen background, main canvas |
| `colors.surface` | `#151514` | Primary card background, input surfaces |
| `colors.surfaceElevated` | `#1D1C19` | Secondary card background, badges, floating controls |
| `colors.surfaceCard` | `#181715` | Metric cards, command strips |
| `colors.border` | `#2A2824` | Default container & card borders |
| `colors.borderLight` | `#3A3732` | Elevated element borders, secondary button outlines |
| `colors.borderFocus` | `#F6B94A` | Active input outline, highlighted reticle bounds |
| `colors.textPrimary` | `#F5F1E8` | Primary headings, titles, high-emphasis text |
| `colors.textSecondary` | `#B8B3A8` | Body text, secondary labels, subtitles |
| `colors.textMuted` | `#77736A` | Micro-copy, metadata, category kickers, icons |
| `colors.textInverse` | `#0D0D0C` | High-contrast text on amber primary buttons |
| `colors.primary` | `#F6B94A` | Primary brand accent (Warm Amber / Gold) |
| `colors.primaryDark` | `#D49B30` | Pressed state for primary amber buttons |
| `colors.primaryLight` | `#F8C76D` | Subtle glows, hover accents |
| `colors.highlight` | `#FFE0A3` | Champagne highlight for rewards (+XP) and numbers |
| `colors.success` | `#5EE68A` | Active state indicators, verified badges |
| `colors.successBg` | `#122417` | Success pill backgrounds |
| `colors.successBorder` | `#1E472A` | Success pill borders |
| `colors.error` | `#FF6B6B` | Destructive actions, verification error alerts |
| `colors.errorBg` | `#2A1616` | Error message background |
| `colors.errorBorder` | `#4A1E1E` | Error message outline |
| `colors.pending` | `#FFD166` | Pending approval badge text |
| `colors.pendingBg` | `#282110` | Pending badge surface |
| `colors.pendingBorder` | `#4A3D1C` | Pending badge border |
| `colors.overlay` | `rgba(13, 13, 12, 0.88)` | Full-screen modal background |

---

## 3. Typography & Radii

### Typography Scale
- **Display (`28px`, Bold 800, `letterSpacing: 0.5`)**: Hero login header, large metrics.
- **Title 1 (`22px`, Bold 800, `letterSpacing: 0.3`)**: Screen main titles (`Confirm Quest Visit`, `Command Center`).
- **Title 2 (`18px`, Semi-Bold 700, `letterSpacing: 0.2`)**: Section titles, card titles, venue names.
- **Subtitle (`14px`, Semi-Bold 600)**: Descriptive subheadings under main titles.
- **Body (`14px`, Regular 400, `lineHeight: 20`)**: Standard paragraph descriptions, explanation texts.
- **Caption (`11px`, Bold 700, `letterSpacing: 1.2`, UPPERCASE)**: Section kickers (`VISIT VERIFICATION`, `LIVE METRICS`, `VENUE OVERVIEW`).

### Radii Scale
- `xs`: `4px` — Small status pills, difficulty chips.
- `sm`: `8px` — Inner badges, action buttons, tab indicators.
- `md`: `12px` — Standard text inputs, primary buttons.
- `lg`: `16px` — Standard content cards, quest cards.
- `xl`: `20px` — Prominent cards, success modals.
- `full`: `9999px` — Circular avatars, indicator dots.

---

## 4. Navigation Architecture

The bottom tab bar (`partner-app/app/(tabs)/_layout.tsx`) implements a streamlined 4-tab workflow:

1. **COMMAND CENTER (`/`)**:
   - Icon: `house.fill`
   - Real-time venue status, participant queue, quick action shortcuts.
2. **VERIFY (`/scanner`)**:
   - Icon: `qrcode.viewfinder`
   - Dual-mode verification: dynamic QR scanner with amber reticle + 6-digit PIN pad.
3. **VENUE (`/experiences`)**:
   - Icon: `storefront.fill` (or `map.fill`)
   - Venue profile summary and active quest catalog with XP awards.
4. **PROFILE (`/profile`)**:
   - Icon: `person.crop.circle.fill`
   - Business credentials, manager info, API status, and secure sign out.

---

## 5. Screen-by-Screen Implementation Rules

### 1. Authentication (`(auth)/login.tsx` & `(auth)/register.tsx`)
- **Login**:
  - Editorial header: "DINEQUEST PARTNER" kicker with "Venue Portal" headline.
  - Tagline: *"Operate. Verify. Manage. Grow."*
  - High-contrast inputs (`#151514`) with amber focus highlight.
  - Solid amber `#F6B94A` "SIGN IN TO PORTAL" action.
  - Secondary outlined button: "BECOME A PARTNER".
- **Registration**:
  - Multi-step progressive onboarding (Venue Details → Contact & Identity → Location → Security).
  - Top 4-dot step progress indicator in amber.
  - Category selector chips (Cafe, Fine Dining, Casual Dining, Street Food, Pub & Bar, Bakery).
  - Quick city selector pills (Delhi, Mumbai, Bengaluru, Aurangabad).
  - Clear post-submission state detailing the **PENDING APPROVAL** lifecycle.

### 2. Command Center Dashboard (`(tabs)/index.tsx`)
- **Venue Bar**: Venue name with real-time "LIVE NOW" green status dot and amber reconnect control.
- **Hero Metric Banner**: Active explorers counter in `#FFE0A3` champagne highlight on an elevated dark surface.
- **Operational Command Strip**: 3-column operational stats: Live Visits, Real-time Feed, and Token Expiry TTL (90s).
- **Quick Action Grid**: 2-column tactile tiles for instant routing to "Scan Dynamic QR" and "Venue Quests".
- **Active Participants Queue**: Clean scrollable queue of customers currently inside the venue quest lifecycle with single-tap "VERIFY" buttons.

### 3. Verification Screen (`(tabs)/scanner.tsx`)
- **Mode Switcher**: Segmented toggle between "Scan Dynamic QR" and "Enter 6-Digit PIN".
- **Target Session Lock**: Shows the actively targeted quest session ID with a "CLEAR TARGET" action.
- **Camera Reticle**: Darkened viewfinder with warm amber `#F6B94A` corner brackets.
- **PIN Input**: Monospaced 6-digit numeric input with amber border and high-contrast letter spacing.
- **Real-Time Feedback**: Clear explanatory loading state during backend verification.

### 4. Verification Success Modal (`VerificationSuccessModal.tsx`)
- High-contrast backdrop (`rgba(13, 13, 12, 0.88)`).
- Amber border card (`#F6B94A`) with lightning celebration badge.
- Explicit summary of customer name, quest completed, and awarded XP in champagne highlight (`#FFE0A3`).
- Instant actions to "BACK TO DASHBOARD" or "VERIFY ANOTHER VISIT".

### 5. Venue Overview Screen (`(tabs)/experiences.tsx`)
- Venue identity card with address and visitor stats.
- Quests catalog list with difficulty chips, quest type tags, and champagne XP reward pills (`+100 XP`).
- Live explorer activity count per quest.

### 6. Partner Profile Screen (`(tabs)/profile.tsx`)
- Amber monogram avatar with venue name and manager role.
- Complete operational information table (Category, Email, Phone, Operating City, Partner ID, API Gateway, Verification Engine).
- Authenticated & Active status badge.
- Restrained, dark red destructive button for "LOG OUT OF PORTAL".

---

## 6. V1 vs V2 Boundary

| Feature Area | DineQuest Partner V1 (Current) | DineQuest Partner V2 (Roadmap) |
| :--- | :--- | :--- |
| **Partner Registration** | Self-serve onboarding form submitting `PENDING` request to backend. | Automated document upload (GST/FSSAI verification), instant SMS OTP. |
| **Partner Approval** | Admin approval via script/database (`status: APPROVED`, `isActive: true`). | Dedicated Web Admin Dashboard with partner review queues & one-click approve/reject. |
| **Verification** | Dual-mode: 90s dynamic QR code scanning + manual 6-digit PIN validation. | Bluetooth LE proximity beacons, NFC check-in tap, receipt OCR validation. |
| **Catalog** | View-only list of configured quests attached to the venue. | Full self-service Quest Creator UI with custom rewards, conditions, and schedules. |
| **Analytics** | Real-time active queue, live visitor counter, basic session status. | Historical footfall graphs, retention charts, peak-hour heatmaps, XP ROI metrics. |
| **Multi-Location** | Single venue per partner account. | Multi-unit chain management with role-based staff permissions (Owner, Store Manager, Cashier). |
