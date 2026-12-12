# Testing Strategy — MAHII.IN

## 1. Testing Pyramid
1. **Unit Tests (Vitest):**
   - `@mahii/shared`: `formatINR`, `formatIndianDate`, `normalizeIndianPhone`, enum contracts.
   - `apps/api`: password hashing/verification, JWT signing/verification, price/commission math, Zod request validators.
2. **API Integration Tests (Vitest + Supertest):**
   - Health check, registration, duplicate conflict handling, login, RBAC enforcement (`401`/`403`), and protected `/auth/me` flows.
   - Tested against an isolated test store / MongoDB test instance without mutating dev/prod data.
3. **End-to-End Tests (Playwright — Sprint 7):**
   - Public discovery -> Customer checkout -> Partner order acceptance -> Delivery update -> Admin approval flows.

## 2. Definition of Done (DoD)
A feature or user story is **never** marked `Done` unless:
- TypeScript compiles cleanly with zero errors.
- Automated tests covering happy path + auth/validation failure pass.
- Responsive light & dark UI states are verified.
