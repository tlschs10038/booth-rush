# Devpost submission copy — Booth Rush

Category: **Category 3 — Event Mini Game**

## Submission links (paste these into the form)

| Field | Value |
|---|---|
| Code repository | https://github.com/tlschs10038/booth-rush (public, MIT in the About panel) |
| Working demo (website) | https://tlschs10038.github.io/booth-rush/ |
| Second-monitor board | https://tlschs10038.github.io/booth-rush/board.html |
| Category | Category 3 (Event Mini Game) |
| Demo video (YouTube, public) | _(정환: upload `booth-rush-demo.mp4` — 1:58, 1920×1080 — and paste the link here)_ |

---

## Elevator pitch

Booth Rush is a 60-second, one-key timing drill for event lines. A needle sweeps the arena; tap
while it is inside the lit arc. Perfect hits multiply, the ring keeps narrowing, three misses ends
the run — and every score lands on a second-monitor leaderboard the moment it is saved.

## Inspiration

A booth game has three jobs and they fight each other: it must be understandable in five seconds,
finish in under three minutes, and be worth queueing for again. Esports fans are timing athletes —
peeks, trades, defuses — so we drilled the one skill that needs no tutorial: hitting a shrinking
window under pressure.

The leaderboard is the second half of the product. A score that only lives on one screen is a
high-score table; a score that shows up on the big screen while the line watches is a reason to go
again.

## What it does

- **Attract mode** explains the game in one headline, shows the booth top 5 live, and carries a QR
  to the same build for phones.
- **The run**: 60 seconds, three lives. Arc 64° → 24°, sweep 0.77 → 1.18 revolutions per second.
  Perfect band in the centre of the arc. Multiplier up to ×8, rush rounds at every 10 combo.
- **Result**: score, grade (S/A/B/C/D), hits, perfect rate, best combo, accuracy — then a 3-letter
  tag, arcade style.
- **Booth board** (`board.html`): top 10 on a second monitor, live, with no server and no Wi-Fi.

## How it works

- **One canvas, one mechanic.** The needle's angle is a function of time; a press is judged by
  angular distance to the arc, with a wrap-safe delta. 60 fps loop with a fixed cap on `dt` so a
  slow frame never teleports the needle past the arc.
- **Difficulty as data.** Arc width, sweep speed and rush behaviour are constants in `engine.js`;
  the level is `floor(hits / 4)` capped at 11. The bot that plays itself (`?bot=1`) is what we used
  to calibrate: it scores ~23,000, which set the S threshold.
- **Sound without files.** WebAudio oscillators: a pitch that rises with the combo, a second tone
  for perfects, a saw for misses. Nothing to load, nothing to license.
- **Leaderboard without a server.** `localStorage` writes, and the board tab listens to `storage`
  events — plus a 5-second poll as a belt-and-braces. This is the "stored and updated locally
  without Wi-Fi" the category asks for.
- **Booth hygiene.** Every run rebuilds its state, the result screen waits for a tag, and all
  screens return to attract after 30 seconds idle. `ESC` abandons a run.

## Challenges

- **Fair, not punishing.** The first build ramped to a 13° arc at 2.2 rev/s — a 16 ms window, which
  is a coin flip, not a skill. The tuned curve tops out at ~56 ms: hard, but learnable in three runs.
- **Juice without noise.** Screen shake, sparks, ring bursts and a chromatic flash had to stay
  readable while the arc narrows. Cap the effect lifetimes, keep the arc and needle the brightest
  things on screen, and never shake the arena border.
- **Reset between players.** A run that leaves state behind breaks a booth. Every entry point
  (`SPACE`, click, tap, bot) goes through the same `startRun()` path that clears score, lives, FX
  and timers.
- **Second screen with no backend.** A `storage` event only fires in other tabs of the same origin,
  so the board is opened from the game and both stay on one origin — documented in the playbook.

## Accomplishments

- A complete playable loop — attract → countdown → play → result → tag → board → play again.
- 60 fps on a laptop canvas, no assets, no network, no dependencies, no build step.
- A second-monitor leaderboard that updates live, and a QR hand-off to phones.
- A bot harness that turned tuning into measurement instead of guesswork, and a test that drives a
  full run and asserts the leaderboard write.

## What we learned

- A booth game is an operations product: the reset, the idle timer and the second screen matter as
  much as the mechanic.
- One mechanic with a clean difficulty curve beats three mechanics with a menu.
- Measuring the "perfect window" in milliseconds made the difficulty conversation concrete.

## What's next

- A daily board (resets at midnight) next to the all-time board.
- Local two-player "trade" mode: one arc each, alternating, first to three misses.
- A staff dashboard tab with queue length and run counters.
- A printable booth stand with the QR and the top score of the day.

## Built with

`JavaScript (ES modules)` · `Canvas 2D` · `WebAudio` · `localStorage` · `HTML/CSS` · `Qodana`

*(Do not list `JetBrains IDEs` or `Junie` in this field until the WebStorm session is actually done.)*

---

## Demo video — as produced (1:58, 1920×1080, English narration + burned-in captions)

Captured from the live GitHub Pages build in Chromium at 1920×1080; assembled with ffmpeg. The
60-second run on screen is the game's own hands-free demo mode (`?bot`), which is what the booth
uses when nobody is on the keyboard — it is labelled as such in the video. The leaderboard entries
are real runs of that build, saved to the browser's store.

| Time | What is on screen | Voice-over |
|---|---|---|
| 0:00–0:14 | Attract screen: headline, start button, live booth top 5, phone QR | "This is Booth Rush, the game built for the Cloud9 booth. Sixty seconds, three lives, one key. It opens in a browser, works offline, and installs nothing." |
| 0:14–0:26 | Close-up of the QR panel and the live top 5 | "The QR code on the attract screen opens the same game on a phone. Phone scores and booth scores land on one board." |
| 0:26–0:53 | Countdown, then the run: needle, arc, perfect hits, combo, lives | "Tap when the needle is inside the lit arc. Perfect hits multiply, the arc narrows, and the sweep keeps getting faster. Three misses and the run is over." / "The level rises every four hits, and the multiplier climbs with the combo, up to eight. Perfect hits are the middle of the arc; that margin is the whole game." |
| 0:53–1:11 | The same run at half speed: a rush round, the shrinking arc | "Every ten hits the ring rushes. The arc narrows again, and the queue finds out who can hold a rhythm under pressure." |
| 1:11–1:24 | Result: grade S, 17,030, hits / perfect / combo / accuracy, tag entry | "Run over: score, hits, perfect hits, best combo, accuracy, and a grade. No login, no network, the run is scored in the browser." |
| 1:24–1:39 | Booth board in the game, then `board.html` on the second monitor | "Save it with a three letter tag and it lands on the booth board. The board is its own window, so a second screen shows the queue exactly what they are chasing, live, with no server behind it." |
| 1:39–1:51 | The same build on a 390×844 phone viewport | "Same game, no install. A phone score lands on the booth board with everyone else's." |
| 1:51–1:58 | End card: repo + live links | "Booth Rush. One key, one minute, one more go." |

## Tooling explanation (JetBrains) — status on 2026-12-16

> **DO NOT SUBMIT UNTIL THE TABLE BELOW IS FILLED IN FROM A REAL SESSION.**

| Claim | Status |
|---|---|
| A JetBrains IDE was used to build it | **Not yet true in this repository's history.** The free All Products Pack + AI Ultimate codes arrived on 2026-12-15; a real WebStorm pass over `js/engine.js` and `js/main.js` is still outstanding (and would also let us commit `.idea/`). |
| Qodana (JetBrains static analysis) runs in CI | **Prepared, not running.** `.github/workflows/qodana.yml` (qodana-js, no `QODANA_TOKEN`, SARIF uploaded as a build artifact and to code scanning) is written, but the GitHub App used to push this repository has no `workflows` permission, so it could not be committed from the agent side. Until it is added, no Qodana run exists and none may be claimed. |

Once a WebStorm session is done, the table looks like this:

| JetBrains tool | What it did here |
|---|---|
| **WebStorm** | Opened `booth-rush/`, edited and debugged `js/engine.js` (the timing curve) and `js/main.js` (screen flow); ran the QA script from the IDE. |
| **Junie** | One visible iteration on the difficulty curve or the burst effects. |
| **Qodana** | `qodana-js` on every push; findings and quality gate in the Actions run. |
