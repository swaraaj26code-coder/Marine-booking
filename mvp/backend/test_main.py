from datetime import date, timedelta

from fastapi.testclient import TestClient

from main import app

client = TestClient(app)
TOMORROW = (date.today() + timedelta(days=1)).isoformat()
GOOD_CARD = {"card_name": "Mamadou Diop", "card_number": "4242 4242 4242 4242", "expiry": "12/30", "cvc": "123"}


def book(fare_id="F101", **overrides):
    body = {
        "fare_id": fare_id, "travel_date": TOMORROW, "first_name": "Mamadou", "last_name": "Diop",
        "email": "m.diop@example.com", "phone": "+221 77 123 45 67", "nationality": "Senegal",
        "rank": "Chief Officer", "vessel_name": "MV Ocean Star", "passport_number": "A1234567",
        "cdc_number": "SN998877", "has_log": True, **overrides,
    }
    return client.post("/api/bookings", json=body)


def test_reference_data():
    assert client.get("/api/health").json() == {"status": "ok"}
    assert len(client.get("/api/airports").json()) > 0
    assert len(client.get("/api/routes/popular").json()) > 0
    fares = client.get("/api/fares/search", params={"origin": "dss", "destination": "lpa"}).json()
    assert [f["price"] for f in fares] == sorted(f["price"] for f in fares)
    assert client.get("/api/fares/search", params={"origin": "DSS", "destination": "SIN"}).json() == []


def test_full_journey_book_pay_ticket_refund():
    r = book()
    assert r.status_code == 201
    b = r.json()
    assert b["status"] == "PENDING_PAYMENT"
    assert b["amounts"]["total"] == 240 + 25
    assert b["passenger"]["passport"] == "••••4567"  # full number never stored

    b = client.post(f"/api/bookings/{b['ref']}/pay", json=GOOD_CARD).json()
    assert b["status"] == "PAID" and b["payment"]["card_last4"] == "4242"
    assert "4242424242424242" not in str(b)

    b = client.post(f"/api/bookings/{b['ref']}/issue").json()
    assert b["status"] == "TICKETED" and len(b["ticket"]["ticket_number"]) == 13

    b = client.post(f"/api/bookings/{b['ref']}/cancel").json()
    assert b["status"] == "REFUNDED"
    assert b["refund"]["amount"] == 240 - 50  # marine refund fee; service fee kept
    assert [n["subject"].split(" ")[0] for n in b["notifications"]] == ["Booking", "Payment", "E-ticket", "Booking"]
    assert [h["status"] for h in b["history"]] == ["PENDING_PAYMENT", "PAID", "TICKETED", "REFUNDED"]


def test_public_fare_ticketed_refund_is_zero_and_paid_refund_is_full():
    b = book("F102", cdc_number="", has_log=False).json()
    client.post(f"/api/bookings/{b['ref']}/pay", json=GOOD_CARD)
    assert client.post(f"/api/bookings/{b['ref']}/cancel").json()["refund"]["amount"] == 310 + 25

    b = book("F102", cdc_number="", has_log=False).json()
    client.post(f"/api/bookings/{b['ref']}/pay", json=GOOD_CARD)
    client.post(f"/api/bookings/{b['ref']}/issue")
    assert client.post(f"/api/bookings/{b['ref']}/cancel").json()["refund"]["amount"] == 0


def test_validation_rules():
    assert book(cdc_number="").status_code == 422  # marine needs CDC
    assert book(has_log=False).status_code == 422  # marine needs LoG
    assert book(travel_date="2020-01-01").status_code == 422
    assert book(email="not-an-email").status_code == 422
    assert book(fare_id="NOPE").status_code == 404


def test_payment_rules():
    ref = book().json()["ref"]
    assert client.post(f"/api/bookings/{ref}/issue").status_code == 409  # unpaid
    assert client.post(f"/api/bookings/{ref}/pay", json={**GOOD_CARD, "card_number": "4242424242424241"}).status_code == 422
    assert client.post(f"/api/bookings/{ref}/pay", json={**GOOD_CARD, "expiry": "01/20"}).status_code == 422
    declined = client.post(f"/api/bookings/{ref}/pay", json={**GOOD_CARD, "card_number": "4000 0000 0000 0002"})
    assert declined.status_code == 402
    b = client.get(f"/api/bookings/{ref}").json()
    assert b["status"] == "PENDING_PAYMENT" and b["notifications"][-1]["subject"].startswith("Payment failed")
    assert client.post(f"/api/bookings/{ref}/pay", json=GOOD_CARD).status_code == 200
    assert client.post(f"/api/bookings/{ref}/pay", json=GOOD_CARD).status_code == 409  # no double charge


def test_cancel_unpaid_then_cannot_pay():
    ref = book().json()["ref"]
    assert client.post(f"/api/bookings/{ref}/cancel").json()["status"] == "CANCELLED"
    assert client.post(f"/api/bookings/{ref}/pay", json=GOOD_CARD).status_code == 409
    assert client.post(f"/api/bookings/{ref}/cancel").status_code == 409
    assert client.get("/api/bookings/MB-1").status_code == 404
