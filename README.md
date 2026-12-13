# Marine Book: Crew Travel Platform

A B2B platform for crewing agencies and offshore vessel operators. They use it to plan crew changes, check seafarer travel documents, compare marine and public fares, get tickets issued, and rebook when a vessel's ETA moves. It starts in Dakar, Senegal.

> Status: **design v0.2 + a working demo MVP**. All market and financial figures are assumptions until they are validated.

## Demo app

A working end-to-end demo lives in [`mvp/`](mvp/README.md): a crew flight booking site (search → book → pay → ticket → notifications → refund) and a ship bridge console. Next.js + FastAPI, in-memory sample data.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fswaraaj26code-coder%2FMarine-booking)

- **Deploy:** click the button (or in Vercel: *Add New → Project → Import* this repo). [`vercel.json`](vercel.json) uses Vercel Services: `mvp/frontend` (Next.js) serves the site and `mvp/backend` (FastAPI) serves `/api/*`. No settings or environment variables needed.
- **Run locally (Windows):** double-click `mvp/start.bat`, then open http://localhost:3001. `mvp/stop.bat` stops it.
- **Demo data is in memory.** On Vercel each server instance has its own memory, so bookings and bridge state can reset when an instance restarts or a request lands on another one. Add a store (e.g. Postgres or Redis) before real use.

```
vercel.json          Vercel Services config (web + api)
docs/                product and technical design
mvp/frontend/        Next.js 16 + React + TypeScript + Tailwind
mvp/backend/         FastAPI app (main.py, bridge.py), sample data, tests
mvp/start.bat        local start / stop scripts
```

## Read in this order

| # | Document | Answers |
|---|----------|---------|
| 1 | [Product & MVP](docs/01-product-and-mvp.md) | Who it is for, what problem it solves, what is in and out of the MVP, and why |
| 2 | [Domain model & parameters](docs/02-domain-model-and-parameters.md) | Entities, fields, enums, state machines, configurable business rules with defaults |
| 3 | [Flows](docs/03-flows.md) | Step-by-step journeys with diagrams: crew change, compliance, LoG, rebooking, refunds, failures |
| 4 | [Architecture & API](docs/04-architecture-and-api.md) | Python stack, modular monolith, supplier adapter, API contract, security |
| 5 | [Delivery plan](docs/05-delivery-plan.md) | Agile sprints, backlog by impact and risk, acceptance tests, investor metrics, open decisions |
| S1 | [Sprint 1 functional spec](docs/sprints/sprint-01-functional-spec.md) | One admin, organization, vessels, seafarer roster, CSV import, documents, audit |

## Five decisions that shape everything

1. **Concierge first, automation second.** In the MVP, our ops desk gets marine fares from a consolidator and enters them into the platform. The software already handles the crew change, documents, LoG, approval, itinerary and invoice. Automating supplier connections comes after we have bookings and contracts. *Why:* we earn revenue without IATA accreditation or GDS contracts, and we prove demand before paying for integrations.
2. **Crew change is the main unit, not a single ticket.** Coordinators plan "6 crew sign on MV X at Dakar on 12 March", not one flight at a time. When the ETA slips, they rebook the whole group in one action.
3. **One Python backend as a modular monolith** (FastAPI + PostgreSQL). It is a single deployable with clear module boundaries and no microservices. We split a module out only when load or team size forces it.
4. **One web app, installable on phones (PWA), for the MVP.** Coordinators use it on desktop and seafarers on mobile. Native apps come in Phase 2 and use the same API.
5. **No card data in the MVP.** We invoice agencies on credit terms and they pay by bank transfer. This keeps us out of PCI scope and suits how B2B travel is paid in the region.

## Tech at a glance

Python 3.12, FastAPI, Pydantic v2, SQLAlchemy 2 + Alembic, PostgreSQL 16, Procrastinate (a Postgres-backed job queue, so no Redis yet), S3-compatible encrypted storage, React + TypeScript PWA, Docker, GitHub Actions. See [architecture](docs/04-architecture-and-api.md).
