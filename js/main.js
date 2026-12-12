/* Booth Rush — app shell: attract → countdown → play → result → board. */

import { BoothRush, gradeFor, CONFIG } from "./engine.js";
import { sfx, unlock, setEnabled, isEnabled } from "./audio.js";
import { loadScores, saveScore, clearScores, isHighScore, rankOf, onScoresChanged, notify } from "./store.js";

const $ = (s) => document.querySelector(s);
const screens = {
  attract: $("#attract"),
  stage: $("#stage"),
  result: $("#result"),
  board: $("#board"),
};

const params = new URLSearchParams(location.search);
const BOT = params.has("bot");
if (params.has("sec")) {
  const sec = Number(params.get("sec"));
  if (Number.isFinite(sec) && sec >= 5 && sec <= 300) CONFIG.runSeconds = sec;
}
const KIOSK = true;

const state = {
  screen: "attract",
  idleTimer: null,
  playing: false,
  lastResult: null,
  saved: false,
};

let game;

function show(name) {
  state.screen = name;
  for (const [key, el] of Object.entries(screens)) el.hidden = key !== name;
  document.body.dataset.screen = name;
  clearIdle();
  if (name === "result" || name === "board") armIdle();
  if (name === "board") renderBoard();
  if (name === "attract") renderAttract();
}

function armIdle() {
  if (!KIOSK) return;
  state.idleTimer = setTimeout(() => {
    if (state.screen === "result" || state.screen === "board") show("attract");
  }, 30000);
}
function clearIdle() {
  if (state.idleTimer) clearTimeout(state.idleTimer);
  state.idleTimer = null;
}

/* ── game hooks ─────────────────────────────────────────────────────────── */
function boot() {
  game = new BoothRush($("#canvas"), {
    onScore: (score, combo) => {
      $("#hudScore").textContent = score.toLocaleString("en-US");
      $("#hudCombo").textContent = `×${Math.min(8, 1 + Math.floor(combo / 5))}`;
    },
    onLives: (lives, total) => {
      const pills = $("#hudLives").children;
      for (let i = 0; i < total; i++) pills[i].classList.toggle("on", i < lives);
    },
    onTime: (ratio) => {
      $("#timerBar").style.width = `${Math.max(0, ratio) * 100}%`;
    },
    onCountdown: (n) => {
      const cd = $("#countdown");
      cd.hidden = false;
      cd.textContent = String(n);
      cd.animate?.([{ transform: "scale(1.4)", opacity: 0.2 }, { transform: "scale(1)", opacity: 1 }],
        { duration: 320, easing: "ease-out" });
      sfx.tick();
    },
    onState: (s) => {
      if (s === "play") {
        $("#countdown").hidden = false;
        $("#countdown").textContent = "GO";
        setTimeout(() => { $("#countdown").hidden = true; }, 380);
        sfx.start();
      }
    },
    onJudged: ({ kind, gain, combo }) => {
      if (kind === "perfect") { sfx.perfect(combo); pop("PERFECT", "#37e6cf"); }
      else if (kind === "hit") { sfx.hit(combo); pop(`+${gain}`, "#ffc857"); }
      else { sfx.miss(); pop("MISS", "#ff3b5c"); }
    },
    onRush: () => { sfx.rush(); pop("RUSH ×2", "#ff5a3c"); },
    onEnd: (result) => finish(result),
  });
  game.bot = BOT;
}

function pop(text, color) {
  const el = $("#pop");
  el.textContent = text;
  el.style.color = color;
  el.classList.remove("show");
  void el.offsetWidth;
  el.classList.add("show");
}

/* ── flow ───────────────────────────────────────────────────────────────── */
function startRun() {
  unlock();
  state.playing = true;
  state.saved = false;
  show("stage");
  $("#hudScore").textContent = "0";
  $("#hudCombo").textContent = "×1";
  [...$("#hudLives").children].forEach((i) => i.classList.add("on"));
  $("#timerBar").style.width = "100%";
  // let layout settle before the canvas measures itself
  requestAnimationFrame(() => { game.resize(); game.start({ countdown: 3 }); });
}

function finish(result) {
  state.playing = false;
  state.lastResult = result;
  $("#finalScore").textContent = result.score.toLocaleString("en-US");
  $("#grade").textContent = result.grade.grade;
  $("#resultLine").textContent = result.grade.line;
  $("#statHits").textContent = result.hits;
  $("#statPerfect").textContent = result.perfects;
  $("#statCombo").textContent = result.bestCombo;
  $("#statAcc").textContent = `${result.accuracy}%`;
  const input = $("#initials");
  input.value = localStorage.getItem("boothrush.tag") || "";
  $("#initialsForm").hidden = false;
  sfx.over();
  show("result");
  setTimeout(() => input.focus(), 260);
}

function submitScore(name) {
  if (state.saved || !state.lastResult) return;
  state.saved = true;
  localStorage.setItem("boothrush.tag", (name || "").toUpperCase().slice(0, 3));
  const { rank } = saveScore({
    name,
    score: state.lastResult.score,
    combo: state.lastResult.bestCombo,
    perfects: state.lastResult.perfects,
  });
  notify();
  show("board");
  if (rank === 1) setTimeout(() => pop("NEW BEST", "#ffc857"), 200);
}

/* ── boards ─────────────────────────────────────────────────────────────── */
function renderAttract() {
  const list = loadScores();
  const el = $("#attractBoard");
  el.innerHTML = "";
  if (!list.length) {
    el.innerHTML = `<li class="empty">No runs yet. First score takes the board.</li>`;
    return;
  }
  list.slice(0, 5).forEach((s, i) => {
    const li = document.createElement("li");
    li.innerHTML = `<span class="n">0${i + 1}</span><span>${s.name}</span><span class="s">${s.score.toLocaleString("en-US")}</span>`;
    el.append(li);
  });
}

function renderBoard() {
  const list = loadScores();
  const el = $("#bigBoard");
  el.innerHTML = "";
  if (!list.length) {
    el.innerHTML = `<li class="empty">No runs yet — step up and set the pace.</li>`;
  } else {
    list.slice(0, 10).forEach((s, i) => {
      const li = document.createElement("li");
      if (i === 0) li.classList.add("top");
      const when = new Date(s.at || Date.now());
      li.innerHTML = `<span class="n">${String(i + 1).padStart(2, "0")}</span>
        <span class="name">${s.name}</span>
        <span class="score">${s.score.toLocaleString("en-US")}</span>
        <span class="when">${when.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</span>`;
      el.append(li);
    });
  }
  const meta = $("#boardMeta");
  meta.textContent = list.length
    ? `${list.length} run${list.length === 1 ? "" : "s"} on this booth · best ${list[0].score.toLocaleString("en-US")}`
    : "scores stay on this machine";
}

/* ── input ──────────────────────────────────────────────────────────────── */
function onPrimary() {
  unlock();
  if (state.screen === "attract") return startRun();
  if (state.screen === "stage" && game.phase === "play") return game.press();
  if (state.screen === "board") return startRun();
  if (state.screen === "result") {
    const active = document.activeElement;
    if (active && active.tagName === "INPUT") return; // typing a tag
    return submitScore($("#initials").value || "YOU");
  }
}

window.addEventListener("keydown", (e) => {
  if (e.code === "Space") {
    if (document.activeElement?.tagName === "INPUT") return;
    e.preventDefault();
    onPrimary();
  }
  if (e.key === "Escape" && state.screen === "stage") {
    // an usher can always bail out of a run
    game.end();
  }
});

$("#stage").addEventListener("pointerdown", (e) => {
  if (state.screen !== "stage") return;
  if (game.phase === "play") game.press();
});

$("#startBtn").addEventListener("click", () => startRun());
$("#initialsForm").addEventListener("submit", (e) => {
  e.preventDefault();
  submitScore($("#initials").value || "YOU");
});
$("#skipSave").addEventListener("click", () => show("board"));
$("#boardBtn").addEventListener("click", () => window.open("board.html", "boothboard", "width=1280,height=720"));

$("#soundBtn").addEventListener("click", () => {
  const on = setEnabled(!isEnabled());
  $("#soundBtn").textContent = `Sound: ${on ? "on" : "off"}`;
});

$("#resetBtn").addEventListener("click", () => {
  if (!confirm("Clear every score on this booth?")) return;
  clearScores();
  notify();
  renderAttract();
  renderBoard();
});

/* ── boot ───────────────────────────────────────────────────────────────── */
boot();
show("attract");
$("#soundBtn").textContent = `Sound: ${isEnabled() ? "on" : "off"}`;
onScoresChanged(() => { if (state.screen === "attract") renderAttract(); if (state.screen === "board") renderBoard(); });

// QR / address for the booth stand
fetch("./config.json").then((r) => (r.ok ? r.json() : null)).then((cfg) => {
  if (!cfg) return;
  if (cfg.url) $("#qrUrl").textContent = cfg.url.replace(/^https?:\/\//, "");
  if (cfg.qr) {
    const img = $("#qrImg");
    img.src = cfg.qr;
    img.hidden = false;
    $("#qrFallback").hidden = true;
  }
}).catch(() => {});

if (BOT) startRun();
