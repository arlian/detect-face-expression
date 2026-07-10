const MODEL_URL =
  "https://cdn.jsdelivr.net/gh/justadudewhohacks/face-api.js@master/weights";

const video = document.getElementById("video");
const overlay = document.getElementById("overlay");
const statusEl = document.getElementById("status");

const EXPRESSION_EMOJIS = {
  happy: ["😀", "😃", "😄", "😁", "😆", "🙂", "😊", "🥳", "😆", "🤩"],
  sad: ["😢", "😭", "☹️", "😞", "😔", "🥺", "😿"],
  angry: ["😠", "😡", "🤬", "👿", "😤"],
  fearful: ["😨", "😱", "😰", "😧", "🫣", "😬"],
  disgusted: ["🤢", "🤮", "😖", "🤧", "😷"],
  surprised: ["😲", "😮", "😯", "🤯", "😳"],
  neutral: ["😐"],
};

async function start() {
  await Promise.all([
    faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
    faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL),
  ]);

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
        speed: 2 + Math.random() * 3,
        size: 18 + Math.random() * 14,
      });
    }
  }

  async function detect() {
    const detections = await faceapi
      .detectAllFaces(video, new faceapi.TinyFaceDetectorOptions())
      .withFaceExpressions();

    latestBoxes = detections.map((det) => {
      const { x: rawX, y, width, height } = det.detection.box;
      const x = overlay.width - rawX - width; // mirror to match the flipped video
      const [topExpression] = Object.entries(det.expressions).sort(
        (a, b) => b[1] - a[1]
      )[0];
      spawnDrops(topExpression);
      return { x, y, width, height, topExpression };
    });

    setTimeout(detect, 0);
  }

  function render() {
    ctx.clearRect(0, 0, overlay.width, overlay.height);

    ctx.strokeStyle = "#22d3ee";
    ctx.lineWidth = 2;
    latestBoxes.forEach(({ x, y, width, height, topExpression }) => {
      ctx.strokeRect(x, y, width, height);

      ctx.font = "16px system-ui";
      const textWidth = ctx.measureText(topExpression).width;
      ctx.fillStyle = "#22d3ee";
      ctx.fillRect(x, y - 20, textWidth + 8, 20);
      ctx.fillStyle = "#111827";
      ctx.fillText(topExpression, x + 4, y - 5);
    });

    for (let i = drops.length - 1; i >= 0; i--) {
      const drop = drops[i];
      drop.y += drop.speed;
      if (drop.y > overlay.height + 20) {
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
