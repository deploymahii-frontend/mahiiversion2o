# Deployment Guide — MAHII.IN (`https://mahii.in`)

> **Important:** Do NOT connect production DNS, live Razorpay keys, or live SMS providers until founder approval and legal/KYC verification are complete.

## 1. Target Production Topology
- **Frontend (`apps/web`):** Vercel (`https://mahii.in` and `https://www.mahii.in`), automatic HTTPS/SSL.
- **Backend (`apps/api`):** Node.js cloud host (e.g., Railway / Render / Cloud Run / VM behind reverse proxy at `https://api.mahii.in`).
- **Database:** MongoDB Atlas (Mumbai `ap-south-1` region for lowest Indian latency, automated daily snapshots + PITR backups).
- **Media:** Cloudinary (`ap-south` delivery CDN).

## 2. DNS Configuration Blueprint (For Founder Approval)
| Record | Host | Target | Notes |
| --- | --- | --- | --- |
| `A` | `@` | Vercel Anycast IP | Root domain `mahii.in` |
| `CNAME` | `www` | `cname.vercel-dns.com` | Redirects or serves `www.mahii.in` |
| `CNAME` | `api` | `<backend-host-domain>` | Serves `/api/v1` + Socket.IO |

## 3. SEO & Crawl Readiness (Configured in `apps/web`)
- `robots.txt` and `sitemap.xml` routes included in Next.js App Router.
- Open Graph & Twitter metadata configured in root layout for `mahii.in`.
- Error monitoring (Sentry DSN) and uptime checks configured prior to Sprint 8 pilot launch.
