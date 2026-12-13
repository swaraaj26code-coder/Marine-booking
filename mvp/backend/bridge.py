"""Ship bridge demo API: simulated telemetry, engine telegraph, SMCP phrases and a VHF log. All dummy data in memory."""

import math
import time
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

router = APIRouter(prefix="/api/bridge")

VESSEL = {"name": "MV OCEAN STAR", "callsign": "6WOS4", "imo": "9876543", "flag": "Senegal"}
CHANNELS = [16, 6, 12, 13, 14, 67]
# Telegraph position (-4 full astern … +4 full ahead) → target speed in knots (negative = astern).
TELEGRAPH = {
    -4: ("FULL ASTERN", -6.0), -3: ("HALF ASTERN", -4.0), -2: ("SLOW ASTERN", -2.5), -1: ("DEAD SLOW ASTERN", -1.2),
    0: ("STOP", 0.0), 1: ("DEAD SLOW AHEAD", 3.0), 2: ("SLOW AHEAD", 6.0), 3: ("HALF AHEAD", 10.0), 4: ("FULL AHEAD", 14.0),
}
# Calls that must go out on the distress channel first (GMDSS practice).
CH16_ONLY = {"MAYDAY", "PAN-PAN", "SECURITE"}

state: dict = {}
log: list[dict] = []


def now_iso(offset_min: float = 0) -> str:
    return (datetime.now(timezone.utc) + timedelta(minutes=offset_min)).isoformat(timespec="seconds")


def reset() -> None:
    """Start position: off Dakar, heading north-west at half ahead."""
    state.clear()
    state.update(lat=14.62, lon=-17.58, heading=312.0, course=312.0, speed=10.0, rudder=0.0, depth=42.0, telegraph=3, channel=16,
                 updated=time.time(), started=time.time())
    log.clear()
    for minutes, entry in [
        (-26, ("DAKAR VTS", 16, "SECURITE", "SECURITE. Dakar VTS. Survey vessel working 2 nautical miles south of Cap Vert. Keep clear by 1 nautical mile.")),
        (-18, ("BRIDGE", 12, "INFORMATION", "Dakar VTS, this is MV OCEAN STAR. My ETA at pilot station is 1430 UTC.")),
        (-17, ("DAKAR VTS", 12, "INFORMATION", "MV OCEAN STAR, this is Dakar VTS. Received. Report at pilot station.")),
        (-9, ("PORT CONTROL", 14, "INSTRUCTION", "INSTRUCTION. MV OCEAN STAR, berth 7 is assigned. Pilot boards at 1430 UTC.")),
        (-4, ("PILOT STATION", 14, "INSTRUCTION", "INSTRUCTION. Rig pilot ladder on starboard side, 2 metres above water.")),
    ]:
        add_log(*entry, at=now_iso(minutes))


def add_log(speaker: str, channel: int, marker: str, text: str, at: str | None = None) -> dict:
    entry = {"id": len(log) + 1, "at": at or now_iso(), "speaker": speaker, "channel": channel, "marker": marker, "text": text}
    log.append(entry)
    return entry


def advance() -> None:
    """Move the simulation forward by the real time since the last call (capped, so a sleeping server doesn't jump)."""
    t = time.time()
    dt = min(t - state["updated"], 120)
    state["updated"] = t
    target = TELEGRAPH[state["telegraph"]][1]
    old_speed = state["speed"]
    state["speed"] += (target - state["speed"]) * (1 - math.exp(-dt / 20))  # ship accelerates over ~1 minute
    if abs(state["speed"] - target) < 0.05:
        state["speed"] = target
    # Autopilot holding course: heading weaves ±2°, rudder leads it.
    phase = (t - state["started"]) / 15
    moving = min(abs(state["speed"]) / 10, 1)
    state["heading"] = (state["course"] + 2 * math.sin(phase) * moving) % 360
    state["rudder"] = round(6 * math.cos(phase) * moving, 1)
    nm = (old_speed + state["speed"]) / 2 * dt / 3600  # average speed over the interval
    rad = math.radians(state["heading"])
    state["lat"] += nm * math.cos(rad) / 60
    state["lon"] += nm * math.sin(rad) / (60 * math.cos(math.radians(state["lat"])))
    state["depth"] = round(42 + 9 * math.sin((t - state["started"]) / 40), 1)


def telemetry() -> dict:
    order, _ = TELEGRAPH[state["telegraph"]]
    speed = state["speed"]
    return {
        "vessel": VESSEL,
        "utc": now_iso(),
        "lat": round(state["lat"], 5),
        "lon": round(state["lon"], 5),
        "heading": round(state["heading"], 1),
        "course": state["course"],
        "sog": round(abs(speed), 1),
        "making_way": "AHEAD" if speed > 0.05 else "ASTERN" if speed < -0.05 else "STOPPED",
        "depth": state["depth"],
        "rudder": state["rudder"],
        "telegraph": state["telegraph"],
        "telegraph_order": order,
        "channel": state["channel"],
        "channels": CHANNELS,
    }


# ---------- SMCP phrase templates (IMO Standard Marine Communication Phrases style) ----------

SMCP = [
    {"id": "d1", "category": "Distress/Safety", "marker": "MAYDAY",
     "text": "MAYDAY, MAYDAY, MAYDAY. This is [Vessel Name], [Vessel Name], [Vessel Name]. My position bearing [Bearing] degrees from Cap Vert lighthouse, distance [Distance in NM] nautical miles. I am on fire. I require immediate assistance."},
    {"id": "d2", "category": "Distress/Safety", "marker": "PAN-PAN",
     "text": "PAN-PAN, PAN-PAN, PAN-PAN. This is [Vessel Name]. Man overboard in position bearing [Bearing] degrees, distance [Distance in NM] nautical miles from my position. Request assistance."},
    {"id": "d3", "category": "Distress/Safety", "marker": "SECURITE",
     "text": "SECURITE, SECURITE, SECURITE. This is [Vessel Name]. Dangerous floating object in position bearing [Bearing] degrees, distance [Distance in NM] nautical miles from Cap Vert lighthouse. Advise you keep clear."},
    {"id": "n1", "category": "Navigation/Maneuvering", "marker": "INFORMATION",
     "text": "INFORMATION. This is [Vessel Name]. My course is [Course] degrees. My speed is [Speed] knots."},
    {"id": "n2", "category": "Navigation/Maneuvering", "marker": "WARNING",
     "text": "WARNING. This is [Vessel Name]. I am altering course to [Course] degrees. Vessels within [Distance in NM] nautical miles keep clear."},
    {"id": "n3", "category": "Navigation/Maneuvering", "marker": "INSTRUCTION",
     "text": "INSTRUCTION. Do not overtake. Pass at a distance of [Distance in NM] nautical miles on bearing [Bearing] degrees."},
    {"id": "p1", "category": "Port Operations", "marker": "INFORMATION",
     "text": "INFORMATION. This is [Vessel Name]. My ETA at berth is [Time] UTC. My draft is [Draft] metres."},
    {"id": "p2", "category": "Port Operations", "marker": "INFORMATION",
     "text": "INFORMATION. This is [Vessel Name]. I am ready to depart. Request permission to leave berth at [Time] UTC."},
    {"id": "l1", "category": "Pilotage", "marker": "INFORMATION",
     "text": "INFORMATION. This is [Vessel Name]. Request pilot. My ETA at pilot station is [Time] UTC. My course is [Course] degrees."},
    {"id": "l2", "category": "Pilotage", "marker": "INFORMATION",
     "text": "INFORMATION. This is [Vessel Name]. Pilot ladder rigged on starboard side, [Draft] metres above water."},
]

REPLIES = {
    "MAYDAY": ("MRCC DAKAR", "MAYDAY. {v}, this is MRCC Dakar. RECEIVED MAYDAY. Rescue units proceeding. Stand by on channel 16."),
    "PAN-PAN": ("MRCC DAKAR", "PAN-PAN. {v}, this is MRCC Dakar. Received PAN-PAN. Assistance is coming. Stand by on channel 16."),
    "SECURITE": ("DAKAR VTS", "{v}, this is Dakar VTS. Received SECURITE. Warning will be broadcast to all ships."),
}
CATEGORY_STATION = {"Navigation/Maneuvering": "DAKAR VTS", "Port Operations": "PORT CONTROL", "Pilotage": "PILOT STATION"}


class TelegraphIn(BaseModel):
    order: int = Field(ge=-4, le=4)


class ChannelIn(BaseModel):
    channel: int


class TransmitIn(BaseModel):
    marker: str = Field(pattern=r"^(MAYDAY|PAN-PAN|SECURITE|INFORMATION|WARNING|INSTRUCTION)$")
    category: str = Field(default="Navigation/Maneuvering", max_length=40)
    text: str = Field(min_length=3, max_length=600)


@router.get("/state")
def get_state():
    advance()
    return telemetry()


@router.post("/telegraph")
def set_telegraph(body: TelegraphIn):
    advance()
    state["telegraph"] = body.order
    return telemetry()


@router.post("/channel")
def set_channel(body: ChannelIn):
    if body.channel not in CHANNELS:
        raise HTTPException(422, f"Channel {body.channel} is not available. Use one of {CHANNELS}")
    state["channel"] = body.channel
    advance()
    return telemetry()


@router.get("/smcp")
def smcp_phrases():
    return SMCP


@router.get("/log")
def get_log():
    return log


@router.post("/transmit", status_code=201)
def transmit(body: TransmitIn):
    channel = state["channel"]
    if body.marker in CH16_ONLY and channel != 16:
        raise HTTPException(422, f"{body.marker} calls must be sent on VHF channel 16 (now on {channel}).")
    if "[" in body.text:
        raise HTTPException(422, "Fill in every [variable] before transmitting.")
    sent = add_log("BRIDGE", channel, body.marker, body.text.strip())
    speaker, template = REPLIES.get(body.marker) or (
        CATEGORY_STATION.get(body.category, "DAKAR VTS"),
        "{v}, this is {s}. Received your " + body.marker + ". Stand by on channel {c}.",
    )
    reply = add_log(speaker, channel, body.marker if body.marker in REPLIES else "INFORMATION",
                    template.format(v=VESSEL["name"], s=speaker.title().replace("Vts", "VTS"), c=channel))
    return {"sent": sent, "reply": reply}


@router.post("/reset")
def reset_demo():
    reset()
    return telemetry()


reset()
