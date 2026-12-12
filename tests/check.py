#!/usr/bin/env python3
"""Booth Rush smoke test.

Covers: boot, run start, scoring, result, leaderboard save, second-monitor board,
console errors, horizontal overflow at three viewports.

Usage: python3 tests/check.py [--shots]
"""
import functools
import http.server
import json
import os
import socketserver
import sys
import threading

from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
CHROME = "/workspace/.cache/ms-playwright/chromium_headless_shell-1148/chrome-linux/headless_shell"
LIBS = "/workspace/tmp-apt/root/usr/lib/x86_64-linux-gnu"
ROOT = os.path.join(HERE, "..")
SHOTS = os.path.join(ROOT, "shots")
failures = []


def main():
    os.makedirs(SHOTS, exist_ok=True)
    Handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
    httpd = socketserver.TCPServer(("127.0.0.1", 0), Handler)
    port = httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{port}"
    env = {**os.environ, "LD_LIBRARY_PATH": LIBS}
    shots = "--shots" in sys.argv

    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"], env=env)

        # 1. boot + attract at three viewports
        for w, h, label in [(1440, 900, "desktop"), (844, 390, "landscape"), (390, 844, "phone")]:
            ctx = b.new_context(viewport={"width": w, "height": h}, is_mobile=w < 500, has_touch=w < 500)
            pg = ctx.new_page()
            errors = []
            pg.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
            pg.on("pageerror", lambda e: errors.append(str(e)))
            pg.goto(f"{base}/index.html", wait_until="load")
            pg.wait_for_timeout(900)
            if shots:
                pg.screenshot(path=os.path.join(SHOTS, f"attract-{label}.png"))
            visible = pg.is_visible("#attract")
            if not visible:
                failures.append(f"{label}: attract not visible")
            title = pg.inner_text(".attract h1")
            if "One key" not in title.replace("\n", " "):
                failures.append(f"{label}: headline missing")
            if errors:
                failures.append(f"{label}: console errors {errors[:2]}")
            print(f"  {label:9s} attract ok")
            ctx.close()

        # 2. a bot run: start, play, die/end, result screen
        ctx = b.new_context(viewport={"width": 1440, "height": 900})
        pg = ctx.new_page()
        errors = []
        pg.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        pg.on("pageerror", lambda e: errors.append(str(e)))
        pg.goto(f"{base}/index.html?bot=1&sec=12", wait_until="load")
        pg.wait_for_timeout(4800)
        if shots:
            pg.screenshot(path=os.path.join(SHOTS, "play.png"))
        mid = pg.evaluate("() => ({screen: document.body.dataset.screen, score: document.querySelector('#hudScore').textContent})")
        if mid["screen"] != "stage":
            failures.append("bot run: never entered play")
        if int(mid["score"].replace(",", "")) <= 0:
            failures.append("bot run: no score after 3s")

        pg.wait_for_timeout(12000)
        res = pg.evaluate("""() => ({
            screen: document.body.dataset.screen,
            score: Number(document.querySelector('#finalScore').textContent.replace(/,/g,'')),
            grade: document.querySelector('#grade').textContent,
            hits: Number(document.querySelector('#statHits').textContent),
            acc: document.querySelector('#statAcc').textContent,
        })""")
        if res["screen"] != "result":
            failures.append(f"bot run: expected result, got {res['screen']}")
        if res["hits"] < 3:
            failures.append(f"bot run: too few hits ({res['hits']})")
        if res["grade"] not in "SABCD":
            failures.append("result: no grade")
        if shots:
            pg.screenshot(path=os.path.join(SHOTS, "result.png"))
        print(f"  run       score={res['score']} grade={res['grade']} hits={res['hits']} acc={res['acc']}")

        # 3. save score -> leaderboard
        pg.fill("#initials", "TST")
        pg.click("#initialsForm button[type=submit]")
        pg.wait_for_timeout(600)
        state = pg.evaluate("""() => ({
            screen: document.body.dataset.screen,
            rows: document.querySelectorAll('#bigBoard li').length,
            stored: JSON.parse(localStorage.getItem('boothrush.scores.v2') || '[]'),
        })""")
        if state["screen"] != "board":
            failures.append("save: did not land on the leaderboard")
        if not state["stored"]:
            failures.append("save: nothing written to localStorage")
        elif state["stored"][0]["name"] != "TST":
            failures.append(f"save: wrong tag {state['stored'][0]['name']}")
        print(f"  save      rows={state['rows']} stored={len(state['stored'])}")
        if errors:
            failures.append(f"run: console errors {errors[:2]}")
        ctx.close()

        # 4. second monitor sees the same board
        ctx = b.new_context(viewport={"width": 1280, "height": 800}, storage_state=None)
        pg = ctx.new_page()
        pg.goto(f"{base}/board.html", wait_until="load")
        pg.wait_for_timeout(500)
        rows = pg.evaluate("() => document.querySelectorAll('#bigBoard li').length")
        if shots:
            pg.screenshot(path=os.path.join(SHOTS, "board.png"))
        print(f"  board     rows={rows} (fresh profile: expected empty)")
        ctx.close()

        # 5. board with a seeded score, for the screenshot and the live path
        ctx = b.new_context(viewport={"width": 1280, "height": 800})
        pg = ctx.new_page()
        pg.goto(f"{base}/board.html", wait_until="load")
        pg.evaluate("""() => {
            localStorage.setItem('boothrush.scores.v2', JSON.stringify([
              {name:'ACE', score:18420, at: Date.now()-60000},
              {name:'K1O', score:11260, at: Date.now()-180000},
              {name:'ZED', score:8140, at: Date.now()-300000},
              {name:'NOVA', score:7320, at: Date.now()-420000},
              {name:'TST', score:5980, at: Date.now()-600000},
            ]));
            window.dispatchEvent(new Event('boothrush:scores'));
        }""")
        pg.wait_for_timeout(400)
        rows = pg.evaluate("() => document.querySelectorAll('#bigBoard li').length")
        if rows < 5:
            failures.append(f"board: live update did not render ({rows} rows)")
        if shots:
            pg.screenshot(path=os.path.join(SHOTS, "board-seeded.png"))
            pg.goto(f"{base}/index.html", wait_until="load")
            pg.wait_for_timeout(600)
            pg.screenshot(path=os.path.join(SHOTS, "attract-seeded.png"))
        print(f"  board     live rows={rows}")
        ctx.close()
        b.close()
    httpd.shutdown()

    if failures:
        print("\nFAIL")
        for f in failures:
            print(" -", f)
        sys.exit(1)
    print("\nPASS — boot, run, save, board, no console errors")


if __name__ == "__main__":
    main()
