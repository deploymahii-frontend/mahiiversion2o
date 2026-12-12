# MAHII.IN Database Package (`@mahii/database`)

Houses the MongoDB connection lifecycle, Mongoose domain schemas, schema validation tests, and development-only sample seed scripts.

## Structure
- `src/connection.ts` — `connectDatabase`, `disconnectDatabase`, `isDatabaseConnected`
- `src/models/` — Mongoose models (`User`, `Shop`, `Product`, `AuditLog`)
- `src/seed/devSeed.ts` — Idempotent development seeder (`npm run seed:dev --workspace=database`)
- `src/models.test.ts` — Schema constraint tests (paise integers, default `pending_review`, role enums)

See [DATABASE_SCHEMA.md](../docs/DATABASE_SCHEMA.md) for the complete 29-collection design.
