#!/usr/bin/env python3
"""Automated smoke & diagnostics test for Sanhattan 3D."""
import http.server
import json
import os
import socketserver
import sys
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def log_message(self, *args):
        pass


def run_smoke(capture_path=None):
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", 0), QuietHandler)
    httpd.daemon_threads = True
    port = httpd.server_address[1]
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()

    errors = []
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(
                args=[
                    "--use-gl=angle",
                    "--use-angle=swiftshader",
                    "--enable-unsafe-swiftshader",
                ]
            )
            page = browser.new_page(viewport={"width": 1000, "height": 670})
            page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
            page.on(
                "console",
                lambda m: errors.append(f"console.{m.type}: {m.text}")
                if m.type == "error"
                else None,
            )

            # 1. Default view & diagnostics budgets
            page.goto(
                f"http://127.0.0.1:{port}/index.html?diagnostics",
                wait_until="domcontentloaded",
                timeout=45000,
            )
            page.wait_for_function("() => !!window.sceneMetrics", timeout=30000)
            page.wait_for_timeout(1200)

            metrics = page.evaluate(
                """() => {
                const m = window.sceneMetrics;
                return {
                    drawCalls: m.drawCalls,
                    triangles: m.triangles,
                    activeInstances: m.activeInstances,
                    roadConflicts: m.roadConflicts().length,
                    laneConflicts: m.laneConflicts().length,
                    parcelClearance: m.approvedDistrict.parcelClearance().length,
                    view: m.view,
                    weather: m.weather,
                    hour: m.hour,
                    lang: m.lang,
                    fallbackHidden: document.getElementById('fallback').hidden
                };
            }"""
            )
            print("DEFAULT METRICS:", json.dumps(metrics))

            assert metrics["fallbackHidden"], "Fallback overlay remained visible"
            assert metrics["roadConflicts"] == 0, f"roadConflicts: {metrics['roadConflicts']}"
            assert metrics["laneConflicts"] == 0, f"laneConflicts: {metrics['laneConflicts']}"
            assert metrics["parcelClearance"] == 0, f"parcelClearance: {metrics['parcelClearance']}"
            assert metrics["drawCalls"] <= 720, f"drawCalls budget exceeded: {metrics['drawCalls']}"
            assert metrics["triangles"] <= 450000, f"triangles budget exceeded: {metrics['triangles']}"

            if capture_path:
                page.screenshot(path=capture_path)
                print("CAPTURED:", capture_path)

            # Test keyboard view cycling (']' -> 'air', '0' -> 'busstop')
            page.keyboard.press("]")
            page.wait_for_timeout(150)
            view_after_bracket = page.evaluate("() => window.sceneMetrics.view")
            assert view_after_bracket == "air", f"Expected 'air' after ']', got {view_after_bracket}"

            page.keyboard.press("0")
            page.wait_for_timeout(150)
            view_after_zero = page.evaluate("() => window.sceneMetrics.view")
            assert view_after_zero == "busstop", f"Expected 'busstop' after '0', got {view_after_zero}"

            # 2. Shareable URL deep link + English i18n (fresh page so SwiftShader drops previous GL context)
            page.close()
            page = browser.new_page(viewport={"width": 1000, "height": 670})
            page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
            page.on(
                "console",
                lambda m: errors.append(f"console.{m.type}: {m.text}")
                if m.type == "error"
                else None,
            )
            page.goto(
                f"http://127.0.0.1:{port}/index.html?diagnostics&view=tajamar&hour=12.5&weather=rain&lang=en",
                wait_until="domcontentloaded",
                timeout=45000,
            )
            page.wait_for_function("() => !!window.sceneMetrics", timeout=30000)
            page.wait_for_timeout(800)

            deep = page.evaluate(
                """() => ({
                view: window.sceneMetrics.view,
                weather: window.sceneMetrics.weather,
                hour: window.sceneMetrics.hour,
                lang: window.sceneMetrics.lang,
                docLang: document.documentElement.lang,
                title: document.title
            })"""
            )
            print("DEEP LINK METRICS:", json.dumps(deep))
            assert deep["view"] == "tajamar", f"Expected view=tajamar, got {deep['view']}"
            assert deep["weather"] == "rain", f"Expected weather=rain, got {deep['weather']}"
            assert abs(deep["hour"] - 12.5) < 0.05, f"Expected hour=12.5, got {deep['hour']}"
            assert deep["lang"] == 1 and deep["docLang"] == "en", f"Expected EN lang, got {deep}"
            assert "Santiago in 3D" in deep["title"], f"Expected translated title, got {deep['title']}"

            # 3. Events realism & storytelling (quake27f night, quakeDay day, flood heavy rain + restore)
            page.click('#eventsMenu > summary')
            page.click('button[data-event="quake27f"]')
            page.wait_for_timeout(300)
            q27 = page.evaluate("""() => ({
                hour: window.sceneMetrics.hour,
                storyVisible: !document.getElementById('storyCard').hidden,
                storyTitle: document.getElementById('storyTitle').textContent
            })""")
            print("QUAKE27F:", json.dumps(q27))
            assert abs(q27["hour"] - (3 + 34 / 60)) < 0.05, f"Expected 03:34 for 27F, got {q27['hour']}"
            assert q27["storyVisible"] and q27["storyTitle"], "Expected storyCard visible during quake27f"

            page.click('#eventsMenu > summary')
            page.click('button[data-event="quakeDay"]')
            page.wait_for_timeout(300)
            qday = page.evaluate("""() => ({
                hour: window.sceneMetrics.hour,
                storyVisible: !document.getElementById('storyCard').hidden,
                storyTitle: document.getElementById('storyTitle').textContent
            })""")
            print("QUAKEDAY:", json.dumps(qday))
            assert abs(qday["hour"] - 15.5) < 0.05, f"Expected 15:30 for quakeDay, got {qday['hour']}"
            assert qday["storyVisible"] and qday["storyTitle"], "Expected storyCard visible during quakeDay"

            page.click('#eventsMenu > summary')
            page.click('button[data-event="flood"]')
            page.wait_for_timeout(300)
            fld = page.evaluate("""() => ({
                weather: window.sceneMetrics.weather,
                storyVisible: !document.getElementById('storyCard').hidden
            })""")
            print("FLOOD:", json.dumps(fld))
            assert fld["weather"] == "heavy", f"Expected heavy rain for flood, got {fld['weather']}"
            assert fld["storyVisible"], "Expected storyCard visible during flood"

            # End event and verify full restoration to deep-link state (tajamar, 12.5, rain)
            page.click('#stopEvent')
            page.wait_for_timeout(200)
            restored = page.evaluate("""() => ({
                view: window.sceneMetrics.view,
                weather: window.sceneMetrics.weather,
                hour: window.sceneMetrics.hour,
                storyHidden: document.getElementById('storyCard').hidden
            })""")
            print("RESTORED:", json.dumps(restored))
            assert restored["storyHidden"], "Expected storyCard hidden after stopEvent"
            assert restored["weather"] == "rain", f"Expected restored weather=rain, got {restored['weather']}"
            assert abs(restored["hour"] - 12.5) < 0.05, f"Expected restored hour=12.5, got {restored['hour']}"

            browser.close()
    finally:
        httpd.server_close()

    if errors:
        print("ERRORS:", errors, file=sys.stderr)
        sys.exit(1)
    print("ALL SMOKE CHECKS PASSED!")


if __name__ == "__main__":
    capture = sys.argv[1] if len(sys.argv) > 1 else None
    run_smoke(capture)
