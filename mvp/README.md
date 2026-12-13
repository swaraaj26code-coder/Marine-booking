# Marine Book: local MVP

Seafarer flight booking from search to e-ticket: **search → compare marine vs public fares → book → pay (simulated) → desk issues ticket → email notifications (simulated) → cancel/refund**.

```
Next.js (localhost:3001)  →  /api  →  FastAPI (localhost:8000)  →  Python dicts in memory
```

No database, no login, no external APIs. Restarting the backend clears all bookings.

## Quick start (Windows)

Double-click **`start.bat`**. It installs packages on first run, opens two server windows, and opens http://localhost:3001 in your browser.
Double-click **`stop.bat`** to stop both. It only stops this project's python/node processes on ports 8000 and 3001.

- Crew booking site: http://localhost:3001
- Bridge console: http://localhost:3001/bridge
- API docs: http://localhost:8000/docs

## Run it manually

**1. Backend** (terminal 1)
```bash
cd mvp/backend
python -m venv .venv
.venv\Scripts\activate          # macOS/Linux: source .venv/bin/activate
pip install -r requirements-dev.txt   # requirements.txt is the slim set Vercel installs
uvicorn main:app --reload --port 8000
```
Interactive API docs: http://localhost:8000/docs

**2. Frontend** (terminal 2)
```bash
cd mvp/frontend
npm install
npx next dev -p 3001
```
Open http://localhost:3001. The frontend calls `/api/...`; in development Next.js forwards that to FastAPI on port 8000 (`next.config.ts`), and on Vercel `vercel.json` routes it to the Python service.

**3. Tests**
```bash
cd mvp/backend && .venv\Scripts\python -m pytest -q      # 12 API tests
cd mvp/frontend && npx playwright test                   # 7 browser tests in Edge; starts both servers itself
```
The browser tests click through the real UI against the real API: the full booking journey, plus the bridge telemetry, telegraph, SMCP transmit, MAYDAY channel rule, flag translator and the day/night/red-shift modes.

## Bridge console (`/bridge`)

A ship-bridge UI with dummy data from `backend/bridge.py`. The ship is simulated off Dakar and moves in real time.

| Area | What you can do |
|------|-----------------|
| Command bar | Vessel, callsign, IMO, UTC and local clock, live GPS position, VHF channel select, Day/Night and Red-shift toggles |
| Helm (left) | Compass rose (HDG), SOG, depth under keel, rudder angle. The **engine telegraph** (Full Astern … Full Ahead) changes the ship's speed over about a minute |
| SMCP Builder | Pick a category and marker, choose a phrase, edit the `[variables]` inline, **Transmit** (logged with an automatic coast-station reply) or **Radio readout** (browser text-to-speech) |
| Signal deck | Type a word or callsign to see its signal flags, NATO phonetics and Morse code. **Play Morse** sounds the 600 Hz tone. Tap A/H/O/V to hoist an emergency flag |
| VHF log | Timestamped feed with channel, speaker and marker, plus ▶ to replay a message aloud |

Rules enforced by the backend: MAYDAY, PAN-PAN and SECURITE calls must go out on CH 16, and a phrase cannot be sent while any `[variable]` is still blank.

Bridge demo: open `/bridge` → set the telegraph to **STOP** and watch SOG fall → **Port Operations**, pick a phrase, change the time → **Transmit** → Port Control replies in the log → switch VHF to CH 12 and try a MAYDAY (refused) → back to CH 16 (MRCC Dakar acknowledges) → type `SOS` in the translator → **Night**, then **Red**.

## Demo journey (5 minutes)

1. **Home**: click **Dakar → Las Palmas**.
2. **Results**: the marine fare ($240, 40 kg, free date change) is shown next to the public fares, with "Save $25 vs public". Click **Book** on the marine fare.
3. **Passenger details**: fill the form. Marine fares require a CDC number and the Letter of Guarantee checkbox. Click **Continue to payment**.
4. **Payment**: click test card `4000 0000 0000 0002` to see a **decline**, then `4242 4242 4242 4242` to pay. Expiry `12/30`, CVC `123`.
5. **Booking page**: status **Paid, ticketing**, with 3 notifications (received, payment failed, payment received).
6. **Marine desk** (top nav): click **Issue ticket**.
7. **My booking**: enter `MB-1001`. Status **Ticketed**, with the PNR, the e-ticket number and the "E-ticket issued" email.
8. Click **Cancel booking**: refund = fare − $50 marine refund fee. The $25 service fee is kept.

The backend console prints each simulated email as `[email] to=... subject=...`.

## Business rules

| Rule | Where |
|------|-------|
| Total = fare + $25 service fee | `main.py` `SERVICE_FEE` |
| Marine fare needs a CDC number + Letter of Guarantee | `create_booking` |
| Travel date cannot be in the past | `create_booking` |
| Card must pass the Luhn check and not be expired. `4000 0000 0000 0002` always declines | `pay_booking` |
| Only the last 4 digits of the card, passport and CDC are kept | `pay_booking`, `mask()` |
| Pay only when `PENDING_PAYMENT` (no double charge); issue only when `PAID` | `pay_booking`, `issue_ticket` |
| Cancel: unpaid → CANCELLED; paid → full refund; ticketed → fare − refund fee, service fee kept | `cancel_booking` |

Statuses: `PENDING_PAYMENT → PAID → TICKETED`, with exits to `CANCELLED` / `REFUNDED`.

## API

| Method | Path | Used by |
|--------|------|---------|
| GET | `/api/health` | |
| GET | `/api/airports` | Search form |
| GET | `/api/routes/popular` | Home |
| GET | `/api/documents` | Home |
| GET | `/api/fares/search?origin=&destination=` | Results |
| GET | `/api/fares/{id}` | Passenger details |
| POST | `/api/bookings` | Passenger details |
| GET | `/api/bookings` | Marine desk |
| GET | `/api/bookings/{ref}` | Booking page, Pay, My booking |
| POST | `/api/bookings/{ref}/pay` | Pay |
| POST | `/api/bookings/{ref}/issue` | Marine desk |
| POST | `/api/bookings/{ref}/cancel` | Booking page, Marine desk |

## Files

```
mvp/backend/
  data.py             sample airports, routes, documents, fares
  main.py             all endpoints + booking/payment/notification logic
  bridge.py           bridge console API: simulated ship, SMCP phrases, VHF log
  test_bridge.py      6 bridge API tests
  test_main.py        6 API tests covering the full journey and rules
  requirements.txt
mvp/frontend/
  lib/api.ts          fetch helper (same-origin /api), types, formatters
  components/         AppNav (sidebar, top bar, mobile tabs), Icon, Ocean, SearchForm, StatusBadge
  app/layout.tsx      header, nav, demo banner
  app/page.tsx        Home
  app/search/         Results
  app/book/           Passenger details
  app/booking/[ref]/  Booking page + pay/
  app/track/          My booking
  app/desk/           Marine desk
  app/bridge/         Bridge console page
  components/bridge/  Helm (compass, rudder, telegraph), SmcpBuilder, SignalDeck, VhfLog, signals (flags/Morse/phonetic)
  e2e/                Playwright browser tests
```

## Progress

| Phase | Item | Status |
|-------|------|--------|
| 1 Scope | Reference analysis, MVP scope, folder structure | ✅ |
| 2 Frontend | Home, Results, Passenger details, Pay, Booking, My booking, Desk | ✅ |
| 3 Backend | 12 endpoints, in-memory data, validation | ✅ |
| 4 Integration | Every button and form calls the API; errors from the API are shown in the UI | ✅ |
| 5 Testing | 12 pytest API tests; 7 Playwright browser tests (booking journey + bridge); `next build` + lint clean | ✅ |
| Bridge | `/bridge` console: telemetry, telegraph, SMCP builder, flag/Morse translator, VHF log, day/night/red-shift | ✅ |
| Tooling | `start.bat` / `stop.bat` | ✅ |

## Deploy to Vercel

See the [root README](../README.md#demo-app). `vercel.json` at the repo root defines two services, `mvp/frontend` and `mvp/backend`, and routes `/api/*` to FastAPI.

## Not in this MVP
Real payments, real emails or SMS, login/roles, a database, French, LoG/PDF generation, rebooking. See [../docs](../docs) for the full product design.
