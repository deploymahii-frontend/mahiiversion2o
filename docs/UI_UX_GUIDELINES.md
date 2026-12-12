# UI/UX Guidelines & Design System — MAHII.IN

## 1. Brand Visual Identity
- **Primary Brand Orange:** `#FF6B35` (warm, appetizing, energetic CTA & active accents)
- **Primary Hover:** `#E85622`
- **Deep Navy:** `#101828` (high-trust headers, dark surfaces, primary text in light mode)
- **Slate Neutral:** `#475467` (secondary body text), `#F8FAFC` (light background), `#0B1120` (dark background)
- **Semantic Status Colors:**
  - Veg Indicator: `#15803D`
  - Non-Veg Indicator: `#B91C1C`
  - Jain / Vegan Accent: `#0F766E`
  - Warning / Pending: `#D97706`

## 2. Typography & Formatting
- **Primary Sans:** `Plus Jakarta Sans` / `Inter` (clean geometric legibility for web & dense tables)
- **Numeric Precision:** `tabular-nums` for prices (`₹`), order numbers, and analytics KPIs.
- **Indian Formats:** Always format currency as `₹1,250` (via `formatINR`), dates as `DD-MM-YYYY` (via `formatIndianDate`), and phones with `+91`.

## 3. Dual-Surface Architecture
1. **Public Marketplace Surface:** Warm editorial hero sections, generous whitespace, category cards, clear local trust badges, and mobile-first sticky navigation.
2. **Operational Portal Surface (`/customer`, `/partner`, `/delivery`, `/admin`):** Crisp sidebar navigation, top utility bar (theme toggle, notifications, role badge), KPI stat cards, and uncluttered tables/forms.

## 4. Mandatory Interactive States
Every data-driven component must implement:
- Loading state (skeletons/spinners)
- Empty state (clear CTA, never blank space)
- Validation & error states (inline feedback)
- Confirmation dialogs for destructive or irreversible actions
- Full light and dark theme support via CSS design tokens
