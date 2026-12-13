# 5. Delivery Plan (Agile)

## 5.1 Working model
- **2-week sprints.** Each sprint ends with a demo of working software on a staging environment, then a retro.
- **Assumed team:** 2 Python backend engineers, 1 front-end engineer, 1 product owner/designer (part-time), and 1 ops agent from Sprint 3.
- **Definition of done:** merged to main, tests pass in CI, migration applied on staging, OpenAPI updated, FR/EN strings present, audit events written, demoed.
- **Backlog order:** by impact ÷ risk. We build what proves value without waiting on a third party.

## 5.2 Impact / risk ranking

| Capability | Impact | Risk | Depends on 3rd party? | Phase |
|-----------|--------|------|-----------------------|-------|
| Crew roster + document vault + expiry alerts | High | Low | No | MVP |
| Crew change dashboard (group view) | High | Low | No | MVP |
| Compliance checklist (route rule table) | High | Low | No | MVP |
| LoG generator + approval | High | Low | No | MVP |
| Ops-entered offers + compare | High | Low | Consolidator (manual) | MVP |
| Booking state machine + audit | High | Low | No | MVP |
| ETA-change group rebook | High | Medium | Ops performs the exchange | MVP |
| Seafarer PWA itinerary | High (demo) | Low | No | MVP |
| Monthly invoice + CSV | Medium | Low | No | MVP |
| WhatsApp notifications | High | Medium | Meta Business API | Phase 2 |
| Public fare API search | Medium | Medium | Aggregator contract | Phase 2 |
| Consolidator API (marine fares) | High | High | Contract + API access | Phase 2 |
| Automated ticket issuance | High | High | Ticketing authority | Phase 2–3 |
| Native apps (Expo) | Medium | Low | App stores | Phase 2 |
| Card / mobile money payments | Low (B2B) | High | PSP, PCI | Phase 3 |
| Timatic visa rules | Medium | Medium | IATA licence | Phase 3 |
| ERP / crew-system integrations | Medium | Medium | Per customer | Phase 3 |

## 5.3 Roadmap

| Sprint | Goal | Demo at the end of the sprint |
|--------|------|--------------------------------|
| **0** (2 wks, runs alongside) | Discovery: interview 5 Dakar agencies, sign a consolidator partner, collect real LoG templates, start the legal review, set up the repo/CI/staging skeleton | Clickable mock-up of the crew change screen; one signed letter of intent |
| **1** | One administrator (MFA), organization profile, vessels, seafarer roster, CSV import, documents with expiry status, audit history, FR/EN. [Functional spec](sprints/sprint-01-functional-spec.md) | Admin imports 50 crew from a French CSV; roster shows red/amber/green |
| **2** | Role-based access (users, invites, roles, MFA for all), document verification, expiry alert emails, route rules, compliance checker | Admin invites a coordinator; an expired CDC blocks a trip |
| **3** | Crew changes, trips, ops task queue, ops offer entry, offer compare | Crew change for 6 seafarers; ops enters marine and public offers; coordinator compares |
| **4** | Booking state machine, approvals, ticket recording, LoG generation | **Investor demo v1:** from crew change to ticket and LoG, end to end |
| **5** | Seafarer PWA, notifications, ETA-change group rebook, cancel/refund | **Investor demo v2:** change the vessel date and 6 change requests appear; the seafarer's phone updates |
| **6** | Ledger, invoices, reports (spend, savings, rebook time), audit view, hardening, restore test | Pilot go-live with 2–3 agencies |
| Pilot (8–12 wks) | Real bookings, weekly feedback, fix and measure | Metrics pack for the seed round |
| Phase 2 | Supplier APIs, WhatsApp, native app, RLS, change automation | |

**MVP target: about 14 weeks from kick-off to pilot.** Assumes the team above and a consolidator signed in Sprint 0.

## 5.4 Epics → first user stories (samples)

- **E1 Crew roster.** *As a coordinator I import my crew from a CSV so I don't retype 200 people.* AC: invalid rows are reported with line numbers; duplicates are matched on passport number; nothing is imported until I confirm.
- **E2 Compliance.** *As a coordinator I see why a seafarer is red before I ask for fares.* AC: each failed check names the document and the rule; when no rule matches, the result is NEEDS_REVIEW, never PASS.
- **E3 Offers.** *As a coordinator I compare marine and public fares including baggage and change fees.* AC: expired offers cannot be selected; the total includes taxes; the currency is shown.
- **E4 Booking.** *As a coordinator I approve a fare once and ticketing follows without emails.* AC: a double click creates exactly one booking; a fare over the threshold needs admin approval.
- **E5 LoG.** *As a signatory I approve a LoG in one click.* AC: the PDF matches the agency template; a date change voids it.
- **E6 Rebook.** *As a coordinator I move a crew change date and see the cost of every change before I approve it.*
- **E7 Seafarer app.** *As a seafarer I open my ticket and LoG at the airport without signal.*
- **E8 Billing.** *As finance I get one invoice per month that matches the bookings line by line.*

## 5.5 Pilot acceptance tests (must pass before go-live)
1. A user in organization A cannot read or change any of organization B's travelers, documents, offers, bookings or invoices. The automated suite runs this against every endpoint.
2. The same `Idempotency-Key` sent twice creates one booking and one ticketing task.
3. An expired offer, or a price above the approved price, sends the booking to REPRICE and asks for approval again.
4. A failed or unverified document blocks ticketing and creates a review task.
5. A supplier timeout or unknown result leaves the booking in MANUAL_REVIEW, never TICKETED.
6. A crew change date edit creates one change request for each affected booking.
7. Monthly invoice totals equal the sum of the ledger entries; ticket costs reconcile to the supplier statement.
8. Every state transition, approval, override and document download appears in the audit log.
9. A database restore from backup is tested and its time recorded.

## 5.6 Investor-ready evidence (what to collect in the pilot)
- Agencies onboarded, crew profiles, crew changes and tickets issued per month (GBV)
- Quote turnaround and rebook turnaround, before vs after
- Document issues caught before ticketing (count and examples)
- Marine vs best public fare, per booking, using a documented savings method
- Revenue per agency, compared with the model ($25 × tickets + $350)
- Retention and quotes from pilot customers
- Supplier agreement status

## 5.7 Open decisions
| # | Decision | Owner | Needed by |
|---|----------|-------|-----------|
| D1 | Which consolidator(s) for marine fares in Senegal / West Africa; who settles with airlines (us or the partner) | Founders | Sprint 0 |
| D2 | Does the $25 fee apply to modifications? Is it refunded on cancellation? | Founders | Sprint 4 |
| D3 | Gross vs net revenue recognition; who is merchant of record | Finance / accountant | Sprint 6 |
| D4 | Travel-agency licence needed in Senegal, or covered by the partner | Legal | Sprint 0–2 |
| D5 | Data residency and CDP registration; hosting region | Legal + tech | Sprint 1 |
| D6 | Do airlines on key routes accept LoGs with a digital signature, or only wet-signed scans? | Ops | Sprint 3 |
| D7 | Ops desk hours and urgent on-call model | Founders | Sprint 3 |
| D8 | Agency credit terms and working-capital buffer for ticket costs | Finance | Before pilot |

## 5.8 Top risks
| Risk | Mitigation |
|------|-----------|
| No access to marine fares | Sign the consolidator in Sprint 0; the MVP still delivers value through roster, compliance, LoG and rebooking even with public fares only |
| Working capital: we pay airlines before agencies pay us | The partner settles in the MVP; credit limits per organization; the 30-day terms parameter |
| Wrong compliance advice causes a denied boarding | NEEDS_REVIEW by default when unsure; human sign-off; disclaimer; dated route rules with their sources |
| The concierge desk cannot scale | Measure tasks per booking; automate the highest-volume supplier first in Phase 2 |
| Data breach of identity documents | Encryption, signed URLs, MFA, audit, retention limits, minimal staff access |
