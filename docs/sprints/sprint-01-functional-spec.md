# Sprint 1: Functional Specification

**Version:** 1.0 draft · **Sprint length:** 2 weeks · **Status:** for review by the product owner

## 1. Sprint goal

> **One administrator can sign in securely, set up the agency, and build a complete crew roster (vessels, seafarers and their passport and CDC documents) and immediately see which seafarers have document problems.**

This sprint delivers the data foundation that every later feature depends on. It is useful by itself: an agency can replace its crew spreadsheet with it.

## 2. Scope

### In scope
| ID | Feature |
|----|---------|
| F1 | Administrator sign-in, sign-out, MFA, session timeout |
| F2 | Organization profile (one organization) |
| F3 | Vessels: add, list, search, edit, deactivate |
| F4 | Seafarers (travelers): add, list, search, filter, edit, deactivate |
| F5 | Seafarer import from CSV, with preview and error report |
| F6 | Travel documents: passport, CDC, visa and others, with file upload and expiry status |
| F7 | Audit history for every record |
| F8 | French and English interface |

### Out of scope (and where it goes)
| Item | Sprint |
|------|--------|
| More than one user, roles, invitations, permissions | 2 (RBAC) |
| More than one organization (tenants) | 2 (the data is ready for it, see §3) |
| Document verification (VERIFIED / REJECTED) | 2 |
| Route rules, trip compliance check, passport 6-month rule | 2 |
| Crew changes, trips, offers, bookings | 3+ |
| Seafarer mobile login | 5 |
| Email notifications and expiry alert emails | 2 (Sprint 1 shows the alerts on screen only) |

## 3. Assumptions
1. There is exactly **one organization** and **one administrator**. Both are created by a setup command when the system is deployed. There is no public sign-up.
2. Every record still stores `org_id` and `created_by`, and the administrator has the role `ORG_ADMIN`. Sprint 2 then adds users and roles **without migrating data**.
3. The administrator can do everything in this sprint. Every action is still recorded in the audit log, so we know who did what once there are more users.
4. Sign-in uses a managed identity provider with MFA (see [architecture §4.2](../04-architecture-and-api.md#42-stack)). We do not store passwords.
5. Dates are shown as `DD/MM/YYYY` in French and `DD MMM YYYY` in English, and stored in ISO format.

## 4. Actor

| Actor | Description |
|-------|-------------|
| **Administrator** | Agency owner or office manager. Uses a desktop browser. Manages the roster of 20–500 seafarers and 1–20 vessels. Works in French or English. |

---

## 5. Functional requirements

Priority: **M** = must have for this sprint's demo, **S** = should have (cut first if time runs short).

### F1. Administrator access

| ID | Requirement | Pri |
|----|-------------|-----|
| F1.1 | The administrator signs in with email + password + MFA code (authenticator app), handled by the identity provider. | M |
| F1.2 | MFA is mandatory. The first sign-in forces MFA enrolment. | M |
| F1.3 | The session ends after **30 minutes without activity**, or when the administrator clicks **Sign out**. | M |
| F1.4 | Password reset uses the identity provider's "forgot password" email. | M |
| F1.5 | Every page and API call except sign-in requires a valid session. Without one, the page redirects to sign-in and the API returns `401`. | M |
| F1.6 | Every sign-in and sign-out is recorded with the time and IP address. | S |

**Acceptance criteria**
- *Given* the administrator has not enrolled MFA, *when* they first sign in, *then* they must scan a QR code and enter a code before reaching the dashboard.
- *Given* the administrator has been inactive for 30 minutes, *when* they click anything, *then* they are returned to sign-in, and what they were viewing reopens after they sign in again.
- *Given* any API request without a token, *then* the response is `401` and contains no data.

### F2. Organization profile

**Fields**
| Field | Required | Rule |
|-------|----------|------|
| Trading name | Yes | 2–120 characters |
| Legal name | Yes | 2–200 characters |
| Country | Yes | ISO country list; default Senegal |
| Address | No | Free text, max 500 characters |
| Billing currency | Yes | USD / EUR / XOF; default USD |
| Default language | Yes | French / English; default French |
| Logo | No | PNG/JPG, max 1 MB. Stored now, used later on LoGs and invoices |

| ID | Requirement | Pri |
|----|-------------|-----|
| F2.1 | The administrator can view and edit the organization profile. | M |
| F2.2 | Changing the default language changes the interface language for the administrator unless they have chosen their own (F8). | S |

### F3. Vessels

**Fields**
| Field | Required | Rule |
|-------|----------|------|
| Vessel name | Yes | 2–100 characters, stored in uppercase as it appears on vessel documents |
| IMO number | Yes | 7 digits with a valid check digit (see below), **unique within the organization** |
| Flag state | Yes | ISO country list |
| Vessel type | Yes | `OFFSHORE_SUPPLY`, `PSV`, `AHTS`, `CREW_BOAT`, `TANKER`, `BULK`, `CONTAINER`, `FISHING`, `OTHER` |
| Status | System | `ACTIVE` (default) / `INACTIVE` |

**IMO check digit:** multiply the first six digits by 7, 6, 5, 4, 3, 2, add the results, and take the last digit of the sum. It must equal the 7th digit. Example: `9074729` → 9×7 + 0×6 + 7×5 + 4×4 + 7×3 + 2×2 = 139, last digit 9 ✓.

| ID | Requirement | Pri |
|----|-------------|-----|
| F3.1 | Add a vessel. An invalid or duplicate IMO is rejected with a clear message ("IMO 9074728 is not valid", "A vessel with IMO 9074729 already exists: MV OCEAN STAR"). | M |
| F3.2 | List vessels with search by name or IMO, filtered by status, sorted by name. | M |
| F3.3 | Edit any field. Changing the IMO re-runs both checks. | M |
| F3.4 | Deactivate or reactivate a vessel. Vessels are **never hard-deleted** (later sprints link crew changes to them). Inactive vessels are hidden by default and shown with a filter. | M |

### F4. Seafarers (travelers)

**Fields**
| Field | Required | Rule |
|-------|----------|------|
| Surname | Yes | As written in the passport. Letters (including accented), space, hyphen and apostrophe only; 1–60 characters; stored in uppercase |
| Given names | Yes | Same rules as surname |
| Date of birth | Yes | In the past; age 16–80 (outside that range → warning, not an error) |
| Gender | Yes | `M` / `F` / `X`, as in the passport |
| Nationality | Yes | ISO country list |
| Rank | Yes | `MASTER`, `CHIEF_OFFICER`, `CHIEF_ENGINEER`, `OFFICER`, `ENGINEER`, `RATING`, `CADET`, `OTHER` |
| Email | No | Valid format; unique within the organization if given |
| Mobile phone | No | International format, e.g. `+221 77 123 45 67` |
| WhatsApp number | No | Same as above; a "same as mobile" checkbox |
| Home airport | No | 3-letter IATA code, e.g. `DSS`; checked against the airport list |
| Assigned vessel | No | Active vessel from F3 |
| Emergency contact | No | Name, relationship, phone |
| Data consent | Yes | Checkbox "Seafarer has consented to the processing of their personal data", plus the consent date. Stored with the consent text version |
| Status | System | `ACTIVE` (default) / `INACTIVE` |

| ID | Requirement | Pri |
|----|-------------|-----|
| F4.1 | Add a seafarer. Cannot save without consent ticked. | M |
| F4.2 | **Possible duplicate warning:** if the surname, given names and date of birth match an existing seafarer, show a warning with a link to that seafarer. The administrator can still save. | M |
| F4.3 | **Roster list** with columns: name, rank, nationality, vessel, passport expiry, CDC expiry, **document status** (F6.6), and status. Paginated at 50 per page. | M |
| F4.4 | Search by name, email, phone or passport number. Filter by vessel, rank, nationality, document status and active/inactive. Sort by name, rank or the nearest document expiry. | M |
| F4.5 | Seafarer detail page with tabs: **Profile**, **Documents**, **History** (F7). | M |
| F4.6 | Edit any field. | M |
| F4.7 | Deactivate or reactivate. Seafarers are not hard-deleted in this sprint (erasure requests are handled in the Sprint 2 data-retention work). | M |
| F4.8 | Export the current filtered roster to CSV. | S |

### F5. CSV import

| ID | Requirement | Pri |
|----|-------------|-----|
| F5.1 | Download a **CSV template** (FR or EN headers) with one example row. | M |
| F5.2 | Upload a file: `.csv`, max **2 MB / 1,000 rows**, UTF-8 (with or without BOM). Comma **or semicolon** delimiter, detected automatically (French Excel saves with semicolons). | M |
| F5.3 | Dates accepted as `YYYY-MM-DD` or `DD/MM/YYYY`. Any other format is a row error. Not accepted: `MM/DD/YYYY`, because it can be confused with `DD/MM/YYYY`. | M |
| F5.4 | **Preview step**: shows *N valid / N with errors / N possible duplicates*. Each error gives its row number, column and reason. Nothing is saved yet. | M |
| F5.5 | Duplicate matching: same **passport number + passport issuing country** means the row is an update of an existing seafarer and is shown as "will update". Same name + date of birth only means "possible duplicate" and is skipped unless the administrator ticks "import anyway". | M |
| F5.6 | **Confirm step** imports the valid rows in one transaction and skips rows with errors. | M |
| F5.7 | Download an **error report** CSV: the original rows plus an `error` column, so the user can fix them and upload again. | M |
| F5.8 | The import is recorded in the audit log: file name, row counts, who ran it, when. | M |

**Template columns** (passport and CDC columns are optional; when present, document records are created without files):
`surname, given_names, date_of_birth, gender, nationality, rank, email, mobile, whatsapp, home_airport, vessel_imo, passport_number, passport_country, passport_expiry, cdc_number, cdc_country, cdc_expiry, consent_date`

**Acceptance criteria**
- *Given* a semicolon-delimited file of 200 rows, 3 of which have bad dates, *when* uploaded, *then* the preview shows 197 valid and 3 errors with row numbers, and confirming imports exactly 197.
- *Given* a row whose passport number and country match an existing seafarer, *then* the preview shows "will update" and confirming changes that seafarer instead of creating a new one.
- *Given* the upload is cancelled at the preview step, *then* no data changes.
- *Given* a row with `consent_date` empty, *then* that row is an error ("Consent date required").

### F6. Travel documents

**Fields**
| Field | Required | Rule |
|-------|----------|------|
| Document type | Yes | `PASSPORT`, `CDC`, `VISA`, `TRANSIT_VISA`, `YELLOW_FEVER`, `OTHER` |
| Number | Yes (except yellow fever) | 3–20 letters and digits; stored encrypted; only the last 4 characters shown in lists (`••••4521`) |
| Issuing country | Yes | ISO country list |
| Valid for country | Visa / transit visa only | ISO country list |
| Issue date | No | Not in the future |
| Expiry date | Yes (except yellow fever, which is valid for life) | Must be after the issue date |
| File | No in this sprint (records from CSV have no file) | PDF / JPG / PNG, **max 10 MB**, the actual content type is checked, not just the extension |

| ID | Requirement | Pri |
|----|-------------|-----|
| F6.1 | Add a document to a seafarer, with or without a file. | M |
| F6.2 | A seafarer can have **only one current passport and one current CDC**. Adding a new one asks: "Replace current passport (expires 12/03/2026)?" The old one is kept as `SUPERSEDED`. | M |
| F6.3 | View or download the file. The file opens through a **link valid for 10 minutes**, and every view is recorded in the audit log. | M |
| F6.4 | Replace the file or correct the metadata. Changes are recorded in the history. | M |
| F6.5 | Remove a document (soft delete with a required reason). It disappears from the UI and stays in the audit log. | S |
| F6.6 | **Document status** for each seafarer, computed from their current passport and CDC: | M |

| Status | Badge | Rule |
|--------|-------|------|
| **Missing** | 🔴 Red | No current passport or no current CDC |
| **Expired** | 🔴 Red | Passport or CDC expiry date has passed |
| **Expiring** | 🟠 Amber | Passport or CDC expires within **90 days** (`doc_expiry_alert_days[0]`) |
| **OK** | 🟢 Green | Both present and valid for more than 90 days |

Visas and other documents show their own expiry status on the Documents tab but do not affect the roster badge in this sprint. Whether a visa is needed depends on the route, which arrives in Sprint 2.

| ID | Requirement | Pri |
|----|-------------|-----|
| F6.7 | **Dashboard** after sign-in shows four counters with links to the filtered roster: *Total active seafarers*, *Red*, *Amber*, *Documents expiring in the next 30 days*. | M |

### F7. Audit history

| ID | Requirement | Pri |
|----|-------------|-----|
| F7.1 | Every create, update, deactivate, delete, import, document view/download, sign-in and sign-out is recorded: who, when, what record, which fields changed (old → new), and IP address. | M |
| F7.2 | Document numbers are **masked** in the audit view (shown as `••••4521`). | M |
| F7.3 | The **History** tab on seafarer and vessel pages shows the record's events, newest first. | M |
| F7.4 | Audit records cannot be edited or deleted by anyone through the application. | M |

### F8. Language

| ID | Requirement | Pri |
|----|-------------|-----|
| F8.1 | Every screen, message, validation error and CSV template is available in **French and English**. | M |
| F8.2 | A language switch in the header. The choice is remembered for the administrator. | M |
| F8.3 | Country and rank lists are translated. Data the user enters (names, notes) is not. | M |

---

## 6. Screens

| # | Screen | Main elements |
|---|--------|---------------|
| S1 | Sign-in | Identity provider page (with the agency logo if supported) |
| S2 | Dashboard | 4 counters (F6.7), "Add seafarer", "Import CSV", "Add vessel" buttons |
| S3 | Roster | Search, filters, table with status badges, pagination, export |
| S4 | Seafarer detail | Header (name, rank, badge), tabs Profile / Documents / History |
| S5 | Seafarer form | Add/edit, duplicate warning |
| S6 | Document form | Type, number, dates, file upload with drag-and-drop |
| S7 | Import wizard | Step 1 upload → Step 2 preview and errors → Step 3 result |
| S8 | Vessels | List + add/edit form |
| S9 | Organization settings | Profile form, logo |

Roster layout (S3):
```
┌ Roster ─────────────────────────────────────────── [Import CSV] [+ Seafarer] ┐
│ Search [________________]  Vessel [All ▾] Rank [All ▾] Status [🔴 Red ▾]     │
├──────────────────────┬────────────┬─────┬──────────────┬──────────┬──────────┤
│ Name                 │ Rank       │ Nat │ Vessel       │ Passport │ CDC  │ ● │
│ DIOP, Mamadou        │ Master     │ SN  │ OCEAN STAR   │ 03/2029  │ 01/2026│🔴│
│ NDIAYE, Fatou        │ Officer    │ SN  │ OCEAN STAR   │ 02/2026  │ 11/2027│🟠│
│ SANTOS, Joao         │ Rating     │ CV  │ ATLANTIC 7   │ 08/2030  │ 06/2028│🟢│
└──────────────────────┴────────────┴─────┴──────────────┴──────────┴──────┴───┘
```

## 7. Non-functional requirements (this sprint)

| Area | Requirement |
|------|-------------|
| Performance | The roster list loads in under 1 s for 1,000 seafarers. An import of 1,000 rows previews in under 10 s |
| Security | HTTPS only. Document files sit in private, encrypted storage. Document numbers are encrypted in the database. No personal data appears in application logs |
| Browsers | Latest Chrome, Edge, Firefox and Safari. Desktop first; the roster is usable on a tablet |
| Accessibility | Keyboard-navigable forms. Status badges show **text as well as colour** ("Expired", not only red) |
| Data | Daily database backup is on from day one |

## 8. Technical notes for the team (kept short)
- Every protected endpoint uses one FastAPI dependency, `require_admin`. In Sprint 2 it becomes `require_role(...)` and the endpoints themselves do not change.
- Every query is scoped by `org_id` from day one, even with one organization. A test asserts it.
- The document status is computed in a single function from the expiry dates, not stored as a column. It is unit-tested at its boundaries: expires today, in 90 days, in 91 days.
- The setup command `python -m app.cli bootstrap --org "..." --admin-email ...` creates the organization and the administrator.

## 9. Sprint demo script (Definition of Done check)
1. Sign in with MFA → empty dashboard.
2. Set the organization profile and logo; switch the language to English and back.
3. Add vessel `9074729`, then try an invalid IMO `9074728` → error.
4. Import a 50-row French CSV (semicolon delimiter) with 2 deliberate errors → preview → confirm 48 → download the error report.
5. The dashboard now shows the red and amber counts; click Red → the filtered roster.
6. Open a red seafarer, upload a new CDC scan → the badge turns green.
7. Open the History tab → see the import, the upload and the file view, with the document number masked.
8. Wait for (or simulate) the 30-minute timeout → forced to sign in again.

## 10. Open questions for the product owner
| # | Question | Default if no answer |
|---|----------|----------------------|
| Q1 | Should a CSV import with any error rows be blocked completely, or import the valid rows? | Import the valid rows (F5.6) |
| Q2 | Is 90 days the right "expiring" threshold for the roster badge? | 90 days, configurable |
| Q3 | Do we need ranks beyond the 8 listed (e.g. Bosun, Cook, ETO)? | Keep 8 + `OTHER` with a free-text field |
| Q4 | Should seafarer email be unique across the organization? | Yes, when given |
| Q5 | Which identity provider? | Decided in Sprint 0; must support TOTP MFA |
