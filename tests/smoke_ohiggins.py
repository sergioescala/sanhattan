#!/usr/bin/env python3
"""Automated smoke, diagnostics & visual capture test for Parque O'Higgins 3D V-2."""
import http.server
import json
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


def run_smoke(capture_dir=None):
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", 0), QuietHandler)
    httpd.daemon_threads = True
    port = httpd.server_address[1]
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()

    errors = []
    cap = Path(capture_dir) if capture_dir else None
    if cap:
        cap.mkdir(parents=True, exist_ok=True)

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(
                args=[
                    "--use-gl=angle",
                    "--use-angle=swiftshader",
                    "--enable-unsafe-swiftshader",
                ]
            )
            page = browser.new_page(viewport={"width": 1100, "height": 700})
            page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
            page.on(
                "console",
                lambda m: errors.append(f"console.{m.type}: {m.text}")
                if m.type == "error"
                else None,
            )

            # 1. Default view & diagnostics budgets
            page.goto(
                f"http://127.0.0.1:{port}/parque-ohiggins.html?diagnostics",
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
                    view: m.view,
                    weather: m.weather,
                    hour: m.hour,
                    lang: m.lang,
                    vehicles: m.vehicles,
                    labels: m.labels,
                    metroTrains: m.metroTrains,
                    fallbackHidden: document.getElementById('fallback').hidden
                };
            }"""
            )
            print("DEFAULT METRICS:", json.dumps(metrics))

            assert metrics["fallbackHidden"], "Fallback overlay remained visible"
            assert metrics["view"] == "park", f"Expected view 'park', got {metrics['view']}"
            assert metrics["drawCalls"] <= 850, f"drawCalls budget exceeded: {metrics['drawCalls']}"
            assert metrics["triangles"] <= 480000, f"triangles budget exceeded: {metrics['triangles']}"
            assert len(metrics["metroTrains"]) == 4, "Expected 4 Metro L2 trains"
            assert metrics["labels"] >= 14, f"Expected >= 14 labels, got {metrics['labels']}"

            if cap:
                page.screenshot(path=str(cap / "01-panoramica-v2.png"))

            # 2. Event: Gran Parada Militar (19 de Sept.)
            page.click('#eventsMenu > summary')
            page.click('button[data-event="parade"]')
            page.wait_for_function("() => window.sceneMetrics.event === 'parade' && window.sceneMetrics.paradeActive && !window.sceneMetrics.flying", timeout=25000)
            page.wait_for_timeout(1400)
            parade_state = page.evaluate("() => ({ event: window.sceneMetrics.event, paradeActive: window.sceneMetrics.paradeActive, hour: window.sceneMetrics.hour, storyVisible: !document.getElementById('storyCard').hidden })")
            print("PARADE EVENT:", json.dumps(parade_state))
            assert parade_state["event"] == "parade"
            assert parade_state["paradeActive"]
            assert parade_state["storyVisible"]
            if cap:
                page.screenshot(path=str(cap / "02-parada-militar.png"))
            page.click('#stopEvent')
            page.wait_for_timeout(300)

            # 3. New Views: Jardín Chino, Club Hípico, Eje Militar
            for key, fname in [
                ("jardin", "03-jardin-chino.png"),
                ("hipico", "04-club-hipico.png"),
                ("militar", "05-eje-militar.png"),
            ]:
                page.click('#viewMenu > summary')
                page.click(f'button[data-view="{key}"]')
                page.wait_for_function(f"() => window.sceneMetrics.view === '{key}' && !window.sceneMetrics.flying", timeout=25000)
                page.wait_for_timeout(450)
                if cap:
                    page.screenshot(path=str(cap / fname))

            # 4. Event: Noche de Concierto (volumetric beams)
            page.click('#eventsMenu > summary')
            page.click('button[data-event="concert"]')
            page.wait_for_function("() => window.sceneMetrics.event === 'concert' && !window.sceneMetrics.flying && window.sceneMetrics.concertLevel > 0.25", timeout=25000)
            if cap:
                page.screenshot(path=str(cap / "06-concierto-arena-v2.png"))
            page.click('#stopEvent')
            page.wait_for_timeout(300)

            # 5. Event: Eclipse solar
            page.click('#eventsMenu > summary')
            page.click('button[data-event="eclipse"]')
            page.wait_for_function("() => window.sceneMetrics.event === 'eclipse'", timeout=25000)
            page.wait_for_timeout(800)
            ecl_state = page.evaluate("() => ({ event: window.sceneMetrics.event, storyVisible: !document.getElementById('storyCard').hidden })")
            print("ECLIPSE EVENT:", json.dumps(ecl_state))
            assert ecl_state["event"] == "eclipse"
            page.click('#stopEvent')
            page.wait_for_timeout(300)

            # 6. Deep link + English i18n check (Metro L2 + TAG gantries)
            page.close()
            page = browser.new_page(viewport={"width": 1100, "height": 700})
            page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
            page.on(
                "console",
                lambda m: errors.append(f"console.{m.type}: {m.text}")
                if m.type == "error"
                else None,
            )
            page.goto(
                f"http://127.0.0.1:{port}/parque-ohiggins.html?diagnostics&view=metro&hour=14.0&weather=clear&lang=en",
                wait_until="domcontentloaded",
                timeout=45000,
            )
            page.wait_for_function("() => !!window.sceneMetrics", timeout=30000)
            page.wait_for_timeout(800)
            deep = page.evaluate(
                """() => ({
                view: window.sceneMetrics.view,
                lang: window.sceneMetrics.lang,
                hour: window.sceneMetrics.hour,
                title: document.title
            })"""
            )
            print("DEEP LINK EN:", json.dumps(deep))
            assert deep["view"] == "metro"
            assert deep["lang"] == 1
            if cap:
                page.screenshot(path=str(cap / "07-metro-l2-tag.png"))

            browser.close()
    finally:
        httpd.shutdown()

    assert not errors, f"Console/page errors detected:\n" + "\n".join(errors)
    print("PARQUE O'HIGGINS V-2 SMOKE TEST PASSED")


if __name__ == "__main__":
    capture_dir = sys.argv[1] if len(sys.argv) > 1 else None
    run_smoke(capture_dir)
