# 3. Flows

These are MVP flows. Steps marked **(ops)** are done by our ops desk in the MVP. In Phase 2 a supplier adapter performs them, and the screens and states stay the same.

## 3.1 Organization onboarding
1. Platform admin creates the organization and invites its `ORG_ADMIN`, who sets up MFA.
2. The admin adds users, vessels, the LoG letterhead and signatory, the approval threshold and the billing currency.
3. Coordinators import the crew from a CSV template or add them one by one, then upload passport and CDC scans.
4. Ops or the coordinator verifies the documents. The roster then shows a green, amber or red status for each seafarer.

## 3.2 Crew change → ticket (main flow)

```mermaid
sequenceDiagram
    actor C as Coordinator
    participant P as Platform
    actor O as Ops desk
    participant S as Consolidator / airline
    actor F as Seafarer (PWA)

    C->>P: Create crew change (vessel, port, date)
    C->>P: Add travelers (sign-on / sign-off), travel window
    P->>P: Run compliance check per trip
    P-->>C: Roster with doc status (green / amber / red)
    P->>O: Quote task per trip (SLA timer starts)
    O->>S: Request marine + public fares
    O->>P: Enter 1-3 offers per trip (rules, baggage, expiry)
    P-->>C: Offers ready (side-by-side compare)
    C->>P: Select offer(s)
    P->>P: Re-check compliance, generate LoG draft
    C->>P: Approve (or admin if > threshold)
    P->>O: Booking task
    O->>S: Reserve + issue (with LoG / CDC)
    O->>P: Record PNR, ticket no., upload e-ticket
    P->>P: Booking TICKETED, ledger: ticket cost + $25 fee
    P-->>F: Itinerary, e-ticket, LoG on phone
    P-->>C: Crew change dashboard updated
```

Rules applied along the way:
- Offers past `expires_at` are greyed out and cannot be selected.
- Selecting an offer for a trip that fails compliance is allowed. The booking stops at `MANUAL_REVIEW` and cannot be ticketed.
- If ops finds the price changed when reserving, the booking moves to `REPRICE` and the coordinator approves the new price or rejects it.

## 3.3 Compliance check

```mermaid
flowchart TD
    A[Trip created or changed / doc uploaded / offer selected] --> B[Load traveler docs + route rules for nationality, destination, transit, carrier]
    B --> C{Passport valid >= 6m after arrival?}
    C -- no --> F[FAIL: passport]
    C -- yes --> D{CDC valid through arrival + 30d?}
    D -- no --> F2[FAIL: CDC]
    D -- yes --> E{Visa / transit visa / OKTB / yellow fever required by rules?}
    E -- required & missing --> F3[FAIL: missing doc]
    E -- ok --> G{Marine fare?}
    G -- yes --> H{LoG approved?}
    H -- no --> R[NEEDS_REVIEW: LoG pending]
    H -- yes --> V
    G -- no --> V{All docs VERIFIED?}
    V -- no --> R2[NEEDS_REVIEW: unverified scans]
    V -- yes --> P[PASS]
```

- The check runs again on every event that affects it: a document upload, a date change, a route change, or a new offer selection.
- If no route rule matches a combination, the result is `NEEDS_REVIEW`, not `PASS`.
- The platform helps people check documents. **It never guarantees** boarding or entry, and the UI says so.

## 3.4 Letter of Guarantee
1. The coordinator clicks **Generate LoG** on a trip.
2. The platform fills the agency's template with the traveler (name, passport, CDC, rank, nationality), the vessel (name, IMO, flag), the port, the joining date and the flight. It renders a PDF with Jinja2 and WeasyPrint. State: `DRAFT`.
3. The signatory reviews and approves it. Their stored signature and stamp image are added and the state becomes `APPROVED`. If an airline requires a wet signature, they print it, sign it, upload the scan, and the state becomes `SIGNED_UPLOADED`.
4. The LoG is attached to the booking task for ops and appears in the seafarer's app.
5. A change to the date, flight or vessel makes the LoG `VOID` and a new one must be generated. Old versions are kept.

## 3.5 Vessel ETA change → group rebook

```mermaid
flowchart LR
    A[Coordinator changes crew change date] --> B[Platform lists affected trips + bookings]
    B --> C[Coordinator confirms new travel windows]
    C --> D[Change request per booking, reason ETA_CHANGE]
    D --> E[Ops quotes penalty + fare difference]
    E --> F{Within tolerance / approved?}
    F -- yes --> G[Ops exchanges ticket, records new ticket no.]
    F -- no --> H[Coordinator picks alternative or cancels]
    G --> I[Compliance re-run, LoG regenerated, seafarer notified]
```

This is the flow the investor demo should show: **one date edit creates N change requests** whose penalties are visible before anyone approves them.

## 3.6 Cancellation & refund
1. The coordinator cancels the trip. If the booking is not yet `TICKETED`, it goes straight to `CANCELLED` and no fee is charged.
2. If the booking is `TICKETED`, ops quotes the refund under the fare rule. The coordinator confirms. The booking moves to `REFUND_PENDING`.
3. When the supplier confirms the refund, the booking moves to `REFUNDED`. The ledger records a `REFUND` entry (the ticket amount minus the penalty) and a `PENALTY` entry.
4. The booking fee is **not refunded** once a ticket has been issued (to confirm).

## 3.7 Supplier failure / timeout
- Any call to a supplier with an unknown outcome (a timeout, a 5xx error, or ops unable to confirm) moves the booking to `MANUAL_REVIEW` and creates an ops task.
- Ops checks the PNR with the supplier, then records one of three outcomes: confirmed, not created, or a duplicate to void.
- The idempotency key stops a coordinator who clicks twice from creating a second booking.
- An ops task that is not picked up within its service level is escalated by email to the ops lead.

## 3.8 Seafarer app (PWA)
1. The seafarer receives an invite link by email (WhatsApp in Phase 2) and signs in with an email OTP, with no password to remember.
2. Home screen: the next trip, with flight, PNR, e-ticket, LoG and baggage allowance, available offline once loaded.
3. Documents: see what is expiring and upload a new scan with the phone camera. The coordinator then verifies it.
4. Notifications: ticket issued, schedule changed, document expiring, LoG ready.
5. Seafarers **cannot** book, approve, or see fares. Prices stay with the agency.

## 3.9 Monthly billing
1. On the 1st, a job collects each organization's ledger entries for the previous month: ticket costs (if we settle with the supplier), booking and modification fees, and the subscription.
2. It generates a draft invoice. Finance reviews it and issues the PDF with its CSV detail.
3. When the bank transfer arrives, finance marks the invoice paid and the ledger entries become `PAID`.
4. Reconciliation report: the ticket cost on each booking against the supplier statement. Any difference is flagged.
