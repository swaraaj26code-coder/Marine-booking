"""In-memory sample data. Invented for the demo: airlines, flights and prices are not real."""

AIRPORTS = [
    {"code": "DSS", "city": "Dakar", "country": "Senegal"},
    {"code": "ABJ", "city": "Abidjan", "country": "Côte d'Ivoire"},
    {"code": "LOS", "city": "Lagos", "country": "Nigeria"},
    {"code": "LPA", "city": "Las Palmas", "country": "Spain"},
    {"code": "AMS", "city": "Amsterdam (Rotterdam port)", "country": "Netherlands"},
    {"code": "BOM", "city": "Mumbai", "country": "India"},
    {"code": "SIN", "city": "Singapore", "country": "Singapore"},
    {"code": "MNL", "city": "Manila", "country": "Philippines"},
    {"code": "DXB", "city": "Dubai", "country": "UAE"},
]

POPULAR_ROUTES = [
    {"origin": "DSS", "destination": "LPA", "label": "Dakar → Las Palmas"},
    {"origin": "DSS", "destination": "ABJ", "label": "Dakar → Abidjan"},
    {"origin": "DSS", "destination": "LOS", "label": "Dakar → Lagos"},
    {"origin": "DSS", "destination": "AMS", "label": "Dakar → Amsterdam"},
    {"origin": "BOM", "destination": "SIN", "label": "Mumbai → Singapore"},
    {"origin": "MNL", "destination": "DXB", "label": "Manila → Dubai"},
]

DOCUMENTS = [
    {"name": "Passport", "detail": "Valid for at least 6 months after arrival.", "marine_only": False},
    {"name": "CDC / Seaman's Book", "detail": "Valid on the travel date. Proves seafarer status.", "marine_only": True},
    {"name": "Letter of Guarantee (LoG)", "detail": "On the shipping company's letterhead, naming you and the vessel.", "marine_only": True},
    {"name": "Joining letter", "detail": "Vessel name, port and joining date.", "marine_only": True},
    {"name": "Visa / transit visa", "detail": "Where the destination or transit country requires one.", "marine_only": False},
]

MARINE = {"baggage": "40 kg (2 × 23 kg)", "change_rule": "Free date change", "refund_rule": "Refundable, $50 fee", "refund_fee": 50}
PUBLIC = {"baggage": "23 kg (1 piece)", "change_rule": "$150 change fee", "refund_rule": "Non-refundable"}


def _fare(id, origin, destination, airline, flight_no, depart, arrive, duration, stops, fare_type, price):
    rules = MARINE if fare_type == "MARINE" else {**PUBLIC, "refund_fee": price}
    return {
        "id": id, "origin": origin, "destination": destination, "airline": airline,
        "flight_no": flight_no, "depart": depart, "arrive": arrive, "duration": duration,
        "stops": stops, "fare_type": fare_type, "price": price, "currency": "USD", **rules,
    }


FARES = [
    _fare("F101", "DSS", "LPA", "Sahel Airways", "SH 410", "08:15", "11:05", "2h 50m", 0, "MARINE", 240),
    _fare("F102", "DSS", "LPA", "Sahel Airways", "SH 410", "08:15", "11:05", "2h 50m", 0, "PUBLIC", 310),
    _fare("F103", "DSS", "LPA", "Atlantic Wings", "AW 77", "14:40", "19:30", "4h 50m", 1, "PUBLIC", 265),
    _fare("F201", "DSS", "ABJ", "Teranga Express", "TX 302", "10:00", "13:20", "3h 20m", 0, "MARINE", 290),
    _fare("F202", "DSS", "ABJ", "Teranga Express", "TX 302", "10:00", "13:20", "3h 20m", 0, "PUBLIC", 345),
    _fare("F301", "DSS", "LOS", "Gulf of Guinea Air", "GG 515", "07:30", "13:45", "6h 15m", 1, "MARINE", 410),
    _fare("F302", "DSS", "LOS", "Gulf of Guinea Air", "GG 515", "07:30", "13:45", "6h 15m", 1, "PUBLIC", 520),
    _fare("F401", "DSS", "AMS", "Meridian Northern", "MN 822", "23:50", "07:40", "6h 50m", 0, "MARINE", 560),
    _fare("F402", "DSS", "AMS", "Meridian Northern", "MN 822", "23:50", "07:40", "6h 50m", 0, "PUBLIC", 780),
    _fare("F403", "DSS", "AMS", "Atlantic Wings", "AW 91", "09:10", "21:05", "10h 55m", 1, "PUBLIC", 640),
    _fare("F501", "BOM", "SIN", "Indus Skyline", "IS 318", "01:20", "09:30", "5h 40m", 0, "MARINE", 330),
    _fare("F502", "BOM", "SIN", "Indus Skyline", "IS 318", "01:20", "09:30", "5h 40m", 0, "PUBLIC", 415),
    _fare("F601", "MNL", "DXB", "Pacific Crest", "PC 655", "18:45", "23:55", "9h 10m", 0, "MARINE", 450),
    _fare("F602", "MNL", "DXB", "Pacific Crest", "PC 655", "18:45", "23:55", "9h 10m", 0, "PUBLIC", 590),
]
