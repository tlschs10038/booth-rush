/* Second-monitor leaderboard: reads the booth's localStorage and updates live. */
import { loadScores, onScoresChanged } from "./store.js";

const el = document.getElementById("bigBoard");
const meta = document.getElementById("boardMeta");

function render() {
  const list = loadScores();
  el.innerHTML = "";
  if (!list.length) {
    el.innerHTML = `<li class="empty">Waiting for the first run…</li>`;
  } else {
    list.slice(0, 12).forEach((s, i) => {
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
  meta.textContent = list.length
    ? `${list.length} runs · best ${list[0].score.toLocaleString("en-US")} · resets when the booth is reset`
    : "scores stay on this machine";
}

render();
onScoresChanged(render);
setInterval(render, 5000); // belt and braces if a storage event is missed
