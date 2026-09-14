# DINEQUEST UI DESIGN SYSTEM
## Night Mode / Urban Premium — Version 2.0 (Design Specification)

---

## 1. Brand Identity

### Product Essence
> **"Turn your city into an adventure."**

DineQuest bridges real-world urban exploration with cinematic gaming progression. Unlike traditional coupon, delivery, or directory apps, DineQuest frames local dining, cafe culture, architectural discovery, and nightlife as tactical, rewarding quests. 

### Visual Brand Pillars
1. **Urban Premium**: Gritty, refined, and confident. Near-black charcoal and graphite surfaces with crisp architectural lines evoke modern metropolitan nights.
2. **Cinematic Realism**: Full-bleed, high-contrast urban and culinary photography takes center stage. No cartoonish clip art, generic flat vectors, or purple tech gradients.
3. **Tactical Gaming Progression**: XP bars, military/aeronautic-inspired status badges, coordinates, and real-time mission telemetry make the explorer feel like an operative traversing an open-world sandbox.
4. **Deliberate Minimalism**: Aggressively decluttered interfaces where typography, generous negative space, and razor-sharp 1px structural dividers communicate luxury and precision.

### Departure from Legacy Design
| Dimension | Legacy Explorer App | Urban Premium (v2.0) |
| :--- | :--- | :--- |
| **Dominant Color** | Saturated electric purple (`#8B2CFF`, `#29103D`) | Charcoal / Deep Obsidian (`#0A0B0D`, `#121418`) |
| **Accent Hue** | Soft lavender / purple glowing borders | High-visibility **Electric Lime** (`#D4FF00`) |
| **Secondary Accent**| Vibrant orange / violet gradients | Subtle **Telemetry Amber** (`#FFB800`) |
| **Card Geometry** | Generic bubbly rounded cards (`borderRadius: 20–24`) | Engineered, structural radii (`borderRadius: 8–12px`) |
| **Card Surfaces** | Solid purple-tinted boxes with thick borders | Translucent dark graphite surfaces with subtle 1px border strokes |
| **Mood** | Casual college prototype / gamified toy | Premium lifestyle explorer / sleek tactical adventure companion |

---

## 2. Visual Principles

1. **High Contrast, Low Fatigue**: The dark theme is anchored on rich obsidian and charcoal surfaces rather than pure `#000000` (which causes harsh contrast fatigue on OLED screens) or saturated violet. 
2. **Signal vs. Noise (The 80/15/5 Rule)**:
   - **80% Foundation**: Deep graphite/charcoal surfaces, dark card backgrounds, and muted hairline borders.
   - **15% Information**: Warm white headers, neutral silver metadata, crisp icons, and cinematic photographic plates.
   - **5% Signal**: High-energy Electric Lime (`#D4FF00`) reserved exclusively for primary action triggers, active mission markers, and key interactive highlights. Amber (`#FFB800`) reserved exclusively for XP, rewards, and rank progression.
3. **No Decorative Gradients**: Gradients are forbidden for buttons and card backgrounds. The only permissible gradients are subtle vertical photographic scrims (fade-to-dark) placed beneath text overlays to guarantee readability over real-world images.
4. **Cinematic Full-Bleed Plates**: Photographs must feel curated and authentic (moody street scenes, artisanal espresso pours, heritage brickwork, twilight rooftop vistas).
5. **Engineered Form**: Every UI element possesses an intentional edge. Buttons are crisp, chips have precise 6–8px radii, and badges evoke physical metal pins and tactical insignias.

---

## 3. Color System

All colors are specified with semantic tokens, exact hex values, and strict usage guidelines.

### 3.1 Primary Canvas & Surfaces (Charcoal / Obsidian)
```
Surface Hierarchy (Deepest to Highest):
[ Canvas: #0A0B0D ] → [ Elevated: #121418 ] → [ Card/Overlay: #1A1D23 ] → [ Interactive: #242830 ]
```

| Token Name | Hex Value | RGBA | Usage |
| :--- | :--- | :--- | :--- |
| `surface.canvas` | `#0A0B0D` | `rgba(10, 11, 13, 1)` | Root background for all screens; deepest negative space. |
| `surface.elevated` | `#121418` | `rgba(18, 20, 24, 1)` | Secondary screen sections, bottom navigation background, top bars. |
| `surface.card` | `#1A1D23` | `rgba(26, 29, 35, 1)` | Primary card backgrounds, quest list items, leaderboard rows. |
| `surface.interactive` | `#242830` | `rgba(36, 40, 48, 1)` | Hover/pressed states, inactive chip fills, input background fills. |
| `surface.translucent` | — | `rgba(18, 20, 24, 0.85)` | Floating glass controls, sticky headers with backdrop blur. |
| `surface.scrim` | — | `rgba(10, 11, 13, 0.72)` | Modal overlays, bottom sheet dimming. |

### 3.2 Accent & Brand Colors
| Token Name | Hex Value | RGBA | Usage |
| :--- | :--- | :--- | :--- |
| `accent.primary` | `#D4FF00` | `rgba(212, 255, 0, 1)` | **Electric Lime**. Primary CTA button background, active tab indicators, selected filter chips, focus rings, primary quest pins. |
| `accent.primary.pressed`| `#B8DE00` | `rgba(184, 222, 0, 1)` | Pressed/active state for primary CTAs. |
| `accent.primary.glow`| — | `rgba(212, 255, 0, 0.15)` | Subtle accent highlights behind level-up or quest complete states. |
| `accent.reward` | `#FFB800` | `rgba(255, 184, 0, 1)` | **Telemetry Amber**. XP numbers, reward coins, streak flames, rank badges (#1, #2, #3), achievement trophies. |
| `accent.reward.muted` | `#996F00` | `rgba(153, 111, 0, 1)` | Inactive reward borders, historical reward indicators. |
| `accent.danger` | `#FF334B` | `rgba(255, 51, 75, 1)` | Destructive buttons (Log out, abandon quest), error toasts. |
| `accent.success` | `#00E599` | `rgba(0, 229, 153, 1)` | Quest verification confirmed, QR code match success. |
| `accent.info` | `#00B4D8` | `rgba(0, 180, 216, 1)` | Map route lines, geolocation radius indicators. |

### 3.3 Text & Content Colors
| Token Name | Hex Value | Contrast on Canvas | Usage |
| :--- | :--- | :--- | :--- |
| `text.primary` | `#F4F4F2` | **17.8:1** (AAA) | Main headings, mission titles, primary card titles, hero text. |
| `text.secondary` | `#A0A4AB` | **7.2:1** (AAA) | Subtitles, body descriptions, location labels, distance indicators. |
| `text.tertiary` | `#636773` | **4.6:1** (AA) | Micro-labels, category tags, timestamp metadata, disabled states. |
| `text.inverse` | `#0A0B0D` | **18.2:1** (AAA) | Text placed on `accent.primary` (Electric Lime) or `text.primary` buttons. |
| `text.accent` | `#D4FF00` | **14.2:1** (AAA) | High-emphasis keywords, active status strings, distance tags. |
| `text.reward` | `#FFB800` | **11.4:1** (AAA) | XP values (`+150 XP`), streak counts, level numbers. |

### 3.4 Borders & Structural Dividers
| Token Name | Hex Value | RGBA | Usage |
| :--- | :--- | :--- | :--- |
| `border.subtle` | `#232730` | `rgba(35, 39, 48, 1)` | Default card border (1px), list row dividers, input field borders. |
| `border.strong` | `#363C4A` | `rgba(54, 60, 74, 1)` | Active container borders, chip borders, modal boundaries. |
| `border.accent` | `#D4FF00` | `rgba(212, 255, 0, 1)` | Active state borders (e.g. selected quest card, active input focus). |
| `border.reward` | `#FFB800` | `rgba(255, 184, 0, 0.4)` | Completed quest cards, unlocked achievement cards. |

---

## 4. Typography Hierarchy

### 4.1 Font Recommendations for Current Expo/React Native Project
To ensure high-performance rendering without font-loader failures across iOS, Android, and Web, the typography system relies on standard native system typefaces with strict letter-spacing and weight pairing, while supporting optional Google Fonts (`Inter` / `Space Grotesk` or `Outfit` via `expo-font`):
- **iOS**: `San Francisco` (`System`) with condensed tracking for technical labels.
- **Android**: `Roboto` / `Roboto Condensed`.
- **Web**: `Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`.
- **Monospace (Telemetry & Numbers)**: `Platform.select({ ios: "Menlo", android: "monospace", default: "Courier" })`.

### 4.2 Type Scale

| Style Token | Size (px) | Line Height | Weight | Letter Spacing | Case | Usage |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `type.display` | `36px` | `42px` | `900` (Black) | `-0.8px` | Upper | Screen hero headers, Level-up fanfare |
| `type.h1` | `28px` | `34px` | `800` (Bold) | `-0.5px` | Standard | Primary screen titles ("EXPLORE", "MISSION BRIEF") |
| `type.h2` | `22px` | `28px` | `700` (Bold) | `-0.3px` | Standard | Section headings, Modal headers |
| `type.h3` | `18px` | `24px` | `700` (Bold) | `-0.2px` | Standard | Card titles, Quest names |
| `type.h4` | `15px` | `20px` | `600` (Semi) | `0px` | Standard | Subsection headers, User names in leaderboard |
| `type.body.lg`| `16px` | `24px` | `400` (Regular) | `0px` | Standard | Hero descriptions, mission briefing intro |
| `type.body` | `14px` | `20px` | `400` (Regular) | `0px` | Standard | Standard body copy, quest descriptions |
| `type.body.sm`| `12px` | `17px` | `400` (Regular) | `0.2px` | Standard | Secondary descriptions, timestamps |
| `type.button` | `14px` | `18px` | `800` (Extrabold) | `1.0px` | Upper | Primary and secondary button labels |
| `type.meta` | `11px` | `15px` | `700` (Bold) | `1.2px` | Upper | Category tags, telemetry labels ("XP EARNED") |
| `type.stat` | `28px` | `32px` | `900` (Black) | `-0.5px` | Standard | Numeric stats (XP values, streak count) |
| `type.stat.sm`| `18px` | `22px` | `800` (Bold) | `-0.2px` | Standard | Mini counters, distance chips (`1.2 KM`) |

---

## 5. Spacing Scale

Based on an architectural 4px/8px modular grid.

| Token | Value | Real-World Application |
| :--- | :--- | :--- |
| `space.xxs` | `2px` | Hairline offsets, badge indicator padding |
| `space.xs` | `4px` | Icon-to-text spacing in chips, tag inner padding |
| `space.sm` | `8px` | Gap between elements inside cards, input padding vertical |
| `space.md` | `12px` | Margin between related card items, chip gap |
| `space.lg` | `16px` | Standard screen horizontal padding, card interior padding |
| `space.xl` | `20px` | Generous card padding, section gap |
| `space.2xl`| `24px` | Distance between major screen sections |
| `space.3xl`| `32px` | Hero section top/bottom padding, modal top padding |
| `space.4xl`| `48px` | Distance from screen bottom for sticky floating actions |

---

## 6. Border Radius & Border System

### 6.1 Border Radius Rules
Unlike bubbly commercial apps, DineQuest embraces precision-engineered geometry:
- **`radius.none` (`0px`)**: Full-bleed hero photographic plates, camera viewfinder frame.
- **`radius.sm` (`4px`)**: Micro-tags, status pills, quest category badges.
- **`radius.md` (`8px`)**: Interactive buttons, input fields, filter chips, leaderboard avatar frames.
- **`radius.lg` (`12px`)**: Standard quest cards, bottom sheets, mission cards.
- **`radius.xl` (`16px`)**: Maximum permissible radius for featured hero cards or modal containers.
- **`radius.full` (`9999px`)**: Circular elements only: User profile avatars, floating icon action buttons, camera shutter.

> **Rule**: Avoid large rounded pill cards (e.g. `borderRadius: 24`–`32px`). Radii must feel architectural.

### 6.2 Border Stroke Rules
- **Default Card Border**: `1px solid #232730` (Subtle boundary against `surface.canvas`).
- **Active Focus Border**: `1px solid #D4FF00` (Clear indicator of user selection).
- **Divider Lines**: `1px solid #1C2028` (Never exceed 1px).
- **No drop shadows with colored glow borders** except on rare, high-tier mission completions.

---

## 7. Shadows & Elevation

In a dark theme, traditional black drop shadows are invisible. DineQuest achieves depth through **tonal luminance layering** and **subtle ambient occlusion**:

| Elevation Level | Surface Color | Border | Shadow (React Native / CSS) |
| :--- | :--- | :--- | :--- |
| **0 (Canvas)** | `#0A0B0D` | None | None |
| **1 (Cards)** | `#1A1D23` | `1px solid #232730` | `shadowColor: "#000", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.35, shadowRadius: 8, elevation: 3` |
| **2 (Dropdowns / Menus)**| `#20242D` | `1px solid #2E3440` | `shadowColor: "#000", shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.5, shadowRadius: 16, elevation: 6` |
| **3 (Modals / Sheets)** | `#121418` | `1px solid #363C4A` | `shadowColor: "#000", shadowOffset: { width: 0, height: 16 }, shadowOpacity: 0.75, shadowRadius: 32, elevation: 12` |
| **Tactical Glow (Special)**| `#1A1D23` | `1px solid #D4FF00`| `shadowColor: "#D4FF00", shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.25, shadowRadius: 12, elevation: 8` |

---

## 8. Surface & Card System

### 8.1 Card Varieties
1. **Photographic Hero Card**: Full-bleed 16:9 or 4:3 high-resolution urban image with a bottom 50% dark vertical scrim (`linear-gradient(to top, #0A0B0D 0%, rgba(10,11,13,0.8) 50%, transparent 100%)`). Text and telemetry live directly over the scrim.
2. **Compact Quest Card**: Split layout. Left: 88x88px cropped square image with 6px radius. Right: Category pill, quest title (2 lines max), distance tag, and amber reward badge.
3. **Telemetry Card (Stats)**: Minimal dark card (`#16191F`), 1px border (`#232730`), large numeric data readout in amber/lime, micro-label beneath in `text.tertiary` with 1.2px letter spacing.

---

## 9. Button System

Buttons communicate high tactical intent.

### 9.1 Button Variants

```
[ PRIMARY ACTION ]      [ SECONDARY ACTION ]      [ TERTIARY GHOST ]      [ DANGER ACTION ]
  Electric Lime Fill        Graphite Outline           Transparent              Crimson Outline
  Dark Charcoal Text        Warm White Text          Muted Silver Text          Bright Red Text
```

| Variant | Background | Border | Text Color | Font & Weight | Height |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Primary** | `#D4FF00` | None | `#0A0B0D` | `type.button` (800) | `52px` |
| **Primary (Small)** | `#D4FF00` | None | `#0A0B0D` | `12px / 800` | `40px` |
| **Secondary** | `#1A1D23` | `1px solid #363C4A` | `#F4F4F2` | `type.button` (700) | `52px` |
| **Ghost / Flat** | `transparent` | None | `#A0A4AB` | `type.button` (700) | `44px` |
| **Destructive** | `#261014` | `1px solid #FF334B` | `#FF334B` | `type.button` (800) | `50px` |

### 9.2 States
- **Hover/Pressed**: Primary reduces opacity to `0.88` with a `-1px` scale transformation. Secondary fills `#242830`.
- **Disabled**: Background `#1E2128`, border `1px solid #282C35`, text `#4E5360`. No pointer events.
- **Loading**: Text is replaced by an `ActivityIndicator` (Lime for secondary, Charcoal for primary).

---

## 10. Input & Search System

- **Background**: `#13151A` (darker than cards for perceived depth inset).
- **Border**: `1px solid #262A34`. Focus state transitions to `1px solid #D4FF00`.
- **Height**: `48px` (Search bar and form inputs).
- **Typography**: `14px`, regular, `#F4F4F2`.
- **Placeholder**: `#5A5F6C` with clear icon indicator (`Ionicons name="search-outline"`).
- **Clear Action**: A crisp `✕` icon button appears when text length > 0 to reset input immediately.

---

## 11. Chip & Filter System

Filter chips allow rapid categorical switching on Explore and Home screens.
- **Container**: `36px` height, `radius.md` (`8px`), horizontal padding `14px`.
- **Inactive State**: Background `#16191F`, border `1px solid #232730`, text `#8E929B`, weight `600`.
- **Active State**: Background `#D4FF00`, border `1px solid #D4FF00`, text `#0A0B0D`, weight `800`.
- **Icon Support**: Optional micro-icon (e.g. cafe cup, food bowl, runner) in `14px` preceding label.

---

## 12. Bottom Navigation System

The primary navigation anchors the Explorer across the five core tabs.
- **Container**: Elevated surface (`#0E1014`), fixed `72px` height (`84px` with iOS safe area inset).
- **Top Border**: `1px solid #1E222A`.
- **Active Item Indicator**: Electric Lime (`#D4FF00`) icon + label, accompanied by a subtle 3x3px neon lime dot positioned 4px beneath the icon.
- **Inactive Item**: Slate graphite (`#6B7280`) icon + label.
- **Tabs**:
  1. **Home** (`Ionicons name="compass-outline" / "compass"`)
  2. **Explore** (`Ionicons name="map-outline" / "map"`)
  3. **Scan** (Center action: Elevated circular tactical button with high-contrast Lime border)
  4. **Community** (`Ionicons name="trophy-outline" / "trophy"`)
  5. **Profile** (`Ionicons name="person-outline" / "person"`)

---

## 13. Quest Card System

The quest card is the core atomic unit of DineQuest.

### 13.1 Standard Card Anatomy
```
+-------------------------------------------------------------+
| [PHOTO / BADGE PLATE]                          [CATEGORY]   |
|                                                [ +150 XP ]  |
|                                                             |
| Quest Title: Artisanal Roast Tasting                        |
| Location: Old City Quarter • 0.8 km away                    |
|                                                             |
| [ Progress Bar / Status Pill ]              [ START MISSION ]|
+-------------------------------------------------------------+
```
- **Dimensions**: Full width minus `32px` margin (16px on each side).
- **Background**: `#16191F`.
- **Border**: `1px solid #232730`.
- **Image Treatment**: Desaturated slightly (`brightness: 0.9, contrast: 1.1`) to avoid jarring visual noise.
- **Badges**:
  - **Category Pill**: `#222630` background, `#A0A4AB` text, uppercase, `10px`, weight `700`.
  - **Reward Pill**: `#262010` background, `#FFB800` border, `#FFB800` text (`+150 XP`).

---

## 14. XP & Progression System

Progression gives meaning to exploration.
- **Formula**: `500 XP` per level.
- **Progress Track**: `#1F232B` background track, `6px` height, `radius.sm` (`3px`).
- **Progress Fill**: Solid Electric Lime (`#D4FF00`) or Telemetry Amber (`#FFB800`) with smooth transition animation.
- **Level Readout**: Crisp text showing `LEVEL {N} EXPLORER` with current progress `350 / 500 XP`.

---

## 15. Level System

Explorers advance through named ranks reflecting mastery of the urban landscape:
- **Level 1–2**: Urban Scout
- **Level 3–5**: City Pathfinder
- **Level 6–9**: Master Explorer
- **Level 10+**: Apex Legend

Each tier unlocks an updated tactical insignia border on the user's avatar.

---

## 16. Badge & Achievement System

Badges are permanent collectibles awarded upon meeting milestone criteria.
- **Card Surface**: `#181B22` with `1px solid #2B303C`.
- **Unlocked State**: Gold/Amber insignia badge (`#FFB800`), crisp name in `#F4F4F2`, completion checkmark in lime.
- **Locked State**: 40% opacity monochrome silhouette with a lock icon (`🔒`), requirement text displayed in `#636773`.

---

## 17. Leaderboard System

Urban competition drives sustained engagement.
- **Podium (Top 3)**:
  - **#1**: Sovereign Gold (`#FFB800`), crown indicator, elevated center column.
  - **#2**: Pure Silver (`#D1D5DB`), left column.
  - **#3**: Bronze / Copper (`#CD7F32`), right column.
- **Standard Row**: `#16191F` background, 64px height. Left: Rank numeral (`#717682`). Center: Player avatar + Explorer name. Right: Total XP in Telemetry Amber.
- **Current User Sticky Row**: Anchored at the top or bottom with `border: 1px solid #D4FF00` and subtle lime glow.

---

## 18. Avatar & Profile Identity System

- **Shape**: Square with rounded corners (`radius.md` 8px) or circular depending on context, framed by a 2px solid border (`#2A2F3A` or `#D4FF00` for current user).
- **Identity Banner**: Dark textured graphite background displaying Explorer name, active city, current level insignia, and total Adventure Score.

---

## 19. Empty, Loading & Error States

- **Loading**: Skeleton placeholders with shimmer effect moving across `#161920` to `#242832`. No generic spinning purple wheels.
- **Empty State**: Minimal monochrome line-art icon or architectural symbol, bold header ("NO QUESTS IN VICINITY"), descriptive subtext, and a clear secondary button ("CHANGE CITY" or "EXPAND SEARCH").
- **Error State**: Tactical alert banner in `#261014` with `#FF334B` border, explicit error diagnostic, and an instant "RETRY TELEMETRY" button.

---

## 20. Animation & Motion Principles

Animations must feel mechanical, snappy, and purposeful—reminiscent of high-tech instrumentation:
1. **Timing**: Fast, precise durations: `150ms` for interactions, `250ms` for transitions, `400ms` for modal entrances.
2. **Easing**: Sharp decel curves (`cubic-bezier(0.16, 1, 0.3, 1)`). No slow, floaty, or bouncy transitions.
3. **Number Counting**: XP counters roll up rapidly on Quest Complete rather than snapping immediately.

---

## 21. Image Treatment & Photography Guidelines

1. **Subject Matter**: Candid metropolitan moments, moody interior cafe architecture, artisanal food preparation, neon street reflections, historic stone facades.
2. **Post-Processing**: Slightly desaturated midtones, heightened blacks, rich contrast.
3. **No Stock Clichés**: Avoid smiling groups looking at laptops or cheesy vector clip art.

---

## 22. Iconography Rules

- **Library**: `@expo/vector-icons` (`Ionicons` / `Feather`).
- **Stroke**: Outline style (`-outline`) for unselected states; solid style for active/selected states.
- **Optical Size**: Standard `20px` or `24px` within a `40x40px` touch target.
- **Color Consistency**: Always use `text.secondary` (`#A0A4AB`) by default; switch to `accent.primary` (`#D4FF00`) only on active selection.

---

## 23. Accessibility Considerations

- **WCAG 2.1 AAA Compliance**: All primary text (`#F4F4F2`) achieves > `17:1` contrast against `#0A0B0D`.
- **Color Blindness Safety**: Critical status (Active vs. Inactive, Completed vs. Locked) uses shape + typography alongside color—never color alone.
- **Touch Target Sizing**: Every interactive element satisfies the minimum 44x44pt touch boundary.

---

## 24. Responsive & Device Considerations

- **Safe Area Insets**: Explicit handling of iOS dynamic island/notch (`SafeAreaView` / `useSafeAreaInsets`).
- **Web Layout**: Maximum content constraint of `768px` centered on wide desktop screens to maintain a cohesive mobile-app presentation.

---

## 25. Do & Don't Guidelines

| Area | DO | DON'T |
| :--- | :--- | :--- |
| **Color** | Use `#0A0B0D` charcoal and `#D4FF00` electric lime. | Do NOT use purple, violet, or lavender backgrounds. |
| **Card Shape** | Use structural radii (8px–12px) with crisp 1px borders. | Do NOT use bubbly cards with 24px+ radius. |
| **Buttons** | Use solid electric lime with dark charcoal text. | Do NOT use multi-color gradient buttons. |
| **Photography**| Use moody, authentic, high-contrast city and food photography. | Do NOT use cartoon illustrations or clip-art icons. |
| **Typography** | Maintain strong uppercase tracking on labels and stats. | Do NOT use soft playful rounded script fonts. |
| **Animations** | Keep transitions rapid, mechanical, and crisp (150–250ms). | Do NOT use sluggish, rubber-band spring animations. |

