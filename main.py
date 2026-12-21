"""Stream Screen: dark screen and full power while the handheld streams over Steam Remote Play.

A Remote Play session is detected by the PipeWire sink Steam creates for it
(steam-streaming-playback): it exists exactly while the host streams, and it
disappears with the Steam client even if Steam crashes. The name of the client
comes from Steam's streaming log.

While a session runs the plugin sets the backlight to 0 and, on the charger,
raises the APU power limits to the firmware defaults. Both are put back when
the session ends, when the plugin is unloaded, and when the user asks.
"""

import asyncio
import glob
import json
import os
import pwd
import re
import subprocess
import time
from pathlib import Path

import decky

SINK = "steam-streaming-playback"
POLL = 2.0
DEFAULTS = {"enabled": True, "delay": 3, "full_power": False}
PPT_NAMES = ("ppt_pl1_spl", "ppt_pl2_sppt", "ppt_pl3_fppt", "ppt_fppt", "ppt_apu_sppt", "ppt_platform_sppt")


def _read(path):
    try:
        return Path(path).read_text().strip()
    except OSError:
        return None


def _write(path, value):
    try:
        Path(path).write_text(str(value))
        return True
    except OSError as error:
        decky.logger.warning("write %s=%s failed: %s", path, value, error)
        return False


class Plugin:
    async def _main(self):
        self.user = pwd.getpwnam(decky.DECKY_USER)
        self.home = Path(decky.DECKY_USER_HOME)
        self.settings_file = Path(decky.DECKY_PLUGIN_SETTINGS_DIR) / "settings.json"
        self.settings = dict(DEFAULTS)
        try:
            self.settings.update(json.loads(self.settings_file.read_text()))
        except (OSError, ValueError):
            pass
        self.streaming = False
        self.since = 0.0
        self.client = ""
        self.dark = False
        self.user_woke = False
        self.saved_brightness = {}
        self.saved_ppt = {}
        self.boosted = False
        self.last_error = ""
        self.task = asyncio.create_task(self._watch())
        decky.logger.info("Stream Screen started")

    async def _unload(self):
        self.task.cancel()
        await asyncio.to_thread(self._restore_all)
        decky.logger.info("Stream Screen unloaded")

    async def _uninstall(self):
        await asyncio.to_thread(self._restore_all)

    # ---- detection -------------------------------------------------------

    def _session_active(self):
        env = dict(os.environ, XDG_RUNTIME_DIR=f"/run/user/{self.user.pw_uid}")
        try:
            cmd = ["pactl", "list", "short", "sinks"]
            if os.geteuid() != self.user.pw_uid:
                cmd = ["runuser", "-u", self.user.pw_name, "--"] + cmd
            out = subprocess.run(
                cmd,
                env=env, capture_output=True, text=True, timeout=5,
            ).stdout
        except (OSError, subprocess.SubprocessError) as error:
            self.last_error = f"pactl: {error}"
            return self.streaming  # keep the current state on a failed probe
        return any(line.split("\t")[1:2] == [SINK] for line in out.splitlines())

    def _client_name(self):
        log = self.home / ".local/share/Steam/logs/streaming_log.txt"
        try:
            with open(log, "rb") as f:
                f.seek(max(0, os.path.getsize(log) - 256 * 1024))
                tail = f.read().decode("utf-8", "replace")
        except OSError:
            return ""
        found = re.findall(r"Streaming started to (.+?) at ([0-9.:]+)", tail)
        return found[-1][0] if found else ""

    # ---- screen ------------------------------------------------------------

    @staticmethod
    def _backlights():
        return sorted(glob.glob("/sys/class/backlight/*"))

    def _screen_off(self):
        for bl in self._backlights():
            cur = _read(f"{bl}/brightness")
            if cur is None:
                continue
            if int(cur) > 0:
                self.saved_brightness[bl] = int(cur)
            elif bl not in self.saved_brightness:
                self.saved_brightness[bl] = int(_read(f"{bl}/max_brightness") or 1) // 2
            if int(cur) != 0:
                _write(f"{bl}/brightness", 0)
        self.dark = True

    def _screen_on(self):
        for bl, value in self.saved_brightness.items():
            _write(f"{bl}/brightness", value)
        self.saved_brightness.clear()
        self.dark = False

    # ---- power -------------------------------------------------------------

    @staticmethod
    def _on_charger():
        for supply in glob.glob("/sys/class/power_supply/*"):
            kind = _read(f"{supply}/type")
            if kind in ("Mains", "USB") and _read(f"{supply}/online") == "1":
                return True
        return False

    @staticmethod
    def _ppt_attributes():
        found = []
        for base in glob.glob("/sys/class/firmware-attributes/*/attributes"):
            for name in PPT_NAMES:
                path = f"{base}/{name}"
                if os.path.isfile(f"{path}/current_value") and os.path.isfile(f"{path}/default_value"):
                    found.append(path)
        return found

    def _boost(self):
        # Raise the highest limit first: the firmware keeps pl1 <= pl2 <= pl3.
        for path in reversed(self._ppt_attributes()):
            cur, default = _read(f"{path}/current_value"), _read(f"{path}/default_value")
            if cur is None or default is None:
                continue
            self.saved_ppt.setdefault(path, cur)
            if int(cur) < int(default):
                _write(f"{path}/current_value", default)
        self.boosted = True

    def _unboost(self):
        # Lower the lowest limit first (pl1, then pl2, then pl3).
        for path, value in sorted(self.saved_ppt.items()):
            _write(f"{path}/current_value", value)
        self.saved_ppt.clear()
        self.boosted = False

    def _restore_all(self):
        if self.dark:
            self._screen_on()
        if self.boosted:
            self._unboost()

    # ---- loop ----------------------------------------------------------------

    async def _watch(self):
        while True:
            try:
                await asyncio.to_thread(self._tick)
            except asyncio.CancelledError:
                raise
            except Exception as error:  # keep watching whatever happens
                self.last_error = str(error)[:200]
                decky.logger.exception("tick failed")
            await asyncio.sleep(POLL)

    def _tick(self):
        active = self._session_active()
        now = time.monotonic()
        if active and not self.streaming:
            self.streaming, self.since, self.user_woke = True, now, False
            self.client = self._client_name()
            decky.logger.info("Remote Play session started (%s)", self.client or "?")
        elif not active and self.streaming:
            self.streaming, self.client = False, ""
            decky.logger.info("Remote Play session ended")
            self._restore_all()
            return
        if not self.streaming or not self.settings["enabled"]:
            if self.dark or self.boosted:
                self._restore_all()
            return
        if now - self.since < float(self.settings["delay"]):
            return
        if not self.user_woke:
            # Re-assert: Steam's brightness slider or a wake may turn it back on.
            self._screen_off()
        want_boost = self.settings["full_power"] and self._on_charger()
        if want_boost:
            self._boost()  # re-applies if Steam's TDP slider lowered it again
        elif self.boosted:
            self._unboost()

    # ---- frontend API ----------------------------------------------------------

    async def get_state(self):
        return {
            "settings": self.settings,
            "streaming": self.streaming,
            "client": self.client,
            "dark": self.dark,
            "boosted": self.boosted,
            "charger": await asyncio.to_thread(self._on_charger),
            "can_boost": bool(await asyncio.to_thread(self._ppt_attributes)),
            "error": self.last_error,
        }

    async def set_setting(self, key, value):
        if key not in DEFAULTS:
            return await self.get_state()
        self.settings[key] = type(DEFAULTS[key])(value)
        self.settings_file.parent.mkdir(parents=True, exist_ok=True)
        self.settings_file.write_text(json.dumps(self.settings))
        await asyncio.to_thread(self._tick)
        return await self.get_state()

    async def wake_screen(self):
        self.user_woke = True
        await asyncio.to_thread(self._screen_on)
        return await self.get_state()

    async def darken_screen(self):
        self.user_woke = False
        await asyncio.to_thread(self._screen_off)
        return await self.get_state()
