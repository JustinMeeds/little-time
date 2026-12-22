#!/usr/bin/env python3
"""Screenshot every main screen in the iOS simulator, without tapping anything.

Each shot launches the app with its saved state passed as launch arguments
(UserDefaults reads them), so a running timer really is running. Needs a Debug
build: `-littletime.debugAccess` isn't compiled into Release.

Usage: python3 ios/scripts/screenshots.py <LittleTime.app> <out folder> [simulator name]

Without a name it uses the largest iPhone Pro Max installed with this Xcode.
"""
import json
import subprocess
import sys
import tempfile
import time
from pathlib import Path

BUNDLE = "com.justinmeeds.littletime"
REFERENCE_DATE = 978307200  # Swift encodes Date as seconds since 2001-01-01


def simctl(*args: str) -> str:
    return subprocess.run(["xcrun", "simctl", *args], check=True, stdout=subprocess.PIPE, text=True).stdout


def simulator(name: str | None) -> str:
    """The id of an installed simulator: the one asked for, or the newest Pro Max."""
    runtimes = json.loads(simctl("list", "devices", "available", "--json"))["devices"]
    phones = {d["name"]: d["udid"] for group in runtimes.values() for d in group if d["name"].startswith("iPhone")}
    print("installed:", ", ".join(sorted(phones)))
    name = name or max(n for n in phones if n.endswith("Pro Max"))
    print("using:", name)
    return phones[name]


def still_launching(shot: Path) -> bool:
    """The launch screen is pure white in its top left corner; no screen of the app is."""
    with tempfile.NamedTemporaryFile(suffix=".bmp") as pixel:
        subprocess.run(["sips", "-c", "1", "1", "--cropOffset", "150", "20", "-s", "format", "bmp", str(shot), "--out", pixel.name],
                       check=True, stdout=subprocess.DEVNULL)
        data = Path(pixel.name).read_bytes()
    start = int.from_bytes(data[10:14], "little")  # where BMP pixels begin
    return data[start:start + 3] == b"\xff\xff\xff"


def config(minutes: int, shape: str, activity: str | None = None) -> dict:
    value = {"duration": minutes * 60, "visualizer": shape}
    return value | ({"activity": activity} if activity else {})


def running(cfg: dict, left: float) -> dict:
    """`left` is the share of the time still to go."""
    now = time.time() - REFERENCE_DATE
    ends = now + cfg["duration"] * left
    return {"running": {"_0": cfg, "startedAt": ends - cfg["duration"], "endsAt": ends}}


def shots() -> list[tuple[str, str, str, dict]]:
    """(file name, access, text size, saved values)"""
    bath, bed = config(5, "clock", "bath"), config(10, "moon", "bed")
    return [
        ("01-running-clock", "full", "large", {"timer": lambda: running(bath, 0.62)}),
        ("02-ready-moon", "full", "large", {"timer": lambda: {"ready": {"_0": bed}}}),
        ("03-running-moon", "full", "large", {"timer": lambda: running(bed, 0.4)}),
        ("04-running-drain", "full", "large", {"timer": lambda: running(config(10, "drain", "cleanup"), 0.55)}),
        ("05-setup", "full", "large", {"draft": lambda: bath}),
        ("06-all-done", "full", "large", {"timer": lambda: {"complete": {"_0": bath, "chimePlayed": True}}}),
        ("check-setup-free", "free", "large", {"draft": lambda: bed}),
        ("check-settings-free", "free", "large", {}),
        ("check-setup-large-text", "full", "accessibility-large", {"draft": lambda: bath}),
        ("check-ready-large-text", "full", "accessibility-large", {"timer": lambda: {"ready": {"_0": bed}}}),
    ]


def main() -> None:
    app, out = sys.argv[1], Path(sys.argv[2])
    device = simulator(sys.argv[3] if len(sys.argv) > 3 else None)
    out.mkdir(parents=True, exist_ok=True)
    simctl("bootstatus", device, "-b")
    simctl("status_bar", device, "override", "--time", "9:41", "--batteryState", "charged",
           "--batteryLevel", "100", "--cellularMode", "active", "--cellularBars", "4", "--wifiBars", "3")
    simctl("install", device, app)
    once = shots()
    # TEMPORARY: repeat two launches to catch the one that sticks.
    done, setup = next(x for x in once if x[0] == "06-all-done"), next(x for x in once if x[0] == "05-setup")
    repeats = [(f"{x[0]}-repeat{n}", *x[1:]) for n in range(3) for x in (done, setup)]
    for name, access, text_size, saved in once + repeats:
        simctl("ui", device, "content_size", text_size)
        args = ["-littletime.debugAccess", access]
        if "settings" in name:
            args += ["-littletime.debugSettings", "YES"]
        if "timer" not in saved:
            args += ["-littletime.timer", "<00>"]  # unreadable, so Setup, not the last shot's timer
        for key, value in saved.items():
            # `<hex>` is how a launch argument spells Data.
            args += [f"-littletime.{key}", f"<{json.dumps(value()).encode().hex()}>"]
        started = time.monotonic()
        launched = simctl("launch", "--terminate-running-process", device, BUNDLE, *args)
        pid = launched.split(":")[1].strip()
        shot = out / f"{name}.png"
        for attempt in range(20):  # a cold simulator can take half a minute
            time.sleep(4)
            simctl("io", device, "screenshot", str(shot))
            if not still_launching(shot):
                break
            if attempt == 7:
                # Say where the app is stuck: its own code, or waiting on the simulator.
                subprocess.run(["sample", pid, "2", "-mayDie"])
        else:
            sys.exit(f"{name}: the app never got past its launch screen")
        # A crash at launch would otherwise pass as a picture of the Home Screen.
        subprocess.run(["kill", "-0", pid], check=True)
        print(f"{name} ({time.monotonic() - started:.0f} s)", flush=True)
    simctl("ui", device, "content_size", "large")


if __name__ == "__main__":
    main()
