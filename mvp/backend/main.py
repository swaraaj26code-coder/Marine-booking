"""Marine Book MVP API. Everything lives in Python memory; restarting the server clears bookings."""

import itertools
import random
import string
from datetime import date, datetime, timezone

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

import bridge
from data import AIRPORTS, DOCUMENTS, FARES, POPULAR_ROUTES

SERVICE_FEE = 25
DECLINED_CARD = "4000000000000002"  # demo card that always declines

app = FastAPI(title="Marine Book MVP API")
app.add_middleware(
    CORSMiddleware,
    # any local port: Next.js moves to 3001+ when 3000 is busy
    allow_origin_regex=r"http://(localhost|127\.0\.0\.1):\d+",
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(bridge.router)

bookings: dict[str, dict] = {}
_refs = itertools.count(1001)


# ---------- helpers ----------

def now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def mask(value: str) -> str:
    return "••••" + value[-4:] if value else ""


def luhn_ok(number: str) -> bool:
    digits = [int(d) for d in reversed(number)]
    total = sum(digits[0::2]) + sum(sum(divmod(d * 2, 10)) for d in digits[1::2])
    return total % 10 == 0


def get_booking(ref: str) -> dict:
    booking = bookings.get(ref.upper())
    if not booking:
        raise HTTPException(404, f"Booking {ref} not found")
    return booking


def notify(booking: dict, subject: str, message: str) -> None:
    """Simulated email: stored on the booking and printed to the server console."""
    note = {
        "id": len(booking["notifications"]) + 1,
        "channel": "email",
        "to": booking["passenger"]["email"],
        "subject": subject,
        "message": message,
        "sent_at": now(),
    }
    booking["notifications"].append(note)
    print(f"[email] to={note['to']} subject={subject!r}")


def set_status(booking: dict, status: str) -> None:
    booking["status"] = status
    booking["history"].append({"status": status, "at": now()})


# ---------- request bodies ----------

class BookingIn(BaseModel):
    fare_id: str
    travel_date: date
    first_name: str = Field(min_length=1, max_length=60)
    last_name: str = Field(min_length=1, max_length=60)
    email: str = Field(pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$", max_length=120)
    phone: str = Field(pattern=r"^\+?[0-9 ]{6,20}$")
    nationality: str = Field(min_length=2, max_length=60)
    rank: str = Field(min_length=2, max_length=40)
    vessel_name: str = Field(default="", max_length=80)
    passport_number: str = Field(pattern=r"^[A-Za-z0-9]{5,20}$")
    cdc_number: str = Field(default="", pattern=r"^[A-Za-z0-9]{0,20}$")
    has_log: bool = False


class PaymentIn(BaseModel):
    card_name: str = Field(min_length=2, max_length=80)
    card_number: str = Field(max_length=30)
    expiry: str = Field(pattern=r"^(0[1-9]|1[0-2])/\d{2}$")
    cvc: str = Field(pattern=r"^\d{3,4}$")


# ---------- reference data ----------

@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.get("/api/airports")
def airports():
    return AIRPORTS


@app.get("/api/routes/popular")
def popular_routes():
    return POPULAR_ROUTES


@app.get("/api/documents")
def documents():
    return DOCUMENTS


@app.get("/api/fares/search")
def search_fares(origin: str, destination: str):
    found = [f for f in FARES if f["origin"] == origin.upper() and f["destination"] == destination.upper()]
    return sorted(found, key=lambda f: f["price"])


@app.get("/api/fares/{fare_id}")
def get_fare(fare_id: str):
    fare = next((f for f in FARES if f["id"] == fare_id), None)
    if not fare:
        raise HTTPException(404, f"Fare {fare_id} not found")
    return fare


# ---------- bookings ----------

@app.post("/api/bookings", status_code=201)
def create_booking(body: BookingIn):
    fare = get_fare(body.fare_id)
    if body.travel_date < date.today():
        raise HTTPException(422, "Travel date cannot be in the past")
    if fare["fare_type"] == "MARINE" and not (body.cdc_number and body.has_log):
        raise HTTPException(422, "Marine fares need a CDC number and a Letter of Guarantee")

    ref = f"MB-{next(_refs)}"
    booking = {
        "ref": ref,
        "status": "PENDING_PAYMENT",
        "created_at": now(),
        "travel_date": body.travel_date.isoformat(),
        "fare": fare,
        "passenger": {
            "first_name": body.first_name.strip(),
            "last_name": body.last_name.strip().upper(),
            "email": body.email,
            "phone": body.phone,
            "nationality": body.nationality,
            "rank": body.rank,
            "vessel_name": body.vessel_name,
            # only the last 4 characters are kept; we never need the full numbers
            "passport": mask(body.passport_number),
            "cdc": mask(body.cdc_number),
        },
        "has_log": body.has_log,
        "amounts": {"fare": fare["price"], "service_fee": SERVICE_FEE,
                    "total": fare["price"] + SERVICE_FEE, "currency": "USD"},
        "payment": None,
        "ticket": None,
        "refund": None,
        "history": [],
        "notifications": [],
    }
    set_status(booking, "PENDING_PAYMENT")
    bookings[ref] = booking
    notify(booking, f"Booking {ref} received",
           f"We are holding {fare['airline']} {fare['flight_no']} on {booking['travel_date']}. "
           f"Please pay ${booking['amounts']['total']} to confirm.")
    return booking


@app.get("/api/bookings")
def list_bookings():
    return sorted(bookings.values(), key=lambda b: b["created_at"], reverse=True)


@app.get("/api/bookings/{ref}")
def read_booking(ref: str):
    return get_booking(ref)


@app.post("/api/bookings/{ref}/pay")
def pay_booking(ref: str, body: PaymentIn):
    booking = get_booking(ref)
    if booking["status"] != "PENDING_PAYMENT":
        raise HTTPException(409, f"Booking is {booking['status']}, payment not allowed")

    number = body.card_number.replace(" ", "")
    if not (number.isdigit() and 13 <= len(number) <= 19 and luhn_ok(number)):
        raise HTTPException(422, "Card number is not valid")
    month, year = int(body.expiry[:2]), 2000 + int(body.expiry[3:])
    today = date.today()
    if (year, month) < (today.year, today.month):
        raise HTTPException(422, "Card has expired")

    if number == DECLINED_CARD:
        notify(booking, f"Payment failed for {booking['ref']}", "Your card was declined. Please try another card.")
        raise HTTPException(402, "Card declined. Try another card.")

    # The card number is never stored; only its last 4 digits.
    booking["payment"] = {
        "payment_id": "PAY-" + "".join(random.choices(string.digits, k=8)),
        "card_last4": number[-4:],
        "amount": booking["amounts"]["total"],
        "currency": "USD",
        "paid_at": now(),
    }
    set_status(booking, "PAID")
    notify(booking, f"Payment received for {booking['ref']}",
           f"We received ${booking['payment']['amount']}. Your ticket is being issued by our marine desk.")
    return booking


@app.post("/api/bookings/{ref}/issue")
def issue_ticket(ref: str):
    booking = get_booking(ref)
    if booking["status"] != "PAID":
        raise HTTPException(409, f"Booking is {booking['status']}, only PAID bookings can be ticketed")
    booking["ticket"] = {
        "pnr": "".join(random.choices(string.ascii_uppercase + string.digits, k=6)),
        "ticket_number": "000" + "".join(random.choices(string.digits, k=10)),
        "issued_at": now(),
    }
    set_status(booking, "TICKETED")
    fare = booking["fare"]
    notify(booking, f"E-ticket issued for {booking['ref']}",
           f"PNR {booking['ticket']['pnr']}, ticket {booking['ticket']['ticket_number']}. "
           f"{fare['airline']} {fare['flight_no']} {fare['origin']}→{fare['destination']} on {booking['travel_date']}, "
           f"departs {fare['depart']}. Baggage: {fare['baggage']}. Carry your passport"
           + (", CDC and Letter of Guarantee." if fare["fare_type"] == "MARINE" else "."))
    return booking


@app.post("/api/bookings/{ref}/cancel")
def cancel_booking(ref: str):
    booking = get_booking(ref)
    status = booking["status"]
    if status == "PENDING_PAYMENT":
        set_status(booking, "CANCELLED")
        notify(booking, f"Booking {booking['ref']} cancelled", "Your booking was cancelled. Nothing was charged.")
        return booking
    if status == "PAID":
        amount = booking["payment"]["amount"]  # not ticketed yet: full refund
    elif status == "TICKETED":
        # Fare rule applies; the service fee is not refunded once a ticket is issued.
        amount = max(booking["fare"]["price"] - booking["fare"]["refund_fee"], 0)
    else:
        raise HTTPException(409, f"Booking is {status}, it cannot be cancelled")
    booking["refund"] = {"amount": amount, "currency": "USD", "refunded_at": now()}
    set_status(booking, "REFUNDED")
    notify(booking, f"Booking {booking['ref']} cancelled",
           f"A refund of ${amount} to card ending {booking['payment']['card_last4']} has been issued.")
    return booking
