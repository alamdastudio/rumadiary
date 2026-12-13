# DESIGN.md - Ruma Diary Studio

## Brand Identity
- **Name:** Ruma Diary Studio
- **Discipline:** Photo, Video, dan Graphic Design
- **Monogram Mark:** Warm Cream (`#FBEDD6`) architectural arch (`R`) + house (`Ruma`) + inner studio lens dot on Deep Burgundy (`#500410`), dynamically harmonized with the user's chosen Theme Accent color.
- **Role:** Personal creative studio workspace, service-aware project tracker (Video, Photo, Graphic Design / CV), revenue database, and per-client PDF invoicing app.
- **Copywriting Standard:** Concise, quiet human Indonesian copy with zero em dashes (R-02), no promotional buzzwords, and no unnecessary system meta-labels like "otomatis".
- **Visual Language:** Modern Apple HIG (macOS Sequoia + iOS) combined with subtle Apple Spatial 3D (visionOS) depth on the flagship Studio Stage and modal layers.

## Design Dials
Dial: ENERGY 2 / RHYTHM 2 / MOTION 2

- **ENERGY 2 (Balanced):** Calm, confident studio command aesthetic. Content and financial numbers lead; no loud gradients or promotional gimmicks.
- **RHYTHM 2 (Consistent with deliberate focal breaks):** Asymmetric split command header + 3D Spatial Stage on Dashboard, clean financial summary + client-grouped invoice cards on Invoices, structured Kanban/Table on Projects.
- **MOTION 2 (Purposeful spatial response):** Tactile 3D pointer tilt on the Studio Stage (with explicit 3D pause toggle), snappy 150-200ms state transitions, zero endless looping animations, full `prefers-reduced-motion: reduce` compliance.

## Color System (R-01, R-25, R-29)
Neutral Apple base + **1 deliberate brand accent** (Default: **Ruma Burgundy `#500410`** with Warm Cream `#FBEDD6` monogram; user-customizable across 8 curated presets + Custom Hex with automatic WCAG AA contrast derivation), plus semantic colors strictly reserved for real status states.

### Light Mode
- Canvas: `#F5F5F7`
- Primary Surface (Cards, Forms, Tables): `#FFFFFF`
- Recessed Well / Controls: `#ECEEF2`
- Hairline Border: `rgba(0, 0, 0, 0.08)` | Strong Border: `rgba(0, 0, 0, 0.14)`
- Primary Text: `#1D1D1F` (contrast > 15:1)
- Secondary Text: `#515154` (contrast ~7.9:1)
- Tertiary Text: `#636366` (contrast ~5.9:1, WCAG AA pass)
- Primary Accent (Default Ruma Burgundy): `#500410` (hover `#6D0B1B`, text accent `#680818`, glow `#B60C27`, on-accent `#FFFFFF`)

### Dark Mode
- Canvas: `#090A0D`
- Primary Surface (Cards, Forms, Tables): `#16181D`
- Elevated Surface: `#1E2128`
- Recessed Well / Controls: `#111318`
- Hairline Border: `rgba(255, 255, 255, 0.09)` | Strong Border: `rgba(255, 255, 255, 0.16)`
- Primary Text: `#F5F5F7` (contrast > 15:1)
- Secondary Text: `#B0B5C0` (contrast ~8.5:1)
- Tertiary Text: `#8E95A3` (contrast ~5.6:1, WCAG AA pass)
- Primary Accent (Default Ruma Burgundy lifted for dark surfaces): `#8F1126` (hover `#A81831`, text accent `#FDA4AF`, on-accent `#FFFFFF`)

### Semantic Status Only
- Unpaid / Warning: `#B45309` (Light) / `#FBBF24` (Dark)
- Overdue / Destructive: `#DC2626` (Light) / `#F87171` (Dark)
- Paid / Complete: `#15803D` (Light) / `#4ADE80` (Dark)

## Typography (R-06)
- **Stack:** `-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Segoe UI", system-ui, sans-serif` (zero external font blocking; authentic Apple clarity).
- **Display H1:** `28px-34px`, weight `700`, letter-spacing `-0.028em`, line-height `1.12`.
- **Section Headings:** `15px-17px`, weight `600`, letter-spacing `-0.015em`.
- **Body:** `14px-15px`, line-height `1.5`.
- **Metadata / Labels:** Minimum `12px` (`text-xs`), never sub-12px body text.
- **Numerals:** `font-variant-numeric: tabular-nums` on all Rupiah amounts, counts, IDs, and dates.

## Surfaces, Elevation & Radius (R-10, R-11, R-12, R-13)
- **Glassmorphism Dose Cap (max 2 chrome surfaces):** Frosted vibrancy (`backdrop-filter`) is restricted to (1) Navigation Chrome (Sidebar / Mobile Bar) and (2) Modal Overlay Backdrop. Content cards, inputs, selects, and buttons use solid crisp surfaces.
- **Radius Scale:**
  - Inputs, Selects, Buttons, Nav Items: `10px` (`rounded-[10px]`)
  - Content Cards & Grouped Lists: `16px` (`rounded-2xl`)
  - Hero 3D Stage & Modal Dialogs: `22px` (`rounded-[22px]`)
  - Avatars, Status Badges & Counters: `9999px` (`rounded-full`)
- **Elevation:** Flat hairline borders for base cards; soft elevation shadow strictly reserved for floating modals, mobile bottom bar, and the 3D Spatial Stage.

## Signature 3D Spatial Motif
- **Real-Time 3D Studio & Revenue Vault Engine (`Studio3DCanvas.tsx`, `SpatialStage3D.tsx`, `FinanceVaultStage3D.tsx`):** Custom HiDPI 3D perspective projection engine with Painter's-algorithm Z-sorting, dual studio Phong specular lighting, unified beveled Crystal Monolith geometry, interleaved orbital aperture rings, and 3 orbiting creative cubes. Desktop supports 360-degree drag-to-orbit + keyboard arrow controls; mobile uses autonomous smooth orbit with scroll passthrough plus Pause/Play and Flat (`3D Aktif / Datar`) toggles honoring `prefers-reduced-motion`.
- **Interactive Circular Avatar Cropper (`AvatarCropModal.tsx`):** Client profile photo framing with drag, pinch/wheel zoom, zoom slider, and single-tap nudge controls (WCAG 2.5.7) before applying.
- **Service-Aware Project Form (`ProjectFormSheet.tsx` + `projectSpecs.ts`):** Adapts media format, output options, and material links per discipline (`Video`, `Foto`, `Desain`, `Video + Foto`) so graphic design / CV projects show paper/canvas size (`A4 / CV`, `4:5`, `1:1`, `Custom`) and print/digital outputs instead of video specs.
- **Physical 3D Spatial Slab Cards (`SpatialCard3D.tsx`):** Tactile CSS 3D cards (`perspective: 1100px`, `preserve-3d`, machined bevel thickness, pointer-driven tilt + directional specular sheen, and `translateZ(16px / 30px)` pop-out depth layers) across Dashboard, Finance Database, and Invoices.
- **Database Keuangan & 3D Isometric Bar Chart (`FinancePage.tsx` + `RevenueBarChart3D.tsx`):** Dedicated accounting workspace (`/finance`) aggregating deduplicated revenue from projects (Per-Proyek, Bulanan Retainer, Kontrak Termin) and standalone manual invoices across **Harian**, **Mingguan**, **Bulanan**, and **Tahunan** horizons, rendered via interactive 3D extruded isometric columns with period paging, category/client breakdowns, 1-click payment completion, and UTF-8 Excel-ready CSV export.
