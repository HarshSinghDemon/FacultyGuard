# Faculty Guard Design System

**Visual Direction:** Warm Editorial Institutional Intelligence — Dual Role Identity across Light (default) and Dark modes.

---

## 1. Core Brand Palette

| Role | Name | Light Hex | Dark Hex | Usage |
| :--- | :--- | :--- | :--- | :--- |
| Canvas | Warm Ivory | `#F6F1E8` | `#1C211B` | Primary page canvas (public & faculty) |
| Surface | Cream / Charcoal | `#FFFFFF` / `#FFFCF6` | `#273026` | Cards, forms, modals, tables |
| Secondary Accent | Soft Sand | `#E8D2B5` | `#D9BF9C` | Subtle highlights, executive accents on dark olive |
| Primary Brand | Olive Green | `#68744E` | `#8A9C6A` | Primary faculty actions, active states, safe tags |
| Executive Olive | Deep Forest Olive | `#252D22` | `#0F130D` | Admin/HOD navigation sidebar & `AdminControlHeader` |
| Alert / Focal Accent | Terracotta | `#C96A4B` | `#E08669` | High-risk emphasis, critical alerts, destructive buttons |
| Primary Text | Deep Charcoal | `#353528` | `#F3EFE6` | Headlines, body text, table cells |
| Secondary Text | Warm Muted Olive | `#716F5C` | `#C2C5B8` | Descriptions, table sub-rows, metadata |
| Border | Soft Sand Border | `#E5DDD0` | `#364134` | Card borders, dividers, table separators |

### Semantic Status Tokens
- **Safe / Routine:** `--status-safe-text`, `--status-safe-bg`, `--status-safe-border`
- **Warning / Unusual:** `--status-warn-text`, `--status-warn-bg`, `--status-warn-border`
- **Alert / Restricted:** `--status-alert-text`, `--status-alert-bg`, `--status-alert-border`
- **Informational:** `--status-info-text`, `--status-info-bg`, `--status-info-border`

---

## 2. Dual Workspace Identities

`AppShell` (`src/components/layout/AppShell.jsx`) separates Admin/HOD and Faculty visually at both layout and token level:

### A. Admin & HOD Command Centre (`.admin-workspace`)
- **Sidebar:** Dark-olive command navigation (`#252D22` in light mode, `#0F130D` in dark mode) with grouped navigation headings (`Governance`, `Intelligence`, `Administration`), scope indicator pill (`Institutional Admin` or `HOD · Department`), and `FacultyGuardLogo` (`tone="dark"`).
- **Masthead:** `AdminControlHeader` displaying authenticated role/scope, live date, and institution operational counters (`Open Alerts`, `Active Faculty`, `Departments`, `Protected Files`) with `NumberSubtleChange`.
- **Route Access:** `ProtectedRoute` permits `admin` and `head_of_dept` on `/admin/*` (with backend department scoping enforced in subsequent phases).

### B. Faculty Personal Workspace (`.faculty-workspace`)
- **Canvas & Sidebar:** Open warm-ivory workspace (`#F6F1E8`) paired with a pale-sage navigation sidebar (`#E9EBDD` light / `#222921` dark) and compact ungrouped items (`Overview`, `My Documents`, `Permissions`, `Activity`, `Weekly Report`, `Security Notices`).
- **Focus:** Calm, non-intimidating document storage, permissions visibility, and security notifications.

---

## 3. Theme Persistence & Anti-Flicker

- **Default:** Light Mode (`light`) for new visitors.
- **Storage Key:** `localStorage['fg_theme']` (`'light' | 'dark'`).
- **No-FOUC Script:** Inline synchronous script in `index.html` applies `.light` or `.dark` and `data-theme` to `<html>` before React hydrates.
- **Context & Controls:** `ThemeProvider` (`src/context/ThemeContext.jsx`) and `<ThemeToggle variant="icon" | "pill" />` (`src/components/common/ThemeToggle.jsx`) expose switching in `EfferdHeader`, `AppShell`, `AdminSettingsPage`, and `SettingsPage`.

---

## 4. Typography & Layout Rules

- **Display / Editorial Headings:** `'Newsreader', Georgia, serif` (`.font-editorial`) used deliberately on page titles, card headers, and key KPI counters.
- **UI / Controls / Tables:** `'Inter', system-ui, sans-serif` with UTF-8 encoding verified across HTML and JSX (`·` middot instead of malformed sequences).
- **Technical Identifiers & Timestamps:** `'JetBrains Mono', monospace` with `tabular-nums`.
- **Spacing & Radius:** Consistent `rounded-xl` (controls, inputs) and `rounded-2xl` (cards, data tables, banners); avoid stacked glows, decorative blobs, or heavy glassmorphism.

---

## 5. Shared Primitive Component Catalog

All reusable primitives bind exclusively to `--ws-*` CSS variables:

- **Logo & Theme:** `FacultyGuardLogo` (`tone="auto" | "light" | "dark"`), `ThemeToggle` (`variant="icon" | "pill"`).
- **Actions:** `Button` (`primary`, `secondary`, `accent`, `executive`, `sand`, `outline`, `dangerOutline`, `ghost`, `disabled`; sizes `small`, `default`, `large`).
- **Containers:** `Card` (`default`, `subtle`, `executive`), `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter`.
- **Forms:** `Input`, `Select`, `Textarea`, `SearchField` (with `InputClearWithDissolve`), `PasswordInput`.
- **Data & Navigation:** `DataTable` (skeleton loading, empty slot, horizontal responsive scroll), `Pagination`, `Tabs` (`underline` | `pill`, `ArrowLeft`/`ArrowRight` keyboard navigation), `Breadcrumbs`.
- **Feedback & Modals:** `ConfirmDialog` (Escape key + accessible dialog roles), `EmptyState`, `ErrorState`, `Skeleton`, `Avatar`, `RiskPill`, `CategoryBadge`, `RiskScoreGauge`.
- **Admin Modules:** `AdminControlHeader`, `AdminConnectivityCard`, `SecurityNodeCubes`, `ShapDrawer`.

---

## 6. Motion & Accessibility

- **Restrained Motion:** Transitions.dev CSS recipes (`IconSwap`, `InputClearWithDissolve`, `ShimmerText`, `TooltipReveal`, `ToggleSwitch`, `NumberSubtleChange`, `LearnMoreHover`, `DropdownMenuMorph`) configured in `src/index.css`.
- **Reduced Motion:** Full `@media (prefers-reduced-motion: reduce)` override disables decorative and non-essential motion.
- **Keyboard & Screen Readers:** Focus rings (`focus-visible:ring-2`), `aria-expanded`, `aria-haspopup`, `role="tablist"`, `role="dialog"`, `aria-modal`, and accessible contrast ratios across both Light and Dark modes.
