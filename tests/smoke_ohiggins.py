#!/usr/bin/env python3
"""Automated smoke, diagnostics & visual capture test for Parque O'Higgins 3D."""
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
            assert metrics["drawCalls"] <= 720, f"drawCalls budget exceeded: {metrics['drawCalls']}"
            assert metrics["triangles"] <= 450000, f"triangles budget exceeded: {metrics['triangles']}"
            assert len(metrics["metroTrains"]) == 4, "Expected 4 Metro L2 trains"

            if cap:
                page.screenshot(path=str(cap / "01-panoramica-atardecer.png"))

            # Verify keyboard view cycling
            page.keyboard.press("]")
            page.wait_for_timeout(180)
            assert page.evaluate("() => window.sceneMetrics.view") == "air"

            # Fantasilandia at blue hour
            page.keyboard.press("4")
            page.wait_for_function("() => window.sceneMetrics.view === 'fantasilandia' && !window.sceneMetrics.flying", timeout=25000)
            page.evaluate("""() => {
                const inp = document.getElementById('hour');
                inp.value = '19.35';
                inp.dispatchEvent(new Event('input', { bubbles: true }));
            }""")
            page.wait_for_timeout(700)
            if cap:
                page.screenshot(path=str(cap / "02-fantasilandia-hora-azul.png"))

            # Event: Noche de Concierto en Movistar Arena
            page.click('#eventsMenu > summary')
            page.click('button[data-event="concert"]')
            page.wait_for_function("() => window.sceneMetrics.event === 'concert' && !window.sceneMetrics.flying && window.sceneMetrics.concertLevel > 0.25", timeout=25000)
            concert_state = page.evaluate("() => ({ event: window.sceneMetrics.event, concertLevel: window.sceneMetrics.concertLevel, view: window.sceneMetrics.view, storyVisible: !document.getElementById('storyCard').hidden })")
            print("CONCERT EVENT:", json.dumps(concert_state))
            assert concert_state["event"] == "concert"
            assert concert_state["storyVisible"]
            if cap:
                page.screenshot(path=str(cap / "03-concierto-movistar-arena.png"))
            page.click('#stopEvent')
            page.wait_for_timeout(300)

            # Event: Hora punta Metro L2
            page.click('#eventsMenu > summary')
            page.click('button[data-event="rush"]')
            page.wait_for_function("() => window.sceneMetrics.event === 'rush' && !window.sceneMetrics.flying", timeout=25000)
            page.wait_for_timeout(1200)
            rush_state = page.evaluate("() => ({ event: window.sceneMetrics.event, view: window.sceneMetrics.view, trains: window.sceneMetrics.metroTrains })")
            print("RUSH EVENT:", json.dumps(rush_state))
            assert rush_state["event"] == "rush"
            if cap:
                page.screenshot(path=str(cap / "04-metro-l2-hora-punta.png"))
            page.click('#stopEvent')
            page.wait_for_timeout(300)

            # Event: Fondas del 18 en la Elipse
            page.click('#eventsMenu > summary')
            page.click('button[data-event="fondas"]')
            page.wait_for_function("() => window.sceneMetrics.event === 'fondas' && !window.sceneMetrics.flying && window.sceneMetrics.fondasLevel > 0.25", timeout=25000)
            fondas_state = page.evaluate("() => ({ event: window.sceneMetrics.event, fondasLevel: window.sceneMetrics.fondasLevel })")
            print("FONDAS EVENT:", json.dumps(fondas_state))
            assert fondas_state["event"] == "fondas"
            if cap:
                page.screenshot(path=str(cap / "05-fondas-elipse.png"))
            page.click('#stopEvent')
            page.wait_for_timeout(300)

            # Deep link + English i18n check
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
                f"http://127.0.0.1:{port}/parque-ohiggins.html?diagnostics&view=laguna&hour=13.5&weather=clear&lang=en",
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
            assert deep["view"] == "laguna"
            assert deep["lang"] == 1
            assert abs(deep["hour"] - 13.5) < 0.05
            if cap:
                page.screenshot(path=str(cap / "06-laguna-dia-en.png"))

            browser.close()
    finally:
        httpd.shutdown()

    assert not errors, f"Console/page errors detected:\n" + "\n".join(errors)
    print("PARQUE O'HIGGINS SMOKE TEST PASSED")


if __name__ == "__main__":
    capture_dir = sys.argv[1] if len(sys.argv) > 1 else None
    run_smoke(capture_dir)
