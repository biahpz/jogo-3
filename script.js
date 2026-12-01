
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const W = canvas.width;
const H = canvas.height;
const GROUND = 455;
const WORLD = 3600;

const $ = id => document.getElementById(id);

const levels = [
  {
    name: "FLORESTA ENCANTADA",
    emoji: "🌳",
    sky: ["#77c9ba", "#d5edbd"],
    ground: "#75502f",
    grass: "#5b9c48",
    tree: "#286c42",
    accent: "#f4d46d",
    hazard: "🌿",
    decorations: ["🌼", "🍄", "🌱", "🌸"]
  },
  {
    name: "FLORESTA DE OUTONO",
    emoji: "🍂",
    sky: ["#e99d5d", "#f6d49a"],
    ground: "#765037",
    grass: "#b47a3d",
    tree: "#9b492d",
    accent: "#f4a340",
    hazard: "🍁",
    decorations: ["🍂", "🍄", "🌾", "🌻"]
  },
  {
    name: "MONTANHAS CONGELADAS",
    emoji: "❄️",
    sky: ["#7cb9db", "#d9eff5"],
    ground: "#627f91",
    grass: "#e8f5f5",
    tree: "#28566d",
    accent: "#a9e5f2",
    hazard: "🧊",
    decorations: ["❄️", "🌲", "💎", "☃️"]
  },
  {
    name: "FLORESTA MISTERIOSA",
    emoji: "🌙",
    sky: ["#342b61", "#795a91"],
    ground: "#3b3450",
    grass: "#6b9c70",
    tree: "#283e49",
    accent: "#d4a5ff",
    hazard: "🍄",
    decorations: ["✨", "🍄", "🌙", "💜"]
  }
];

let levelIndex = 0;
let level = levels[0];

let camera = 0;
let running = false;
let paused = false;
let gameOver = false;
let lives = 3;
let nuts = 0;
let score = 0;
let frame = 0;
let shake = 0;
let lastTime = 0;
let animationId = 0;

const keys = {
  left: false,
  right: false,
  jump: false
};

const squirrel = {
  x: 130,
  y: GROUND - 55,
  w: 42,
  h: 55,
  vx: 0,
  vy: 0,
  speed: 4.3,
  jumpPower: 13.5,
  onGround: true,
  invulnerable: 0,
  facing: 1
};

const fox = {
  x: 30,
  y: GROUND - 54,
  w: 60,
  h: 54,
  speed: 2.1
};

let platforms = [];
let hazards = [];
let collectibles = [];
let particles = [];
let decorations = [];

function random(min, max) {
  return min + Math.random() * (max - min);
}

function makeLevel() {
  platforms = [];
  hazards = [];
  collectibles = [];
  particles = [];
  decorations = [];

  // Plataformas suspensas
  for (let x = 420; x < WORLD - 300; x += 500) {
    const y = random(320, 375);
    platforms.push({
      x,
      y,
      w: random(110, 165),
      h: 18
    });
  }

  // Obstáculos
  for (let x = 580; x < WORLD - 350; x += 380) {
    hazards.push({
      x: x + random(-60, 60),
      y: GROUND - 33,
      w: 38,
      h: 33,
      type: Math.floor(random(0, 3))
    });
  }

  // Nozes no caminho
  for (let x = 250; x < WORLD - 100; x += 120) {
    collectibles.push({
      x: x + random(-25, 25),
      y: GROUND - random(55, 100),
      taken: false,
      bob: random(0, 6)
    });
  }

  // Nozes em cima de algumas plataformas
  platforms.forEach(p => {
    for (let i = 0; i < 3; i++) {
      collectibles.push({
        x: p.x + 25 + i * 32,
        y: p.y - 25,
        taken: false,
        bob: random(0, 6)
      });
    }
  });

  for (let x = 0; x < WORLD; x += 100) {
    decorations.push({
      x: x + random(-25, 25),
      y: random(410, 448),
      emoji: level.decorations[
        Math.floor(random(0, level.decorations.length))
      ],
      size: random(13, 23)
    });
  }
}

function resetLevel() {
  camera = 0;

  squirrel.x = 130;
  squirrel.y = GROUND - squirrel.h;
  squirrel.vx = 0;
  squirrel.vy = 0;
  squirrel.onGround = true;
  squirrel.invulnerable = 0;

  fox.x = 25;
  fox.y = GROUND - fox.h;

  makeLevel();
  updateHUD();
}

function updateHUD() {
  $("lives").textContent = lives;
  $("nuts").textContent = nuts;
  $("score").textContent = score;
}

function showOverlay(title, text, emoji, buttonText) {
  $("panelTitle").textContent = title;
  $("panelText").textContent = text;
  $("panelEmoji").textContent = emoji;
  $("mainButton").textContent = buttonText;
  $("overlay").classList.remove("hidden");
}

function hideOverlay() {
  $("overlay").classList.add("hidden");
}

function startGame() {
  levelIndex = 0;
  level = levels[levelIndex];
  lives = 3;
  nuts = 0;
  score = 0;
  frame = 0;
  gameOver = false;
  paused = false;
  running = true;

  resetLevel();
  $("levelLabel").textContent =
    "FASE 1 · " + level.name;

  hideOverlay();
  lastTime = performance.now();

  cancelAnimationFrame(animationId);
  animationId = requestAnimationFrame(loop);
}

function pauseGame() {
  if (!running || gameOver) return;

  paused = !paused;

  if (paused) {
    showOverlay(
      "Jogo pausado",
      "Respire um pouco! A raposa continua esperando...",
      "⏸️",
      "CONTINUAR"
    );
  } else {
    hideOverlay();
    lastTime = performance.now();
    animationId = requestAnimationFrame(loop);
  }
}

$("mainButton").addEventListener("click", () => {
  if (paused) {
    paused = false;
    hideOverlay();
    lastTime = performance.now();
    animationId = requestAnimationFrame(loop);
  } else {
    startGame();
  }
});

// Teclado
window.addEventListener("keydown", e => {
  if (["ArrowLeft", "ArrowRight", "ArrowUp", " "].includes(e.key)) {
    e.preventDefault();
  }

  if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") {
    keys.left = true;
  }

  if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") {
    keys.right = true;
  }

  if (e.key === " " || e.key === "ArrowUp" || e.key.toLowerCase() === "w") {
    if (!keys.jump) jump();
    keys.jump = true;
  }

  if (e.key === "Escape") pauseGame();
});

window.addEventListener("keyup", e => {
  if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") {
    keys.left = false;
  }

  if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") {
    keys.right = false;
  }

  if ([" ", "ArrowUp", "w"].includes(e.key)) {
    keys.jump = false;
  }
});

function bindButton(id, key) {
  const button = $(id);

  const down = e => {
    e.preventDefault();
    keys[key] = true;

    if (key === "jump") jump();
  };

  const up = e => {
    e.preventDefault();
    keys[key] = false;
  };

  button.addEventListener("pointerdown", down);
  button.addEventListener("pointerup", up);
  button.addEventListener("pointerleave", up);
  button.addEventListener("pointercancel", up);
}

bindButton("leftBtn", "left");
bindButton("rightBtn", "right");
bindButton("jumpBtn", "jump");

function jump() {
  if (!running || paused || !squirrel.onGround) return;

  squirrel.vy = -squirrel.jumpPower;
  squirrel.onGround = false;
  addParticles(squirrel.x + 20, squirrel.y + 52, "#e5d4a3", 5);
}

// Colisão retangular
function overlaps(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

function addParticles(x, y, color, amount) {
  for (let i = 0; i < amount; i++) {
    particles.push({
      x,
      y,
      vx: random(-3, 3),
      vy: random(-4, 1),
      life: random(20, 40),
      color,
      size: random(2, 5)
    });
  }
}

function updateParticles() {
  particles.forEach(p => {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.12;
    p.life--;
  });

  particles = particles.filter(p => p.life > 0);
}

function loseLife() {
  if (squirrel.invulnerable > 0) return;

  lives--;
  shake = 12;
  squirrel.invulnerable = 100;

  addParticles(
    squirrel.x + 20,
    squirrel.y + 25,
    "#ffdb7b",
    15
  );

  if (lives <= 0) {
    running = false;
    gameOver = true;

    showOverlay(
      "A raposa alcançou você!",
      "Sua aventura terminou. Que tal tentar novamente e coletar ainda mais nozes?",
      "🦊",
      "JOGAR NOVAMENTE"
    );
    return;
  }

  squirrel.x = Math.max(50, squirrel.x - 150);
  squirrel.y = GROUND - squirrel.h;
  squirrel.vx = 0;
  squirrel.vy = 0;
}

function nextLevel() {
  levelIndex++;

  if (levelIndex >= levels.length) {
    running = false;
    showOverlay(
      "Você conseguiu!",
      "O esquilo escapou da raposa e conquistou todas as florestas! Sua pontuação foi " + score + " pontos.",
      "🏆",
      "JOGAR NOVAMENTE"
    );
    return;
  }

  level = levels[levelIndex];
  resetLevel();

  $("levelLabel").textContent =
    "FASE " + (levelIndex + 1) + " · " + level.name;

  showOverlay(
    "Novo cenário!",
    "Você chegou a " + level.name.toLowerCase() + ". Prepare-se para novos desafios!",
    level.emoji,
    "CONTINUAR"
  );

  paused = true;
}

// Atualização do jogo
function update() {
  if (!running || paused) return;

  frame++;

  if (squirrel.invulnerable > 0) {
    squirrel.invulnerable--;
  }

  // Movimento
  squirrel.vx = 0;

  if (keys.left) {
    squirrel.vx = -squirrel.speed;
    squirrel.facing = -1;
  }

  if (keys.right) {
    squirrel.vx = squirrel.speed;
    squirrel.facing = 1;
  }

  squirrel.x += squirrel.vx;

  if (squirrel.x < 0) squirrel.x = 0;

  // Gravidade
  const previousY = squirrel.y;
  squirrel.vy += 0.62;
  squirrel.y += squirrel.vy;
  squirrel.onGround = false;

  // Chão
  if (squirrel.y + squirrel.h >= GROUND) {
    squirrel.y = GROUND - squirrel.h;
    squirrel.vy = 0;
    squirrel.onGround = true;
  }

  // Plataformas
  platforms.forEach(p => {
    const wasAbove = previousY + squirrel.h <= p.y + 5;
    const horizontal =
      squirrel.x + squirrel.w > p.x &&
      squirrel.x < p.x + p.w;

    if (
      wasAbove &&
      horizontal &&
      squirrel.y + squirrel.h >= p.y &&
      squirrel.vy >= 0
    ) {
      squirrel.y = p.y - squirrel.h;
      squirrel.vy = 0;
      squirrel.onGround = true;
    }
  });

  // Cair para fora do mundo
  if (squirrel.y > H + 100) {
    loseLife();
  }

  // Obstáculos
  hazards.forEach(h => {
    const obstacle = {
      x: h.x + 5,
      y: h.y + 8,
      w: h.w - 10,
      h: h.h - 8
    };

    if (overlaps(squirrel, obstacle)) {
      loseLife();
    }
  });

  // Coletar nozes
  collectibles.forEach(n => {
    if (n.taken) return;

    const nutBox = {
      x: n.x,
      y: n.y + Math.sin(frame * 0.08 + n.bob) * 5,
      w: 22,
      h: 22
    };

    if (overlaps(squirrel, nutBox)) {
      n.taken = true;
      nuts++;
      score += 100;
      addParticles(n.x + 10, n.y, "#f2c05b", 8);
      updateHUD();
    }
  });

  // Raposa perseguindo
  const distance = squirrel.x - fox.x;

  if (distance > 65) {
    fox.x += Math.min(fox.speed + levelIndex * 0.25, distance - 65);
  }

  fox.y = GROUND - fox.h + Math.sin(frame * 0.12) * 2;

  // Se a raposa alcançar o esquilo
  if (
    squirrel.x - fox.x < 45 &&
    squirrel.x > fox.x
  ) {
    loseLife();
    fox.x = Math.max(0, squirrel.x - 230);
  }

  // Câmera acompanha o personagem
  camera = squirrel.x - 300;
  camera = Math.max(0, Math.min(WORLD - W, camera));

  // Progresso
  score = Math.max(score, Math.floor(squirrel.x / 10) + nuts * 100);

  if (squirrel.x >= WORLD - 100) {
    nextLevel();
  }

  updateParticles();

  if (shake > 0) shake--;
  updateHUD();
}

// Desenho do fundo
function drawBackground() {
  const gradient = ctx.createLinearGradient(0, 0, 0, H);
  gradient.addColorStop(0, level.sky[0]);
  gradient.addColorStop(1, level.sky[1]);

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, H);

  // Sol ou lua
  ctx.globalAlpha = 0.8;
  ctx.fillStyle = level.accent;
  ctx.beginPath();
  ctx.arc(790, 95, 43, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Montanhas ao fundo
  for (let i = 0; i < 8; i++) {
    const x = i * 190 - (camera * 0.12 % 190);

    ctx.fillStyle = levelIndex === 2 ? "#a6cbd9" : "#6b9c84";
    ctx.beginPath();
    ctx.moveTo(x - 80, 350);
    ctx.lineTo(x + 65, 145 + (i % 3) * 28);
    ctx.lineTo(x + 210, 350);
    ctx.closePath();
    ctx.fill();
  }

  // Árvores distantes
  for (let i = 0; i < 18; i++) {
    const x = i * 100 - (camera * 0.3 % 100);

    ctx.fillStyle = level.tree;
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.arc(x, 320, 70, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Luzes da floresta misteriosa
  if (levelIndex === 3) {
    for (let i = 0; i < 20; i++) {
      const x = (i * 153 - camera * 0.5 % W + W) % W;
      const y = 100 + (i * 47 % 240);

      ctx.fillStyle = "#d6b8ff";
      ctx.globalAlpha = 0.5 + Math.sin(frame * 0.04 + i) * 0.4;
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

// Árvores do primeiro plano
function drawTrees() {
  for (let i = 0; i < 22; i++) {
    const worldX = i * 185 + 30;
    const x = worldX - camera * 0.72;

    if (x < -100 || x > W + 100) continue;

    const trunkHeight = 100 + (i % 3) * 22;

    ctx.fillStyle = levelIndex === 2 ? "#526e7d" : "#67452c";
    ctx.fillRect(x - 10, GROUND - trunkHeight, 20, trunkHeight);

    ctx.fillStyle = level.tree;

    for (let j = 0; j < 3; j++) {
      ctx.beginPath();
      ctx.arc(
        x + (j - 1) * 27,
        GROUND - trunkHeight - 15 - (j % 2) * 17,
        36,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }

    ctx.fillStyle = "#ffffff18";
    ctx.beginPath();
    ctx.arc(x - 13, GROUND - trunkHeight - 30, 15, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGround() {
  ctx.fillStyle = level.ground;
  ctx.fillRect(0, GROUND, W, H - GROUND);

  ctx.fillStyle = level.grass;
  ctx.fillRect(0, GROUND, W, 13);

  // Detalhes no solo
  for (let i = 0; i < 45; i++) {
    const x = (i * 47 - camera % 47 + 47) % W;
    const y = GROUND + 25 + (i % 4) * 17;

    ctx.fillStyle = "#ffffff20";
    ctx.fillRect(x, y, 4, 2);
  }

  // Decoração
  decorations.forEach(d => {
    const x = d.x - camera;

    if (x < -30 || x > W + 30) return;

    ctx.font = d.size + "px serif";
    ctx.fillText(d.emoji, x, d.y);
  });
}

function drawPlatforms() {
  platforms.forEach(p => {
    const x = p.x - camera;

    if (x < -200 || x > W + 200) return;

    ctx.fillStyle = "#4b392b";
    ctx.fillRect(x, p.y, p.w, p.h);

    ctx.fillStyle = level.grass;
    ctx.fillRect(x, p.y, p.w, 7);

    ctx.strokeStyle = "#ffffff25";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 10, p.y + 10);
    ctx.lineTo(x + p.w - 10, p.y + 10);
    ctx.stroke();
  });
}

function drawHazards() {
  hazards.forEach(h => {
    const x = h.x - camera;

    if (x < -60 || x > W + 60) return;

    if (h.type === 0) {
      // Tronco
      ctx.fillStyle = "#68452c";
      ctx.beginPath();
      ctx.roundRect(x, h.y + 10, h.w + 8, 22, 10);
      ctx.fill();

      ctx.fillStyle = "#b47d4c";
      ctx.beginPath();
      ctx.arc(x + h.w, h.y + 21, 10, 0, Math.PI * 2);
      ctx.fill();
    } else if (h.type === 1) {
      // Pedra
      ctx.fillStyle = "#687b78";
      ctx.beginPath();
      ctx.ellipse(x + 20, h.y + 22, 22, 17, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#a5b3a5";
      ctx.beginPath();
      ctx.arc(x + 12, h.y + 15, 5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Cogumelo perigoso
      ctx.fillStyle = "#f0e4c7";
      ctx.fillRect(x + 15, h.y + 14, 12, 20);

      ctx.fillStyle = "#ce514c";
      ctx.beginPath();
      ctx.arc(x + 21, h.y + 15, 20, Math.PI, 0);
      ctx.fill();

      ctx.fillStyle = "white";
      ctx.beginPath();
      ctx.arc(x + 14, h.y + 6, 4, 0, Math.PI * 2);
      ctx.arc(x + 28, h.y + 7, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function drawNuts() {
  collectibles.forEach(n => {
    if (n.taken) return;

    const x = n.x - camera;
    const y = n.y + Math.sin(frame * 0.08 + n.bob) * 5;

    if (x < -30 || x > W + 30) return;

    ctx.save();
    ctx.translate(x + 10, y + 10);
    ctx.rotate(Math.sin(frame * 0.06 + n.bob) * 0.2);

    ctx.fillStyle = "#b97832";
    ctx.beginPath();
    ctx.ellipse(0, 2, 8, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#e3ae58";
    ctx.beginPath();
    ctx.arc(0, -3, 8, Math.PI, 0);
    ctx.fill();

    ctx.strokeStyle = "#75451f";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.restore();
  });
}

// Esquilo
function drawSquirrel() {
  if (
    squirrel.invulnerable > 0 &&
    Math.floor(frame / 5) % 2 === 0
  ) return;

  const x = squirrel.x - camera;
  const y = squirrel.y;
  const run = Math.sin(frame * 0.25) * 4;

  ctx.save();
  ctx.translate(x + squirrel.w / 2, y + squirrel.h / 2);
  ctx.scale(squirrel.facing, 1);

  // Sombra
  ctx.fillStyle = "#0003";
  ctx.beginPath();
  ctx.ellipse(0, 27, 22, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cauda
  ctx.fillStyle = "#a95327";
  ctx.beginPath();
  ctx.ellipse(-21, 5 + run, 17, 23, -0.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#e4a66b";
  ctx.beginPath();
  ctx.ellipse(-26, 4 + run, 9, 14, -0.6, 0, Math.PI * 2);
  ctx.fill();

  // Corpo
  ctx.fillStyle = "#a9572c";
  ctx.beginPath();
  ctx.ellipse(0, 8, 15, 21, 0, 0, Math.PI * 2);
  ctx.fill();

  // Barriga
  ctx.fillStyle = "#f0c99a";
  ctx.beginPath();
  ctx.ellipse(3, 13, 9, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  // Mochila
  ctx.fillStyle = "#6b4829";
  ctx.beginPath();
  ctx.roundRect(-13, 0, 13, 20, 5);
  ctx.fill();

  ctx.fillStyle = "#bd8a47";
  ctx.fillRect(-11, 4, 9, 3);

  // Cabeça
  ctx.fillStyle = "#b76535";
  ctx.beginPath();
  ctx.arc(3, -13, 17, 0, Math.PI * 2);
  ctx.fill();

  // Orelhas
  ctx.beginPath();
  ctx.arc(-7, -27, 7, 0, Math.PI * 2);
  ctx.arc(14, -27, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#f3c39d";
  ctx.beginPath();
  ctx.arc(-7, -27, 3, 0, Math.PI * 2);
  ctx.arc(14, -27, 3, 0, Math.PI * 2);
  ctx.fill();

  // Focinho
  ctx.fillStyle = "#f5d6b6";
  ctx.beginPath();
  ctx.ellipse(10, -9, 10, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Olho
  ctx.fillStyle = "#231b17";
  ctx.beginPath();
  ctx.arc(10, -17, 2.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "white";
  ctx.beginPath();
  ctx.arc(11, -18, 1, 0, Math.PI * 2);
  ctx.fill();

  // Nariz
  ctx.fillStyle = "#4a2821";
  ctx.beginPath();
  ctx.arc(19, -10, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Pernas
  ctx.fillStyle = "#7c3e23";
  ctx.fillRect(-8, 23 + run, 8, 7);
  ctx.fillRect(5, 23 - run, 8, 7);

  ctx.restore();
}

// Raposa
function drawFox() {
  const x = fox.x - camera;
  const y = fox.y;
  const run = Math.sin(frame * 0.23) * 4;

  if (x < -100 || x > W + 100) return;

  ctx.save();
  ctx.translate(x + fox.w / 2, y + fox.h / 2);

  // Sombra
  ctx.fillStyle = "#0003";
  ctx.beginPath();
  ctx.ellipse(0, 26, 29, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cauda
  ctx.fillStyle = "#d66b29";
  ctx.beginPath();
  ctx.ellipse(-22, 8, 19, 12, -0.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#fff0d8";
  ctx.beginPath();
  ctx.arc(-36, 8, 7, 0, Math.PI * 2);
  ctx.fill();

  // Corpo
  ctx.fillStyle = "#d66b29";
  ctx.beginPath();
  ctx.ellipse(0, 9, 24, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cabeça
  ctx.beginPath();
  ctx.arc(16, -9, 15, 0, Math.PI * 2);
  ctx.fill();

  // Orelhas
  ctx.beginPath();
  ctx.moveTo(5, -19);
  ctx.lineTo(8, -34);
  ctx.lineTo(17, -20);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(18, -20);
  ctx.lineTo(28, -34);
  ctx.lineTo(29, -14);
  ctx.fill();

  // Focinho
  ctx.fillStyle = "#fff0d8";
  ctx.beginPath();
  ctx.ellipse(28, -4, 11, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Olho
  ctx.fillStyle = "#211914";
  ctx.beginPath();
  ctx.arc(20, -12, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Nariz
  ctx.fillStyle = "#281c19";
  ctx.beginPath();
  ctx.arc(38, -5, 3, 0, Math.PI * 2);
  ctx.fill();

  // Patas
  ctx.fillStyle = "#7f3d23";
  ctx.fillRect(-14, 19 + run, 8, 10);
  ctx.fillRect(10, 19 - run, 8, 10);

  ctx.restore();
}

function drawParticles() {
  particles.forEach(p => {
    ctx.globalAlpha = Math.max(0, p.life / 40);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x - camera, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.globalAlpha = 1;
}

function drawProgress() {
  const progress = Math.min(1, squirrel.x / WORLD);

  ctx.fillStyle = "#102b2188";
  ctx.fillRect(W / 2 - 105, 16, 210, 9);

  ctx.fillStyle = level.accent;
  ctx.fillRect(W / 2 - 105, 16, 210 * progress, 9);

  ctx.strokeStyle = "#ffffffaa";
  ctx.strokeRect(W / 2 - 105, 16, 210, 9);
}

function draw() {
  ctx.save();

  if (shake > 0) {
    ctx.translate(
      random(-shake / 2, shake / 2),
      random(-shake / 2, shake / 2)
    );
  }

  drawBackground();
  drawTrees();
  drawGround();
  drawPlatforms();
  drawHazards();
  drawNuts();
  drawParticles();

  // A raposa aparece atrás do esquilo
  drawFox();
  drawSquirrel();

  drawProgress();

  ctx.restore();
}

function loop(timestamp) {
  if (!running || paused) return;

  const delta = Math.min((timestamp - lastTime) / 16.67, 2);
  lastTime = timestamp;

  // Mantém a velocidade estável em diferentes taxas de quadros
  const steps = Math.max(1, Math.ceil(delta));

  for (let i = 0; i < steps; i++) {
    update();
    if (!running || paused) break;
  }

  draw();

  if (running && !paused) {
    animationId = requestAnimationFrame(loop);
  }
}

// Tela inicial
level = levels[0];
makeLevel();
draw();
showOverlay(
  "A Grande Fuga!",
  "Corra pela floresta, pule obstáculos, colete nozes e fuja da raposa. Você terá três vidas para completar a aventura!",
  "🐿️",
  "COMEÇAR A AVENTURA"
);

