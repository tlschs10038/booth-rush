# Booth playbook

Everything an usher needs, in the order they need it.

## 1. Set up (5 minutes)

1. **Booth PC** — open `index.html` full screen (`F11`). Before the doors open, `?bot=1` in the URL
   lets a bot play by itself while you check the screen, the sound and the board; drop the parameter
   for the real thing (the game returns to the attract screen after 30 seconds idle).
2. **Second monitor** — open `board.html` in a second window (`Leaderboard tab ↗` button), move it
   to the second screen, press `F11` there too.
3. **Sound** — speakers or headphones on; the footer shows `Sound: on`. The click, the perfect
   chime and the miss buzz are the whole feedback loop, so do not mute it.
4. **Keyboard** — put a single big-key keyboard (or a button mapped to SPACE) in front of the
   screen. Mouse and touch both work if there is no keyboard.
5. **Reset** — before the doors open, press `Reset booth` so the board starts empty.

## 2. During the queue

- A run is 60 seconds + 3-second countdown, so a line of 10 moves in about 12 minutes.
- After a run the result screen asks for a 3-letter tag. If the player walks away, press `Skip` (or
  `SPACE`) and the board comes up.
- Any screen returns to the attract screen after 30 seconds of no input.
- To cut a run short (child, broken input, someone who wants to leave), press `ESC`.
- The board tab never needs a refresh: it listens for score writes and re-renders.

## 3. After the event

- Screenshot the board before resetting (the top 10 is the post-event bragging rights).
- `Reset booth` clears `localStorage` for this origin. The scores are not sent anywhere — there is
  no server, by design.

## 4. When something looks wrong

| Symptom | Fix |
|---|---|
| No sound | Click anywhere once (browsers require a gesture before audio), then check `Sound: on`. |
| Board tab empty | Both windows must be on the same origin (same host, same port). Open the board from the game's button rather than typing a path. |
| Canvas looks stretched | Resize the window once; the canvas re-measures on resize. Avoid browser zoom other than 100%. |
| Scores disappeared | `localStorage` is per origin and per profile — a different browser or a private window starts empty. |
| Lag on an old laptop | Close other tabs; the game is a single canvas. If it still stutters, drop the window to 1280×720. |

## 5. Offline checklist

- [ ] The whole folder is local (no CDN references — check: there are none).
- [ ] Fonts are in `assets/fonts` (the page works without them, but looks better with).
- [ ] `assets/qr.png` matches `config.json` (`python3 tools/make_qr.py`).
- [ ] `board.html` opened from the game button, on the second monitor.
- [ ] Booth reset, sound checked, big-key keyboard connected.
