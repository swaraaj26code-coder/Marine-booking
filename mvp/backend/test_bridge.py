import bridge
from fastapi.testclient import TestClient

from main import app

client = TestClient(app)


def setup_function():
    bridge.reset()


def test_state_has_all_telemetry():
    s = client.get("/api/bridge/state").json()
    assert s["vessel"]["imo"] == "9876543"
    for key in ("lat", "lon", "heading", "sog", "depth", "rudder", "telegraph_order", "channel"):
        assert key in s
    assert 0 <= s["heading"] < 360 and -35 <= s["rudder"] <= 35
    assert s["telegraph_order"] == "HALF AHEAD"


def test_telegraph_changes_speed_and_position_over_time():
    start = client.get("/api/bridge/state").json()
    assert client.post("/api/bridge/telegraph", json={"order": 0}).json()["telegraph_order"] == "STOP"
    bridge.state["updated"] -= 120  # pretend two minutes passed
    s = client.get("/api/bridge/state").json()
    assert s["sog"] < 2 and s["lat"] != start["lat"]

    client.post("/api/bridge/telegraph", json={"order": -4})
    for _ in range(2):  # four minutes at full astern
        bridge.state["updated"] -= 120
        client.get("/api/bridge/state")
    s = client.get("/api/bridge/state").json()
    assert s["making_way"] == "ASTERN" and s["sog"] > 5
    assert client.post("/api/bridge/telegraph", json={"order": 5}).status_code == 422


def test_transmit_adds_bridge_entry_and_station_reply():
    phrase = client.get("/api/bridge/smcp").json()[3]
    text = phrase["text"].replace("[Vessel Name]", "MV OCEAN STAR").replace("[Course]", "312").replace("[Speed]", "10")
    before = len(client.get("/api/bridge/log").json())
    r = client.post("/api/bridge/transmit", json={"marker": phrase["marker"], "category": phrase["category"], "text": text})
    assert r.status_code == 201
    assert r.json()["sent"]["speaker"] == "BRIDGE" and r.json()["reply"]["speaker"] == "DAKAR VTS"
    assert len(client.get("/api/bridge/log").json()) == before + 2


def test_mayday_rules():
    client.post("/api/bridge/channel", json={"channel": 12})
    r = client.post("/api/bridge/transmit", json={"marker": "MAYDAY", "text": "MAYDAY MAYDAY MAYDAY fire"})
    assert r.status_code == 422 and "channel 16" in r.json()["detail"]
    client.post("/api/bridge/channel", json={"channel": 16})
    r = client.post("/api/bridge/transmit", json={"marker": "MAYDAY", "text": "MAYDAY MAYDAY MAYDAY fire"})
    assert r.json()["reply"]["speaker"] == "MRCC DAKAR" and "RECEIVED MAYDAY" in r.json()["reply"]["text"]


def test_validation():
    assert client.post("/api/bridge/channel", json={"channel": 99}).status_code == 422
    assert client.post("/api/bridge/transmit", json={"marker": "HELLO", "text": "abc"}).status_code == 422
    unfilled = client.post("/api/bridge/transmit", json={"marker": "INFORMATION", "text": "My course is [Course]"})
    assert unfilled.status_code == 422


def test_reset_endpoint_restores_start_state():
    client.post("/api/bridge/telegraph", json={"order": -4})
    s = client.post("/api/bridge/reset").json()
    assert s["telegraph_order"] == "HALF AHEAD" and s["depth"] > 0
