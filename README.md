# Booth Rush

**▶ Play: https://tlschs10038.github.io/booth-rush/** · board: https://tlschs10038.github.io/booth-rush/board.html

**A 60-second, one-key timing drill for event booths.** A needle sweeps the arena; tap while it is
inside the lit arc. Perfect hits multiply, the ring keeps narrowing, three misses ends the run.
Scores stay on the booth and show up on a second monitor the moment they land.

Built for the Cloud9 x JetBrains **Sky's The Limit 2026** hackathon, **Category 3 — Event Mini Game**.

- **Play:** open `index.html` (any static server; see *Run it*)
- **Second-monitor board:** `board.html` — same origin, updates live over `localStorage` + `storage` events
- **No network at runtime.** No fonts, sounds or images fetched from the internet; audio is
  synthesised with WebAudio, art is drawn on canvas.

---

## Why it works in a booth line

| Booth requirement | How Booth Rush meets it |
|---|---|
| Under 3 minutes per session | A run is 60 seconds, plus 3 seconds of countdown. |
| No tutorial | One control: <kbd>SPACE</kbd> / click / tap. The only instruction is one line on screen. |
| High replayability | The arc narrows and the sweep accelerates with every 4 hits; the score chase is the loop. |
| Resets cleanly | Every run rebuilds its state; the result screen takes a 3-letter tag and returns to the board. |
| Survives sustained use | No allocation churn in the loop, one canvas, ~1 animation frame budget; tested with repeated runs. |
| Works with no Wi-Fi | Scores live in `localStorage`; the board tab reads them locally. |
| Shows a real gamer skill | Anticipation timing — the drill measures the window a player can hit, and prints it as perfect rate. |
| Second screen | `board.html` is a display tab: big top-10, live pulse, updates as scores are saved. |
| Phone after the booth | The attract screen shows a QR to the deployed game so fans can chase their score at home. |

## How scoring works

- Press inside the arc → **HIT** 55 × multiplier, inside the white centre band → **PERFECT** 100 × multiplier.
- Multiplier = `1 + floor(combo / 5)`, capped at ×8.
- Every 10th combo triggers a **RUSH**: three reps at 1.75× sweep speed with a narrower arc, score ×2.
- A press outside the arc, or letting the needle pass the arc, costs a life and resets the combo.
- Run ends at 0 lives or at 60 seconds. Grade: S ≥ 12,000 · A ≥ 7,500 · B ≥ 3,800 · C ≥ 1,400.

Difficulty curve (measured): level 0 = 64° arc at 0.77 rev/s (≈ 230 ms window), top level = 24° at
1.18 rev/s (≈ 56 ms). A perfect-machine bot scores ~23,000 in 60 seconds; that is the ceiling the S
grade is calibrated under.

## Run it

```bash
cd booth-rush && python3 -m http.server 8080     # http://localhost:8080
```

Deploy: push the folder to any static host. Then set the QR target:

```bash
# config.json holds the public URL and the QR image path
python3 tools/make_qr.py                          # regenerates assets/qr.png from config.json
```

## Test it

```bash
python3 tests/check.py            # boot, bot run, score save, live board, 3 viewports
python3 tests/check.py --shots    # also writes shots/*.png
```

The suite drives a faster-than-human bot (`?bot=1`) through a real run, asserts the score, saves it,
and checks the leaderboard tab picks it up. It fails on any console error.

## Booth kit

`docs/booth-playbook.md` — screens, keyboard, reset, offline checklist, and what to do when a queue
forms.

## Controls for staff

| Key | Action |
|---|---|
| <kbd>SPACE</kbd> | start / play / continue |
| <kbd>ESC</kbd> | abandon the current run (usher bail-out) |
| `?bot=1` | a bot plays the game by itself (screen check, demo, tests) |
| `?sec=20` | shorten the run (testing only) |

## Assets and licence

All art is drawn procedurally and all sound is synthesised in `js/audio.js` — no Riot or Cloud9
artwork, names or audio are used, per the category's originality requirement. Code: MIT (see `LICENSE`; third-party notices in `NOTICE.md`).
