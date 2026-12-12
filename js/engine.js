/* Booth Rush — game engine.
   One mechanic: a needle sweeps the arena; tap while it is inside the lit arc.
   The arc narrows and the sweep speeds up as the run goes on. */

const TAU = Math.PI * 2;

const CONFIG = {
  runSeconds: 60,
  lives: 3,
  velocityHold: 1 / 1.30,          // seconds per revolution at level 0
  arcStart: (64 * Math.PI) / 180,  // arc width at level 0
  arcFloor: (24 * Math.PI) / 180,  // narrowest arc
  speedMax: 1 / 0.85,              // revolutions per second at the top level
  perfectRatio: 0.42,              // inner share of the arc that counts as perfect
  leadMin: 0.22,                   // needle lead before the arc, in revolutions
  leadMax: 0.62,
  rushEvery: 10,                   // combo milestones that trigger a rush
  rushReps: 3,
};

export const GRADES = [
  { grade: "S", at: 12000, line: "Booth legend. The ring blinked first." },
  { grade: "A", at: 7500, line: "Clean hands. That is a queue-winner." },
  { grade: "B", at: 3800, line: "Solid drill. One more run and the arc is yours." },
  { grade: "C", at: 1400, line: "Warm-up done. Go again." },
  { grade: "D", at: 0, line: "The ring won this one. Rematch?" },
];

export function gradeFor(score) {
  return GRADES.find((g) => score >= g.at);
}

export class BoothRush {
  constructor(canvas, hooks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.hooks = hooks;              // { onScore, onLives, onCombo, onTime, onRep, onEnd }
    this.raf = null;
    this.last = 0;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.fx = [];
    this.shake = 0;
    this.flash = 0;
    this.flashColor = "255,90,60";
    this.bot = false;
    this.resize();
    this.boundLoop = this.loop.bind(this);
    this.onResize = () => this.resize();
    window.addEventListener("resize", this.onResize);
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    window.removeEventListener("resize", this.onResize);
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(320, rect.width);
    const h = Math.max(240, rect.height);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
    this.w = w;
    this.h = h;
    this.cx = w / 2;
    this.cy = h / 2 + 6;
    const portrait = h > w;
    this.r = portrait ? Math.min(w * 0.44, h * 0.30) : Math.min(w * 0.34, h * 0.42);
    if (this.phase === "play" || this.phase === "countdown") this.draw();
  }

  /* ── lifecycle ─────────────────────────────────────────────────────── */

  reset() {
    this.score = 0;
    this.combo = 0;
    this.bestCombo = 0;
    this.hits = 0;
    this.perfects = 0;
    this.presses = 0;
    this.lives = CONFIG.lives;
    this.timeLeft = CONFIG.runSeconds;
    this.level = 0;
    this.rushLeft = 0;
    this.fx.length = 0;
    this.shake = 0;
    this.flash = 0;
    this.result = null;
    this.rep = null;
    this.phase = "idle";
  }

  start({ countdown = 3 } = {}) {
    this.reset();
    this.emit();
    this.hooks.onState?.("countdown");
    this.phase = "countdown";
    this.countdown = countdown;
    this.countdownT = 0;
    this.last = performance.now();
    cancelAnimationFrame(this.raf);
    this.raf = requestAnimationFrame(this.boundLoop);
    if (this.hooks.onCountdown) this.hooks.onCountdown(countdown);
  }

  beginPlay() {
    this.phase = "play";
    this.timeLeft = CONFIG.runSeconds;
    this.spawnRep();
    this.hooks.onState?.("play");
  }

  end() {
    if (this.phase === "over") return;
    this.phase = "over";
    cancelAnimationFrame(this.raf);
    this.result = {
      score: Math.round(this.score),
      hits: this.hits,
      perfects: this.perfects,
      bestCombo: this.bestCombo,
      accuracy: this.presses ? Math.round((this.hits / this.presses) * 100) : 0,
      grade: gradeFor(this.score),
    };
    this.hooks.onEnd?.(this.result);
    this.hooks.onState?.("over");
  }

  emit() {
    this.hooks.onScore?.(Math.round(this.score), Math.round(this.combo));
    this.hooks.onLives?.(this.lives, CONFIG.lives);
    this.hooks.onTime?.(this.timeLeft / CONFIG.runSeconds);
  }

  /* ── the rep machine ───────────────────────────────────────────────── */

  levelFor(hits) {
    return Math.min(11, Math.floor(hits / 4));
  }

  spawnRep() {
    const lv = this.level;
    const rush = this.rushLeft > 0;
    const width = Math.max(CONFIG.arcFloor, CONFIG.arcStart - lv * ((CONFIG.arcStart - CONFIG.arcFloor) / 11)) *
      (rush ? 0.62 : 1);
    const speed = Math.min(CONFIG.speedMax, CONFIG.velocityHold + lv * 0.055) * (rush ? 1.75 : 1);
    const lead = CONFIG.leadMin + Math.random() * (CONFIG.leadMax - CONFIG.leadMin);
    const start = Math.random() * TAU;
    const clockwise = Math.random() < 0.78;
    this.rep = {
      startAngle: start,
      arcStart: start + (clockwise ? lead : -lead) * TAU,
      width,
      dir: clockwise ? 1 : -1,
      angle: start,
      speed,           // revolutions per second
      traveled: 0,
      judged: false,
      bornAt: performance.now(),
      rush,
    };
    this.hooks.onRep?.(lv, rush);
  }

  pointerPos(rep) {
    return rep.startAngle + rep.dir * TAU * rep.speed * rep.traveled;
  }

  press() {
    if (this.phase !== "play" || !this.rep || this.rep.judged) return;
    const rep = this.rep;
    this.presses++;
    const a = this.pointerPos(rep);
    // distance inside the arc (handles wrap)
    let delta = ((a - rep.arcStart) * rep.dir) % TAU;
    if (delta < 0) delta += TAU;
    if (delta <= rep.width) {
      const perfect = Math.abs(delta - rep.width / 2) <= rep.width * CONFIG.perfectRatio * 0.5;
      this.judgeHit(perfect, a, delta, rep);
    } else {
      this.judgeMiss(a, "OUT");
    }
  }

  judgeHit(perfect, a, delta, rep) {
    rep.judged = true;
    this.hits++;
    if (perfect) this.perfects++;
    this.combo++;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    const mult = Math.min(8, 1 + Math.floor(this.combo / 5));
    const rushMult = rep.rush ? 2 : 1;
    const gain = (perfect ? 100 : 55) * mult * rushMult;
    this.score += gain;
    this.level = this.levelFor(this.hits);
    if (this.combo > 0 && this.combo % CONFIG.rushEvery === 0) {
      this.rushLeft = CONFIG.rushReps;
      this.hooks.onRush?.();
    } else if (this.rushLeft > 0) {
      this.rushLeft--;
    }
    this.burst(a, perfect);
    this.shake = perfect ? 7 : 4;
    this.flash = perfect ? 0.5 : 0.22;
    this.flashColor = perfect ? "55,230,207" : "255,200,87";
    this.hooks.onJudged?.({ kind: perfect ? "perfect" : "hit", gain, combo: this.combo });
    this.emit();
    this.spawnRep();
  }

  judgeMiss(a, kind) {
    if (!this.rep || this.rep.judged) return;
    this.rep.judged = true;
    this.combo = 0;
    this.lives--;
    this.rushLeft = 0;
    this.shake = 10;
    this.flash = 0.5;
    this.flashColor = "255,59,92";
    this.burst(a, false, true);
    this.hooks.onJudged?.({ kind: "miss" });
    this.emit();
    if (this.lives <= 0) {
      this.end();
      return;
    }
    this.spawnRep();
  }

  burst(angle, strong, miss = false) {
    const x = this.cx + Math.cos(angle) * this.r;
    const y = this.cy + Math.sin(angle) * this.r;
    const n = miss ? 10 : strong ? 26 : 16;
    for (let i = 0; i < n; i++) {
      const a = angle + (Math.random() - 0.5) * (miss ? 1.4 : 0.9);
      const sp = (miss ? 120 : strong ? 420 : 250) * (0.35 + Math.random());
      this.fx.push({
        kind: "spark", x, y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: 0, ttl: 0.35 + Math.random() * 0.45,
        color: miss ? "255,59,92" : strong ? "55,230,207" : "255,200,87",
      });
    }
    this.fx.push({
      kind: "ring", x, y, r: this.r * 0.02, life: 0, ttl: 0.36,
      color: miss ? "255,59,92" : strong ? "55,230,207" : "255,200,87",
      max: strong ? 120 : 90,
    });
  }

  /* ── loop ──────────────────────────────────────────────────────────── */

  loop(now) {
    const dt = Math.min(0.05, (now - this.last) / 1000 || 0);
    this.last = now;
    if (this.phase === "countdown") {
      this.countdownT += dt;
      const next = 3 - Math.floor(this.countdownT);
      if (next !== this.countdown && next > 0) {
        this.countdown = next;
        this.hooks.onCountdown?.(next);
      }
      if (this.countdownT >= 3) this.beginPlay();
      this.raf = requestAnimationFrame(this.boundLoop);
      this.draw(dt);
      return;
    }
    if (this.phase === "play") {
      this.timeLeft -= dt;
      const rep = this.rep;
      if (rep && !rep.judged) {
        rep.traveled += dt;
        const a = this.pointerPos(rep);
        const total = rep.dir * TAU * rep.speed * rep.traveled;
        // missed the arc entirely?
        const passed = (rep.dir > 0 ? a - (rep.arcStart + rep.width) : rep.arcStart - rep.width - a);
        if (passed > 0) this.judgeMiss(a, "LATE");
        else if (this.bot) {
          const raw = (a - rep.arcStart) * rep.dir;
          if (raw >= 0 && raw <= rep.width && raw >= rep.width / 2) this.press();
        }
      }
      if (this.timeLeft <= 0) {
        this.timeLeft = 0;
        this.end();
      }
      this.hooks.onTime?.(this.timeLeft / CONFIG.runSeconds);
    }
    this.stepFx(dt);
    this.draw(dt);
    if (this.phase === "play" || this.phase === "countdown") this.raf = requestAnimationFrame(this.boundLoop);
  }

  stepFx(dt) {
    for (const f of this.fx) {
      f.life += dt;
      if (f.kind === "spark") {
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.vx *= 0.965;
        f.vy *= 0.965;
      } else {
        f.r += (f.max - f.r) * Math.min(1, dt * 9);
      }
    }
    this.fx = this.fx.filter((f) => f.life < f.ttl);
    this.shake *= Math.pow(0.0016, dt);
    this.flash *= Math.pow(0.0009, dt);
  }

  /* ── drawing ───────────────────────────────────────────────────────── */

  draw(dt = 0.016) {
    const c = this.ctx;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.clearRect(0, 0, this.w, this.h);
    const sx = (Math.random() - 0.5) * this.shake;
    const sy = (Math.random() - 0.5) * this.shake;
    c.save();
    c.translate(sx, sy);

    this.drawField(c);
    if (this.phase === "play" && this.rep) this.drawRep(c);
    else this.drawIdleArena(c);
    this.drawFx(c);
    if (this.flash > 0.01) {
      c.fillStyle = `rgba(${this.flashColor},${this.flash * 0.16})`;
      c.fillRect(0, 0, this.w, this.h);
    }
    c.restore();
  }

  drawField(c) {
    const { w, h, cx, cy, r } = this;
    const g = c.createRadialGradient(cx, cy, r * 0.1, cx, cy, Math.max(w, h) * 0.75);
    g.addColorStop(0, "#0a1018");
    g.addColorStop(1, "#04060a");
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);

    // instruction grid
    c.save();
    c.globalAlpha = 0.16;
    c.strokeStyle = "#16202d";
    c.lineWidth = 1;
    const step = 44;
    c.beginPath();
    for (let x = 0; x < w; x += step) { c.moveTo(x, 0); c.lineTo(x, h); }
    for (let y = 0; y < h; y += step) { c.moveTo(0, y); c.lineTo(w, y); }
    c.stroke();
    c.restore();

    // arena
    c.save();
    c.strokeStyle = "rgba(60,80,104,.55)";
    c.lineWidth = 1.4;
    c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.stroke();
    c.strokeStyle = "rgba(45,60,80,.45)";
    c.beginPath(); c.arc(cx, cy, r * 0.72, 0, TAU); c.stroke();

    c.strokeStyle = "rgba(80,105,135,.55)";
    c.lineWidth = 1;
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * TAU;
      const long = i % 6 === 0;
      const r1 = r * (long ? 0.955 : 0.978);
      c.beginPath();
      c.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      c.lineTo(cx + Math.cos(a) * r * 1.005, cy + Math.sin(a) * r * 1.005);
      c.stroke();
    }
    c.restore();
  }

  drawIdleArena(c) {
    const { cx, cy, r } = this;
    c.save();
    c.strokeStyle = "rgba(55,230,207,.22)";
    c.lineWidth = 10;
    c.beginPath();
    c.arc(cx, cy, r, -Math.PI * 0.35, Math.PI * 0.12);
    c.stroke();
    c.restore();
  }

  drawRep(c) {
    const { cx, cy, r } = this;
    const rep = this.rep;
    const a0 = rep.arcStart;
    const a1 = rep.arcStart + rep.dir * rep.width;
    const base = rep.rush ? "255,200,87" : "55,230,207";

    // arc body
    c.save();
    c.lineCap = "butt";
    c.strokeStyle = `rgba(${base},.20)`;
    c.lineWidth = 34;
    c.beginPath(); c.arc(cx, cy, r, a0, a1, rep.dir < 0); c.stroke();

    c.strokeStyle = `rgba(${base},.85)`;
    c.lineWidth = 12;
    c.shadowColor = `rgba(${base},.9)`;
    c.shadowBlur = 26;
    c.beginPath(); c.arc(cx, cy, r, a0, a1, rep.dir < 0); c.stroke();

    // perfect band
    const mid = a0 + rep.dir * rep.width / 2;
    const half = rep.width * CONFIG.perfectRatio * 0.5;
    c.strokeStyle = "rgba(255,255,255,.95)";
    c.lineWidth = 12;
    c.shadowBlur = 34;
    c.shadowColor = "rgba(255,255,255,.8)";
    c.beginPath(); c.arc(cx, cy, r, mid - half * rep.dir, mid + half * rep.dir, rep.dir < 0); c.stroke();
    c.restore();

    // needle + trail
    const a = this.pointerPos(rep);
    c.save();
    for (let i = 0; i < 16; i++) {
      const ta = a - rep.dir * i * 0.018;
      c.globalAlpha = 0.09 * (1 - i / 16);
      c.strokeStyle = "#ff5a3c";
      c.lineWidth = 12 - i * 0.5;
      c.beginPath();
      c.moveTo(cx + Math.cos(ta) * (r - 22), cy + Math.sin(ta) * (r - 22));
      c.lineTo(cx + Math.cos(ta) * (r + 22), cy + Math.sin(ta) * (r + 22));
      c.stroke();
    }
    c.globalAlpha = 1;
    c.strokeStyle = "#ffd7cd";
    c.lineWidth = 3;
    c.shadowColor = "#ff5a3c";
    c.shadowBlur = 22;
    c.beginPath();
    c.moveTo(cx + Math.cos(a) * (r - 42), cy + Math.sin(a) * (r - 42));
    c.lineTo(cx + Math.cos(a) * (r + 42), cy + Math.sin(a) * (r + 42));
    c.stroke();
    c.restore();

    // centre readout
    c.save();
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = "rgba(238,244,251,.92)";
    c.font = `700 ${Math.round(r * 0.30)}px "JetBrains Mono", monospace`;
    c.fillText(String(Math.round(this.score)), cx, cy - r * 0.05);
    c.fillStyle = "rgba(157,175,196,.75)";
    c.font = `600 ${Math.round(r * 0.075)}px "JetBrains Mono", monospace`;
    c.fillText(rep.rush ? "RUSH ×2" : `LEVEL ${this.level + 1}`, cx, cy + r * 0.16);
    c.fillStyle = "rgba(255,90,60,.9)";
    c.font = `600 ${Math.round(r * 0.06)}px "JetBrains Mono", monospace`;
    c.fillText(`COMBO ${this.combo}`, cx, cy + r * 0.28);
    c.restore();
  }

  drawFx(c) {
    c.save();
    for (const f of this.fx) {
      const k = 1 - f.life / f.ttl;
      if (f.kind === "spark") {
        c.globalAlpha = Math.max(0, k);
        c.fillStyle = `rgb(${f.color})`;
        c.beginPath();
        c.arc(f.x, f.y, 2.2 * k + 0.6, 0, TAU);
        c.fill();
      } else {
        c.globalAlpha = Math.max(0, k * 0.8);
        c.strokeStyle = `rgb(${f.color})`;
        c.lineWidth = 3 * k + 0.4;
        c.beginPath();
        c.arc(f.x, f.y, f.r, 0, TAU);
        c.stroke();
      }
    }
    c.restore();
  }
}

export { CONFIG };
