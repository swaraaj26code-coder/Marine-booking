# Marine Book: feature list (demo MVP)

Everything the demo app does today, in the order a user meets it. All data is sample data held in memory. Payments and emails are simulated, nothing real is charged or sent, and a server restart wipes every booking.

## 1. Seafarer booking: end to end

| Step | Page | What the user can do |
|---|---|---|
| 1. Discover | Home `/` | See "Crew travel, simplified", popular crew-change routes (tap to see tomorrow's fares), why marine fares are better, and the documents to carry |
| 2. Search | `/search` | Pick origin, destination and date. See marine and public fares side by side with airline, flight number, times, duration, stops, baggage, and change and refund rules |
| 3. Book | `/book` | Enter traveller details (passport names) and contact email and phone. For marine fares, add a CDC number and confirm the Letter of Guarantee. The fare, the $25 service fee and the total are shown |
| 4. Pay | `/booking/{ref}/pay` | Simulated card payment with a card-number check (Luhn). The test card 4242 4242 4242 4242 succeeds and 4000 0000 0000 0002 is declined. The user can also choose "Pay later" |
| 5. Confirmation | `/booking/{ref}` | See the booking reference, status, passenger, payment (card last 4 only), status history and all email notifications. The user can refresh or cancel |
| 6. Ticket | (desk issues it) | The e-ticket number appears on the booking page and a "ticket issued" email is sent |
| 7. Track | `/track` | Find any booking by its reference |
| 8. Cancel / refund | Booking page | Cancel the booking. The refund follows the rules below and a refund email is sent |

### Booking statuses
`PENDING_PAYMENT` → `PAID` → `TICKETED`, and from any of these a booking can be cancelled, ending as `CANCELLED` or `REFUNDED`. Each change is recorded in the status history.

### Business rules
- **Marine fares** are cheaper, include 40 kg of baggage and a free date change, and are refundable with a $50 fee. A booking needs a CDC number and a Letter of Guarantee.
- **Public fares** include 23 kg of baggage, carry a $150 change fee and are non-refundable.
- **Service fee:** $25 on every booking. It is kept once a ticket is issued.
- **Refunds:**
  - Cancelled before payment: nothing is charged.
  - Paid but not yet ticketed: full refund.
  - Ticketed: the fare minus the fare's refund fee.
- **Notifications** are simulated emails, sent when a booking is received, a payment succeeds or fails, a ticket is issued, and a booking is cancelled or refunded.
- **Card safety:** only the last 4 digits of a card are stored.

### Sample network
- **Airports:** Dakar, Abidjan, Lagos, Las Palmas, Amsterdam (for Rotterdam port), Mumbai, Singapore, Manila and Dubai.
- **Fares:** 14 sample fares on 6 routes, with fictional airlines.

## 2. Marine desk (admin, `/desk`)
- See every booking with its passenger, route, status and amount.
- Issue a ticket for a paid booking.
- Cancel or refund a booking.
- Refresh the list; an empty list prompts you to "Make one".
- There is no login: this is the Sprint 1 single-admin scope. Role-based access is planned for Sprint 2.

## 3. Ship Bridge console (`/bridge`)
Ship Bridge console for the simulated vessel MV OCEAN STAR (callsign 6WOS4, IMO 9876543).

- **Command bar:** UTC clock, vessel identity, selected VHF channel, and Day / Night / Red-shift display modes.
- **Helm:**
  - Compass showing heading.
  - Speed over ground (SOG) and depth below keel (DBK) readouts.
  - Rudder angle indicator.
- **Engine telegraph:** orders from Full Astern to Full Ahead. Speed and position change over time to follow the order, and autopilot keeps the heading.
- **IMO SMCP builder:** compose standard marine radio messages from phrase templates. Markers are MAYDAY, PAN-PAN and SECURITE; emergency markers are only allowed on channel 16. Messages can be read aloud with text-to-speech.
- **VHF radio:** channels 16, 6, 12, 13, 14 and 67. A transmit log shows simulated replies from MRCC Dakar, Dakar VTS, Port Control and the Pilot Station.
- **Signal deck (International Code of Signals):**
  - Turns any text or callsign into signal flags (all 26), NATO phonetic words and Morse code, with Morse audio playback.
  - Emergency flags you can tap to hoist.
- **Reset:** returns the simulation to its starting state.

## 4. Look and feel
- **Booking app:** "Oceanic Minimalism" style, with a navy sidebar, a white top bar, teal active markers and soft 150–300 ms motion.
- **Mobile:** a bottom tab bar on small screens.
- **Fonts:** Inter and Manrope, bundled with the app so it works offline. Line icons are hand-drawn and the page backgrounds have a wave pattern.
- **Accessibility:** touch targets of 44 px or more, ARIA labels, and animation respects the system's reduced-motion setting.

## 5. Platform and quality
- **Stack:** Next.js 16 with React 19, TypeScript and Tailwind 4 on the front end; a FastAPI (Python 3.12) back end with in-memory data.
- **API:** 12 booking endpoints and 7 bridge endpoints, all under `/api`.
- **Tests:**
  - 12 back-end tests (pytest).
  - 7 end-to-end browser tests (Playwright), covering the full booking journey and the bridge.
- **Running locally:** `start.bat` and `stop.bat` start and stop the demo. The app runs at http://localhost:3001 and the API on port 8000.
- **Deploy:** the repository includes a Vercel configuration (`vercel.json`) that serves the web app and the API from one domain.

## Not in the MVP (yet)
- **Infrastructure:** a real database, real payments, real email or SMS, and live airline (GDS) fares.
- **Accounts and access:** user accounts, login and role-based access (planned for Sprint 2).
- **Other:** a native mobile app, multiple languages, and multi-passenger or group bookings.
