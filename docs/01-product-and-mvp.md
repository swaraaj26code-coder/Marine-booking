# 1. Product & MVP

## 1.1 The problem

Crew travel today runs on email, WhatsApp and spreadsheets between coordinators, travel desks and seafarers. The usual failures are:

- **Late or wrong documents**: an expired passport or CDC, a missing transit visa, or no Letter of Guarantee (LoG). The seafarer is refused boarding, the crew change slips, and the vessel waits.
- **ETA changes**: the vessel arrives a day late and 6 tickets have to be changed by hand, one call at a time.
- **No price visibility**: the coordinator cannot see whether the marine fare beats the public fare once baggage and change rules are counted.
- **No audit trail**: when finance asks who approved a fare, why it changed, or what the penalty was, the answer is buried in emails.

Competitor check (Dec 2026): TourTech India's seaman-ticket desk (tourtechindia.com) works by enquiry form, WhatsApp and phone, with a human marine desk. It has no portal, no self-service, and no document or crew-change management. This is the market norm, and the gap we fill.

## 1.2 Marine fares in one paragraph

Airlines sell special **marine (seaman) fares** to seafarers who are joining or leaving a vessel. They are typically one-way, carry a bigger baggage allowance (often 40 kg or 2×23 kg), allow date changes for a low fee or none, and have softer refund rules. Each ticket needs proof that the traveler is a seafarer travelling for work. That proof is usually a **passport**, a **CDC / Seaman's Book**, and a **Letter of Guarantee** on the employer's letterhead, sometimes with a joining letter, a visa or an OK-to-Board. These fares come through marine consolidators, not public booking sites. Rules vary by airline and route, so **we always show the actual fare rules and never assume them**.

## 1.3 Users

| Role | Where | Main jobs |
|------|-------|-----------|
| **Agency admin** | Web | Set up the organization, users, approval limits, LoG template and signatory; see invoices |
| **Crew coordinator** | Web (desktop) | Create crew changes, maintain the crew roster, compare offers, approve, track and rebook |
| **Seafarer** | PWA (phone) | See their itinerary and e-ticket, upload documents, receive alerts, download their LoG |
| **Ops agent** (our staff) | Web | Source quotes from the consolidator, enter offers, issue tickets through the partner, handle exceptions |
| **Finance** (agency or ours) | Web | Invoices, ledger, reconciliation, exports |

## 1.4 MVP scope: high impact, low risk

**In the MVP**
- Organizations, users, roles, MFA for admin, ops and finance users
- Vessels and the crew roster (travelers) with a document vault and expiry alerts
- Crew changes: a group of trip requests for one vessel, port and date
- Route rules and a compliance checklist for each trip (managed by ops, not automated)
- LoG generation from the agency's template, approved by the agency's signatory
- Quote comparison: ops enters 1–3 offers per trip (marine and public) and the coordinator compares and selects
- Approval when the fare is over a set amount or the price has changed
- Booking lifecycle tracked through explicit states; ops records the PNR and ticket and uploads the e-ticket
- Change and cancel requests, handled by ops, with penalties recorded
- Seafarer PWA: itinerary, documents, LoG, notifications (email and web push)
- Monthly invoice (booking fees + subscription), CSV export, audit log
- French and English

**Out of the MVP (deliberately)**
- Live GDS or NDC search and automated ticketing (Phase 2, depends on contracts)
- Card or mobile-money payments (Phase 2+, PCI and local PSP review)
- Native iOS and Android apps (Phase 2)
- WhatsApp and SMS notifications (Phase 2; high value in the region but needs Business API onboarding)
- Automated visa rules such as Timatic (Phase 3)
- Integrations with ERPs and crew-management systems (Phase 3)
- Hotels, transfers, port agents (later, once air travel works)

## 1.5 Value proposition (what the investor demo must show)

1. **One screen per crew change.** Every seafarer, every document status, every fare and ticket for the change, shown together.
2. **Document problems caught before ticketing.** A ticket cannot be issued for a traveler whose documents fail the checklist.
3. **Rebooking for an ETA shift in under 5 minutes.** Move the date and the platform raises change requests for every affected booking, with penalties visible.
4. **A LoG in one click** instead of a Word document sent back and forth by email.
5. **A traceable saving.** Each booking records the marine fare against the best public fare quoted, so the savings report has a clear method behind it.

## 1.6 Success metrics (pilot)

| Metric | Target (pilot, to validate) |
|--------|-----------------------------|
| Quote turnaround (request → offers ready) | ≤ 2 business hours; urgent ≤ 30 min |
| Rebook turnaround (ETA change → all bookings in change) | ≤ 15 min of coordinator time |
| Document issues caught pre-ticketing | 100% of checklist failures block ticketing |
| Denied boardings due to documents | 0 |
| Bookings per active agency per month | Measure; the plan assumes 125 |
| Agencies retained after 3 months | ≥ 80% |

## 1.7 Business model (planning inputs, not validated)

- **$25 booking fee** per ticket issued; whether it also applies to modifications is an open decision (see [delivery plan](05-delivery-plan.md#open-decisions))
- **$350/month subscription** per active agency
- **1.5–2.5% supplier incentives**, only where a contract allows them

Sanity check on the pitch numbers: 125 flights × $25 + $350 = **$3,475 per agency per month**, before modification fees and incentives. The pitch says $5,560/month, and that figure needs assumptions we do not have yet. Treat TAM, the 70% manual-booking figure, the $10k/day delay cost, CAC payback and LTV:CAC as unverified.
