# MAHII.IN — Apna Local Food Marketplace

> **Official Domain:** https://mahii.in (Planned)  
> **Market:** India (`INR ₹`, `+91`, `Asia/Kolkata`, `DD-MM-YYYY`)  
> **Architecture:** Modular Monolith Monorepo (Next.js + Express.js + MongoDB/Mongoose)

MAHII.IN is a company-grade Indian local-food marketplace connecting customers with local restaurants, mess services, tiffin providers, hotels, bakeries, sweet shops, cafes, street-food vendors, and cloud kitchens across one multi-portal digital platform.

---

## Repository Structure

```text
mahii/
├── frontend/               # Next.js (App Router) + React + TypeScript + Tailwind CSS
├── backend/                # Node.js + Express.js + TypeScript REST API
├── database/               # MongoDB connection, Mongoose models & dev seed scripts
├── shared/                 # Shared TypeScript types, enums, and Indian formatters
├── docs/                   # Company-level architecture, PRD, schema, Agile & ops docs
├── .env.example            # Environment variable template (never commit .env)
├── package.json            # npm workspaces root
├── README.md
└── CHANGELOG.md
```

---

## Documentation Index

| Document | Purpose |
| --- | --- |
| [COMPANY_OVERVIEW.md](./docs/COMPANY_OVERVIEW.md) | Vision, mission, ecosystem, pilot revenue model, governance |
| [PRODUCT_REQUIREMENTS.md](./docs/PRODUCT_REQUIREMENTS.md) | Company-level PRD across all 6 portals + public website |
| [SYSTEM_ARCHITECTURE.md](./docs/SYSTEM_ARCHITECTURE.md) | Modular monolith design, security boundaries, integrations |
| [DATABASE_SCHEMA.md](./docs/DATABASE_SCHEMA.md) | Normalized 29-collection MongoDB design (paise-based money) |
| [API_DOCUMENTATION.md](./docs/API_DOCUMENTATION.md) | Versioned `/api/v1` REST contracts, auth & error envelopes |
| [UI_SITEMAP.md](./docs/UI_SITEMAP.md) | Complete sitemap for public pages and role-based portals |
| [UI_UX_GUIDELINES.md](./docs/UI_UX_GUIDELINES.md) | MAHII.IN design system (`#FF6B35`, `#101828`), light/dark themes |
| [SECURITY_POLICY.md](./docs/SECURITY_POLICY.md) | RBAC, data isolation, OTP/JWT rules, Razorpay & webhook security |
| [AGILE_ROADMAP.md](./docs/AGILE_ROADMAP.md) | 16-week / 8-sprint Scrum delivery plan |
| [SPRINT_BACKLOG.md](./docs/SPRINT_BACKLOG.md) | Prioritized product backlog & Sprint 1 Kanban board |
| [TESTING_STRATEGY.md](./docs/TESTING_STRATEGY.md) | Unit, API integration, and E2E verification strategy |
| [DEPLOYMENT_GUIDE.md](./docs/DEPLOYMENT_GUIDE.md) | Vercel, API hosting, MongoDB Atlas, DNS & SEO readiness |
| [ENVIRONMENT_SETUP.md](./docs/ENVIRONMENT_SETUP.md) | Local development setup & troubleshooting |

---

## Quick Start (Local Development)

1. Copy `.env.example` to `backend/.env` and `frontend/.env.local`.
2. Install workspace dependencies:
   ```bash
   npm install
   ```
3. Build shared & database packages (or run full `npm run build`):
   ```bash
   npm run build
   ```
4. Run the API server (`http://localhost:4000`) and Web app (`http://localhost:3000`):
   ```bash
   npm run dev:api
   npm run dev:web
   ```
5. Run automated tests:
   ```bash
   npm test
   ```

> **Note:** In development without a live MongoDB Atlas connection, refer to [ENVIRONMENT_SETUP.md](./docs/ENVIRONMENT_SETUP.md) for local MongoDB or test-runner instructions. External integrations (Razorpay, Google OAuth, SMS OTP, Cloudinary, Google Maps) use safe adapter interfaces until founder credentials are configured.
