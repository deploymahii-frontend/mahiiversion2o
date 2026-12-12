# Environment Setup — MAHII.IN

## 1. Prerequisites
- **Node.js:** `>= 20.x` (verified on `v24.13.0`)
- **npm:** `>= 10.x` (verified on `11.6.2`)
- **Git**
- **MongoDB:** Local MongoDB Community Server OR MongoDB Atlas free/dev cluster URI.

## 2. Local Setup Steps
1. Install all workspace dependencies from the repository root:
   ```bash
   npm install
   ```
2. Create environment files from `.env.example`:
   - Copy relevant backend & `MONGODB_URI` keys into `backend/.env`
   - Copy `NEXT_PUBLIC_*` keys into `frontend/.env.local`
3. Build all workspace packages (`shared`, `database`, `backend`, `frontend`):
   ```bash
   npm run build
   ```
4. Start the backend API (`http://localhost:4000`):
   ```bash
   npm run dev:api
   ```
5. Start the frontend web server (`http://localhost:3000`):
   ```bash
   npm run dev:web
   ```

## 3. Missing External Credentials Behavior
In Sprint 1, if `MONGODB_URI` is not yet reachable locally, the API server starts cleanly in degraded-DB mode for health inspection while auth database persistence requires a valid MongoDB connection (or runs via automated in-memory repository tests). External providers (Google OAuth, SMS OTP, Razorpay, Cloudinary, Google Maps) operate behind safe interfaces and are disabled until configured.
