# ARIWATCH Deployment Guide

ARIWATCH consists of three production components:
1. **PostgreSQL 16** — stores users, sessions, watches, variants, orders, blog posts, settings, and notification outbox.
2. **Backend API (`backend/`, port 4000)** — Express + TypeScript API, database auto-migrations, background workers, and `/app/uploads/catalog` persistent media volume.
3. **Frontend Storefront (`frontend/`, port 3000)** — Next.js 15 App Router bilingual storefront (Persian/English).

---

## Before You Deploy (Required Production Checklist)

1. Copy `.env.production.example` to `.env` and fill in real values:
   - Strong `POSTGRES_PASSWORD` (12+ random chars).
   - Public HTTPS `FRONTEND_ORIGIN` and `API_PUBLIC_URL`.
   - `ADMIN_MOBILES` set to real owner Iranian mobile number(s).
   - `ADMIN_PASSWORD` set to a strong unique administrator password (12+ characters).
   - Live `ZARINPAL_MERCHANT_ID` with `ZARINPAL_SANDBOX=false`.
   - HTTPS `OTP_PROVIDER_URL` + `OTP_PROVIDER_TOKEN` (production never exposes mock OTPs).
2. Verify local storefront assets exist:
   ```sh
   node scripts/download-resourses.cjs
   ```
3. Run the automated preflight check:
   ```sh
   node scripts/preflight-check.cjs .env
   ```

---

## Option 1: VPS with GitHub Actions + Docker Compose (Recommended)

Works on any Linux VPS (Hetzner, DigitalOcean, ArvanCloud, AbrArvan, Ubuntu/Debian) with Docker Engine + Docker Compose v2 and an external Docker `proxy` network routing `ariwatch.ir` -> `ariwatch-frontend:3000` and `api.ariwatch.ir` -> `ariwatch-backend:4000`.

1. On the VPS, prepare `/srv/ariwatch/.env` from `.env.production.example` and verify the `proxy` Docker network exists.
2. Pushing to `main` triggers `.github/workflows/ci.yml`, which builds & pushes the GHCR images (`ghcr.io/mmdhosain/ariwatch-backend` and `ghcr.io/mmdhosain/ariwatch-frontend`), syncs `deploy/docker-compose.vps.yml` to `/srv/ariwatch/`, restarts services with health checks, and rolls back automatically on failure.
3. To manually pull and restart on the VPS:
   ```sh
   cd /srv/ariwatch && docker compose -p ariwatch -f docker-compose.vps.yml pull && docker compose -p ariwatch -f docker-compose.vps.yml up -d --remove-orphans
   ```

---

## Option 2: Vercel (Frontend) + Any Docker Host / Railway (Backend + DB)

1. Deploy `backend/` + PostgreSQL on Railway or a VPS.
   - If connecting to managed PostgreSQL with TLS, set `DATABASE_SSL=true`.
2. Import this repo into Vercel and set **Root Directory** to `frontend` (`frontend/vercel.json` is preconfigured).
3. Set Vercel environment variables:
   - `NEXT_PUBLIC_API_URL=https://api.ariwatch.ir`
   - `INTERNAL_API_URL=https://api.ariwatch.ir`
   - `NEXT_PUBLIC_SITE_URL=https://ariwatch.ir`

---

## Storefront Videos & Media on VPS (Without Bloating Git)

The backend serves any video/poster files placed in `/srv/ariwatch/storefront-media` (configurable via `STOREFRONT_MEDIA_DIR`) at `https://api.ariwatch.ir/media/storefront/<filename>`, and the storefront automatically prioritizes matching filenames over the bundled `/resourses/` assets.

To upload or replace a video directly on the VPS without committing large binaries to Git:
```sh
scp ./ariwatch-hero-1-4k.mp4 root@<SERVER_IP>:/srv/ariwatch/storefront-media/
```
Known slot filenames (`ariwatch-hero-1-4k.mp4`, `ariwatch-hero-1.mp4`, `ariwatch-hero-2.mp4`, `ariwatch-editorial.mp4`, `ariwatch-lookbook.mp4`, `ariwatch-story.mp4`, `hero-poster.avif`) take effect immediately with zero container restarts. For a brand-new filename (e.g. `campaign.mp4`), enter `/media/storefront/campaign.mp4` or `https://api.ariwatch.ir/media/storefront/campaign.mp4` in **Admin -> Storefront Settings**.

---

## Backups & Restore (Docker VPS)

Run manual or scheduled (cron) backups of both PostgreSQL and uploaded catalog media:

```sh
bash scripts/backup.sh
```

Example daily 03:00 UTC cron entry (`crontab -e`):
```cron
0 3 * * * cd /srv/ariwatch && bash scripts/backup.sh >> /var/log/ariwatch-backup.log 2>&1
```

Restore a PostgreSQL backup:
```sh
gunzip -c backups/db-YYYYMMDDTHHMMSSZ.sql.gz | docker compose -p ariwatch -f docker-compose.vps.yml exec -T db psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"
```

---

## Health Check Endpoints

| Service | Endpoint | Purpose |
| --- | --- | --- |
| Backend (Liveness) | `GET /health` | Process is alive (`200 {"status":"OK"}`) |
| Backend (Readiness) | `GET /ready` | Process + PostgreSQL connection healthy (`200 {"status":"READY"}` or `503`) |
| Frontend | `GET /api/health` | Next.js server is responding (`200 {"status":"OK"}`) |
