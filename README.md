# RoadNet Cairo

RoadNet Cairo is a production-style MVP for real-time, community-driven road awareness in Cairo. Drivers can share incidents, see nearby road events on a live map, confirm or challenge reports, review route suggestions, and receive safety-framed notifications without exposing exact enforcement coordinates.

## Architecture

- Backend: FastAPI, SQLAlchemy 2, PostgreSQL, PostGIS, Redis, Celery, JWT auth, WebSockets
- Frontend: React, Vite, TypeScript, Tailwind CSS, Zustand, TanStack Query, Mapbox GL JS
- Deployment: Docker, Docker Compose, Nginx reverse proxy
- Testing: Pytest, Vitest, React Testing Library

## Monorepo Layout

```text
backend/    FastAPI app, Alembic, tests, seed tooling
frontend/   React app, map dashboard, admin UI, tests
nginx/      Reverse proxy config
```

## MVP Features

- JWT auth: register, login, refresh, current user, profile update
- Create road reports for accident, police, high enforcement zone, roadwork, traffic, hazard, blocked road, and bad road
- Nearby report and enforcement zone queries using PostGIS
- Confirm, deny, upvote, downvote, and comment on reports
- Confidence scoring using votes, reputation, age decay, and nearby corroboration
- Reputation updates for reporters
- Route recommendation service with Mapbox Directions adapter and mock fallback
- Live websocket updates for report creation and confidence changes
- Notifications page, profile page, and admin moderation dashboard
- Seed data for Cairo neighborhoods and sample awareness zones
- PWA-ready frontend configuration

## Environment Setup

Copy `.env.example` to `.env` and fill in any values you want to customize.

Important variables:

- `SECRET_KEY`
- `DATABASE_URL`
- `REDIS_URL`
- `MAPBOX_TOKEN`
- `VITE_API_BASE_URL`
- `VITE_WS_BASE_URL`
- `VITE_MAPBOX_TOKEN`

## Docker Compose Run

```bash
cp .env.example .env
docker compose up --build
```

The stack exposes:

- App entrypoint: `http://localhost`
- Backend health: `http://localhost/health`
- Frontend container directly: `http://localhost:4173`
- Backend directly: `http://localhost:8000`

## Database Migrations

Inside the backend container:

```bash
docker compose exec backend alembic upgrade head
```

## Seed Demo Data

The backend attempts to seed demo data on startup when `SEED_DEMO_DATA=true`. You can also run it manually:

```bash
docker compose exec backend python -m app.utils.seed_demo
```

## Local Non-Docker Development

Backend:

```bash
cd backend
python3.11 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload
```

Frontend:

```bash
cd frontend
npm install
npm run dev
```

## Tests

Backend:

```bash
cd backend
pytest
```

Frontend:

```bash
cd frontend
npm test
```

## Demo Credentials

- Admin: `admin@roadnet.local` / `RoadNet123!`
- User: `mariam@roadnet.local` / `RoadNet123!`
- User: `omar@roadnet.local` / `RoadNet123!`

## Useful API Examples

Login:

```bash
curl -s -X POST http://localhost/api/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@roadnet.local","password":"RoadNet123!"}'
```

Nearby reports:

```bash
curl "http://localhost/api/v1/reports/nearby?lat=30.0444&lng=31.2357&radius=5000"
```

Create report:

```bash
curl -X POST http://localhost/api/v1/reports \
  -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"category":"traffic","title":"Heavy traffic near Nasr City","description":"Slow moving around Abbas El Akkad","latitude":30.0517,"longitude":31.3401,"severity":3}'
```

## Demo Walkthrough

1. Start the stack with `docker compose up --build`.
2. Open `http://localhost` and sign in with the seeded admin account.
3. Inspect the live feed and seeded Cairo reports on the dashboard.
4. Create a new report from the quick-report panel.
5. Open the report details page and confirm or comment on the event.
6. Use the route planner to compare fastest, safest, and balanced recommendations.
7. Visit the admin dashboard to flag or remove low-confidence reports and review hotspots.

## Final File Tree

```text
.
├── .env.example
├── README.md
├── backend
├── docker-compose.yml
├── frontend
├── nginx
└── roadnet_cairo.postman_collection.json
```

## Future Roadmap

- Full Arabic and RTL interface
- Push notifications and geofenced alert delivery
- OSRM or richer Mapbox routing enhancements
- AI-assisted spam detection, Arabic NLP classification, and anomaly scoring
- Multi-city support for Alexandria and nationwide rollout
