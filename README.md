````markdown
```markdown
# NEON•RAW — Responsive, lightweight Vite + Node app (ready to deploy)

This repository contains a ready-to-run Vite (React) frontend and Express backend that persist data into simple `.raw` JSON files (data/users.raw and data/numbers.raw). The design focuses on being lightweight and responsive (mobile + desktop), with accessible UI/UX and minimal dependencies.

Quick start (one command)
1. Ensure Docker & Docker Compose are installed on the host.
2. From repo root run:
   docker-compose up -d --build
3. Open: http://your-server:4000

Default credentials
- username: moderator
- password: ChangeMe123!

Security notes
- Replace JWT_SECRET in docker-compose.yml before production.
- Change moderator password after first login.
- Backup `./data` regularly — it contains your `.raw` files.
- For scale or multi-instance deployments, migrate to a proper DB.

What I improved for you
- Frontend: mobile-first, performant React app with careful error handling and token management.
- UI/UX: clean, responsive, accessible, lightweight cyberpunk accent but low visual cost and small CSS footprint.
- Backend: atomic writes to .raw files, protected moderator account creation, JWT auth, safe endpoints.
- Single Docker Compose command builds client and server into one image and mounts `./data` for persistence.

If you want:
- CSV import script to bulk-insert numbers (Telegram bot IDs) — I can add that next.
- GitHub Actions to build & push image automatically.
- Forced change-password on first login for better security.