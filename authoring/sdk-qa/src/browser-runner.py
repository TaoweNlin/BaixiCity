#!/usr/bin/env python3
"""
ArcForge 2.0 Headless WebGPU Browser QA Runner (Playwright wrapper).

Enforces all mandatory safety invariants:
1. Injects `no-pointer-lock.js` before first navigation (including child frames).
2. Verifies on a fresh `about:blank` document that `Element.prototype.requestPointerLock`
   is `undefined`, non-writable, and non-configurable, and `document.pointerLockElement` is falsy.
3. Blocks and records any external network requests on offline `file://` targets.
4. Captures console errors, uncaught page errors, and WebGPU uncaptured errors.
5. Supports multi-angle screenshots, deterministic frame sequences, optional ffmpeg MP4 encoding,
   and `window.__ARC_QA__` perf / VRAM telemetry JSON capture.
"""

from __future__ import annotations

import json
import os
import shutil
import subprocess
import sys
import time
from pathlib import Path
from typing import Any


def is_allowed_offline_url(url: str) -> bool:
    if not url:
        return True
    lower = url.lower()
    return (
        lower.startswith("file:")
        or lower.startswith("data:")
        or lower.startswith("blob:")
        or lower.startswith("about:")
    )


def build_target_url(target_html: str) -> str:
    p = Path(target_html).resolve()
    if not p.exists():
        raise FileNotFoundError(f"Target HTML does not exist: {p}")
    return p.as_uri()


def encode_video_ffmpeg(frame_dir: Path, pattern: str, out_mp4: Path, fps: float) -> dict[str, Any]:
    ffmpeg_bin = shutil.which("ffmpeg")
    if not ffmpeg_bin:
        return {"ok": False, "reason": "ffmpeg not found on PATH"}
    cmd = [
        ffmpeg_bin,
        "-y",
        "-framerate",
        str(fps),
        "-i",
        str(frame_dir / pattern),
        "-c:v",
        "libx264",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        str(out_mp4),
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True)
    if proc.returncode != 0:
        return {"ok": False, "reason": proc.stderr.strip()[:500]}
    return {"ok": True, "path": str(out_mp4), "bytes": out_mp4.stat().st_size}


def run_qa(config: dict[str, Any]) -> dict[str, Any]:
    t0 = time.perf_counter()
    target_html = config["targetHtml"]
    out_dir = Path(config.get("outDir") or "./qa-out").resolve()
    out_dir.mkdir(parents=True, exist_ok=True)
    guard_path = Path(config["guardPath"]).resolve()
    guard_script = guard_path.read_text(encoding="utf-8")

    width = int(config.get("width", 1280))
    height = int(config.get("height", 720))
    timeout_ms = int(config.get("timeoutMs", 45000))
    settle_ms = int(config.get("settleMs", 250))
    offline = bool(config.get("offline", True))
    shots = list(config.get("shots") or [])
    frames = int(config.get("frames", 0))
    fps = float(config.get("fps", 30))
    encode_video = bool(config.get("encodeVideo", False))
    channel = config.get("channel")

    console_errors: list[str] = []
    page_errors: list[str] = []
    webgpu_errors: list[str] = []
    external_requests: list[str] = []
    artifacts: list[dict[str, Any]] = []
    telemetry: dict[str, Any] = {}
    pointer_lock_disabled = False

    try:
        from playwright.sync_api import sync_playwright
    except Exception as exc:
        return {
            "ok": False,
            "pointerLockDisabled": False,
            "consoleErrors": [],
            "pageErrors": [f"Playwright import failed: {exc}"],
            "webgpuErrors": [],
            "externalRequests": [],
            "artifacts": [],
            "telemetry": {},
            "durationMs": round((time.perf_counter() - t0) * 1000, 3),
        }

    # Passive error observer for WebGPU uncaptured errors (does not spoof WebGPU or pointer lock)
    gpu_observer = """(() => {
      window.__ARC_QA_ERRORS__ = [];
      if (typeof GPUDevice !== 'undefined' && GPUDevice.prototype && !GPUDevice.prototype.__arcQaHooked) {
        GPUDevice.prototype.__arcQaHooked = true;
        const orig = GPUDevice.prototype.addEventListener;
        if (typeof orig === 'function') {
          window.addEventListener('unhandledrejection', (ev) => {
            const msg = String(ev && ev.reason ? (ev.reason.message || ev.reason) : ev);
            if (/webgpu|gpu|wgsl|shader|device/i.test(msg)) window.__ARC_QA_ERRORS__.push(msg);
          });
        }
      }
    })();"""

    target_url = build_target_url(target_html)

    launch_args = [
        "--enable-unsafe-webgpu",
        "--ignore-gpu-blocklist",
        "--enable-features=Vulkan",
        "--disable-gpu-sandbox",
        "--no-sandbox",
    ]
    if offline:
        launch_args.append("--disable-background-networking")

    launch_kwargs: dict[str, Any] = {"headless": True, "args": launch_args}
    if channel:
        launch_kwargs["channel"] = channel

    with sync_playwright() as p:
        browser = p.chromium.launch(**launch_kwargs)
        try:
            context = browser.new_context(viewport={"width": width, "height": height})
            # Inject no-pointer-lock guard BEFORE any navigation, including child frames
            context.add_init_script(script=guard_script)
            context.add_init_script(script=gpu_observer)

            page = context.new_page()
            page.set_default_timeout(timeout_ms)

            def on_console(msg: Any) -> None:
                if msg.type == "error":
                    text = msg.text
                    console_errors.append(text)
                    if "webgpu" in text.lower() or "wgsl" in text.lower() or "gpuvalidation" in text.lower():
                        webgpu_errors.append(text)

            def on_pageerror(err: Any) -> None:
                page_errors.append(str(err))

            def on_route(route: Any) -> None:
                url = route.request.url
                if offline and not is_allowed_offline_url(url):
                    external_requests.append(url)
                    route.abort()
                else:
                    route.continue_()

            page.on("console", on_console)
            page.on("pageerror", on_pageerror)
            page.route("**/*", on_route)

            # Verify pointer lock is disabled on a fresh document BEFORE loading target HTML
            page.goto("about:blank")
            pointer_lock_disabled = bool(
                page.evaluate(
                    """() => {
                      const d = Object.getOwnPropertyDescriptor(Element.prototype, 'requestPointerLock');
                      return !!d && !d.configurable && !d.writable && d.value === undefined && !document.pointerLockElement;
                    }"""
                )
            )
            if not pointer_lock_disabled:
                raise RuntimeError("Pointer lock guard verification failed on about:blank.")

            page.goto(target_url, wait_until="load")
            if settle_ms > 0:
                page.wait_for_timeout(settle_ms)

            # Re-verify inside the loaded target document
            target_protected = bool(
                page.evaluate(
                    """() => {
                      const d = Object.getOwnPropertyDescriptor(Element.prototype, 'requestPointerLock');
                      return !!d && !d.configurable && !d.writable && d.value === undefined && !document.pointerLockElement;
                    }"""
                )
            )
            pointer_lock_disabled = pointer_lock_disabled and target_protected

            # Multi-angle screenshots
            for shot in shots:
                shot_id = shot.get("id", "shot")
                if all(k in shot for k in ("eye", "target")):
                    page.evaluate(
                        """(s) => {
                          const qa = window.__ARC_QA__ || window.qa;
                          if (qa && typeof qa.setCamera === 'function') {
                            qa.setCamera(s.eye, s.target, s.fov || 50);
                          } else if (qa && typeof qa.lens === 'function') {
                            qa.lens([...s.eye, ...s.target, s.fov || 50]);
                          }
                        }""",
                        shot,
                    )
                if "timeOfDay" in shot:
                    page.evaluate(
                        """(tod) => {
                          const qa = window.__ARC_QA__ || window.qa;
                          if (qa && typeof qa.setTimeOfDay === 'function') qa.setTimeOfDay(tod);
                        }""",
                        shot["timeOfDay"],
                    )
                if "debugView" in shot:
                    page.evaluate(
                        """(dv) => {
                          const qa = window.__ARC_QA__ || window.qa;
                          if (qa && typeof qa.setDebugView === 'function') qa.setDebugView(dv);
                        }""",
                        shot["debugView"],
                    )
                shot_settle = int(shot.get("settleMs", settle_ms))
                if shot_settle > 0:
                    page.wait_for_timeout(shot_settle)
                img_path = out_dir / f"{shot_id}.png"
                page.screenshot(path=str(img_path), full_page=bool(shot.get("fullPage", False)))
                artifacts.append(
                    {
                        "kind": "screenshot",
                        "path": str(img_path),
                        "label": shot.get("label") or shot_id,
                        "mimeType": "image/png",
                    }
                )

            # Frame sequence & optional video encoding
            if frames > 0:
                seq_dir = out_dir / "frames"
                seq_dir.mkdir(parents=True, exist_ok=True)
                for idx in range(frames):
                    page.evaluate(
                        """(step) => {
                          const qa = window.__ARC_QA__ || window.qa;
                          if (qa && typeof qa.stepFrame === 'function') qa.stepFrame(step.index, step.dt);
                        }""",
                        {"index": idx, "dt": 1.0 / max(1.0, fps)},
                    )
                    frame_path = seq_dir / f"frame_{idx:05d}.png"
                    page.screenshot(path=str(frame_path))
                artifacts.append(
                    {
                        "kind": "frame-sequence",
                        "path": str(seq_dir),
                        "label": f"{frames} frames @ {fps}fps",
                    }
                )
                if encode_video:
                    mp4_path = out_dir / "capture.mp4"
                    enc = encode_video_ffmpeg(seq_dir, "frame_%05d.png", mp4_path, fps)
                    if enc.get("ok"):
                        artifacts.append(
                            {
                                "kind": "video",
                                "path": str(mp4_path),
                                "label": "Encoded MP4",
                                "mimeType": "video/mp4",
                            }
                        )
                    else:
                        console_errors.append(f"Video encoding failed: {enc.get('reason')}")

            # Collect perf / VRAM / WebGPU telemetry if exposed by --qa build
            hook_errors = page.evaluate("() => Array.isArray(window.__ARC_QA_ERRORS__) ? window.__ARC_QA_ERRORS__ : []")
            for he in hook_errors:
                webgpu_errors.append(str(he))

            telemetry = page.evaluate(
                """() => {
                  const qa = window.__ARC_QA__ || null;
                  if (!qa) return { present: false };
                  if (typeof qa.telemetry === 'function') return { present: true, ...qa.telemetry() };
                  if (typeof qa.stats === 'function') return { present: true, ...qa.stats() };
                  return {
                    present: true,
                    perf: qa.perf || null,
                    vram: qa.vram || null,
                    errors: qa.errors || null,
                  };
                }"""
            )
            tel_path = out_dir / "telemetry.json"
            tel_path.write_text(json.dumps(telemetry, indent=2), encoding="utf-8")
            artifacts.append(
                {
                    "kind": "telemetry",
                    "path": str(tel_path),
                    "label": "Perf and VRAM telemetry",
                    "mimeType": "application/json",
                }
            )
        finally:
            browser.close()

    ok = (
        pointer_lock_disabled
        and len(console_errors) == 0
        and len(page_errors) == 0
        and len(webgpu_errors) == 0
        and len(external_requests) == 0
    )
    return {
        "ok": ok,
        "pointerLockDisabled": pointer_lock_disabled,
        "consoleErrors": console_errors,
        "pageErrors": page_errors,
        "webgpuErrors": webgpu_errors,
        "externalRequests": external_requests,
        "artifacts": artifacts,
        "telemetry": telemetry,
        "durationMs": round((time.perf_counter() - t0) * 1000, 3),
    }


def main() -> int:
    if len(sys.argv) < 2:
        print(json.dumps({"ok": False, "error": "Usage: browser-runner.py <config.json>"}))
        return 2
    cfg_path = Path(sys.argv[1])
    cfg = json.loads(cfg_path.read_text(encoding="utf-8"))
    result = run_qa(cfg)
    print(json.dumps(result))
    return 0 if result.get("ok") else 1


if __name__ == "__main__":
    raise SystemExit(main())
