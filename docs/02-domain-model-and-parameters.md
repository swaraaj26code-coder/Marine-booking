# 2. Domain Model & Parameters

Every table except reference data has `id` (UUID), `org_id`, `created_at`, `updated_at`, and `created_by`. These are not repeated below. Money is stored as **integer minor units + ISO 4217 currency** (`amount_minor`, `currency`), never as floats.

## 2.1 Entities

```mermaid
erDiagram
    ORGANIZATION ||--o{ USER : has
    ORGANIZATION ||--o{ VESSEL : operates
    ORGANIZATION ||--o{ TRAVELER : employs
    TRAVELER ||--o{ TRAVEL_DOCUMENT : holds
    VESSEL ||--o{ CREW_CHANGE : at
    CREW_CHANGE ||--o{ TRIP : groups
    TRAVELER ||--o{ TRIP : takes
    TRIP ||--o{ FARE_OFFER : quoted
    TRIP ||--o| BOOKING : becomes
    TRIP ||--o| COMPLIANCE_CASE : checked_by
    TRIP ||--o| LOG_LETTER : needs
    BOOKING ||--o{ TICKET : issues
    BOOKING ||--o{ CHANGE_REQUEST : modified_by
    BOOKING ||--o{ LEDGER_ENTRY : billed_by
```

### Organization
| Field | Type | Notes |
|-------|------|-------|
| name, legal_name | text | |
| country | ISO 3166-1 alpha-2 | `SN` first |
| billing_currency | ISO 4217 | `USD` / `EUR` / `XOF` |
| billing_terms_days | int | default 30 |
| default_locale | `fr` / `en` | |
| log_template_id, log_signatory_user_id | FK | Used by LoG generation |
| status | `TRIAL` `ACTIVE` `SUSPENDED` `CLOSED` | |

### User
| Field | Type | Notes |
|-------|------|-------|
| email, phone, name | text | |
| role | `ORG_ADMIN` `COORDINATOR` `FINANCE` `SEAFARER` `OPS_AGENT` `PLATFORM_ADMIN` | `OPS_*` and `PLATFORM_*` are our staff and work across organizations; every access is logged |
| traveler_id | FK, nullable | Links a seafarer login to their crew profile |
| mfa_enabled | bool | Required for every role except `SEAFARER` |

### Vessel
`name`, `imo_number` (7 digits, check digit validated), `flag_state` (ISO country), `vessel_type`, `status`.

### Traveler (seafarer)
| Field | Type | Notes |
|-------|------|-------|
| given_names, surname | text | **Exactly as written in the passport** (airlines match the name on the ticket to it) |
| date_of_birth, gender | date, `M`/`F`/`X` | Gender as written in the passport; airlines need it for APIS |
| nationality | ISO country | Drives the visa rules |
| rank | enum | `MASTER`, `CHIEF_OFFICER`, `CHIEF_ENGINEER`, `OFFICER`, `ENGINEER`, `RATING`, `CADET`, `OTHER` |
| email, phone, whatsapp | text | |
| home_airport | IATA code | Default origin when signing on, destination when signing off |
| emergency_contact | json | name, relation, phone |
| consent_at, consent_version | timestamp, text | Data-processing consent |
| status | `ACTIVE` `INACTIVE` | |

### Travel document
| Field | Type | Notes |
|-------|------|-------|
| traveler_id | FK | |
| doc_type | `PASSPORT` `CDC` `VISA` `TRANSIT_VISA` `YELLOW_FEVER` `OTHER` | Yellow-fever certificates are relevant in West Africa |
| number, issuing_country | text | Number encrypted at rest |
| country_scope | ISO country, nullable | Which country a visa is for |
| issue_date, expiry_date | date | |
| file_key | text | Object-storage key; the file is encrypted |
| verification | `UNVERIFIED` `VERIFIED` `REJECTED` | Set by a coordinator or ops after checking the scan |

### Crew change (the core grouping)
| Field | Type | Notes |
|-------|------|-------|
| vessel_id | FK | |
| port | UN/LOCODE | e.g. `SNDKR` Dakar |
| port_airport | IATA | e.g. `DSS` |
| planned_date | date | The vessel's ETA. Changing it starts the rebooking flow |
| status | `PLANNING` `IN_PROGRESS` `COMPLETED` `CANCELLED` | |

### Trip (one traveler, one direction)
| Field | Type | Notes |
|-------|------|-------|
| crew_change_id, traveler_id | FK | |
| direction | `SIGN_ON` `SIGN_OFF` `REPATRIATION` `MEDICAL` `OTHER` | |
| origin, destination | IATA | |
| earliest_departure, latest_arrival | datetime | The travel window |
| fare_preference | `MARINE` `PUBLIC` `ANY` | default `ANY` |
| urgency | `NORMAL` `URGENT` | URGENT changes the ops service level |
| notes | text | |

### Fare offer
| Field | Type | Notes |
|-------|------|-------|
| trip_id | FK | |
| source | `MANUAL` `CONSOLIDATOR_API` `AGGREGATOR_API` | MVP = `MANUAL` |
| supplier_name | text | |
| fare_type | `MARINE` `PUBLIC` `CORPORATE` | |
| segments | json | carrier, flight no., from, to, dep, arr, cabin, booking class |
| fare_basis | text | |
| total_minor, currency | int, ISO | Includes taxes |
| baggage | text | e.g. "2PC 23KG" |
| change_rule, refund_rule | text + `change_fee_minor`, `refund_fee_minor` | Store both the readable rule and the numbers |
| ticket_validity_days | int | |
| expires_at | datetime | When the quote stops being valid |
| required_documents | list of doc_type | e.g. `[PASSPORT, CDC, LOG]` |
| status | `ACTIVE` `SELECTED` `EXPIRED` `WITHDRAWN` | |

### Booking
| Field | Type | Notes |
|-------|------|-------|
| trip_id, offer_id | FK | |
| state | see 2.2 | |
| pnr, supplier_ref | text | |
| ticketing_deadline | datetime | Latest time the supplier allows ticketing |
| approved_by, approved_at | FK, ts | |
| price_at_approval_minor | int | Price changes are compared against this |
| idempotency_key | text, unique per org | |

### Ticket
`booking_id`, `ticket_number` (13 digits), `issued_at`, `amount_minor`, `currency`, `eticket_file_key`, `status` (`ISSUED` `EXCHANGED` `VOID` `REFUNDED`), `replaces_ticket_id` (the original ticket, when this one came from an exchange).

### Change request
`booking_id`, `kind` (`DATE_CHANGE` `ROUTE_CHANGE` `NAME_CORRECTION` `CANCEL`), `reason` (`ETA_CHANGE` `CREW_SWAP` `MEDICAL` `TRAVELER_REQUEST` `OTHER`), `quoted_penalty_minor`, `quoted_fare_diff_minor`, `state` (`REQUESTED` `QUOTED` `APPROVED` `DONE` `REJECTED`).

### Compliance case
`trip_id`, `items` (json list: `{check, status: PASS|FAIL|NEEDS_REVIEW, detail, evidence_doc_id}`), `result` (`PASS` `FAIL` `NEEDS_REVIEW`), `reviewed_by`, `reviewed_at`, `rule_version`.

### Route rule (maintained by ops)
`nationality` (or `*`), `destination_country`, `transit_country` (nullable), `carrier` (nullable), `requirement` (doc_type or `LOG`/`OKTB`/`JOINING_LETTER`), `note`, `source_url`, `verified_at`. **Shortcut:** the MVP keeps these rules in a table ops edits by hand. Upgrade to Timatic or another automated source once the number of routes makes manual upkeep impractical.

### LoG letter
`trip_id`, `template_version`, `rendered_file_key`, `state` (`DRAFT` `APPROVED` `SIGNED_UPLOADED` `VOID`), `approved_by`. The content is a snapshot of the traveler, vessel, port and date taken when the letter is generated.

### Ledger entry
`booking_id` (nullable for subscriptions), `kind` (`BOOKING_FEE` `MODIFICATION_FEE` `SUBSCRIPTION` `TICKET_COST` `PENALTY` `REFUND` `INCENTIVE`), `amount_minor`, `currency`, `invoice_id`, `settlement` (`PENDING` `INVOICED` `PAID` `WRITTEN_OFF`). Ledger entries are append-only: a correction is a new entry that reverses the old one, never an edit.

### Audit event
`actor_id`, `org_id`, `entity`, `entity_id`, `action`, `before`, `after`, `at`, `ip`. Append-only.

## 2.2 Booking state machine

```mermaid
stateDiagram-v2
    [*] --> OFFER_SELECTED
    OFFER_SELECTED --> CHECK_PENDING
    CHECK_PENDING --> APPROVAL_PENDING: compliance PASS
    CHECK_PENDING --> MANUAL_REVIEW: FAIL / NEEDS_REVIEW
    MANUAL_REVIEW --> CHECK_PENDING: fixed
    APPROVAL_PENDING --> RESERVING: approved
    RESERVING --> RESERVED: PNR confirmed
    RESERVING --> MANUAL_REVIEW: timeout / unknown
    RESERVED --> TICKETING
    TICKETING --> TICKETED: ticket number recorded
    TICKETING --> MANUAL_REVIEW: timeout / unknown
    RESERVED --> REPRICE: price changed / offer expired
    REPRICE --> APPROVAL_PENDING
    TICKETED --> CHANGE_PENDING
    CHANGE_PENDING --> TICKETED: exchanged
    TICKETED --> REFUND_PENDING: cancel
    REFUND_PENDING --> REFUNDED
    OFFER_SELECTED --> CANCELLED
    APPROVAL_PENDING --> CANCELLED
    RESERVED --> CANCELLED
    MANUAL_REVIEW --> CANCELLED
```

Rules:
- Transitions are defined in **one Python table** (`ALLOWED = {state: {next_states}}`). Every transition writes an audit event.
- A **timeout from the supplier is never treated as success.** It moves the booking to `MANUAL_REVIEW` and creates an ops task.
- A booking cannot reach `TICKETING` unless the compliance result is `PASS`, or a named reviewer has overridden a `NEEDS_REVIEW`.
- A booking cannot reach `TICKETING` if the current price is above `price_at_approval` + tolerance. It goes to `REPRICE` instead.

## 2.3 Configurable parameters

These are stored in a `settings` table at platform level, and an organization can override them. The defaults are below. Items marked ⚖ need legal or supplier confirmation before go-live.

### Compliance
| Parameter | Default | Meaning |
|-----------|---------|---------|
| `passport_min_validity_months` | 6 | Passport must be valid this long after the arrival date |
| `cdc_valid_through` | `arrival + 30d` | CDC must be valid on travel and for this buffer |
| `visa_check_mode` | `RULE_TABLE` | MVP: the route rule table. Later: `TIMATIC` |
| `require_verified_docs` | true | Unverified scans give `NEEDS_REVIEW` |
| `doc_expiry_alert_days` | [90, 30, 7] | When to warn the coordinator and the seafarer |
| `log_required_for_marine` | true | Marine fares always need a LoG |

### Pricing & approval
| Parameter | Default | Meaning |
|-----------|---------|---------|
| `approval_threshold` | USD 1,500 | Fares above this need `ORG_ADMIN` approval; coordinators approve below it |
| `price_increase_tolerance_pct` | 0 | Any price increase above the approved price needs re-approval |
| `quote_validity_hours` (manual) | 24 | Default `expires_at` for offers entered by ops |
| `display_currencies` | USD, EUR, XOF | Display only. XOF is pegged at 655.957 per EUR; we keep the supplier's currency as the record |
| `show_public_vs_marine` | true | Always show the best public fare next to the marine fare (feeds the savings report) |

### Ops service levels
| Parameter | Default |
|-----------|---------|
| `quote_sla_normal` | 2 business hours |
| `quote_sla_urgent` | 30 minutes |
| `ticketing_deadline_alerts_hours` | [24, 4] |
| `ops_hours` | Mon–Sat 08:00–20:00 GMT + on-call for URGENT ⚖ |

### Commercial
| Parameter | Default |
|-----------|---------|
| `booking_fee` | USD 25 per ticket issued |
| `modification_fee` | USD 25 per completed change ⚖ open decision |
| `subscription_fee` | USD 350 per active organization per month |
| `active_org_definition` | At least 1 ticket issued in the month, or status ACTIVE ⚖ |
| `invoice_day` | 1st of the month, for the previous month |

### Security & data
| Parameter | Default |
|-----------|---------|
| `signed_url_ttl_seconds` | 600 |
| `session_idle_minutes` | 30 (staff), 7 days (seafarer PWA) |
| `idempotency_key_ttl_hours` | 24 |
| `document_retention_months` | 24 after the traveler's last trip ⚖ Senegal Law 2008-12 / CDP |
| `audit_retention_years` | 7 ⚖ tax and accounting rules |
