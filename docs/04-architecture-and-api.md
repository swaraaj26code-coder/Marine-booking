# 4. Architecture & API

## 4.1 Shape: modular monolith

```mermaid
flowchart LR
    W[Web app - coordinators, ops, finance<br/>React + TS, PWA] --> API
    M[Seafarer PWA<br/>same web app, mobile routes] --> API
    N[Native app - Phase 2<br/>Expo / React Native] -.-> API
    subgraph Backend [Python backend - one deployable]
      API[FastAPI /v1] --> MOD[Modules: identity, crew, trips, offers,<br/>bookings, compliance, documents, billing, notify, audit]
      WK[Worker - Procrastinate jobs:<br/>alerts, SLA timers, invoices, emails]
    end
    MOD --> DB[(PostgreSQL 16)]
    WK --> DB
    MOD --> OBJ[(Object storage<br/>encrypted docs, PDFs)]
    MOD --> SUP[Supplier adapter]
    SUP --> MAN[ManualSupplier - ops desk, MVP]
    SUP -.-> CON[Consolidator API - Phase 2]
    SUP -.-> AGG[Public fare aggregator API - Phase 2]
    WK --> MAIL[Email provider + Web Push]
```

There is **one repo, one backend image, and one process type in two roles**: `api` and `worker`. Modules call each other through plain Python functions, not over HTTP. The only interface built to be swapped is the supplier adapter, because suppliers will change.

## 4.2 Stack

| Concern | Choice | Why |
|---------|--------|-----|
| Language | Python 3.12 | Team choice |
| API | FastAPI + Pydantic v2 | Typed, generates OpenAPI from the code |
| ORM / migrations | SQLAlchemy 2 + Alembic | Standard, mature |
| DB | PostgreSQL 16 (managed) | Relational data, JSONB for segments and checklists |
| Jobs / scheduling | Procrastinate (Postgres-backed) | No Redis or broker to run in the MVP. **Shortcut:** move to Celery or Redis only if job volume outgrows Postgres |
| Files | S3-compatible storage, server-side encryption, private bucket, signed URLs | |
| PDFs | Jinja2 + WeasyPrint | LoGs and invoices |
| Auth | Managed OIDC provider (e.g. Auth0, Cognito, Keycloak-as-a-service) | We do not write MFA or password handling ourselves. Seafarers sign in with an email OTP |
| Web + mobile | React + TypeScript + Vite as a PWA, i18n FR/EN | One front end; installable on phones; works offline for the itinerary |
| Native app (Phase 2) | Expo (React Native) | Reuses the API and TS types generated from the OpenAPI schema |
| Email | Transactional provider (SES / Postmark) | |
| Observability | Sentry + structured JSON logs + uptime checks | Enough for the MVP |
| CI/CD | GitHub Actions → container registry → managed container host | |
| Hosting | One region close to users (e.g. EU-West Paris) ⚖ check Senegal data-transfer rules | |
| Testing | pytest, httpx test client, factory fixtures, a real Postgres in CI | |

Not in the MVP: Kubernetes, microservices, Kafka, Temporal, Redis, GraphQL, an event-sourcing framework.

## 4.3 Repo layout

```
marine-book/
  backend/
    app/
      main.py            # FastAPI app, routers
      core/              # config, db session, auth deps, tenant scoping, errors, audit
      identity/          # orgs, users, roles
      crew/              # vessels, travelers, documents
      trips/             # crew changes, trips
      offers/            # fare offers, compare
      bookings/          # state machine, tickets, change requests
      compliance/        # route rules, checker, LoG
      suppliers/         # adapter protocol + manual implementation
      billing/           # ledger, invoices
      notify/            # email, web push
      jobs.py            # procrastinate tasks
    migrations/
    tests/
  web/                   # React PWA
  docs/
  docker-compose.yml     # postgres + api + worker + minio for local dev
```

Inside each module: `models.py`, `schemas.py`, `service.py`, `api.py`. Do not add more layers to a module until it actually needs them.

## 4.4 Supplier adapter (the one deliberate abstraction)

```python
class Supplier(Protocol):
    def search(self, trip: Trip) -> list[OfferIn]: ...
    def reserve(self, offer: FareOffer, travelers: list[Traveler], idem_key: str) -> ReserveResult: ...
    def issue(self, booking: Booking, idem_key: str) -> IssueResult: ...
    def quote_change(self, booking: Booking, new_window: Window) -> ChangeQuote: ...
    def cancel(self, booking: Booking) -> CancelResult: ...
```

`ManualSupplier` turns each call into an ops task and returns `PENDING`. Ops completes the task in the UI. Phase 2 adapters call real APIs. Every result is one of `CONFIRMED`, `REJECTED`, `PENDING` or `UNKNOWN`, and `UNKNOWN` always sends the booking to `MANUAL_REVIEW`.

## 4.5 Multi-tenancy
- Every tenant table has `org_id`. One FastAPI dependency gets the `org_id` from the token, and every query goes through a scoped session helper that adds `WHERE org_id = :org`.
- Seafarers are scoped further, to their own `traveler_id`.
- Staff roles (`OPS_AGENT`, `PLATFORM_ADMIN`) act across organizations through explicit endpoints, and every access is audited.
- **Shortcut:** isolation is enforced in the application layer and covered by a tenant-isolation test suite. Add Postgres row-level security in Phase 2 as a second safeguard.

## 4.6 API contract (v1, REST, JSON)

Conventions: `/v1` prefix; bearer JWT; `Idempotency-Key` header required on every POST that creates a booking, ticket, change or payment; cursor pagination (`?cursor=&limit=`); errors use RFC 9457 problem+json, e.g. `{type, title, status, detail, code}`; timestamps are ISO 8601 UTC; money is `{amount_minor, currency}`.

| Method & path | Who | Purpose |
|---------------|-----|---------|
| `GET /v1/me` | all | Profile, role, org, locale |
| `POST/GET/PATCH /v1/vessels` | coordinator, admin | Vessels |
| `POST/GET/PATCH /v1/travelers` | coordinator | Crew roster; `?doc_status=red` |
| `POST /v1/travelers/import` | coordinator | CSV import (validates, returns row errors) |
| `POST /v1/travelers/{id}/documents` | coordinator, seafarer (self) | Returns a signed upload URL + document id |
| `PATCH /v1/documents/{id}` | coordinator, ops | Verify or reject, fix the metadata |
| `POST/GET/PATCH /v1/crew-changes` | coordinator | A PATCH to `planned_date` starts the rebook flow (3.5) |
| `POST /v1/crew-changes/{id}/trips` | coordinator | Add travelers to a crew change |
| `GET /v1/trips/{id}/compliance` | coordinator, ops | Checklist + result |
| `POST /v1/trips/{id}/compliance/override` | org admin, ops | Override NEEDS_REVIEW; a reason is required |
| `POST /v1/trips/{id}/offers` | ops | Enter an offer (MVP) |
| `GET /v1/trips/{id}/offers` | coordinator | Compare offers |
| `POST /v1/bookings` | coordinator | `{trip_id, offer_id}` + Idempotency-Key |
| `POST /v1/bookings/{id}/approve` | coordinator / admin per threshold | |
| `POST /v1/bookings/{id}/tickets` | ops | Record ticket no. + upload e-ticket |
| `POST /v1/bookings/{id}/changes` | coordinator | Request a change or cancellation |
| `POST /v1/changes/{id}/quote`, `/approve`, `/complete` | ops / coordinator | Change lifecycle |
| `POST /v1/trips/{id}/log`, `POST /v1/log/{id}/approve` | coordinator / signatory | LoG |
| `GET /v1/me/trips` | seafarer | Itinerary for the PWA |
| `GET /v1/ops/tasks` | ops | Queue with SLA timers |
| `GET /v1/invoices`, `GET /v1/invoices/{id}.pdf` | finance, admin | |
| `GET /v1/reports/summary?from=&to=` | admin, finance | Bookings, spend, savings, rebook time |
| `GET /v1/audit?entity=&id=` | admin, ops | Audit trail |

## 4.7 Security controls (MVP)
- TLS everywhere. The database and object storage are encrypted at rest. Passport and CDC numbers are also encrypted at the field level.
- Documents sit in a private bucket and are reachable only through signed URLs valid for 10 minutes. Every download is logged in the audit log.
- MFA is required for every non-seafarer role. Roles are checked on every endpoint, and a test asserts that every route declares its allowed roles.
- No card data is stored. Payments are bank transfers against invoices.
- Upload limits: PDF, JPG and PNG only, 10 MB maximum. The file type is checked from the file's content, not its extension.
- Rate limiting on the auth and OTP endpoints, through the provider or a reverse proxy.
- Secrets live in the cloud secret manager, never in the repo.
- Backups: daily database snapshots plus point-in-time recovery. A restore is tested once before the pilot.
- ⚖ Before go-live: register with Senegal's CDP (Law 2008-12), review cross-border data transfer, check whether a travel-agency licence is needed for our role or whether the partner holds it, and screen against sanctions lists for vessels and organizations.

## 4.8 Reliability targets (MVP)
- 99.5% uptime during the pilot, rising to 99.9% after Phase 2. Supplier outages do not count against it.
- API p95 under 300 ms for reads.
- No booking is lost or duplicated: idempotency keys, state transitions inside DB transactions, and an outbox table for notifications that a job sends.
- Recovery objectives: RPO 15 min (point-in-time recovery), RTO 4 h.
