
// ============================================
// A GRANDE FUGA DO ESQUILO
// Motor principal do jogo
// ============================================

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const W = 960;
const H = 540;
const GROUND = 450;
const WORLD = 6500;

// Elementos da interface
const startScreen = document.getElementById("startScreen");
const pauseScreen = document.getElementById("pauseScreen");
const gameOverScreen = document.getElementById("gameOverScreen");
const victoryScreen = document.getElementById("victoryScreen");

const heartsHUD = document.getElementById("hearts");
const scoreHUD = document.getElementById("score");
const acornsHUD = document.getElementById("acorns");
const bagHUD = document.getElementById("bag");

// Estado do jogo
let state = "menu";
let lastTime = 0;
let camera = 0;
let score = 0;
let collected = 0;
let lives = 3;
let particles = [];
let acorns = [];
let keys = {};
let elapsed = 0;
let shake = 0;

// Personagem principal
const squirrel = {
    x: 220,
    y: GROUND - 65,
    w: 48,
    h: 65,
    vx: 0,
    vy: 0,
    speed: 280,
    jump: 620,
    grounded: true,
    invulnerable: 0,
    facing: 1,
    frame: 0
};

// Raposa
const fox = {
    x: 65,
    y: GROUND - 55,
    w: 57,
    h: 55,
    speed: 145,
    frame: 0
};

// Plataformas
const platforms = [
    {x: 530, y: 375, w: 150},
    {x: 850, y: 330, w: 150},
    {x: 1240, y: 380, w: 170},
    {x: 1620, y: 335, w: 180},
    {x: 2040, y: 375, w: 150},
    {x: 2440, y: 320, w: 180},
    {x: 2880, y: 370, w: 180},
    {x: 3320, y: 330, w: 180},
    {x: 3750, y: 380, w: 150},
    {x: 4150, y: 320, w: 190},
    {x: 4610, y: 370, w: 160},
    {x: 5050, y: 320, w: 190},
    {x: 5550, y: 370, w: 160}
];

// Obstáculos no chão
const obstacles = [
    {x: 730, w: 40},
    {x: 1110, w: 55},
    {x: 1510, w: 45},
    {x: 1900, w: 50},
    {x: 2260, w: 55},
    {x: 2720, w: 45},
    {x: 3140, w: 55},
    {x: 3570, w: 45},
    {x: 3990, w: 55},
    {x: 4460, w: 45},
    {x: 4870, w: 55},
    {x: 5350, w: 45},
    {x: 5800, w: 55}
];

// ============================================
// GERAÇÃO DAS NOZES
// ============================================

function createAcorns() {

    acorns = [];

    for (let x = 390; x < WORLD - 250; x += 155) {

        const platform = platforms.find(p =>
            x > p.x - 15 && x < p.x + p.w
        );

        const high = platform && Math.random() > 0.45;

        acorns.push({
            x: x,
            y: high
                ? platform.y - 45
                : GROUND - 40 - Math.random() * 8,
            taken: false,
            phase: Math.random() * 6
        });
    }
}

// ============================================
// FUNÇÕES DE DESENHO
// ============================================

function roundedRect(x, y, w, h, r, color) {

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
}

function ellipse(x, y, rx, ry, color) {

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
}

// Céu
function drawSky() {

    const gradient = ctx.createLinearGradient(0, 0, 0, H);

    gradient.addColorStop(0, "#69b9d8");
    gradient.addColorStop(0.65, "#b9dfb3");
    gradient.addColorStop(1, "#e5edbb");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, W, H);

    // Sol
    ellipse(790, 85, 43, 43, "#ffe58a");

    // Nuvens
    for (let i = 0; i < 6; i++) {

        let x = ((i * 210 - camera * 0.15) % 1250 + 1250) % 1250 - 100;
        let y = 65 + (i % 3) * 55;

        ellipse(x, y, 37, 15, "#ffffff");
        ellipse(x + 23, y - 9, 30, 22, "#ffffff");
        ellipse(x + 47, y, 36, 15, "#ffffff");
    }
}

// Montanhas distantes
function drawMountains() {

    ctx.fillStyle = "#83b59a";

    for (let i = 0; i < 9; i++) {

        const x = i * 170 - (camera * 0.25) % 170;

        ctx.beginPath();
        ctx.moveTo(x - 80, 400);
        ctx.lineTo(x + 70, 175 + (i % 3) * 30);
        ctx.lineTo(x + 220, 400);
        ctx.fill();
    }
}

// Árvores no fundo
function drawTrees() {

    for (let i = 0; i < 22; i++) {

        const worldX = i * 340;
        const x = worldX - camera * 0.48;

        if (x < -100 || x > W + 100) continue;

        const y = 390;

        roundedRect(x + 25, y - 110, 22, 130, 5, "#765039");

        ellipse(x + 35, y - 145, 65, 68, "#367c4b");
        ellipse(x - 3, y - 116, 45, 48, "#4d9655");
        ellipse(x + 72, y - 120, 42, 52, "#286a3e");
    }
}

// Chão da floresta
function drawGround() {

    ctx.fillStyle = "#4d9a43";
    ctx.fillRect(0, GROUND, W, H - GROUND);

    ctx.fillStyle = "#28753b";
    ctx.fillRect(0, GROUND, W, 13);

    ctx.fillStyle = "#79512f";
    ctx.fillRect(0, GROUND + 13, W, H - GROUND);

    // Grama
    ctx.strokeStyle = "#b4d86c";
    ctx.lineWidth = 3;

    for (let i = 0; i < 90; i++) {

        let x = ((i * 47 - camera) % W + W) % W;
        let y = GROUND + 7;

        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - 3, y - 8);
        ctx.stroke();
    }

    // Pedrinhas
    for (let i = 0; i < 35; i++) {

        let x = ((i * 97 - camera * 0.9) % W + W) % W;

        ellipse(x, 492 + (i % 4) * 8, 5, 3, "#a77a51");
    }
}

// Plataformas
function drawPlatforms() {

    platforms.forEach(p => {

        let x = p.x - camera;

        if (x < -200 || x > W + 100) return;

        roundedRect(x, p.y, p.w, 17, 7, "#79502f");
        roundedRect(x, p.y - 5, p.w, 12, 6, "#4c9c43");

        ctx.strokeStyle = "#b4d86c";
        ctx.lineWidth = 2;

        ctx.beginPath();
        ctx.moveTo(x + 10, p.y - 1);
        ctx.lineTo(x + p.w - 10, p.y - 1);
        ctx.stroke();
    });
}

// Arbustos e flores
function drawDecorations() {

    for (let i = 0; i < 24; i++) {

        const worldX = i * 285 + 100;
        const x = worldX - camera;

        if (x < -60 || x > W + 60) continue;

        ellipse(x, GROUND - 12, 25, 17, "#287a3e");
        ellipse(x - 14, GROUND - 7, 18, 12, "#39964c");
        ellipse(x + 14, GROUND - 8, 17, 12, "#438d42");

        if (i % 2 === 0) {
            ellipse(x + 5, GROUND - 31, 4, 4, "#ffd46d");
        }
    }
}

// ============================================
// PERSONAGEM: ESQUILO
// ============================================

function drawSquirrel() {

    const x = squirrel.x - camera;
    const y = squirrel.y;

    ctx.save();

    ctx.translate(x + 24, y + 32);

    if (squirrel.facing < 0) {
        ctx.scale(-1, 1);
    }

    const running = Math.abs(squirrel.vx) > 10 && squirrel.grounded;
    const legMove = running ? Math.sin(squirrel.frame * 16) * 5 : 0;

    // Sombra
    ellipse(0, 34, 24, 5, "#183e2770");

    // Cauda grande
    ctx.save();
    ctx.rotate(-0.35);

    ellipse(-18, -8, 22, 29, "#a95527");
    ellipse(-22, -12, 13, 20, "#e4a05a");
    ellipse(-19, -11, 7, 13, "#f5c58c");

    ctx.restore();

    // Mochila
    roundedRect(-5, -10, 18, 26, 6, "#75502d");
    roundedRect(-7, -12, 19, 9, 5, "#b77b3b");
    roundedRect(-2, -5, 10, 13, 3, "#d9a65d");

    // Corpo
    ellipse(0, 10, 15, 21, "#b96b32");
    ellipse(2, 14, 9, 14, "#f1c28b");

    // Pernas
    ellipse(-8, 27 + legMove, 7, 5, "#75401f");
    ellipse(8, 27 - legMove, 7, 5, "#75401f");

    // Braços
    ellipse(-12, 4, 5, 11, "#a95527");
    ellipse(12, 4, 5, 11, "#b96b32");

    // Cabeça
    ellipse(0, -12, 19, 19, "#bd7038");

    // Orelhas
    ellipse(-13, -28, 8, 11, "#a95527");
    ellipse(13, -28, 8, 11, "#a95527");

    ellipse(-13, -28, 4, 6, "#e9a38b");
    ellipse(13, -28, 4, 6, "#e9a38b");

    // Focinho
    ellipse(9, -7, 9, 7, "#f4d2a4");

    // Olho
    ellipse(9, -16, 3, 4, "#252019");
    ellipse(10, -17, 1, 1, "#ffffff");

    // Nariz
    ellipse(16, -9, 3, 2.5, "#3d2419");

    // Sobrancelha
    ctx.strokeStyle = "#68391f";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(9, -23, 5, Math.PI, Math.PI * 1.7);
    ctx.stroke();

    ctx.restore();
}

// ============================================
// PERSONAGEM: RAPOSA
// ============================================

function drawFox() {

    const x = fox.x - camera;
    const y = fox.y;

    ctx.save();

    ctx.translate(x + 28, y + 27);

    // Sombra
    ellipse(0, 30, 27, 5, "#183e2770");

    // Cauda
    ctx.save();
    ctx.rotate(-0.4);

    ellipse(-23, 9, 24, 12, "#c45b25");
    ellipse(-41, 9, 8, 10, "#fff0d7");

    ctx.restore();

    // Corpo
    ellipse(0, 10, 25, 16, "#d96d2b");
    ellipse(5, 18, 14, 8, "#f6d4a0");

    // Pernas
    ellipse(-13, 25, 6, 9, "#833a21");
    ellipse(13, 25, 6, 9, "#833a21");

    // Cabeça
    ellipse(15, -10, 17, 17, "#e87932");

    // Orelhas
    ctx.fillStyle = "#a94720";

    ctx.beginPath();
    ctx.moveTo(5, -20);
    ctx.lineTo(7, -40);
    ctx.lineTo(17, -22);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(21, -23);
    ctx.lineTo(35, -38);
    ctx.lineTo(32, -15);
    ctx.fill();

    // Focinho
    ellipse(27, -5, 12, 7, "#fff0d7");

    // Olho
    ellipse(19, -14, 3, 4, "#271b17");

    // Nariz
    ellipse(38, -6, 3, 3, "#252019");

    ctx.restore();
}

// ============================================
// NOZES
// ============================================

function drawAcorns() {

    acorns.forEach(a => {

        if (a.taken) return;

        const x = a.x - camera;

        if (x < -50 || x > W + 50) return;

        const bob = Math.sin(elapsed * 3 + a.phase) * 5;

        ctx.save();

        ctx.translate(x, a.y + bob);

        // Brilho
        ctx.globalAlpha = 0.18;
        ellipse(0, 0, 22, 22, "#fff3a1");
        ctx.globalAlpha = 1;

        // Noz
        ellipse(0, 5, 10, 12, "#a45b29");

        // Chapéu
        ctx.fillStyle = "#704322";
        ctx.beginPath();
        ctx.ellipse(0, -2, 11, 5, 0, Math.PI, Math.PI * 2);
        ctx.fill();

        // Cabinho
        ctx.strokeStyle = "#644020";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, -7);
        ctx.lineTo(3, -12);
        ctx.stroke();

        ctx.restore();
    });
}

// Obstáculos
function drawObstacles() {

    obstacles.forEach(o => {

        const x = o.x - camera;

        if (x < -100 || x > W + 100) return;

        // Tronco
        roundedRect(x, GROUND - 24, o.w, 24, 9, "#8c5830");

        ctx.strokeStyle = "#d29a5e";
        ctx.lineWidth = 2;

        ctx.beginPath();
        ctx.moveTo(x + 8, GROUND - 15);
        ctx.lineTo(x + o.w - 8, GROUND - 15);
        ctx.stroke();
    });
}

// ============================================
// PARTÍCULAS
// ============================================

function addParticles(x, y, color, amount = 8) {

    for (let i = 0; i < amount; i++) {

        particles.push({
            x: x,
            y: y,
            vx: (Math.random() - 0.5) * 220,
            vy: (Math.random() - 0.7) * 180,
            life: 0.7 + Math.random() * 0.5,
            maxLife: 1.2,
            color: color,
            size: 3 + Math.random() * 4
        });
    }
}

function updateParticles(dt) {

    particles.forEach(p => {

        p.x += p.vx * dt;
        p.y += p.vy * dt;

        p.vy += 350 * dt;
        p.life -= dt;
    });

    particles = particles.filter(p => p.life > 0);
}

function drawParticles() {

    particles.forEach(p => {

        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ellipse(p.x - camera, p.y, p.size, p.size, p.color);
    });

    ctx.globalAlpha = 1;
}

// ============================================
// INTERFACE
// ============================================

function updateHUD() {

    heartsHUD.textContent =
        "❤️ ".repeat(lives) + "🖤 ".repeat(3 - lives);

    scoreHUD.textContent = String(score).padStart(6, "0");

    acornsHUD.textContent = collected;
    bagHUD.textContent = collected;
}

// ============================================
// COLISÕES
// ============================================

function rectCollision(a, b) {

    return (
        a.x < b.x + b.w &&
        a.x + a.w > b.x &&
        a.y < b.y + b.h &&
        a.y + a.h > b.y
    );
}

function damagePlayer() {

    if (squirrel.invulnerable > 0 || state !== "playing") {
        return;
    }

    lives--;

    squirrel.invulnerable = 1.7;
    squirrel.vy = -300;
    squirrel.vx = 180;

    fox.x -= 80;

    shake = 12;

    addParticles(squirrel.x + 20, squirrel.y + 20, "#ffda77", 18);

    updateHUD();

    if (lives <= 0) {
        gameOver();
    }
}

// ============================================
// MOVIMENTAÇÃO
// ============================================

function updatePlayer(dt) {

    const previousY = squirrel.y;

    let direction = 0;

    if (keys["ArrowRight"] || keys["KeyD"] || keys["right"]) {
        direction++;
    }

    if (keys["ArrowLeft"] || keys["KeyA"] || keys["left"]) {
        direction--;
    }

    squirrel.vx = direction * squirrel.speed;

    if (direction !== 0) {
        squirrel.facing = direction;
    }

    // Pulo
    if (
        (keys["Space"] || keys["ArrowUp"] ||
         keys["KeyW"] || keys["jump"]) &&
        squirrel.grounded
    ) {

        squirrel.vy = -squirrel.jump;
        squirrel.grounded = false;

        addParticles(
            squirrel.x + 20,
            squirrel.y + squirrel.h,
            "#b7d879",
            7
        );
    }

    // Gravidade
    squirrel.vy += 1600 * dt;

    squirrel.x += squirrel.vx * dt;
    squirrel.y += squirrel.vy * dt;

    squirrel.x = Math.max(0, Math.min(WORLD - 80, squirrel.x));

    squirrel.grounded = false;

    // Chão
    if (squirrel.y + squirrel.h >= GROUND) {

        squirrel.y = GROUND - squirrel.h;
        squirrel.vy = 0;
        squirrel.grounded = true;
    }

    // Plataformas
    platforms.forEach(p => {

        const wasAbove = previousY + squirrel.h <= p.y + 8;

        const overlaps =
            squirrel.x + squirrel.w > p.x &&
            squirrel.x < p.x + p.w;

        if (
            overlaps &&
            wasAbove &&
            squirrel.y + squirrel.h >= p.y &&
            squirrel.vy >= 0
        ) {

            squirrel.y = p.y - squirrel.h;
            squirrel.vy = 0;
            squirrel.grounded = true;
        }
    });

    // Animação
    squirrel.frame += dt;

    if (squirrel.invulnerable > 0) {
        squirrel.invulnerable -= dt;
    }

    // Câmera
    camera = squirrel.x - 260;
    camera = Math.max(0, Math.min(W - W, camera));
}

// ============================================
// RAPOSA PERSEGUIDORA
// ============================================

function updateFox(dt) {

    const distance = squirrel.x - fox.x;

    // A raposa acelera conforme o jogador avança
    fox.speed = 145 + (squirrel.x / WORLD) * 100;

    if (distance > 100) {
        fox.x += fox.speed * dt;
    }

    fox.frame += dt * 9;

    // Se alcançar o esquilo
    if (
        rectCollision(
            {
                x: squirrel.x + 5,
                y: squirrel.y + 5,
                w: squirrel.w - 10,
                h: squirrel.h - 10
            },
            {
                x: fox.x + 8,
                y: fox.y + 8,
                w: fox.w - 12,
                h: fox.h - 10
            }
        )
    ) {
        damagePlayer();
    }

    // Atualizar posição visual
    fox.y = GROUND - fox.h;
}

// ============================================
// COLETA DE NOZES
// ============================================

function collectAcorns() {

    acorns.forEach(a => {

        if (a.taken) return;

        const hit = rectCollision(
            {
                x: squirrel.x,
                y: squirrel.y,
                w: squirrel.w,
                h: squirrel.h
            },
            {
                x: a.x - 12,
                y: a.y - 12,
                w: 24,
                h: 30
            }
        );

        if (hit) {

            a.taken = true;

            collected++;
            score += 100;

            addParticles(a.x, a.y, "#ffd56b", 12);

            updateHUD();

            // Bônus da mochila
            if (collected % 20 === 0) {
                score += 500;
                addParticles(a.x, a.y, "#ffffff", 20);
            }
        }
    });
}

// ============================================
// COLISÃO COM OBSTÁCULOS
// ============================================

function checkObstacles() {

    obstacles.forEach(o => {

        const hit = rectCollision(
            {
                x: squirrel.x + 7,
                y: squirrel.y + 10,
                w: squirrel.w - 14,
                h: squirrel.h - 10
            },
            {
                x: o.x,
                y: GROUND - 25,
                w: o.w,
                h: 25
            }
        );

        if (hit) {
            damagePlayer();
        }
    });
}

// ============================================
// DESENHAR TUDO
// ============================================

function render() {

    ctx.save();

    if (shake > 0) {
        ctx.translate(
            (Math.random() - 0.5) * shake,
            (Math.random() - 0.5) * shake
        );
        shake *= 0.85;
    }

    drawSky();
    drawMountains();
    drawTrees();
    drawGround();
    drawPlatforms();
    drawDecorations();
    drawObstacles();
    drawAcorns();

    // Raposa e esquilo
    drawFox();

    if (
        squirrel.invulnerable <= 0 ||
        Math.floor(elapsed * 12) % 2 === 0
    ) {
        drawSquirrel();
    }

    drawParticles();

    // Linha de progresso
    ctx.fillStyle = "#173d2b99";
    roundedRect(20, 20, 160, 12, 6, "#173d2b99");

    ctx.fillStyle = "#f4c15d";
    roundedRect(
        20,
        20,
        160 * Math.min(1, squirrel.x / WORLD),
        12,
        6,
        "#f4c15d"
    );

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 11px Nunito";
    ctx.fillText("PROGRESSO DA FUGA", 20, 46);

    // Chegada
    if (squirrel.x > WORLD - 600) {
        ctx.font = "bold 25px Nunito";
        ctx.fillText("🏡 ESCONDERIJO!", 690 - camera + squirrel.x - camera, 100);
    }

    ctx.restore();
}

// ============================================
// VITÓRIA E GAME OVER
// ============================================

function gameOver() {

    state = "gameover";

    document.getElementById("finalScore").textContent = score;
    document.getElementById("finalAcorns").textContent = collected;

    gameOverScreen.classList.remove("hidden");
}

function victory() {

    state = "victory";

    document.getElementById("victoryScore").textContent = score;

    victoryScreen.classList.remove("hidden");
}

// ============================================
// LOOP DO JOGO
// ============================================

function update(dt) {

    elapsed += dt;

    updatePlayer(dt);
    updateFox(dt);

    collectAcorns();
    checkObstacles();

    updateParticles(dt);

    // Pontuação por distância
    score = Math.max(score, Math.floor(squirrel.x / 10) + collected * 100);

    updateHUD();

    // Chegada ao esconderijo
    if (squirrel.x >= WORLD - 120) {
        victory();
    }
}

function gameLoop(timestamp) {

    const dt = Math.min((timestamp - lastTime) / 1000, 0.035);

    lastTime = timestamp;

    if (state === "playing") {
        update(dt);
    }

    render();

    requestAnimationFrame(gameLoop);
}

// ============================================
// INICIAR E REINICIAR
// ============================================

function startGame() {

    score = 0;
    collected = 0;
    lives = 3;

    elapsed = 0;
    camera = 0;
    particles = [];

    squirrel.x = 220;
    squirrel.y = GROUND - squirrel.h;
    squirrel.vx = 0;
    squirrel.vy = 0;
    squirrel.grounded = true;
    squirrel.invulnerable = 0;
    squirrel.frame = 0;
    squirrel.facing = 1;

    fox.x = 65;
    fox.y = GROUND - fox.h;
    fox.speed = 145;

    createAcorns();
    updateHUD();

    keys = {};
    shake = 0;

    startScreen.classList.add("hidden");
    pauseScreen.classList.add("hidden");
    gameOverScreen.classList.add("hidden");
    victoryScreen.classList.add("hidden");

    state = "playing";
}

function togglePause() {

    if (state === "playing") {

        state = "paused";
        pauseScreen.classList.remove("hidden");

    } else if (state === "paused") {

        state = "playing";
        pauseScreen.classList.add("hidden");
        lastTime = performance.now();
    }
}

// ============================================
// EVENTOS DE TECLADO
// ============================================

document.addEventListener("keydown", event => {

    keys[event.code] = true;

    if (
        ["ArrowLeft", "ArrowRight", "ArrowUp", "Space"].includes(event.code)
    ) {
        event.preventDefault();
    }

    if (
        event.code === "KeyP" ||
        event.code === "Escape"
    ) {
        if (state === "playing" || state === "paused") {
            togglePause();
        }
    }
});

document.addEventListener("keyup", event => {
    keys[event.code] = false;
});

// ============================================
// CONTROLES PARA CELULAR
// ============================================

function mobileControl(id, key) {

    const button = document.getElementById(id);

    button.addEventListener("pointerdown", event => {
        event.preventDefault();
        keys[key] = true;
    });

    button.addEventListener("pointerup", event => {
        event.preventDefault();
        keys[key] = false;
    });

    button.addEventListener("pointerleave", () => {
        keys[key] = false;
    });

    button.addEventListener("pointercancel", () => {
        keys[key] = false;
    });
}

mobileControl("leftBtn", "left");
mobileControl("rightBtn", "right");
mobileControl("jumpBtn", "jump");

// ============================================
// BOTÕES
// ============================================

document.getElementById("startBtn").addEventListener("click", startGame);

document.getElementById("restartBtn").addEventListener("click", startGame);

document.getElementById("victoryRestartBtn").addEventListener("click", startGame);

document.getElementById("pauseBtn").addEventListener("click", togglePause);

document.getElementById("resumeBtn").addEventListener("click", togglePause);

// ============================================
// INICIALIZAÇÃO
// ============================================

createAcorns();
updateHUD();

requestAnimationFrame(gameLoop);
