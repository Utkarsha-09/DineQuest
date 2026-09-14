# DINEQUEST UX SCREEN SPECIFICATION
## Night Mode / Urban Premium — Version 2.0 (UX & Screen Architecture)

---

## 1. Executive UX Overview

The DineQuest Explorer mobile application is an urban adventure game engine masquerading as a modern lifestyle discovery app.

### Core User Journey
```
[ DISCOVER ] ──► [ CHOOSE QUEST ] ──► [ EXPLORE ] ──► [ COMPLETE MISSION ] ──► [ EARN & ADVANCE ] ──► [ COMPETE ]
  Home / Explore   Mission Brief        Active Telemetry  QR Code Verification    XP / Level / Badges     City Leaderboard
```

### UX Principles
1. **Mission-Driven First**: The explorer is never greeted with passive dashboard stats or coupon catalogs. They are dropped directly into a live urban territory with clear mission options.
2. **Tactical Clarity**: Key telemetry (distance, coordinates, XP rewards, time limits) is prominent and readable at a glance while walking on city streets.
3. **Frictionless Transitions**: Moving from discovery to mission start to QR verification requires minimum taps and zero cognitive overload.

---

## 2. Screen-by-Screen Specifications

---

### 2.1 Splash / Welcome Screen
- **Route**: `/` (Index router entry)
- **Purpose**: Brand impression, token verification, and initial environment boot.
- **User Goal**: Immediate, seamless entry into active exploration without unnecessary waiting.
- **Visual Hierarchy**:
  1. Deep charcoal canvas (`#0A0B0D`) with subtle geometric city grid background.
  2. DineQuest wordmark in warm white (`#F4F4F2`) with neon lime micro-accent dot (`#D4FF00`).
  3. Tactical sub-tagline: `"TURN YOUR CITY INTO AN ADVENTURE"`.
  4. Subtle pulse indicator in Electric Lime at screen bottom.
- **Main Sections**: Full-screen brand emblem and automated authentication check.
- **Primary CTA**: None (Automatic routing based on authentication token check in `_layout.tsx`).
- **Secondary Actions**: Fallback "GET STARTED" button if token check times out.
- **Important Information**: App version, loading state indicator.
- **Components Required**: `ThemedView`, `DineQuestButton`, `AnimatedIcon`.
- **Interaction & Navigation**:
  - Valid `explorerToken` found → Fade transition to `/(tabs)`.
  - No token / expired token → Smooth transition to `/login`.
- **Loading / Error State**: Minimal lime progress bar at the viewport bottom.

---

### 2.2 Login Screen
- **Route**: `/login`
- **Purpose**: Secure credential entry for returning explorers.
- **User Goal**: Access saved progress, level status, badges, and active quest history quickly.
- **Visual Hierarchy**:
  1. Dark cinematic background with subtle top architectural photo vignette.
  2. Screen title: `"WELCOME BACK, EXPLORER"`.
  3. Form container with sharp 12px radii and dark graphite inputs (`#13151A`).
  4. High-contrast Electric Lime primary CTA button: `"SIGN IN TO SECTOR"`.
  5. Secondary registration link in neutral silver.
- **Main Sections**:
  - Header: Wordmark + Mission Briefing Title.
  - Input Fields: Email Address and Password with show/hide password toggle.
  - Action Block: Primary Submit CTA + Forgot Password link.
  - Footer: "New Explorer? Initialize Profile" router link.
- **Primary CTA**: `DineQuestButton` variant="primary" label="SIGN IN".
- **Secondary Actions**: "Register New Explorer" link navigating to `/register`.
- **Important Information**: Clear inline validation feedback (invalid email, wrong password).
- **Components Required**: `DineQuestCard`, `DineQuestButton`, `SearchBar` (adapted for input), `SectionHeader`.
- **Interaction & Navigation**:
  - Keyboard avoiding view behavior for smooth mobile input.
  - On 200 OK: Store token + profile in AsyncStorage, call `setUserFromLogin`, route to `/(tabs)`.
  - On Error: Shake animation on the form card and red alert toast (`#FF334B`).

---

### 2.3 Register Screen
- **Route**: `/register`
- **Purpose**: Onboard new explorers into the DineQuest ecosystem.
- **User Goal**: Create an explorer identity (Callsign/Name, Email, City, Password) and begin leveling up.
- **Visual Hierarchy**:
  1. Header: `"EXPLORER INITIALIZATION"`.
  2. Input Fields: Callsign / Full Name, Email, Home City, Password, Confirm Password.
  3. Primary CTA: `"COMMENCE EXPEDITIONS"` (Electric Lime fill).
- **Main Sections**:
  - Identity Setup: Name, City selection (defaults to active detected metropolitan area).
  - Security Setup: Password with min 6 characters and matching validation.
  - Terms acknowledgment microtext.
- **Primary CTA**: `DineQuestButton` variant="primary" label="CREATE PROFILE".
- **Secondary Actions**: "Already registered? Sign in" router link.
- **Components Required**: `DineQuestCard`, `DineQuestButton`, form text inputs, `SectionHeader`.
- **Interaction & Navigation**:
  - Client-side validation before network payload dispatch.
  - On 201 Created: Alert dialog congratulating the explorer, immediately route to `/login`.

---

### 2.4 Home Screen
- **Route**: `/(tabs)/index` (or `/(tabs)`)
- **Purpose**: Daily command briefing. The adventurer feels like a scout initiating today's urban campaign.
- **User Goal**: See current explorer status at a glance and immediately engage with the day's top featured quest.
- **Visual Hierarchy**:
  1. **Top Identity Bar**: Explorer callsign, city chip (`AURANGABAD` / `MUMBAI`), and active daily streak flame badge.
  2. **Featured Quest Hero Plate**: 16:9 cinematic photograph of today's highest-tier quest with full-bleed scrim, category tag, distance, and prominent `+200 XP` reward badge.
  3. **Player Telemetry Strip**: Level indicator, live XP progress bar (`350 / 500 XP`), and Adventure Score badge.
  4. **Active Quests Nearby Horizontal Scroller**: Carousel of curated nearby challenges.
  5. **Quick Category Access**: Tactical icon chips (Cafe, Food, Outdoor, Sports, Events).
- **Main Sections**:
  - Top Bar: Callsign, Level Chip, Settings gear icon.
  - Featured Quest Card: Primary cinematic anchor.
  - Mission Scroller: Categorized secondary quests.
  - City Activity Pulse: Live mini-counter of completed quests in the user's city today.
- **Primary CTA**: `"COMMENCE MISSION"` on the Featured Quest card.
- **Secondary Actions**: Tap any nearby quest card to open its Mission Briefing; tap the streak flame to view streak history.
- **Components Required**: `FeaturedQuestCard`, `XPProgress`, `QuestCard`, `FilterChip`, `SectionHeader`, `LevelBadge`.
- **Interaction & Navigation**:
  - Pull-to-refresh triggers `refreshUser()` and fetches the latest quest catalog.
  - Tapping a quest card routes to `/quest-details?id=...`.
  - Tapping the Settings gear routes to `/settings`.
- **Loading State**: Shimmer skeleton of the Featured Card and mission cards.
- **Empty State**: Tactical card: "ALL SECTORS SECURED — Check back at dawn for new missions."

---

### 2.5 Explore Screen
- **Route**: `/(tabs)/explore`
- **Purpose**: Tactical territory map and full searchable directory of city quests.
- **User Goal**: Filter and locate quests by proximity, category, and reward, switching seamlessly between Map and List modes.
- **Visual Hierarchy**:
  1. **Sticky Top Header**: Search bar + Map/List toggle control (tactical graphite segmented control).
  2. **Filter Chip Rail**: Horizontally scrollable category pills ("All", "Cafe", "Food", "Outdoor", "Sports", "Events").
  3. **Dynamic View Area**:
     - **Map Mode**: Custom dark map styling (CartoDB Dark Matter / Mapbox dark palette) with bespoke SVG markers indicating quest locations and rewards. Bottom floating preview card for selected pin.
     - **List Mode**: Smooth scrolling list of compact quest cards with distance badges and XP tags.
- **Main Sections**:
  - Search & Filter bar.
  - Territory Map View with user location marker and custom pins.
  - Quest List Feed with infinite scroll and pull-to-refresh.
- **Primary CTA**: Tapping a map pin pops up the compact quest card; tapping the card routes to `/quest-details`.
- **Secondary Actions**: Category chip toggling; Search keyword filtering; Clear search button.
- **Important Information**: Real-time distance calculation from current coordinates to quest locations.
- **Components Required**: `SearchBar`, `FilterChip`, `QuestCard`, `QuestMeta`, `MapView`, custom markers.
- **Loading State**: Animated pulsing radar ring in Map Mode; skeleton rows in List Mode.
- **Empty State**: "NO MISSIONS FOUND IN THIS SECTOR — Try adjusting your search or category filter."

---

### 2.6 Quest Details (Mission Briefing)
- **Route**: `/quest-details`
- **Purpose**: Full tactical mission briefing before accepting the quest.
- **User Goal**: Inspect mission objectives, address, distance, difficulty rating, and potential XP/badge rewards before deploying.
- **Visual Hierarchy**:
  1. **Top Header**: Minimal translucent back button (`‹ BACK`), category pill, and share action.
  2. **Cinematic Hero Visual**: Photographic header plate with gradient scrim to charcoal.
  3. **Mission Title & Intel**: Bold mission name, experience name, physical address, and coordinates.
  4. **Reward & Telemetry Grid**: 4-part data matrix: XP Reward, Difficulty, Distance, Estimated Time.
  5. **Mission Objectives**: Step-by-step checklist of what the explorer must accomplish (e.g., "1. Travel to Old Town Cafe, 2. Order featured roast, 3. Scan partner QR code at counter").
  6. **Fixed Floating Action Bar**: Persistent bottom bar with Electric Lime `"ACCEPT & START MISSION"` CTA button.
- **Main Sections**:
  - Media header & category pill.
  - Tactical summary & venue info.
  - Objective checklist.
  - Bottom action bar with primary start button.
- **Primary CTA**: `DineQuestButton` variant="primary" label="START QUEST".
- **Secondary Actions**: Tap address to open directions in external map; tap back button to return.
- **Components Required**: `DineQuestButton`, `QuestMeta`, `SectionHeader`, `DineQuestCard`.
- **Interaction & Navigation**:
  - Tapping "START QUEST" calls backend `POST /api/quest-sessions/start` with quest ID and token.
  - On session created: Routes immediately to `/active-quest?id=...&sessionId=...`.
- **Error State**: Alert dialog if network fails or if the quest has expired or requires prerequisites.

---

### 2.7 Active Quest (Mission Mode)
- **Route**: `/active-quest`
- **Purpose**: In-flight tactical companion while the explorer is actively traveling to the venue.
- **User Goal**: Monitor real-time distance, review current objective, and launch the QR scanner upon arrival.
- **Visual Hierarchy**:
  1. **Status Banner**: Glowing Electric Lime badge: `"MISSION IN PROGRESS"`.
  2. **Active Mission Card**: Venue name, address, target reward (`+150 XP`), and live distance readout.
  3. **Objective Card**: Current step highlighted with an active pulse indicator.
  4. **Action Cluster**:
     - Primary Button: `"VERIFY MISSION VIA QR"` (Electric Lime, triggers scanner).
     - Secondary Button: `"NAVIGATE TO VENUE"` (Launches native GPS navigation).
     - Tertiary Action: `"ABANDON MISSION"` (Minimal text button in muted red).
- **Main Sections**:
  - Live Status Header.
  - Venue & Distance Telemetry Card.
  - Mission Objective Checkpoint.
  - Deployment CTA bar.
- **Primary CTA**: `"SCAN VENUE QR CODE"` (Navigates to `/scan` with `id` and `sessionId`).
- **Secondary Actions**: External directions launch; Cancel/Abandon confirmation alert.
- **Components Required**: `MissionProgress`, `DineQuestButton`, `QuestMeta`, `DineQuestCard`.
- **Navigation Behavior**: Back button brings up a non-destructive confirmation dialog reminding the user their mission remains active in background.

---

### 2.8 QR Scanner Screen
- **Route**: `/(tabs)/scan` (also accessible directly via route param from active quest)
- **Purpose**: Optical QR verification at partner locations to validate quest completion.
- **User Goal**: Scan the physical venue QR code and trigger backend verification.
- **Visual Hierarchy**:
  1. **Live Camera Viewport**: Full-bleed darkened camera preview.
  2. **Tactical Viewfinder Overlay**: Precision corner reticle with Electric Lime brackets (`#D4FF00`) and subtle scanline animation.
  3. **Mission Banner**: Sticky top card displaying active quest name and target XP reward.
  4. **Bottom Instruction**: `"Align the DineQuest QR code within the frame to verify."`
- **Main Sections**:
  - Camera Viewport (`expo-camera`).
  - Tactical HUD Reticle.
  - Flashlight / Torch toggle button.
  - Active quest info pill.
- **Primary CTA**: Automatic optical recognition when QR enters reticle.
- **Secondary Actions**: Torch toggle; manual code entry fallback link.
- **Interaction Behavior**:
  - Optical scan detected → Reticle flashes Electric Lime + short haptic feedback.
  - Shows `"VERIFYING MISSION TELEMETRY..."` overlay with spinner.
  - Calls `POST /api/quest-completions/:id/complete`.
  - On 200 OK: Routes to `/quest-complete` with reward payload (`totalXP`, `level`, `adventureScore`, `totalXPEarned`).
- **Error State**: Non-blocking modal for "Invalid QR Code — Please scan the official DineQuest partner code."

---

### 2.9 Quest Complete (Celebration & Progression)
- **Route**: `/quest-complete`
- **Purpose**: High-dopamine reward ceremony. Validates the explorer's achievement and visualizes progression.
- **User Goal**: Celebrate victory, see XP roll up, celebrate level advancement or new badge unlocks, and return to exploring.
- **Visual Hierarchy**:
  1. **Success Crest**: Crisp victory ring in Electric Lime with solid checkmark.
  2. **Celebration Typography**: `"MISSION ACCOMPLISHED"`, followed by `"AMAZING! 🎉"`.
  3. **XP Reward Readout**: Massive gold counter (`+150 XP`) that rolls up from 0 with sound/haptic reinforcement.
  4. **Progression Meter**: XP progress bar filling up to show distance toward next level.
  5. **Badge Unlocked Card (Conditional)**: If a new badge was awarded by the server, displays an animated gold badge plate with badge name and description.
  6. **Streak Telemetry**: Daily streak counter card (`🔥 4 DAYS`) with motivational subtext.
  7. **Primary Action**: Full-width Electric Lime button: `"CONTINUE EXPLORING →"`.
- **Main Sections**:
  - Trophy / Victory Header.
  - XP Counter & Level Meter.
  - Badge Unlock Showcase (if applicable).
  - Streak Update Card.
  - Bottom dismissal button.
- **Primary CTA**: `"CONTINUE EXPLORING"` (Navigates to `/(tabs)/explore`).
- **Components Required**: `RewardCard`, `XPProgress`, `AchievementBadge`, `DineQuestButton`.
- **Interaction & Navigation**:
  - Automatically triggers `refreshUser()` to ensure global state is authoritative.
  - Disables back button to prevent duplicate claim re-triggers.
  - Tapping Continue replaces route with `/(tabs)/explore`.

---

### 2.10 Quests / History Screen
- **Route**: Accessible via Profile tab or dedicated history subroute.
- **Purpose**: Archival log of all accomplished urban missions.
- **User Goal**: Review past dining adventures, earned XP timestamps, and venues visited.
- **Visual Hierarchy**:
  1. **Header**: `"MISSION ARCHIVE"` with total completed count pill.
  2. **Timeline List**: Chronological cards grouped by month/week.
  3. **History Row Item**: Venue icon, mission title, category tag, completion date, and `+XP` earned.
- **Main Sections**:
  - Summary Header (Total Quests Completed, Total XP Harvested).
  - Scrollable History Timeline.
- **Primary CTA**: Tap any past mission to view venue archive.
- **Components Required**: `DineQuestCard`, `QuestMeta`, `SectionHeader`.
- **Empty State**: Tactical plate: "NO LOGGED EXPEDITIONS — Complete your first quest to populate your mission archive."

---

### 2.11 Community / Leaderboard Screen
- **Route**: `/(tabs)/community`
- **Purpose**: Metropolitan competition arena. Fosters social status and city pride.
- **User Goal**: Check city and global rankings, monitor top players, and see where the user stands.
- **Visual Hierarchy**:
  1. **Header**: `"CITY LEADERBOARD"` with city switcher dropdown (`Aurangabad`, `Mumbai`, `Global`).
  2. **Top 3 Podium**:
     - Center: #1 Sovereign Gold plate with crown.
     - Left: #2 Silver plate.
     - Right: #3 Bronze plate.
     - Each displaying player callsign, avatar, and total XP.
  3. **Sticky "YOUR RANK" Banner**: Fixed card showing current user's rank (`#4`), avatar, callsign, and live XP.
  4. **Full Ranking List**: High-density scrollable list of all ranked explorers.
- **Main Sections**:
  - Scope / City Selector.
  - Visual Top-3 Podium.
  - User Standings Strip.
  - All Explorers Leaderboard Table.
- **Primary CTA**: None (Browse & compete).
- **Secondary Actions**: City dropdown switch; Tap explorer profile to view public stats.
- **Components Required**: `PlayerCard`, `LeaderboardRow`, `SectionHeader`, `FilterChip`.
- **Interaction Behavior**:
  - Pull-to-refresh calls `fetchLeaderboard(city)`.
  - Smooth animation when ranks shift.
- **Empty State**: "SECTOR RECON IN PROGRESS — Be the first explorer to claim the #1 spot."

---

### 2.12 Profile Screen (Explorer Identity Card)
- **Route**: `/(tabs)/profile`
- **Purpose**: The player's definitive identity dossier.
- **User Goal**: Inspect level title, badges collection, adventure score, and account configuration.
- **Visual Hierarchy**:
  1. **Tactical Dossier Header**: Explorer Callsign, home city, member since year, and Settings icon.
  2. **Player Identity Card**: Avatar with tier-specific border, Level chip (`LVL 3 PATHFINDER`), and Adventure Score badge.
  3. **Primary Stats Matrix**: 4-column telemetry grid:
     - **XP**: Total server XP.
     - **LEVEL**: Current calculated level.
     - **ADVENTURE**: Authoritative Adventure Score.
     - **STREAK**: Current active daily streak (`🔥`).
  4. **XP Progression Bar**: Live track to next level (`350 / 500 XP`).
  5. **Badges & Achievements Shelf**: Grid of earned badges (Gold/Amber) and locked milestone silhouettes.
  6. **Recent Expeditions**: Quick preview of last 3 completed quests with link to full history.
- **Main Sections**:
  - Dossier Header & Avatar.
  - Telemetry Matrix.
  - Level Progression Bar.
  - Badges Trophy Cabinet.
  - Recent Quests Section.
- **Primary CTA**: "VIEW ALL BADGES" or "EXPLORE MISSIONS".
- **Secondary Actions**: Settings gear navigates to `/settings`.
- **Components Required**: `LevelBadge`, `AchievementBadge`, `XPProgress`, `DineQuestCard`, `SectionHeader`.
- **Interaction Behavior**:
  - On focus, executes `refreshUser()` to ensure server parity.
  - Tapping a badge opens a modal showing unlock requirements and date earned.

---

### 2.13 Settings Screen
- **Route**: `/settings`
- **Purpose**: App preferences, terms, notifications, and account navigation.
- **User Goal**: Adjust app settings, read guidelines, or navigate to account access.
- **Visual Hierarchy**:
  1. Header: Minimal back button + `"SETTINGS"`.
  2. Settings Group: Account Management, Notifications, Clear Cache, Terms of Service, Privacy Policy.
  3. Version readout at bottom: `DineQuest v2.0.0 (Urban Premium Build)`.
- **Main Sections**: List of clean, 1px bordered rows with chevrons (`›`).
- **Primary CTA**: None.
- **Secondary Actions**: Navigate to `/account`.
- **Components Required**: `DineQuestCard`, `SectionHeader`.

---

### 2.14 Account / Logout Screen
- **Route**: `/account`
- **Purpose**: Authentication management and secure sign-out.
- **User Goal**: View logged-in account details and securely log out when needed.
- **Visual Hierarchy**:
  1. Header: Back button + `"ACCOUNT ACCESS"`.
  2. Current User Dossier: Callsign, registered email address, active device ID.
  3. Action Card: Warning description explaining sign-out behavior.
  4. Destructive CTA: `"LOG OUT OF EXPLORER"` in tactical crimson outline (`#FF334B`).
- **Main Sections**: Account details card + Sign-out action container.
- **Primary CTA**: Destructive button: `"LOG OUT"`.
- **Interaction Behavior**:
  - Tapping Log Out displays native confirmation alert.
  - On confirm: Calls `logout()` on `UserContext` (clears `explorerToken` and `explorerUser`, preserves `@dinequest_*` legacy keys), resets state, and replaces route with `/login`.

---

## 3. Reusable Component Architecture

The following 16 shared components form the atomic design library for the redesign.

```
mobile/src/components/
├── ui/
│   ├── DineQuestButton.tsx       // Primary (Lime), Secondary (Graphite), Danger (Crimson)
│   ├── DineQuestCard.tsx         // Structural 1px border card with obsidian/graphite fill
│   ├── SearchBar.tsx             // 48px dark inset search input with clear button
│   ├── FilterChip.tsx            // 36px categorical pill with active lime fill
│   ├── SectionHeader.tsx         // Standardized uppercase section title with action link
│   └── BottomNav.tsx             // Tactical 5-item tab bar with indicator dots
├── quest/
│   ├── QuestCard.tsx             // Standard 88px thumbnail quest list card
│   ├── FeaturedQuestCard.tsx     // 16:9 cinematic full-bleed hero card with scrim
│   ├── QuestMeta.tsx             // Distance, category, and XP badge cluster
│   └── MissionProgress.tsx       // Active mission telemetry status & step tracker
├── progression/
│   ├── XPProgress.tsx            // 6px animated XP progress track with numeric readouts
│   ├── LevelBadge.tsx            // Insignia badge for user levels (Urban Scout, etc.)
│   ├── AchievementBadge.tsx      // Trophy / medal card for unlockable badges
│   └── RewardCard.tsx            // Quest completion victory card with rolling counter
└── leaderboard/
    ├── PlayerCard.tsx            // Podium display card for top 3 players
    └── LeaderboardRow.tsx        // High-density ranking table row with rank numbers
```

### Component Interface Definitions

#### 1. `DineQuestButton`
```typescript
interface DineQuestButtonProps {
  label: string;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  icon?: string;
  iconPosition?: "left" | "right";
  loading?: boolean;
  disabled?: boolean;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}
```

#### 2. `DineQuestCard`
```typescript
interface DineQuestCardProps {
  children: React.ReactNode;
  variant?: "default" | "elevated" | "interactive" | "accent";
  padding?: "none" | "sm" | "md" | "lg";
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}
```

#### 3. `FeaturedQuestCard`
```typescript
interface FeaturedQuestCardProps {
  quest: {
    id: string;
    title: string;
    category: string;
    xp: number;
    distance?: string;
    imageUrl?: string;
    difficulty?: string;
  };
  onPress: () => void;
}
```

#### 4. `QuestCard`
```typescript
interface QuestCardProps {
  quest: {
    id: string;
    title: string;
    category: string;
    xp: number;
    distance?: string;
    imageUrl?: string;
    isCompleted?: boolean;
  };
  onPress: () => void;
}
```

#### 5. `XPProgress`
```typescript
interface XPProgressProps {
  currentXP: number;
  level: number;
  showLabels?: boolean;
  color?: "lime" | "amber";
}
```

#### 6. `LevelBadge`
```typescript
interface LevelBadgeProps {
  level: number;
  size?: "sm" | "md" | "lg";
  showTitle?: boolean;
}
```

#### 7. `AchievementBadge`
```typescript
interface AchievementBadgeProps {
  badge: {
    id?: string;
    name: string;
    description: string;
    icon?: string;
    unlocked: boolean;
    unlockedAt?: string;
  };
  onPress?: () => void;
}
```

#### 8. `LeaderboardRow`
```typescript
interface LeaderboardRowProps {
  rank: number;
  name: string;
  city?: string;
  xp: number;
  isCurrentUser?: boolean;
  onPress?: () => void;
}
```

---

## 4. Phased Implementation Roadmap

The implementation must proceed in 6 sequential, verified phases without breaking backend contracts or existing state synchronization.

### Phase 1: Design Tokens & Shared Component Foundation
- **Target**: Create design token constants (`colors.ts`, `typography.ts`, `spacing.ts`, `radii.ts`) in `mobile/src/constants/theme.ts`.
- **Target Components**: Implement `DineQuestButton`, `DineQuestCard`, `SectionHeader`, `FilterChip`, `SearchBar`, `XPProgress`.
- **Verification**: Type-check and render test harness for all base components.

### Phase 2: Navigation & Discovery Core (Home + Explore)
- **Target**: Redesign `(tabs)/_layout.tsx` to apply the Night Mode / Urban Premium charcoal bar with Electric Lime active states.
- **Target Screens**:
  - `(tabs)/index.tsx` (Home): Implement `FeaturedQuestCard` hero, identity header, and nearby scroller.
  - `(tabs)/explore.tsx` (Explore): Redesign dark MapView, custom lime pins, search bar, and list cards.
- **Verification**: Verify tab switching, search filtering, and map interactions.

### Phase 3: Mission Briefing, Active Tracking & QR Scanner
- **Target Screens**:
  - `quest-details.tsx`: Implement the tactical mission briefing layout with objective checklist.
  - `active-quest.tsx`: Implement the live mission HUD with distance telemetry and scanner launcher.
  - `(tabs)/scan.tsx`: Implement the tactical reticle viewfinder with haptic and audio cues.
- **Verification**: Complete the end-to-end journey from accepting a quest to scanning a test QR code.

### Phase 4: Celebration, Progression & Rewards
- **Target Screens**:
  - `quest-complete.tsx`: Redesign victory celebration screen with rolling gold counter, XP progress bar, and badge showcase.
- **Verification**: Verify server XP sync (`refreshUser()`), streak updates, and route navigation to explore.

### Phase 5: Explorer Dossier & Metropolitan Community
- **Target Screens**:
  - `(tabs)/profile.tsx`: Implement the player identity card, telemetry matrix, and badges trophy cabinet.
  - `(tabs)/community.tsx`: Implement the 3D podium for top 3 explorers, city switcher, and sticky user rank bar.
- **Verification**: Verify live backend leaderboard data rendering and user rank positioning.

### Phase 6: Authentication, Settings, Motion & Accessibility
- **Target Screens**:
  - `login.tsx` & `register.tsx`: Apply Night Mode / Urban Premium aesthetic with keyboard avoiding controls.
  - `settings.tsx` & `account.tsx`: Refine rows, logout dialog, and version info.
- **Global Polish**: Add subtle haptics, spring animations with `react-native-reanimated`, and accessibility label audit.
- **Verification**: Run `npx tsc --noEmit` and `npx expo export --platform web`.

