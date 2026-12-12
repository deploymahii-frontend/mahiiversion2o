# Changelog — MAHII.IN Platform

All notable changes to the MAHII.IN platform are documented here following Semantic Versioning and Scrum Sprint releases.

## [0.1.0] - 2026-12-11 (Sprint 1 — Foundation Stage)

### Changed
- Redesigned repository into explicit top-level `frontend/`, `backend/`, `database/`, `shared/`, and `docs/` workspace structure.
- Extracted Mongoose models, connection manager, and development seeder into `@mahii/database` (`database/`).

### Added
- Initialized Git repository and npm workspaces monorepo (`frontend`, `backend`, `database`, `shared`).
- Created complete company documentation suite in `docs/` (`COMPANY_OVERVIEW.md`, `PRODUCT_REQUIREMENTS.md`, `SYSTEM_ARCHITECTURE.md`, `DATABASE_SCHEMA.md`, `API_DOCUMENTATION.md`, `UI_SITEMAP.md`, `UI_UX_GUIDELINES.md`, `SECURITY_POLICY.md`, `AGILE_ROADMAP.md`, `SPRINT_BACKLOG.md`, `TESTING_STRATEGY.md`, `DEPLOYMENT_GUIDE.md`, `ENVIRONMENT_SETUP.md`).
- Created `@mahii/shared` (`shared/`) package with domain enums (`UserRole`, `BusinessCategory`, `DietaryType`, `OrderStatus`, `ShopVerificationStatus`) and Indian localization helpers (`formatINR`, `formatIndianDate`, `normalizeIndianPhone`).
- Built `@mahii/database` (`database/`) package with connection lifecycle, Mongoose models (`User`, `Shop`, `Product`, `AuditLog`), dev seeder, and schema validation tests.
- Built `@mahii/backend` (`backend/`) modular monolith foundation with Express, TypeScript, Zod validation, JWT + scrypt password hashing, RBAC middleware, security headers, rate limiting, and `/api/v1/health`, `/api/v1/auth`, `/api/v1/shops`, `/api/v1/admin/overview` endpoints.
- Built `@mahii/frontend` (`frontend/`) Next.js App Router platform with MAHII.IN light/dark design system (`#FF6B35` + `#101828`), responsive public homepage, food photography assets, interactive charts, auth pages (`/login`, `/register`), and role-protected dashboard shells for Customer, Business Partner, Delivery Partner, and Admin portals.
- Added automated Vitest tests for `@mahii/shared` and `apps/api`.
