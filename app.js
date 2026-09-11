const MODEL_URL =
  "https://cdn.jsdelivr.net/gh/justadudewhohacks/face-api.js@master/weights";

const video = document.getElementById("video");
const overlay = document.getElementById("overlay");
const statusEl = document.getElementById("status");
const metersEl = document.getElementById("meters");
const gameTargetEl = document.getElementById("game-target");
const gameTimerEl = document.getElementById("game-timer");
const gameStartBtn = document.getElementById("game-start");
const leaderboardEl = document.getElementById("leaderboard");
const modeButtons = Array.from(document.querySelectorAll(".mode-btn"));
const soloPanelEl = document.getElementById("solo-panel");
const duelPanelEl = document.getElementById("duel-panel");
const duelStatusEl = document.getElementById("duel-status");
const duelTargetEl = document.getElementById("duel-target");
const duelPlayersEl = document.getElementById("duel-players");
const duelStartBtn = document.getElementById("duel-start");

const LEADERBOARD_KEY = "faceExpressionGameLeaderboard";
const MATCH_HOLD_MS = 400;
const ROAST_COOLDOWN_MS = 1200;

const DUEL_COUNTDOWN_MS = 3000;
const DUEL_ROUND_END_MS = 2000;
const DUEL_WIN_SCORE = 2; // best of three
const PLAYER_NAMES = ["P1", "P2"];
const PLAYER_COLORS = ["#22d3ee", "#f472b6"];

const EXPRESSION_EMOJIS = {
  happy: ["😀", "😃", "😄", "😁", "😆", "🙂", "😊", "🥳", "😆", "🤩"],
  sad: ["😢", "😭", "☹️", "😞", "😔", "🥺", "😿"],
  angry: ["😠", "😡", "🤬", "👿", "😤"],
  fearful: ["😨", "😱", "😰", "😧", "🫣", "😬"],
  disgusted: ["🤢", "🤮", "😖", "🤧", "😷"],
  surprised: ["😲", "😮", "😯", "🤯", "😳"],
  neutral: ["😐"],
};

const EXPRESSION_COLORS = {
  happy: "#facc15",
  sad: "#60a5fa",
  angry: "#f87171",
  fearful: "#a78bfa",
  disgusted: "#4ade80",
  surprised: "#fb923c",
  neutral: "#9ca3af",
};

const ROAST_LINES = {
  happy: [
    "Someone's having a good time.",
    "That grin could sell toothpaste.",
    "Certified good vibes detected.",
    "Big 'just won the lottery' energy.",
  ],
  sad: [
    "Rough day, huh?",
    "Sending virtual hugs.",
    "That's a whole mood.",
    "Cheer up, camera's watching.",
  ],
  angry: [
    "Uh oh, who ate your snacks?",
    "Steam. Ears. Any second now.",
    "Someone needs a snack break.",
    "Big 'don't test me' energy.",
  ],
  fearful: [
    "Did something jump out at you?",
    "That's a 'saw a spider' face.",
    "Relax, it's just a webcam.",
    "Plot twist detected.",
  ],
  disgusted: [
    "Smelled something, huh?",
    "That's a 'gross' face if I've ever seen one.",
    "Ew. Same, honestly.",
    "Someone stepped on a Lego.",
  ],
  surprised: [
    "Didn't see that coming!",
    "Jaw. Meet floor.",
    "Plot twist!",
    "Whoa there.",
  ],
  neutral: [
    "Poker face activated.",
    "Giving 'nothing to see here' energy.",
    "Stone. Cold. Face.",
    "Reading the room, I see.",
  ],
};

const EXPRESSION_LIST = Object.keys(EXPRESSION_EMOJIS);
const CHALLENGE_EXPRESSIONS = EXPRESSION_LIST.filter((e) => e !== "neutral");

let mode = "solo";

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function buildMeters() {
  EXPRESSION_LIST.forEach((expression) => {
    const row = document.createElement("div");
    row.className = "meter-row";
    row.innerHTML = `
      <span class="meter-label">${expression}</span>
      <div class="meter-track">
        <div class="meter-fill" id="meter-fill-${expression}"></div>
      </div>
      <span class="meter-pct" id="meter-pct-${expression}">0%</span>
    `;
    row
      .querySelector(".meter-fill")
      .style.setProperty("background", EXPRESSION_COLORS[expression]);
    metersEl.appendChild(row);
  });
}

function updateMeters(expressions) {
  EXPRESSION_LIST.forEach((expression) => {
    const value = expressions ? expressions[expression] || 0 : 0;
    document.getElementById(`meter-fill-${expression}`).style.width = `${
      value * 100
    }%`;
    document.getElementById(`meter-pct-${expression}`).textContent = `${Math.round(
      value * 100
    )}%`;
  });
}

function loadLeaderboard() {
  try {
    return JSON.parse(localStorage.getItem(LEADERBOARD_KEY)) || [];
  } catch {
    return [];
  }
}

function saveLeaderboard(entries) {
  localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(entries));
}

function renderLeaderboard(entries) {
  leaderboardEl.innerHTML = entries
    .map((entry) => {
      const emoji = pickRandom(EXPRESSION_EMOJIS[entry.expression]);
      return `<li>${emoji} ${entry.expression} — ${(entry.ms / 1000).toFixed(
        2
      )}s</li>`;
    })
    .join("");
}

const game = {
  active: false,
  target: null,
  startTime: 0,
  matchStartTime: null,
  leaderboard: loadLeaderboard(),
};

function startGame() {
  game.active = true;
  game.target = pickRandom(CHALLENGE_EXPRESSIONS);
  game.startTime = performance.now();
  game.matchStartTime = null;

  const emoji = pickRandom(EXPRESSION_EMOJIS[game.target]);
  gameTargetEl.textContent = `Make this face: ${emoji} ${game.target}`;
  gameTimerEl.textContent = "0.00s";
  gameStartBtn.disabled = true;
  gameStartBtn.textContent = "Go!";
}

function resetGame() {
  game.active = false;
  game.matchStartTime = null;
  gameTargetEl.textContent = "Press Start and make the face shown here!";
  gameTimerEl.textContent = "";
  gameStartBtn.disabled = false;
  gameStartBtn.textContent = "Start";
}

function updateGame(topExpression, now) {
  if (!game.active) return;

  gameTimerEl.textContent = `${((now - game.startTime) / 1000).toFixed(2)}s`;

  if (topExpression === game.target) {
    if (game.matchStartTime === null) game.matchStartTime = now;
    if (now - game.matchStartTime >= MATCH_HOLD_MS) {
      const elapsedMs = now - game.startTime;
      game.active = false;
      gameTargetEl.textContent = `🎉 Nailed "${game.target}" in ${(
        elapsedMs / 1000
      ).toFixed(2)}s!`;
      gameTimerEl.textContent = "";
      gameStartBtn.disabled = false;
      gameStartBtn.textContent = "Play Again";

      game.leaderboard.push({ expression: game.target, ms: elapsedMs });
      game.leaderboard.sort((a, b) => a.ms - b.ms);
      game.leaderboard = game.leaderboard.slice(0, 5);
      saveLeaderboard(game.leaderboard);
      renderLeaderboard(game.leaderboard);
    }
  } else {
    game.matchStartTime = null;
  }
}

// --- Duel mode -------------------------------------------------------------

const duel = {
  phase: "idle", // idle | countdown | live | roundEnd
  target: null,
  targetEmoji: "",
  phaseStart: 0,
  scores: [0, 0],
  holdStart: [null, null],
  roundWinner: null,
};

function buildDuelPlayers() {
  PLAYER_NAMES.forEach((name, index) => {
    const row = document.createElement("div");
    row.className = "duel-row";
    row.innerHTML = `
      <span class="duel-name" id="duel-name-${index}">${name}</span>
      <div class="meter-track">
        <div class="meter-fill" id="duel-fill-${index}"></div>
      </div>
      <span class="duel-score" id="duel-score-${index}">0</span>
    `;
    row.querySelector(".duel-name").style.color = PLAYER_COLORS[index];
    row.querySelector(".duel-score").style.color = PLAYER_COLORS[index];
    row
      .querySelector(".meter-fill")
      .style.setProperty("background", PLAYER_COLORS[index]);
    duelPlayersEl.appendChild(row);
  });
}

function renderDuelPlayers(players) {
  PLAYER_NAMES.forEach((_, index) => {
    const player = players[index];
    const value =
      player && duel.target ? player.expressions[duel.target] || 0 : 0;
    document.getElementById(`duel-fill-${index}`).style.width = `${value * 100}%`;
    document.getElementById(`duel-score-${index}`).textContent =
      duel.scores[index];
    document.getElementById(`duel-name-${index}`).style.opacity = player
      ? "1"
      : "0.35";
  });
}

// Players are assigned left-to-right on screen, so P1 is always the face on
// the left. Anyone beyond the first two faces is a spectator.
function assignPlayers(boxes) {
  const players = [...boxes].sort((a, b) => a.x - b.x).slice(0, 2);
  players.forEach((box, index) => {
    box.player = index;
  });
  return players;
}

function beginCountdown(now) {
  duel.phase = "countdown";
  duel.phaseStart = now;
  duel.target = null;
  duel.holdStart = [null, null];
  duelTargetEl.textContent = "";
}

function beginRound(now) {
  duel.phase = "live";
  duel.phaseStart = now;
  duel.target = pickRandom(CHALLENGE_EXPRESSIONS);
  duel.targetEmoji = pickRandom(EXPRESSION_EMOJIS[duel.target]);
  duel.holdStart = [null, null];
}

function startDuel() {
  duel.scores = [0, 0];
  duel.roundWinner = null;
  beginCountdown(performance.now());
  duelStartBtn.disabled = true;
  duelStartBtn.textContent = "Duel in progress…";
}

function resetDuel() {
  duel.phase = "idle";
  duel.target = null;
  duel.scores = [0, 0];
  duel.holdStart = [null, null];
  duel.roundWinner = null;
  duelStatusEl.textContent =
    "Two players, one face each. First to hit the target wins the round.";
  duelTargetEl.textContent = "";
  duelStartBtn.disabled = false;
  duelStartBtn.textContent = "Start Duel";
  renderDuelPlayers([]);
}

function endDuel(now) {
  const winner = duel.roundWinner;
  duel.phase = "idle";
  duel.target = null;
  duel.phaseStart = now;
  duelStatusEl.textContent = `🏆 ${PLAYER_NAMES[winner]} wins the duel ${duel.scores[0]}–${duel.scores[1]}!`;
  duelTargetEl.textContent = "";
  duelStartBtn.disabled = false;
  duelStartBtn.textContent = "Rematch";
}

function updateDuel(players, now) {
  renderDuelPlayers(players);
  if (duel.phase === "idle") return;

  // Both faces have to stay in frame, otherwise the remaining player would
  // slide into P1's slot and could be credited for the wrong face.
  if (players.length < 2) {
    duel.holdStart = [null, null];
    duel.phaseStart = now; // freeze the clock until everyone is back
    duelStatusEl.textContent = "Waiting for two faces…";
    return;
  }

  if (duel.phase === "countdown") {
    const remaining = DUEL_COUNTDOWN_MS - (now - duel.phaseStart);
    if (remaining > 0) {
      duelStatusEl.textContent = `Get ready… ${Math.ceil(remaining / 1000)}`;
      return;
    }
    beginRound(now);
  }

  if (duel.phase === "live") {
    duelStatusEl.textContent = "Go! First to hold it wins the round.";
    duelTargetEl.textContent = `${duel.targetEmoji} ${duel.target}`;

    for (let index = 0; index < PLAYER_NAMES.length; index++) {
      if (players[index].topExpression !== duel.target) {
        duel.holdStart[index] = null;
        continue;
      }
      if (duel.holdStart[index] === null) duel.holdStart[index] = now;
      if (now - duel.holdStart[index] >= MATCH_HOLD_MS) {
        duel.scores[index] += 1;
        duel.roundWinner = index;
        if (duel.scores[index] >= DUEL_WIN_SCORE) {
          endDuel(now);
        } else {
          duel.phase = "roundEnd";
          duel.phaseStart = now;
        }
        renderDuelPlayers(players);
        return;
      }
    }
    return;
  }

  if (duel.phase === "roundEnd") {
    duelStatusEl.textContent = `${PLAYER_NAMES[duel.roundWinner]} takes the round — ${duel.scores[0]}–${duel.scores[1]}`;
    duelTargetEl.textContent = "";
    if (now - duel.phaseStart >= DUEL_ROUND_END_MS) beginCountdown(now);
  }
}

function setMode(next) {
  mode = next;
  modeButtons.forEach((btn) =>
    btn.classList.toggle("is-active", btn.dataset.mode === next)
  );
  soloPanelEl.hidden = next !== "solo";
  duelPanelEl.hidden = next !== "duel";
  resetGame();
  resetDuel();
}

const roast = { expression: null, text: "", changedAt: 0 };

function updateRoast(topExpression, now) {
  if (!topExpression) return;
  if (
    topExpression !== roast.expression &&
    now - roast.changedAt > ROAST_COOLDOWN_MS
  ) {
    roast.expression = topExpression;
    roast.text = pickRandom(ROAST_LINES[topExpression]);
    roast.changedAt = now;
  }
}

async function start() {
  await Promise.all([
    faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
    faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL),
  ]);

  buildMeters();
  buildDuelPlayers();
  renderLeaderboard(game.leaderboard);
  gameStartBtn.addEventListener("click", startGame);
  duelStartBtn.addEventListener("click", startDuel);
  modeButtons.forEach((btn) =>
    btn.addEventListener("click", () => setMode(btn.dataset.mode))
  );

  statusEl.textContent = "Requesting camera access…";

  const stream = await navigator.mediaDevices.getUserMedia({ video: {} });
  video.srcObject = stream;

  await new Promise((resolve) => (video.onloadedmetadata = resolve));

  overlay.width = video.videoWidth;
  overlay.height = video.videoHeight;

  statusEl.textContent = "Detecting…";
  detectLoop();
}

function detectLoop() {
  const ctx = overlay.getContext("2d");
  const drops = [];
  let latestBoxes = [];

  function spawnDrops(topExpression) {
    if (topExpression === "neutral") return;
    const emojis = EXPRESSION_EMOJIS[topExpression] || [];
    for (let i = 0; i < 6; i++) {
      drops.push({
        char: emojis[Math.floor(Math.random() * emojis.length)],
        x: Math.random() * overlay.width,
        y: -20 - Math.random() * 100,
        vx: (Math.random() - 0.5) * 1.5,
        vy: 2 + Math.random() * 3,
        size: 18 + Math.random() * 14,
        bounces: 0,
      });
    }
  }

  async function detect() {
    const now = performance.now();
    const detections = await faceapi
      .detectAllFaces(video, new faceapi.TinyFaceDetectorOptions())
      .withFaceExpressions();

    latestBoxes = detections.map((det) => {
      const { x: rawX, y, width, height } = det.detection.box;
      const x = overlay.width - rawX - width; // mirror to match the flipped video
      const expressions = det.expressions;
      const [topExpression] = Object.entries(expressions).sort(
        (a, b) => b[1] - a[1]
      )[0];
      spawnDrops(topExpression);
      return { x, y, width, height, topExpression, expressions, player: null };
    });

    const primary = latestBoxes[0] || null;
    updateMeters(primary ? primary.expressions : null);

    if (mode === "duel") {
      updateDuel(assignPlayers(latestBoxes), now);
    } else {
      updateRoast(primary ? primary.topExpression : null, now);
      updateGame(primary ? primary.topExpression : null, now);
    }

    setTimeout(detect, 0);
  }

  function drawBoxLabel(x, y, width, text, color) {
    ctx.font = "16px system-ui";
    const textWidth = ctx.measureText(text).width;
    ctx.fillStyle = color;
    ctx.fillRect(x, y - 20, textWidth + 8, 20);
    ctx.fillStyle = "#111827";
    ctx.fillText(text, x + 4, y - 5);
  }

  function render() {
    ctx.clearRect(0, 0, overlay.width, overlay.height);

    latestBoxes.forEach(({ x, y, width, height, topExpression, player }, index) => {
      const isPlayer = player !== null;
      const color = isPlayer
        ? PLAYER_COLORS[player]
        : EXPRESSION_COLORS[topExpression] || "#22d3ee";
      ctx.strokeStyle = color;
      ctx.lineWidth = isPlayer ? 3 : 2;
      ctx.strokeRect(x, y, width, height);

      const label = isPlayer
        ? `${PLAYER_NAMES[player]} · ${topExpression}`
        : topExpression;
      drawBoxLabel(x, y, width, label, color);

      if (mode === "duel" && duel.phase === "live" && isPlayer) {
        const hit = topExpression === duel.target;
        drawBoxLabel(
          x,
          y - 24,
          width,
          hit ? `${duel.targetEmoji} holding!` : `need ${duel.target}`,
          hit ? "#4ade80" : "#e5e7eb"
        );
      }

      if (mode === "solo" && index === 0 && roast.text) {
        drawBoxLabel(x, y - 24, width, roast.text, "#fef08a");
      }
    });

    for (let i = drops.length - 1; i >= 0; i--) {
      const drop = drops[i];
      drop.vy += 0.05; // gravity
      drop.x += drop.vx;
      drop.y += drop.vy;

      if (drop.x < 0 || drop.x > overlay.width) {
        drop.vx *= -1;
      }

      for (const box of latestBoxes) {
        const withinX = drop.x > box.x && drop.x < box.x + box.width;
        const hittingTop =
          drop.vy > 0 &&
          drop.y + drop.size * 0.3 > box.y &&
          drop.y < box.y + box.height;
        if (withinX && hittingTop) {
          drop.vy = -Math.abs(drop.vy) * 0.55;
          drop.vx += (Math.random() - 0.5) * 2;
          drop.y = box.y;
          drop.bounces += 1;
        }
      }

      if (drop.y > overlay.height + 20 || drop.bounces > 6) {
        drops.splice(i, 1);
        continue;
      }
      ctx.font = `${drop.size}px system-ui`;
      ctx.fillText(drop.char, drop.x, drop.y);
    }

    requestAnimationFrame(render);
  }

  detect();
  render();
}

start().catch((err) => {
  console.error(err);
  statusEl.textContent = `Error: ${err.message}`;
});
