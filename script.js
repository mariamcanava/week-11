const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const scoreEl = document.getElementById("score");
const livesEl = document.getElementById("lives");
const startScreen = document.getElementById("startScreen");
const gameOverScreen = document.getElementById("gameOver");
const startButton = document.getElementById("startButton");
const restartButton = document.getElementById("restartButton");
const finalScoreEl = document.getElementById("finalScore");
const gameOverText = document.getElementById("gameOverText");

let width = 0;
let height = 0;
let dpr = 1;
let running = false;
let score = 0;
let lives = 3;
let elapsedTime = 0;
let lastTime = 0;
let spawnTimer = 0;
let objects = [];
let particles = [];
let keys = { left: false, right: false };

const player = { x: 0, y: 0, width: 180, height: 125, speed: 520 };

function resize() {
  const rect = canvas.getBoundingClientRect();
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  width = rect.width;
  height = rect.height;
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  player.y = height - 145;
  player.x = Math.max(
    20,
    Math.min(
      width - player.width - 20,
      player.x || width / 2 - player.width / 2,
    ),
  );
}

function randomItem() {
  const roll = Math.random();
  let type;
  if (roll < 0.15) type = "grinch";
  else if (roll < 0.32) type = "gift";
  else if (roll < 0.49) type = "bear";
  else if (roll < 0.66) type = "car";
  else if (roll < 0.82) type = "doll";
  else type = "snow";

  const size = type === "gift" ? 46 : type === "grinch" ? 42 : 42;
  const difficulty = Math.min(elapsedTime / 45, 1);
  return {
    type,
    x: 30 + Math.random() * Math.max(20, width - 60),
    y: -size,
    size,
    speed:
      72 + Math.random() * 38 + difficulty * 105 + Math.min(score * 1.5, 45),
    rotation: Math.random() * Math.PI,
    spin: (Math.random() - 0.5) * 1.8,
  };
}

function startGame() {
  resize();
  score = 0;
  lives = 3;
  elapsedTime = 0;
  objects = [];
  particles = [];
  spawnTimer = 1.1;
  running = true;
  player.x = width / 2 - player.width / 2;
  updateHud();
  startScreen.classList.add("hidden");
  gameOverScreen.classList.add("hidden");
  lastTime = performance.now();
  requestAnimationFrame(loop);
}

function updateHud() {
  scoreEl.textContent = score;
  livesEl.textContent = "♥".repeat(lives) + "♡".repeat(3 - lives);
}

function endGame() {
  running = false;
  finalScoreEl.textContent = `${score} ქულა`;
  gameOverText.textContent =
    score >= 30
      ? "შესანიშნავი ნადავლი, თანაგვერდი ბაბუა!"
      : score >= 15
        ? "მშვენიერი თამაში — კიდევ სცადე!"
        : "გრინჩმა გარბინა, მაგრამ კვლავ შეგიძლია სცადო!";
  gameOverScreen.classList.remove("hidden");
}

function loop(now) {
  if (!running) return;
  const dt = Math.min((now - lastTime) / 1000, 0.033);
  lastTime = now;
  elapsedTime += dt;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

function update(dt) {
  if (keys.left) player.x -= player.speed * dt;
  if (keys.right) player.x += player.speed * dt;
  player.x = Math.max(8, Math.min(width - player.width - 8, player.x));

  spawnTimer -= dt;
  if (spawnTimer <= 0) {
    objects.push(randomItem());
    const difficulty = Math.min(elapsedTime / 45, 1);
    spawnTimer = (1.28 - difficulty * 0.58) * (0.82 + Math.random() * 0.38);
  }

  for (let i = objects.length - 1; i >= 0; i--) {
    const item = objects[i];
    item.y += item.speed * dt;
    item.rotation += item.spin * dt;

    const cx = item.x;
    const cy = item.y;
    const hit =
      cy + item.size * 0.42 >= player.y + 18 &&
      cy - item.size * 0.42 <= player.y + player.height &&
      cx + item.size * 0.42 >= player.x + 10 &&
      cx - item.size * 0.42 <= player.x + player.width - 10;

    if (hit) {
      if (item.type === "grinch") {
        lives--;
        burst(item.x, item.y, "#4f8f3a", 12);
        updateHud();
        if (lives <= 0) {
          objects.splice(i, 1);
          endGame();
          return;
        }
      } else {
        score += item.type === "gift" ? 3 : 2;
        burst(
          item.x,
          item.y,
          item.type === "gift"
            ? "#c93a44"
            : item.type === "car"
              ? "#78bde0"
              : "#f2c84b",
          9,
        );
        updateHud();
      }
      objects.splice(i, 1);
      continue;
    }

    if (item.y - item.size > height) {
      if (item.type !== "grinch" && item.type !== "snow") {
        lives--;
        updateHud();
        if (lives <= 0) {
          objects.splice(i, 1);
          endGame();
          return;
        }
      }
      objects.splice(i, 1);
    }
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 180 * dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
}

function burst(x, y, color, count) {
  for (let i = 0; i < count; i++) {
    particles.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 180,
      vy: -50 - Math.random() * 130,
      life: 0.5 + Math.random() * 0.45,
      size: 3 + Math.random() * 4,
      color,
    });
  }
}

function roundedRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function draw() {
  ctx.clearRect(0, 0, width, height);

  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, "#315d73");
  sky.addColorStop(0.38, "#86b7c2");
  sky.addColorStop(0.72, "#d4e8e5");
  sky.addColorStop(1, "#f8fbf7");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.globalAlpha = 0.22;
  for (let ribbon = 0; ribbon < 3; ribbon++) {
    const baseY = height * (0.11 + ribbon * 0.08);
    const aurora = ctx.createLinearGradient(0, baseY - 30, width, baseY + 50);
    aurora.addColorStop(0, "rgba(93,205,172,0)");
    aurora.addColorStop(
      0.35,
      ribbon === 1 ? "rgba(155,213,174,.8)" : "rgba(111,196,201,.8)",
    );
    aurora.addColorStop(
      0.72,
      ribbon === 2 ? "rgba(219,170,222,.65)" : "rgba(173,226,187,.75)",
    );
    aurora.addColorStop(1, "rgba(93,205,172,0)");
    ctx.strokeStyle = aurora;
    ctx.lineWidth = 18 + ribbon * 5;
    ctx.beginPath();
    ctx.moveTo(-40, baseY);
    ctx.bezierCurveTo(
      width * 0.25,
      baseY - 58,
      width * 0.58,
      baseY + 42,
      width + 40,
      baseY - 26,
    );
    ctx.stroke();
  }
  ctx.restore();

  for (let i = 0; i < 34; i++) {
    const sx = (i * 137 + 53) % width;
    const sy = (i * 71 + 35) % (height * 0.42);
    ctx.fillStyle = i % 6 === 0 ? "#ffe9a8" : "rgba(255,255,255,.9)";
    ctx.beginPath();
    ctx.arc(sx, sy, i % 6 === 0 ? 1.8 : 1, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = "#dbe8e7";
  ctx.beginPath();
  ctx.moveTo(0, height * 0.61);
  ctx.lineTo(width * 0.12, height * 0.48);
  ctx.lineTo(width * 0.21, height * 0.57);
  ctx.lineTo(width * 0.38, height * 0.35);
  ctx.lineTo(width * 0.53, height * 0.56);
  ctx.lineTo(width * 0.68, height * 0.42);
  ctx.lineTo(width * 0.82, height * 0.55);
  ctx.lineTo(width, height * 0.38);
  ctx.lineTo(width, height * 0.72);
  ctx.lineTo(0, height * 0.72);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#edf3ef";
  ctx.beginPath();
  ctx.moveTo(width * 0.28, height * 0.49);
  ctx.lineTo(width * 0.38, height * 0.35);
  ctx.lineTo(width * 0.47, height * 0.48);
  ctx.lineTo(width * 0.42, height * 0.44);
  ctx.lineTo(width * 0.38, height * 0.48);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(width * 0.58, height * 0.53);
  ctx.lineTo(width * 0.68, height * 0.42);
  ctx.lineTo(width * 0.75, height * 0.49);
  ctx.lineTo(width * 0.69, height * 0.47);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#aec8c5";
  ctx.beginPath();
  ctx.moveTo(0, height * 0.67);
  ctx.quadraticCurveTo(
    width * 0.22,
    height * 0.54,
    width * 0.43,
    height * 0.68,
  );
  ctx.quadraticCurveTo(width * 0.68, height * 0.54, width, height * 0.66);
  ctx.lineTo(width, height * 0.76);
  ctx.lineTo(0, height * 0.76);
  ctx.closePath();
  ctx.fill();

  drawPines();
  drawCabin();

  const snow = ctx.createLinearGradient(0, height * 0.72, 0, height);
  snow.addColorStop(0, "#f7fbfa");
  snow.addColorStop(1, "#ffffff");
  ctx.fillStyle = snow;
  ctx.beginPath();
  ctx.moveTo(0, height * 0.79);
  ctx.quadraticCurveTo(
    width * 0.22,
    height * 0.74,
    width * 0.43,
    height * 0.79,
  );
  ctx.quadraticCurveTo(width * 0.72, height * 0.83, width, height * 0.75);
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fill();

  for (let i = 0; i < 40; i++) {
    const x = (i * 83 + 29) % width;
    const y = (i * 57 + 23) % (height * 0.72);
    ctx.globalAlpha = 0.38 + (i % 5) * 0.1;
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(x, y, 1 + (i % 3) * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  objects.forEach(drawItem);
  drawPlayer();

  particles.forEach((p) => {
    ctx.globalAlpha = Math.max(0, p.life * 1.8);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
}

function drawPines() {
  const positions = [0.025, 0.095, 0.865, 0.94];
  positions.forEach((pos, index) => {
    const x = width * pos;
    const base = height * 0.78;
    const scale = index % 2 === 0 ? 1.05 : 1.28;
    ctx.fillStyle = "#554431";
    ctx.fillRect(x - 5 * scale, base - 42 * scale, 10 * scale, 48 * scale);
    ctx.fillStyle = index % 2 ? "#315a42" : "#3d684a";
    for (let layer = 0; layer < 3; layer++) {
      const cy = base - (82 - layer * 24) * scale;
      ctx.beginPath();
      ctx.moveTo(x, cy - 27 * scale);
      ctx.lineTo(x - (28 - layer * 3) * scale, cy + 36 * scale);
      ctx.lineTo(x + (28 - layer * 3) * scale, cy + 36 * scale);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = "rgba(255,255,255,.85)";
    ctx.beginPath();
    ctx.ellipse(x, base - 46 * scale, 22 * scale, 5 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    const ornamentColors = ["#d8b44a", "#c94c55", "#75a8ba"];
    ornamentColors.forEach((color, ornament) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(
        x + (ornament - 1) * 10 * scale,
        base - (58 + ornament * 11) * scale,
        3.2 * scale,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    });
  });
}

function drawCabin() {
  const x = width * 0.73;
  const y = height * 0.61;
  const s = Math.max(0.7, Math.min(1.15, width / 900));
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = "#754a35";
  ctx.fillRect(-42, -30, 84, 55);
  ctx.fillStyle = "#5d3929";
  ctx.beginPath();
  ctx.moveTo(-52, -30);
  ctx.lineTo(0, -64);
  ctx.lineTo(52, -30);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#f1c56a";
  ctx.fillRect(-10, -14, 20, 39);
  ctx.fillStyle = "#ffd979";
  ctx.fillRect(-31, -15, 13, 13);
  ctx.fillRect(18, -15, 13, 13);
  ctx.fillStyle = "#fff";
  ctx.fillRect(-43, -34, 86, 7);
  ctx.restore();
}

function drawItem(item) {
  ctx.save();
  ctx.translate(item.x, item.y);
  ctx.rotate(item.rotation);

  if (item.type === "gift") {
    ctx.shadowColor = "rgba(92,44,45,.18)";
    ctx.shadowBlur = 8;
    ctx.fillStyle = "#b92b38";
    roundedRect(-23, -20, 46, 42, 6);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#f2cd67";
    ctx.fillRect(-5, -20, 10, 42);
    ctx.fillRect(-23, -5, 46, 8);
    ctx.strokeStyle = "#f8dda1";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(-8, -22, 9, 0.2, Math.PI * 1.1);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(8, -22, 9, Math.PI * 1.1, Math.PI * 1.8);
    ctx.stroke();
  } else if (item.type === "snow") {
    ctx.save();
    ctx.shadowColor = "rgba(190,235,245,.9)";
    ctx.shadowBlur = 10;
    ctx.strokeStyle = "#eefcff";
    ctx.fillStyle = "rgba(255,255,255,.96)";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    for (let arm = 0; arm < 6; arm++) {
      ctx.save();
      ctx.rotate((arm * Math.PI) / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -22);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(-7, -18);
      ctx.moveTo(0, -14);
      ctx.lineTo(7, -18);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -21);
      ctx.lineTo(-5, -25);
      ctx.moveTo(0, -21);
      ctx.lineTo(5, -25);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  } else if (item.type === "grinch") {
    ctx.shadowColor = "rgba(37,68,31,.35)";
    ctx.shadowBlur = 8;
    ctx.fillStyle = "#58a84d";
    ctx.beginPath();
    ctx.ellipse(0, 2, 24, 21, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#79c263";
    ctx.beginPath();
    ctx.moveTo(-18, -14);
    ctx.quadraticCurveTo(-12, -29, -4, -19);
    ctx.quadraticCurveTo(5, -31, 13, -17);
    ctx.lineTo(18, -12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.ellipse(-9, -4, 7, 4, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(9, -4, 7, 4, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#202521";
    ctx.beginPath();
    ctx.arc(-8, -4, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(8, -4, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#31552b";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-15, -13);
    ctx.quadraticCurveTo(-8, -17, -3, -12);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(15, -13);
    ctx.quadraticCurveTo(8, -17, 3, -12);
    ctx.stroke();
    ctx.fillStyle = "#35612f";
    ctx.beginPath();
    ctx.moveTo(-5, 5);
    ctx.quadraticCurveTo(0, 12, 5, 5);
    ctx.quadraticCurveTo(0, 1, -5, 5);
    ctx.fill();
    ctx.strokeStyle = "#9a2c32";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 11, 11, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  } else if (item.type === "bear") {
    ctx.shadowColor = "rgba(92,65,38,.25)";
    ctx.shadowBlur = 7;
    ctx.fillStyle = "#b98a5b";
    ctx.beginPath();
    ctx.arc(-14, -16, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(14, -16, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, 4, 19, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#d3ae82";
    ctx.beginPath();
    ctx.ellipse(0, -9, 14, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, 5, 11, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#3a3028";
    ctx.beginPath();
    ctx.arc(-7, -11, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(7, -11, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -5, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.type === "car") {
    ctx.shadowColor = "rgba(40,70,90,.25)";
    ctx.shadowBlur = 7;
    ctx.fillStyle = "#e04b55";
    roundedRect(-24, -12, 48, 24, 7);
    ctx.fill();
    ctx.fillStyle = "#4d91aa";
    ctx.beginPath();
    ctx.moveTo(-12, -12);
    ctx.lineTo(-5, -23);
    ctx.lineTo(12, -23);
    ctx.lineTo(18, -12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#bde1ef";
    ctx.beginPath();
    ctx.moveTo(-7, -15);
    ctx.lineTo(-2, -20);
    ctx.lineTo(3, -20);
    ctx.lineTo(3, -14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#f1c84c";
    ctx.fillRect(17, -8, 5, 5);
    ctx.fillStyle = "#2f3534";
    ctx.beginPath();
    ctx.arc(-14, 11, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(14, 11, 7, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.type === "doll") {
    ctx.shadowColor = "rgba(130,80,90,.22)";
    ctx.shadowBlur = 7;
    ctx.fillStyle = "#f2c4a5";
    ctx.beginPath();
    ctx.arc(0, -14, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#7a4a34";
    ctx.beginPath();
    ctx.arc(0, -16, 13, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#d95f79";
    ctx.beginPath();
    ctx.moveTo(-14, -2);
    ctx.lineTo(14, -2);
    ctx.lineTo(18, 20);
    ctx.lineTo(-18, 20);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.fillRect(-13, 5, 26, 5);
    ctx.fillStyle = "#f2c4a5";
    ctx.fillRect(-20, 0, 7, 18);
    ctx.fillRect(13, 0, 7, 18);
    ctx.fillStyle = "#5b3e35";
    ctx.beginPath();
    ctx.arc(-4, -15, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(4, -15, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPlayer() {
  ctx.save();
  ctx.translate(player.x, player.y);

  ctx.save();
  ctx.translate(-4, 62);
  ctx.rotate(-0.12);
  ctx.fillStyle = "#8d5a32";
  ctx.beginPath();
  ctx.ellipse(0, 30, 31, 38, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#b47a43";
  ctx.beginPath();
  ctx.arc(-5, 14, 19, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#60402b";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-14, 1);
  ctx.quadraticCurveTo(8, -15, 25, 2);
  ctx.stroke();
  ctx.restore();

  ctx.shadowColor = "rgba(104,42,31,.22)";
  ctx.shadowBlur = 12;
  ctx.fillStyle = "#8e202b";
  roundedRect(36, 57, 108, 66, 28);
  ctx.fill();
  ctx.fillStyle = "#c7343e";
  roundedRect(28, 51, 124, 65, 30);
  ctx.fill();

  ctx.fillStyle = "#f8f4e8";
  ctx.beginPath();
  ctx.moveTo(39, 64);
  ctx.quadraticCurveTo(90, 43, 141, 64);
  ctx.quadraticCurveTo(132, 76, 90, 78);
  ctx.quadraticCurveTo(48, 76, 39, 64);
  ctx.fill();
  ctx.fillRect(83, 58, 14, 52);
  ctx.fillStyle = "#202925";
  ctx.fillRect(80, 82, 20, 11);
  ctx.fillStyle = "#e5b83e";
  ctx.fillRect(83, 85, 14, 5);

  ctx.fillStyle = "#1a3f32";
  ctx.beginPath();
  ctx.ellipse(25, 91, 17, 24, -0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(155, 91, 17, 24, 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fffaf0";
  ctx.beginPath();
  ctx.ellipse(21, 108, 22, 9, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(159, 108, 22, 9, 0.15, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#f2c79f";
  ctx.beginPath();
  ctx.arc(90, 38, 35, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#fffaf0";
  ctx.beginPath();
  ctx.ellipse(90, 74, 38, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(56, 52);
  ctx.quadraticCurveTo(64, 93, 90, 94);
  ctx.quadraticCurveTo(116, 93, 124, 52);
  ctx.quadraticCurveTo(107, 68, 90, 69);
  ctx.quadraticCurveTo(73, 68, 56, 52);
  ctx.fill();

  ctx.fillStyle = "#b92732";
  ctx.beginPath();
  ctx.moveTo(58, 31);
  ctx.quadraticCurveTo(64, -13, 104, -8);
  ctx.quadraticCurveTo(130, -4, 128, 24);
  ctx.quadraticCurveTo(98, 10, 58, 31);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(125, 29, 14, 10, -0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.ellipse(90, 20, 38, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(123, -2, 13, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#2c342f";
  ctx.beginPath();
  ctx.arc(78, 38, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(102, 38, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#dfaa86";
  ctx.beginPath();
  ctx.arc(90, 47, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "rgba(92,48,38,.28)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(68, 31);
  ctx.quadraticCurveTo(78, 27, 84, 31);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(96, 31);
  ctx.quadraticCurveTo(102, 27, 112, 31);
  ctx.stroke();

  ctx.fillStyle = "rgba(220,128,112,.45)";
  ctx.beginPath();
  ctx.ellipse(64, 48, 8, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(116, 48, 8, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.ellipse(82, 61, 13, 5, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(98, 61, 13, 5, 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#f2c94f";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(51, 58);
  ctx.lineTo(129, 58);
  ctx.stroke();

  ctx.restore();
}

startButton.addEventListener("click", startGame);
restartButton.addEventListener("click", startGame);

window.addEventListener("resize", resize);
window.addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") keys.left = true;
  if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") keys.right = true;
});
window.addEventListener("keyup", (e) => {
  if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") keys.left = false;
  if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") keys.right = false;
});

function bindControl(button, direction) {
  button.addEventListener("pointerdown", (e) => {
    button.setPointerCapture(e.pointerId);
    keys[direction] = true;
  });
  button.addEventListener("pointerup", () => (keys[direction] = false));
  button.addEventListener("pointercancel", () => (keys[direction] = false));
}
bindControl(document.getElementById("leftButton"), "left");
bindControl(document.getElementById("rightButton"), "right");

canvas.addEventListener("pointermove", (e) => {
  if (!running) return;
  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  player.x = Math.max(
    8,
    Math.min(width - player.width - 8, x - player.width / 2),
  );
});

resize();
draw();
