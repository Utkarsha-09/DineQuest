# DINEQUEST — NIGHT LUXE (V2)
## Master Visual & Product Design Specification
### "Explore. Dine. Discover. Level Up."

---

## 1. Executive Summary & Brand Direction

### 1.1 Product Essence
DineQuest is a **premium city discovery and experiential quest platform**. It transforms the way people experience their city by merging:
1. **Curated Food & Cultural Discovery** (artisanal cafés, iconic restaurants, historic landmarks, secret culinary alleys, nightlife).
2. **Adventure Gaming Progression** (real-world exploration, XP, level milestones, collectible badges, city leaderboards).
3. **Personal Travel Narrative** (a digital journal and passport reflecting the places you've unlocked and the stories you've lived).

### 1.2 The Emotional Core
The previous "Tactical / Urban Premium" direction leaned excessively toward military instrumentation, aeronautic HUDs, surveillance aesthetics, and aggressive uppercase typography. **That direction is discontinued.**

DineQuest is **not**:
- A military or tactical reconnaissance app
- An analytics dashboard or command terminal
- A generic cross-platform template
- A speculative Web3 / crypto gaming UI
- An automated AI placeholder directory

DineQuest **is**:
- **Aspirational & Stylish**: Feels like an editorial lifestyle publication (Kinfolk meets Monocle meets premium adventure travel).
- **Cinematic & Visual**: Real, warm, evocative photography leads every interaction.
- **Welcoming & Human**: Language is encouraging, conversational, and energetic.
- **Delightfully Rewarding**: Game mechanics (XP, leveling, badges) feel earned and collectible, not transactional or noisy.

```
┌─────────────────────────────────────────────────────────────────────────┐
│                       THE CORE EMOTIONAL LOOP                           │
│                                                                         │
│  SEE A PLACE ──► WANT TO GO ──► START A QUEST ──► EXPERIENCE IT        │
│       ▲                                                │                │
│       │                                                ▼                │
│  COMPARE WITH ◄── BUILD YOUR  ◄── COLLECT    ◄── EARN XP &             │
│    YOUR CITY       JOURNEY         BADGES          COMPLETE             │
└─────────────────────────────────────────────────────────────────────────┘
```

### 1.3 Core Product Pillars

| Pillar | Principle | User Sentiment |
| :--- | :--- | :--- |
| **DISCOVER** | Uncover curated spots, hidden gems, and neighborhood secrets. | *"I didn't know this place existed in my city."* |
| **DINE** | Savor great food, specialty drinks, and memorable hospitality. | *"This recommendation is incredible."* |
| **EXPERIENCE** | Take on interactive challenges and local mini-expeditions. | *"We turned lunch into an afternoon adventure."* |
| **QUEST** | Complete real-world goals with clear physical checkpoints. | *"Let's complete the challenge and scan the code."* |
| **REWARD** | Earn authoritative XP, rank up, and unlock status. | *"I just reached Level 3 Explorer."* |
| **JOURNEY** | Build a personal passport of places visited and milestones reached. | *"Look at all the places I've unlocked this month."* |
| **COLLECTION** | Collect beautifully crafted badges representing culinary and cultural tastes. | *"I unlocked the Heritage Hunter badge."* |
| **COMMUNITY** | See top explorers across your city and celebrate shared discovery. | *"I'm #4 on the Aurangabad city leaderboard."* |

---

## 2. Terminology Reset (Strict UI Standards)

Language defines the emotional texture of the application. All mock-military, tactical, and robotic terms are permanently retired in favor of warm, adventurous, consumer-focused language.

### 2.1 Language Conversion Matrix

| Retired / Forbidden Term | Approved Night Luxe Term | UI Context / Placement |
| :--- | :--- | :--- |
| `TACTICAL MISSION` | **Quest** or **Adventure** | Screen headers, cards, badges |
| `SECTOR` / `SECTOR RECON` | **Neighborhood**, **Area**, or **City** | Location tags, filters, headers |
| `DOSSIER` | **Profile** or **Explorer Profile** | Navigation, tab label, screen title |
| `COMMAND HUD` / `HUD` | **Quest Status** or **Your Journey** | In-flight quest banner, active screen |
| `AGENT ID` / `OPERATIVE` | **Explorer** or **Explorer Name** | User identity, profile card, headers |
| `MISSION BRIEFING` | **Quest Details** or **What You'll Do** | Quest details screen, steps section |
| `OPTICAL SENSORS` / `SCAN RETICLE` | **Camera** or **QR Scanner** | Scanner screen, permission modals |
| `ACTIVE STANDINGS` / `VANGUARD` | **City Leaderboard** | Community screen, ranking tables |
| `COMMISSION PROTOCOL` | **Start Quest** / **Begin Adventure** | Primary call-to-action buttons |
| `TELEMETRY SCANNING` | **Discovering nearby quests...** | Loading spinners, pull-to-refresh |
| `TRANSMISSION FAILURE` | **Unable to connect** | Network error states, offline banners |
| `SECTOR OFFLINE` | **No quests nearby** | Empty state titles |
| `CLIENT TELEMETRY` / `TERMINAL` | **App Settings** / **Account Details** | Settings and account screens |
| `SESSION TERMINATION` | **Log Out** | Account action button |
| `COORDINATES [19.8762° N]` | **Distance (e.g. 1.2 km away)** | Card metadata, location indicators |
| `COMMENCE MISSION` | **Start Quest** or **Explore Place** | Featured hero cards, list item buttons |

### 2.2 Tone of Voice Guidelines
- **Active & Encouraging**: "Ready for tonight's adventure?", "Great choice. Here is what to do next."
- **Human & Cultured**: Speak like an in-the-know local friend, not an automated drone or a bureaucratic system.
- **Understated Confidence**: Let real photos and clear typography carry the experience. Avoid punctuation shouting (`!!!`) or hyper-gamified sirens.

---

## 3. Visual Foundation & Color Tokens

The color palette shifts from cold blue-charcoal and harsh neon into a **rich, warm, organic night aesthetic**. Warm charcoal backgrounds provide deep contrast, warm white text delivers effortless legibility, and refined lime and gold accents highlight action and accomplishment.

```
Canvas (#0B0B0A) ──► Elevated (#111110) ──► Surface (#171715) ──► Card (#1E1E1B)
        │
        ├── Text Primary: Warm White (#F5F1E8)
        ├── Text Secondary: Warm Linen (#B2AEA4)
        ├── Primary Accent: DineQuest Lime (#CFFF3F)  [5% Signal Only]
        └── Reward Accent: Quest Gold (#F5B942)       [Milestones & XP]
```

### 3.1 Color Palette Specification

| Token Name | Hex Value | RGBA | Role & Application |
| :--- | :--- | :--- | :--- |
| `bg.canvas` | `#0B0B0A` | `rgba(11, 11, 10, 1)` | Root app background; deepest negative space. |
| `bg.secondary` | `#111110` | `rgba(17, 17, 16, 1)` | Grouped screen sections, list backdrops, tab bar base. |
| `surface.card` | `#171715` | `rgba(23, 23, 21, 1)` | Primary cards, modal backgrounds, search bars. |
| `surface.elevated` | `#1E1E1B` | `rgba(30, 30, 27, 1)` | Interactive chips, pressed states, floating pills, tooltips. |
| `text.primary` | `#F5F1E8` | `rgba(245, 241, 232, 1)` | Warm white. Screen titles, place names, primary headings. |
| `text.secondary` | `#B2AEA4` | `rgba(178, 174, 164, 1)` | Warm linen. Subtitles, body copy, descriptions, venue types. |
| `text.muted` | `#77756F` | `rgba(119, 117, 111, 1)` | Warm stone. Captions, inactive icons, timestamps, distance. |
| `text.inverse` | `#0B0B0A` | `rgba(11, 11, 10, 1)` | Dark text used on Lime (`#CFFF3F`) or Gold (`#F5B942`) buttons. |
| `accent.lime` | `#CFFF3F` | `rgba(207, 255, 63, 1)` | **DineQuest Lime**. Primary CTAs, active tab icon, scanner reticle. |
| `accent.limePressed` | `#B5E62A` | `rgba(181, 230, 42, 1)` | Pressed state for lime CTAs. |
| `accent.gold` | `#F5B942` | `rgba(245, 185, 66, 1)` | **Quest Gold**. XP badges, streak flame, rank #1, level rewards. |
| `accent.goldMuted` | `#7A5B1E` | `rgba(122, 91, 30, 1)` | Subtle gold borders, unlocked milestone backgrounds. |
| `accent.olive` | `#747A42` | `rgba(116, 122, 66, 1)` | Optional botanical/outdoor tag background, natural accents. |
| `accent.warm` | `#D8A45E` | `rgba(216, 164, 94, 1)` | Optional warm bronze for heritage, culture, and architecture tags. |
| `status.success` | `#34D399` | `rgba(52, 211, 153, 1)` | Verification success, completed checkmark. |
| `status.danger` | `#EF4444` | `rgba(239, 68, 68, 1)` | Error messages, abandon quest modal, destructive logout. |
| `border.subtle` | `#262622` | `rgba(38, 38, 34, 1)` | 1px card boundaries, section dividers, search bar outlines. |
| `border.strong` | `#3D3D36` | `rgba(61, 61, 54, 1)` | Selected chip borders, focused inputs, active list item borders. |

### 3.2 Strict Accent Usage Rules (The 85/10/5 Rule)
1. **85% Organic Warm Dark Base**: Canvas (`#0B0B0A`), cards (`#171715`), and warm white/linen typography.
2. **10% Photographic & Cultural Color**: Food, cafes, heritage sites, and streetscapes provide rich visual warmth.
3. **5% Lime & Gold Signal**:
   - **Lime (`#CFFF3F`)**: Strictly for the primary button on a screen, the active bottom tab indicator, and the active quest scanner reticle.
   - **Gold (`#F5B942`)**: Strictly for XP point values (`+250 XP`), streak days, badges, and #1 leaderboard position.
   - **NEVER** flood the screen with neon lime borders, glowing halos, lime headings, and lime icons all at once.

---

## 4. Typography Hierarchy & Rules

Typography shifts from harsh, monospace military telemetry to **elegant, refined, high-editorial proportions**.

```
Display (34px / Bold / Refined)
H1 (26px / Bold / Clean)
H2 (20px / SemiBold / Open)
H3 (16px / SemiBold)
Body Large (16px / Regular / 1.5 Line-Height)
Body (14px / Regular / 1.45 Line-Height)
Caption / Meta (12px / Medium / Warm Muted)
Uppercase Micro (10px / Bold / +0.8 Tracking / Tiny Badges Only)
```

### 4.1 Type Scale Specification

| Level | Size | Line Height | Weight | Tracking | Usage |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Display** | 34px | 40px | 800 (Bold) | -0.6px | Hero headlines, major celebration titles |
| **H1** | 26px | 32px | 700 (Bold) | -0.4px | Screen titles, venue names on detail pages |
| **H2** | 20px | 26px | 600 (SemiBold) | -0.2px | Section titles ("Tonight's Adventure", "Popular Near You") |
| **H3** | 16px | 22px | 600 (SemiBold) | 0px | Card titles, modal titles, leaderboard player names |
| **Body Large** | 16px | 24px | 400 (Regular) | 0px | Lead paragraphs, quest story introductions |
| **Body** | 14px | 20px | 400 (Regular) | 0px | Standard descriptions, instructions, step details |
| **Body Small** | 13px | 18px | 400 (Regular) | 0px | Secondary captions, distance labels, venue categories |
| **Meta / Tag** | 11px | 14px | 600 (SemiBold) | +0.4px | Category pills, timestamp metadata, distance tags |
| **Micro Caps** | 10px | 13px | 700 (Bold) | +0.8px | Uppercase section markers ("FEATURED", "LEVEL 2") |
| **Stat Display**| 28px | 32px | 800 (Bold) | -0.5px | Numerical values (XP total, Quest count, Rank #) |

### 4.2 Uppercase Usage Boundary
- **Allowed in Uppercase**: Short badges (e.g. `FEATURED`, `NEW BADGE`), category chips (`CAFÉ`, `HERITAGE`), and micro-labels (`TOTAL XP`).
- **Strictly Forbidden in Uppercase**: Entire sentences, card descriptions, mission step instructions, button sentences, and general paragraph copy.

---

## 5. Shape Language, Spacing & Layout

The app must feel **open, architectural, and breathable**, not a cramped stack of heavy rounded blocks.

### 5.1 Geometry & Radii

```
Small (6px)     ──► Tags, chips, status pills
Medium (10px)   ──► Standard cards, search bar, list items, buttons
Large (14px)    ──► Large hero plates, bottom sheets, quest complete modal
Full (999px)    ──► Category pills, circular avatar frames, streak badges
```

- **Avoid**: Universal 24–32px pill containers for every element.
- **Subtle Edges**: Card borders use `1px solid #262622` (subtle contrast) rather than glowing lime borders.
- **Surface Separation**: Separate sections with **spacing and subtle tonal shifts** (`#0B0B0A` to `#171715`) rather than nested border boxes.

### 5.2 Spacing System (8-Point Base)

| Token | Value | Applied To |
| :--- | :--- | :--- |
| `spacing.xxs` | 4px | Internal icon-to-text spacing, micro-chip padding |
| `spacing.xs` | 8px | Gap between chips, title-to-subtitle spacing |
| `spacing.sm` | 12px | Card internal padding (compact), button vertical padding |
| `spacing.md` | 16px | Standard screen horizontal margin, card interior padding |
| `spacing.lg` | 24px | Section-to-section vertical gap |
| `spacing.xl` | 32px | Major component separation (Hero to Next Section) |
| `spacing.xxl` | 48px | Empty state padding, celebratory modal breathing room |

---

## 6. Photography-First Direction

Photography is DineQuest's primary visual differentiator. Users should look at a screen and immediately crave the dish, admire the architectural detail, or picture themselves at the café.

```
┌─────────────────────────────────────────────────────────────────────────┐
│                    CINEMATIC HERO PHOTOGRAPHY PLATE                     │
│                                                                         │
│  [ Full-Bleed 16:9 Photography: Artisanal Pour-Over / Warm Cafe ]       │
│  ┌───────────────────────────────────────────────────────────────────┐  │
│  │ Subtle dark gradient overlay: rgba(11,11,10,0) to rgba(11,11,10,0.85)│
│  │                                                                   │  │
│  │ [FEATURED]  [+250 XP]                                             │  │
│  │ The Hidden Cup                                                    │  │
│  │ Café · 1.2 km away                                                │  │
│  │ Discover one of the city's most loved hidden cafés.               │  │
│  │ [ Start Quest ──► ]                                               │  │
│  └───────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────┘
```

### 6.1 Photography Guidelines
1. **Curated Subjects**:
   - Steaming bowls of authentic local cuisine, hand-poured specialty coffee, rustic wooden tables.
   - Sun-dappled stone heritage gates, historic cave carvings, bustling twilight street food markets.
   - Authentic, candid moments of people laughing, dining, and clinking glasses.
2. **Atmosphere & Grading**: Warm shadows, golden-hour amber highlights, rich midtones. Avoid sterile white-backdrop stock images or cold blue corporate photography.
3. **Legibility Scrims**: Always place an organic multi-stop vertical gradient scrim under text overlaying photos:
   - `transparent` (top) to `rgba(11, 11, 10, 0.4)` (mid) to `rgba(11, 11, 10, 0.92)` (bottom).
4. **Graceful Placeholders**: If an image is loading or unavailable:
   - Display a warm textured charcoal surface (`#171715`) with a subtle category icon (`cafe`, `restaurant`, `map`) in muted gold (`#F5B942`).
   - Never show broken image icons, flat purple blocks, or abrasive raw gray squares.

---

## 7. Reusable Component Architecture & Visual Guidelines

All existing components in `mobile/src/components/dinequest/` are preserved and visually aligned to Night Luxe V2.

### 7.1 Component Style Matrix

| Component | Visual Specification (Night Luxe V2) | Key Tokens |
| :--- | :--- | :--- |
| **`DineQuestButton`** | • `primary`: Background `#CFFF3F`, text `#0B0B0A` (Bold), radius 10px.<br>• `secondary`: Surface `#1E1E1B`, border `#3D3D36`, text `#F5F1E8`.<br>• `ghost`: Transparent, text `#CFFF3F` or `#B2AEA4`.<br>• `destructive`: Surface `#261214`, border `#7A1E24`, text `#EF4444`. | `accent.lime`, `text.inverse`, `Radii.md` |
| **`DineQuestCard`** | Background `#171715`, border 1px `#262622`, radius 10px. No harsh drop shadows; uses subtle surface tonal difference. | `surface.card`, `border.subtle` |
| **`FeaturedQuestCard`** | Height 300–320px. 100% photographic background with dual-stop bottom scrim. Prominent place title (22px), distance meta, reward pill (`#F5B942`), and clean "Start Quest →" trigger. | `border.subtle`, `Radii.lg` |
| **`QuestCard`** | Horizontal layout: 80x80px rounded photo on left, title + category + distance in middle, XP pill (`+150 XP`) on right. Clean, understated, scannable. | `surface.card`, `border.subtle` |
| **`XPProgress`** | Track background `#1E1E1B` (height 6px, radius 999px). Active fill is smooth gradient from `#CFFF3F` to `#F5B942`. Crisp level labels above. | `accent.lime`, `accent.gold` |
| **`LevelBadge`** | Warm charcoal pill (`#1E1E1B`), subtle gold border (`#7A5B1E`), gold crown/star icon, text `LEVEL X` in warm white. | `accent.gold`, `text.primary` |
| **`AchievementBadge`** | Circular metal coin token (48–56px) in dark charcoal with embossed gold or warm bronze icon. Subtle gold ring border when unlocked. | `accent.gold`, `Radii.full` |
| **`QuestMeta`** | Inline row: Category pill (e.g. `Café`), bullet dot `·`, distance (`1.2 km`), difficulty (`Easy`). Uses `text.muted` and `text.secondary`. | `text.secondary`, `text.muted` |
| **`SectionHeader`** | Bold section title (20px, `#F5F1E8`), optional subtitle (`#B2AEA4`), optional right action ("SEE ALL →" in `#CFFF3F`). | `text.primary`, `Typography.h2` |
| **`SearchBar`** | Height 46px, background `#171715`, border 1px `#262622`, search icon in `#77756F`, placeholder "Search places, food, or quests...". Radius 10px. | `surface.card`, `border.subtle` |
| **`FilterChip`** | Horizontal rail item. Inactive: `#171715`, text `#B2AEA4`. Active: `#CFFF3F`, text `#0B0B0A` (Bold). Radius 999px. | `accent.lime`, `text.inverse` |
| **`LeaderboardRow`** | Height 64px, surface `#171715`, 1px border. Rank number on left (#1 in `#F5B942`, #2 in `#C0C0C0`, #3 in `#CD7F32`), player avatar, explorer name, XP value. | `accent.gold`, `surface.card` |
| **`MissionProgress`** | Progress step tracker. Active steps filled in Lime (`#CFFF3F`), completed steps in Gold (`#F5B942`), upcoming in `#262622`. | `accent.lime`, `accent.gold` |
| **`RewardCard`** | Celebratory card with gold accent ring, bold `+250 XP` in 28px gold text, glowing milestone badge, and warm congratulatory copy. | `accent.gold`, `surface.elevated` |

---

## 8. Screen-by-Screen UX & Visual Specifications

### 8.1 Screen 1: Home (`mobile/src/app/(tabs)/index.tsx`)
**Concept**: "Your City, Your Adventure" — An inviting, editorial gateway to local exploration.

```
┌────────────────────────────────────────────────────────┐
│  GOOD EVENING                                     [🔥3]│
│  Mudassir Khan                                     [●] │
│  AURANGABAD · ACTIVE                                   │
│                                                        │
│  TONIGHT'S ADVENTURE                                   │
│  ┌──────────────────────────────────────────────────┐  │
│  │ [ PHOTOGRAPHY: COZY AMBIENT CAFE ]               │  │
│  │                                                  │  │
│  │ [FEATURED]                            +250 XP    │  │
│  │ The Hidden Cup                                   │  │
│  │ Café · 1.2 km away                               │  │
│  │ Discover one of the city's most loved hidden     │  │
│  │ cafés.                                           │  │
│  │                                                  │  │
│  │ Start Quest ───────────────────────────────►     │  │
│  └──────────────────────────────────────────────────┘  │
│                                                        │
│  YOUR JOURNEY                                          │
│  ┌──────────────────────────────────────────────────┐  │
│  │ LEVEL 2 EXPLORER                          250 XP │  │
│  │ [═════════════════════────────────] 250 / 500 XP │  │
│  │ 2 Quests Done    ·   150 Score   ·   3 Badges    │  │
│  └──────────────────────────────────────────────────┘  │
│                                                        │
│  DISCOVER NEARBY                        EXPLORE MAP →  │
│  [All]  [Cafés]  [Food]  [Heritage]  [Outdoors]        │
│                                                        │
│  ┌──────────────────────────────────────────────────┐  │
│  │ [IMG]  Biryani Trail                     +200 XP │  │
│  │        Restaurant · 1.4 km                       │  │
│  └──────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────┐  │
│  │ [IMG]  Old City Gate Walk                +150 XP │  │
│  │        Heritage · 2.1 km                         │  │
│  └──────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────┘
```

#### Content Sections in Order:
1. **Header & Status**:
   - Time-sensitive greeting: `"Good morning"`, `"Good afternoon"`, `"Good evening"`.
   - Explorer name from backend `UserContext` (`user.name` or `"Explorer"`).
   - Streak pill (`🔥 3 Days`) with subtle amber border.
   - Profile avatar trigger leading to `profile.tsx`.
   - Location tag: City name (e.g. `AURANGABAD`) with small location icon.
2. **Tonight's Adventure (Featured Quest Hero)**:
   - High-impact photographic card (`FeaturedQuestCard`).
   - Powered exclusively by real quest data from `GET /api/quests`.
   - If loading: Clean scanning card with subtle loader.
   - If empty/error: Elegant message: *"No active quests in your area. Check back soon or explore the map."* (No fabricated fallback data).
3. **Your Journey (Snapshot)**:
   - Level indicator (`LEVEL 2 EXPLORER`) in gold.
   - Clean horizontal XP progress bar towards next level.
   - Compact metrics: Total Quests completed, Adventure Score, Streak.
4. **Discover Nearby**:
   - Section header with clear "EXPLORE MAP →" link.
   - Horizontal category chips: `All`, `Cafés`, `Dining`, `Heritage`, `Nightlife`.
   - Vertical stack of real quest cards (`QuestCard`).

---

### 8.2 Screen 2: Explore (`mobile/src/app/(tabs)/explore.tsx`)
**Concept**: "Discover Places" — Seamless transition between a live interactive city map and curated discovery cards.

```
┌────────────────────────────────────────────────────────┐
│  EXPLORE                                               │
│  Find places, food, and quests in Aurangabad           │
│                                                        │
│  [🔍 Search places or quests...                      ] │
│                                                        │
│  [All]  [Cafés]  [Dining]  [Heritage]  [Culture]       │
│                                                        │
│  ┌──────────────────────────────────────────────────┐  │
│  │                                                  │  │
│  │            INTERACTIVE CITY MAP                  │  │
│  │         [📍 Cafe Aroma]   [📍 Heritage Gate]      │  │
│  │                                                  │  │
│  └──────────────────────────────────────────────────┘  │
│                                                        │
│  3 QUESTS IN AURANGABAD                                │
│                                                        │
│  ┌──────────────────────────────────────────────────┐  │
│  │ [ PHOTO ]  Cafe Aroma                   +100 XP  │  │
│  │            Café · Aurangabad                     │  │
│  │            Taste artisanal brews & unlock XP.    │  │
│  │            Explore Quest →                       │  │
│  └──────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────┘
```

#### Visual Rules:
- **Search Bar**: Sleek 46px input with `#171715` surface, warm linen placeholder.
- **Map Container**: Deep charcoal map styling (Night map pins in Lime `#CFFF3F` and Gold `#F5B942`).
- **Cards Hierarchy**: Image (prominent) → Place Name → Quest Reward (`+100 XP`) → Distance & City → Action ("Explore Quest →").
- **Empty State**: *"No places found matching your search. Try resetting your filter."*

---

### 8.3 Screen 3: Quest Details (`mobile/src/app/quest-details.tsx`)
**Concept**: An inspiring travel magazine article for a real-world destination.

```
┌────────────────────────────────────────────────────────┐
│  [ < BACK ]                              [ SHARE ]     │
│                                                        │
│  ┌──────────────────────────────────────────────────┐  │
│  │                                                  │  │
│  │         EXPANSIVE VENUE PHOTOGRAPHY              │  │
│  │                                                  │  │
│  └──────────────────────────────────────────────────┘  │
│                                                        │
│  The Hidden Cup                                        │
│  Café · Aurangabad · 1.2 km away                       │
│                                                        │
│  REWARD                                                │
│  ┌──────────────────────────────────────────────────┐  │
│  │  +250 XP   ·   CAFE EXPLORER BADGE UNLOCK        │  │
│  └──────────────────────────────────────────────────┘  │
│                                                        │
│  ABOUT THIS QUEST                                      │
│  Tucked away in the quiet lanes of Aurangabad, this     │
│  roastery serves single-origin coffees crafted by      │
│  passionate local baristas.                            │
│                                                        │
│  WHAT YOU'LL DO                                        │
│  1. Visit The Hidden Cup in person.                    │
│  2. Order any signature beverage or item.              │
│  3. Locate the DineQuest QR stand and scan to unlock.  │
│                                                        │
│  ┌──────────────────────────────────────────────────┐  │
│  │ [ START QUEST                                  ] │  │
│  └──────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────┘
```

#### Guidelines:
- Header photo occupies top 35% of the screen with smooth bottom fade.
- "WHAT YOU'LL DO" replaces "MISSION DIRECTIVES" or "TACTICAL BRIEFING".
- Steps are formatted as clean numbered items with warm linen body copy.
- Primary CTA at the bottom: **"START QUEST"** in full-width Lime (`#CFFF3F`).

---

### 8.4 Screen 4: Active Quest (`mobile/src/app/active-quest.tsx`)
**Concept**: "Your Quest" — An encouraging companion while you are on-site at the venue.

```
┌────────────────────────────────────────────────────────┐
│  CURRENT QUEST                               [ QUIT ]  │
│  The Hidden Cup                                        │
│                                                        │
│  STATUS                                                │
│  ┌──────────────────────────────────────────────────┐  │
│  │  ON SITE AT VENUE                         STEP 2 │  │
│  │  [════════════════════════════════─────────]     │  │
│  └──────────────────────────────────────────────────┘  │
│                                                        │
│  CURRENT OBJECTIVE                                     │
│  Locate the DineQuest counter display at The Hidden    │
│  Cup and scan the QR code to complete your quest.      │
│                                                        │
│  REWARD ON COMPLETION                                  │
│  +250 XP  ·  Cafe Explorer Badge                       │
│                                                        │
│  ┌──────────────────────────────────────────────────┐  │
│  │ [ 📷 SCAN QR CODE TO COMPLETE                  ] │  │
│  └──────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────┘
```

#### Guidelines:
- Clean, focused layout without distracting HUD telemetry or radar graphics.
- Step progress bar shows clear movement towards completion.
- Big, inviting primary CTA: **"SCAN QR CODE TO COMPLETE"** in Lime.

---

### 8.5 Screen 5: QR Scanner (`mobile/src/app/(tabs)/scan.tsx`)
**Concept**: "Scan Quest" — Modern, unobtrusive optical check-in.

```
┌────────────────────────────────────────────────────────┐
│  [ X ]               SCAN QUEST                        │
│                                                        │
│                                                        │
│                 ┌                  ┐                   │
│                                                        │
│                        [+]                             │
│                                                        │
│                 └                  ┘                   │
│                                                        │
│         Point your camera at the DineQuest             │
│         QR code at the partner venue.                  │
│                                                        │
│  [ ⚡ TORCH ]                             [ MANUAL ]    │
└────────────────────────────────────────────────────────┘
```

#### Guidelines:
- Camera viewfinder covers the background.
- Clean, minimal 2px corner brackets in Lime (`#CFFF3F`).
- Understated white/warm-linen instructional copy below the viewfinder.
- No military targeting crosshairs, coordinate readouts, or simulated radar lines.

---

### 8.6 Screen 6: Quest Complete (`mobile/src/app/quest-complete.tsx`)
**Concept**: The high-satisfaction celebration moment of DineQuest.

```
┌────────────────────────────────────────────────────────┐
│                                                        │
│                        ✨                              │
│                  QUEST COMPLETE                        │
│                  The Hidden Cup                        │
│                                                        │
│                     +250 XP                            │
│                                                        │
│  ┌──────────────────────────────────────────────────┐  │
│  │ LEVEL 2 UNLOCKED!                                │  │
│  │ [══════════════════════════════════════════]     │  │
│  │ 250 / 500 XP to Level 3                          │  │
│  └──────────────────────────────────────────────────┘  │
│                                                        │
│  NEW BADGE UNLOCKED                                    │
│  ┌──────────────────────────────────────────────────┐  │
│  │   [☕]  CAFE EXPLORER                            │  │
│  │         Unlocked at The Hidden Cup               │  │
│  └──────────────────────────────────────────────────┘  │
│                                                        │
│  ┌──────────────────────────────────────────────────┐  │
│  │ [ CONTINUE EXPLORING                           ] │  │
│  └──────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────┘
```

#### Experience Sequence:
1. **Sound/Haptic**: Crisp celebration haptic trigger.
2. **Reveal**:
   - Header: `"QUEST COMPLETE"` in bold warm white.
   - Venue Name in refined subtitle typography.
   - Large Gold XP Counter: `+250 XP` with gentle bounce animation.
3. **Level Up Progress**: XP bar fills dynamically, showing progress toward next level.
4. **Badge Card**: If a badge was unlocked, displays the collectible badge token with gold accent border.
5. **Action**: Full-width button: **"CONTINUE EXPLORING"** returning user to Home or Explore.

---

### 8.7 Screen 7: Profile (`mobile/src/app/(tabs)/profile.tsx`)
**Concept**: "Explorer Passport & Dossier" — Your personalized identity and accomplishments.

```
┌────────────────────────────────────────────────────────┐
│  EXPLORER PROFILE                           [ ⚙️ ]     │
│                                                        │
│  ┌──────────────────────────────────────────────────┐  │
│  │   [MK]   Mudassir Khan                           │  │
│  │          Level 2 Explorer · Aurangabad           │  │
│  │                                                  │  │
│  │   250 XP         2 Quests        🔥 3 Days       │  │
│  │   Total Score    Completed       Streak          │  │
│  └──────────────────────────────────────────────────┘  │
│                                                        │
│  YOUR COLLECTION (3 BADGES)                            │
│  ┌──────────────────────────────────────────────────┐  │
│  │  [☕] Cafe Explorer     [🏛️] City Scout         │  │
│  │  [🌙] Night Owl         [🔒] Foodie (Locked)     │  │
│  └──────────────────────────────────────────────────┘  │
│                                                        │
│  YOUR JOURNEY                                          │
│  • The Hidden Cup · Completed Yesterday                │
│  • Cafe Aroma · Completed 3 days ago                   │
│                                                        │
│  CITY RANKING                                          │
│  #4 in Aurangabad Explorer Leaderboard                 │
└────────────────────────────────────────────────────────┘
```

#### Guidelines:
- Clean identity header with initials or profile image.
- Three key stats side-by-side: `Total XP`, `Quests Completed`, `Streak`.
- **Your Collection**: Grid of earned badges (clean metallic/gold finish for earned, muted outline for locked).
- **Your Journey**: Chronological list of completed quests functioning like a city passport.
- Remove all mentions of "Agent ID", "Operative Status", or "Tactical History".

---

### 8.8 Screen 8: Community (`mobile/src/app/(tabs)/community.tsx`)
**Concept**: "City Leaderboard" — Celebrating the most active explorers in your city.

```
┌────────────────────────────────────────────────────────┐
│  CITY LEADERBOARD                                      │
│  Aurangabad · Top Explorers This Month                 │
│                                                        │
│  [ GLOBAL ]                      [ AURANGABAD (Active)]│
│                                                        │
│               TOP EXPLORERS                            │
│                                                        │
│         🥈 #2              🥇 #1             🥉 #3     │
│        Rahul K.          Sarah M.          Zaid S.     │
│        1,450 XP          1,850 XP          1,200 XP    │
│                                                        │
│  RANKINGS                                              │
│  ┌──────────────────────────────────────────────────┐  │
│  │ 4   [MK] Mudassir Khan (You)             250 XP  │  │  <-- Highlighted
│  ├──────────────────────────────────────────────────┤  │
│  │ 5   [AK] Amit K.                         210 XP  │  │
│  ├──────────────────────────────────────────────────┤  │
│  │ 6   [PS] Priya S.                        190 XP  │  │
│  └──────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────┘
```

#### Guidelines:
- Podium layout for Top 3 with Gold (`#F5B942`), Silver (`#C0C0C0`), and Bronze (`#CD7F32`) medals.
- Current user row is gently highlighted with `#1E1E1B` surface and 1px `#CFFF3F` border.
- Real backend rankings from `GET /api/users/leaderboard` or `user.ranking`.
- No tactical terms like "Sector Vanguard" or "Combat Standings".

---

### 8.9 Screen 9: Settings & Account (`settings.tsx` & `account.tsx`)
**Concept**: Clear, premium consumer controls.

```
┌────────────────────────────────────────────────────────┐
│  SETTINGS                                              │
│                                                        │
│  ACCOUNT                                               │
│  • Explorer Profile                                 >  │
│  • City & Sector Preferences                        >  │
│                                                        │
│  NOTIFICATIONS                                         │
│  • New Quests Nearby                             [ON]  │
│  • Streak & Milestone Reminders                  [ON]  │
│                                                        │
│  ABOUT                                                 │
│  • Version 2.0.0 (Night Luxe)                          │
│  • Privacy Policy                                   >  │
│  • Terms of Service                                 >  │
│                                                        │
│  [ LOG OUT                                           ] │
└────────────────────────────────────────────────────────┘
```

#### Guidelines:
- Standard iOS/Android grouped table list style with `#171715` surface.
- Clean typography and native switch toggles.
- Red destructive button for Log Out (`#EF4444` on `#261214`), not "Terminate Session Protocol".

---

## 9. Bottom Tab Navigation Architecture

The 5 core tabs are preserved with refined, minimal visual styling.

```
┌─────────────────────────────────────────────────────────────────────────┐
│     [⌂]           [◎]             [  📷  ]           [★]          [👤]   │
│    Home         Explore             SCAN          Community     Profile │
└─────────────────────────────────────────────────────────────────────────┘
```

1. **Tab Bar Surface**: `#111110` with a 1px top border of `#262622`.
2. **Active Tab**: Icon and label highlighted in **DineQuest Lime (`#CFFF3F`)**.
3. **Inactive Tab**: Icon and label in warm muted stone (`#77756F`).
4. **Center SCAN Button**:
   - Elevated circular button (52x52px) with subtle lime border.
   - Camera icon in warm white.
   - Clean, modern, and prominent without looking like an armored military button.

---

## 10. Empty, Loading, and Error States

Every state must feel intentional, polite, and polished.

| State | Approved Copy & Visual | Prohibited Legacy Copy |
| :--- | :--- | :--- |
| **Loading Quests** | Activity indicator in `#CFFF3F` + *"Discovering nearby quests..."* | *"Scanning sector telemetry..."* |
| **No Quests in Category** | Compass icon + *"No quests in this category"* + *"Try exploring all categories or check back soon."* | *"Zero missions found in sector."* |
| **Search No Results** | Search icon + *"No places match your search"* + *"Try searching for a different dish or place name."* | *"Optical query returned null."* |
| **Network Error** | Cloud-offline icon + *"Unable to connect to DineQuest"* + *"Check your connection and tap to retry."* | *"Transmission failure: Sector offline."* |
| **Camera Permission** | Camera icon + *"Camera Access Needed"* + *"Allow camera access to scan QR codes at venues."* | *"Optical sensor feed unauthorized."* |
| **Empty Badges** | Medal outline + *"Your collection starts here"* + *"Complete your first quest to unlock a badge."* | *"Zero accolades earned."* |

---

## 11. Animation, Motion & Haptics

1. **Spring Physics**: Cards and buttons use natural spring physics (`damping: 18`, `stiffness: 140`) instead of mechanical linear easing.
2. **Photo Reveal**: When quest detail images load, they fade in over 250ms with subtle scale from 1.02 to 1.0.
3. **Reward Count-Up**: On the Quest Complete screen, the XP count transitions smoothly from `+0` to `+250` over 600ms.
4. **Haptic Feedback**:
   - Light impact when switching categories or tapping buttons.
   - Medium impact when initiating a quest.
   - Success haptic notification when a QR code verifies successfully.

---

## 12. Accessibility & Responsive Standards

1. **Contrast Ratios (WCAG AAA)**:
   - Primary text (`#F5F1E8`) on Canvas (`#0B0B0A`): **18.2:1** (Passes AAA).
   - Secondary text (`#B2AEA4`) on Card (`#171715`): **8.4:1** (Passes AAA).
   - Lime (`#CFFF3F`) with Inverse text (`#0B0B0A`): **16.1:1** (Passes AAA).
2. **Touch Targets**: All buttons, chips, and icons have a minimum tappable area of **44 × 44 pt**.
3. **Text Scaling**: Avoid fixed-height containers that clip text when users increase OS font size.
4. **Safe Area Insets**: All top headers and bottom navigation strictly observe `react-native-safe-area-context`.

---

## 13. Examples of Correct vs. Incorrect UI (Visual Audit)

```
┌───────────────────────────────────────────────────────────────────────────┐
│                           DO (NIGHT LUXE V2)                              │
├───────────────────────────────────────────────────────────────────────────┤
│ • "The Hidden Cup · Café · 1.2 km away"                                   │
│ • "Start Quest →" button in Lime (#CFFF3F) with black text                │
│ • Warm charcoal cards (#171715) with subtle 1px border (#262622)          │
│ • Real photography with warm golden-hour lighting and scrim               │
│ • "City Leaderboard · Aurangabad"                                         │
│ • "What you'll do: Visit the venue, order your favorite dish..."          │
│ • "+250 XP" in elegant Gold typography (#F5B942)                          │
└───────────────────────────────────────────────────────────────────────────┘

┌───────────────────────────────────────────────────────────────────────────┐
│                      DON'T (RETIRED TACTICAL DIRECTION)                   │
├───────────────────────────────────────────────────────────────────────────┤
│ • "MISSION DIRECTIVE 09: SECTOR RECONNAISSANCE"                           │
│ • Glowing lime borders on every single card and container                 │
│ • "COMMENCE COMMISSION PROTOCOL"                                          │
│ • Monospace coordinate strings: "LAT 19.8762 N // LNG 75.3433 E"          │
│ • Radar sweep graphics, surveillance reticles, HUD telemetry              │
│ • Fake placeholder fallback quests ("featured-fallback") presented as real│
│ • Entire paragraphs rendered in uppercase bold type                       │
│ • Saturated electric purple buttons or neon glowing halos                 │
└───────────────────────────────────────────────────────────────────────────┘
```

---

## 14. Phased Implementation Roadmap

When approved to implement code changes, the transition to Night Luxe V2 will follow this orderly sequence:

1. **Phase 1: Token & Theme Refresh**: Update `constants/tokens.ts` with Night Luxe V2 palette and typography rules.
2. **Phase 2: Shared Component Harmonization**: Refine `mobile/src/components/dinequest/` buttons, cards, badges, and progress bars.
3. **Phase 3: Home & Explore Screens**: Update Home layout, hero section, and category discovery to Night Luxe standards.
4. **Phase 4: Quest Details & Active Quest**: Clean up language, directive steps, and photo presentations.
5. **Phase 5: Scanner & Celebration**: Refine QR scanner reticle and polish the Quest Complete reward reveal.
6. **Phase 6: Profile & Community**: Align Explorer Dossier to "Player + Traveler + Explorer" and polish City Leaderboard.
7. **Phase 7: Settings, Account & Final Polish**: Ensure consistent consumer-grade experience across all utility flows.

---
*Specification created and locked in `docs/DINEQUEST_NIGHT_LUXE_V2.md`.*

