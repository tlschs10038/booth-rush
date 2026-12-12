# Devpost submission copy — Booth Rush

Category: **Category 3 — Event Mini Game**

## Submission links (paste these into the form)

| Field | Value |
|---|---|
| Code repository | https://github.com/tlschs10038/booth-rush (public, MIT in the About panel) |
| Working demo (website) | https://tlschs10038.github.io/booth-rush/ |
| Second-monitor board | https://tlschs10038.github.io/booth-rush/board.html |
| Category | Category 3 (Event Mini Game) |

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

`JavaScript (ES modules)` · `Canvas 2D` · `WebAudio` · `localStorage` · `HTML/CSS` · `JetBrains IDEs`

---

## Video script (2 minutes, one take)

| Time | Frame | Voice |
|---|---|---|
| 0:00–0:12 | Attract screen, bot demo running behind | "A booth line gives you sixty seconds and no patience. So the game is one key and one rule." |
| 0:12–0:35 | Start, countdown, first hits | "Tap when the needle is inside the arc. The arc narrows, the sweep speeds up, perfects multiply." |
| 0:35–0:55 | A miss, a rush, the combo climbing | "Three misses ends it. Every ten combo is a rush round — double score, double speed." |
| 0:55–1:15 | Result screen | "Score, grade, perfect rate. Three letters and you are on the board." |
| 1:15–1:40 | Board tab on the second monitor updating | "No server. The board is a second tab, reading the booth's storage, updating the moment a score lands." |
| 1:40–2:00 | Attract with QR, then reset | "QR for phones, reset for the next player, idle timer so the booth cleans itself. Built to be left alone at an event." |

## Tooling explanation (JetBrains)

> Fill in truthfully after actually using the tools — same rule as the other entry.

| JetBrains tool | What it did here |
|---|---|
| **WebStorm** | *e.g. the whole game, engine loop, canvas renderer and tests.* |
| **Junie** | *e.g. iteration on the difficulty curve and the burst-effect tuning.* |
