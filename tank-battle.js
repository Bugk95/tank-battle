/**
 * 坦克大战 - Tank Battle
 * 一个完整的 HTML5 Canvas 坦克大战游戏
 */

// ========== 游戏常量 ==========
const CELL_SIZE = 40;
const COLS = 13;
const ROWS = 13;
const CANVAS_SIZE = COLS * CELL_SIZE;

const TILE = {
    EMPTY: 0,
    BRICK: 1,
    STEEL: 2,
    WATER: 3,
    GRASS: 4,
    BASE: 5
};

const DIR = {
    UP: 0,
    RIGHT: 1,
    DOWN: 2,
    LEFT: 3
};

const TANK_SPEED = 2;
const BULLET_SPEED = 5;
const ENEMY_SPEED = 1;

// ========== 颜色配置 ==========
const COLORS = {
    brick: '#c0392b',
    brickDark: '#922b21',
    steel: '#7f8c8d',
    steelLight: '#bdc3c7',
    water: '#2980b9',
    grass: '#27ae60',
    base: '#e74c3c',
    baseEagle: '#f1c40f',
    player: '#3498db',
    enemy1: '#e74c3c',
    enemy2: '#9b59b6',
    enemy3: '#e67e22',
    bullet: '#ecf0f1'
};

// ========== 关卡地图 (0=空, 1=砖墙, 2=钢墙, 3=水, 4=草, 5=基地) ==========
const LEVELS = [
    [
        [0,0,0,0,0,0,0,0,0,0,0,0,0],
        [0,1,0,1,0,1,1,1,0,1,0,1,0],
        [0,1,0,1,0,0,0,0,0,1,0,1,0],
        [0,1,0,1,0,1,1,1,0,1,0,1,0],
        [0,0,0,0,0,0,0,0,0,0,0,0,0],
        [0,1,1,0,1,2,0,2,1,0,1,1,0],
        [0,0,0,0,0,0,0,0,0,0,0,0,0],
        [0,1,0,1,1,0,1,0,1,1,0,1,0],
        [0,1,0,0,0,0,1,0,0,0,0,1,0],
        [0,1,0,1,1,0,1,0,1,1,0,1,0],
        [0,0,0,0,0,0,0,0,0,0,0,0,0],
        [0,0,0,0,0,0,5,0,0,0,0,0,0],
        [0,0,0,0,0,1,5,1,0,0,0,0,0]
    ],
    [
        [0,0,0,0,0,0,0,0,0,0,0,0,0],
        [0,1,1,0,1,1,1,1,1,0,1,1,0],
        [0,1,0,0,0,0,0,0,0,0,0,1,0],
        [0,0,0,1,2,0,1,0,2,1,0,0,0],
        [0,1,0,2,0,0,1,0,0,2,0,1,0],
        [0,1,0,0,0,2,0,2,0,0,0,1,0],
        [0,1,0,1,1,0,0,0,1,1,0,1,0],
        [0,0,0,2,0,0,1,0,0,2,0,0,0],
        [0,1,0,0,0,1,1,1,0,0,0,1,0],
        [0,1,0,2,0,0,0,0,0,2,0,1,0],
        [0,1,0,0,0,1,0,1,0,0,0,1,0],
        [0,0,0,0,0,0,0,0,0,0,0,0,0],
        [0,0,0,0,0,1,5,1,0,0,0,0,0]
    ],
    [
        [0,0,0,0,0,0,0,0,0,0,0,0,0],
        [0,2,0,2,0,2,0,2,0,2,0,2,0],
        [0,2,0,0,0,0,0,0,0,0,0,2,0],
        [0,0,0,1,1,0,1,0,1,1,0,0,0],
        [0,2,0,1,0,0,0,0,0,1,0,2,0],
        [0,0,0,0,0,1,2,1,0,0,0,0,0],
        [0,2,0,1,0,2,0,2,0,1,0,2,0],
        [0,0,0,0,0,1,2,1,0,0,0,0,0],
        [0,2,0,1,0,0,0,0,0,1,0,2,0],
        [0,0,0,1,1,0,1,0,1,1,0,0,0],
        [0,2,0,0,0,0,0,0,0,0,0,2,0],
        [0,2,0,2,0,2,0,2,0,2,0,2,0],
        [0,0,0,0,0,1,5,1,0,0,0,0,0]
    ]
];

// ========== 游戏状态 ==========
let canvas, ctx;
let gameState = 'START'; // START, PLAYING, PAUSED, GAMEOVER, VICTORY
let currentLevel = 0;
let score = 0;
let lives = 3;
let enemiesToSpawn = 0;
let maxEnemiesOnField = 4;

let map = [];
let player = null;
let enemies = [];
let bullets = [];
let explosions = [];
let particles = [];

let keys = {};
let spawnTimer = 0;
let spawnInterval = 180;

// ========== 获取DOM元素 ==========
function getEl(id) { return document.getElementById(id); }

// ========== 工具函数 ==========
function rectIntersect(r1, r2) {
    return r1.x < r2.x + r2.w &&
           r1.x + r1.w > r2.x &&
           r1.y < r2.y + r2.h &&
           r1.y + r1.h > r2.y;
}

function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }

function randomInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }

function copyMap(levelMap) {
    return levelMap.map(row => [...row]);
}

function cellAt(col, row) {
    if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return TILE.STEEL;
    return map[row][col];
}

function setCell(col, row, val) {
    if (col >= 0 && col < COLS && row >= 0 && row < ROWS) {
        map[row][col] = val;
    }
}

function posToCell(x, y) {
    return { col: Math.floor(x / CELL_SIZE), row: Math.floor(y / CELL_SIZE) };
}

// ========== 坦克类 ==========
class Tank {
    constructor(x, y, dir, color, isPlayer = false) {
        this.x = x;
        this.y = y;
        this.w = 36;
        this.h = 36;
        this.dir = dir;
        this.color = color;
        this.isPlayer = isPlayer;
        this.speed = isPlayer ? TANK_SPEED : ENEMY_SPEED;
        this.moveTimer = 0;
        this.shootCooldown = 0;
        this.maxShootCooldown = isPlayer ? 15 : 60;
        this.invincible = 0;
        this.hp = isPlayer ? 1 : 1;
        this.dead = false;
    }

    getHitbox() {
        return { x: this.x, y: this.y, w: this.w, h: this.h };
    }

    getMuzzlePos() {
        const cx = this.x + this.w / 2;
        const cy = this.y + this.h / 2;
        const offset = this.w / 2 + 4;
        switch (this.dir) {
            case DIR.UP: return { x: cx, y: cy - offset };
            case DIR.RIGHT: return { x: cx + offset, y: cy };
            case DIR.DOWN: return { x: cx, y: cy + offset };
            case DIR.LEFT: return { x: cx - offset, y: cy };
        }
        return { x: cx, y: cy };
    }

    move(dx, dy) {
        if (this.dead) return;
        const newX = this.x + dx;
        const newY = this.y + dy;

        // 边界检查
        if (newX < 0 || newX + this.w > CANVAS_SIZE || newY < 0 || newY + this.h > CANVAS_SIZE) {
            return;
        }

        // 碰撞检测
        const hb = { x: newX, y: newY, w: this.w, h: this.h };

        // 与其他坦克碰撞
        const allTanks = [player, ...enemies].filter(t => t && !t.dead && t !== this);
        for (const t of allTanks) {
            if (rectIntersect(hb, t.getHitbox())) return;
        }

        // 与地图碰撞
        const corners = [
            { x: newX + 2, y: newY + 2 },
            { x: newX + this.w - 2, y: newY + 2 },
            { x: newX + 2, y: newY + this.h - 2 },
            { x: newX + this.w - 2, y: newY + this.h - 2 }
        ];

        for (const c of corners) {
            const cell = posToCell(c.x, c.y);
            const tile = cellAt(cell.col, cell.row);
            if (tile === TILE.BRICK || tile === TILE.STEEL || tile === TILE.WATER) {
                return;
            }
        }

        this.x = newX;
        this.y = newY;
    }

    update() {
        if (this.dead) return;
        if (this.invincible > 0) this.invincible--;
        if (this.shootCooldown > 0) this.shootCooldown--;

        if (!this.isPlayer) {
            this.aiUpdate();
        }
    }

    aiUpdate() {
        this.moveTimer--;
        if (this.moveTimer <= 0) {
            this.dir = randomInt(0, 3);
            this.moveTimer = randomInt(30, 90);
        }

        let dx = 0, dy = 0;
        switch (this.dir) {
            case DIR.UP: dy = -this.speed; break;
            case DIR.RIGHT: dx = this.speed; break;
            case DIR.DOWN: dy = this.speed; break;
            case DIR.LEFT: dx = -this.speed; break;
        }

        const oldX = this.x, oldY = this.y;
        this.move(dx, dy);

        // 如果撞墙了，换方向
        if (this.x === oldX && this.y === oldY) {
            this.dir = randomInt(0, 3);
            this.moveTimer = randomInt(20, 60);
        }

        // 随机射击
        if (this.shootCooldown <= 0 && Math.random() < 0.02) {
            this.shoot();
        }
    }

    shoot() {
        if (this.dead || this.shootCooldown > 0) return;
        this.shootCooldown = this.maxShootCooldown;
        const muzzle = this.getMuzzlePos();
        bullets.push(new Bullet(muzzle.x, muzzle.y, this.dir, this.isPlayer));
    }

    draw(ctx) {
        if (this.dead) return;

        ctx.save();

        // 无敌闪烁
        if (this.invincible > 0 && Math.floor(this.invincible / 4) % 2 === 0) {
            ctx.globalAlpha = 0.5;
        }

        // 坦克主体阴影
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.fillRect(this.x + 3, this.y + 3, this.w, this.h);

        // 坦克主体
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x, this.y, this.w, this.h);

        // 履带
        ctx.fillStyle = '#2c3e50';
        ctx.fillRect(this.x + 2, this.y + 2, 8, this.h - 4);
        ctx.fillRect(this.x + this.w - 10, this.y + 2, 8, this.h - 4);

        // 炮塔底座
        ctx.fillStyle = '#34495e';
        const cx = this.x + this.w / 2;
        const cy = this.y + this.h / 2;
        ctx.beginPath();
        ctx.arc(cx, cy, 10, 0, Math.PI * 2);
        ctx.fill();

        // 炮管
        ctx.strokeStyle = '#2c3e50';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        const barrelLen = 18;
        switch (this.dir) {
            case DIR.UP: ctx.lineTo(cx, cy - barrelLen); break;
            case DIR.RIGHT: ctx.lineTo(cx + barrelLen, cy); break;
            case DIR.DOWN: ctx.lineTo(cx, cy + barrelLen); break;
            case DIR.LEFT: ctx.lineTo(cx - barrelLen, cy); break;
        }
        ctx.stroke();

        ctx.restore();
    }

    hit() {
        if (this.invincible > 0) return false;
        this.hp--;
        if (this.hp <= 0) {
            this.dead = true;
            createExplosion(this.x + this.w / 2, this.y + this.h / 2, this.isPlayer ? '#3498db' : '#e74c3c');
            return true;
        }
        return false;
    }
}

// ========== 子弹类 ==========
class Bullet {
    constructor(x, y, dir, isPlayer) {
        this.x = x;
        this.y = y;
        this.dir = dir;
        this.isPlayer = isPlayer;
        this.speed = BULLET_SPEED;
        this.radius = 3;
        this.dead = false;
    }

    update() {
        if (this.dead) return;

        switch (this.dir) {
            case DIR.UP: this.y -= this.speed; break;
            case DIR.RIGHT: this.x += this.speed; break;
            case DIR.DOWN: this.y += this.speed; break;
            case DIR.LEFT: this.x -= this.speed; break;
        }

        // 边界检查
        if (this.x < 0 || this.x > CANVAS_SIZE || this.y < 0 || this.y > CANVAS_SIZE) {
            this.dead = true;
            return;
        }

        // 与地图碰撞
        const cells = [
            posToCell(this.x - this.radius, this.y - this.radius),
            posToCell(this.x + this.radius, this.y - this.radius),
            posToCell(this.x - this.radius, this.y + this.radius),
            posToCell(this.x + this.radius, this.y + this.radius)
        ];

        for (const c of cells) {
            const tile = cellAt(c.col, c.row);
            if (tile === TILE.BRICK) {
                setCell(c.col, c.row, TILE.EMPTY);
                createParticles(c.col * CELL_SIZE + CELL_SIZE / 2, c.row * CELL_SIZE + CELL_SIZE / 2, COLORS.brick, 8);
                this.dead = true;
                return;
            } else if (tile === TILE.STEEL) {
                createParticles(this.x, this.y, COLORS.steel, 4);
                this.dead = true;
                return;
            } else if (tile === TILE.BASE) {
                setCell(c.col, c.row, TILE.EMPTY);
                createExplosion(c.col * CELL_SIZE + CELL_SIZE / 2, c.row * CELL_SIZE + CELL_SIZE / 2, '#e74c3c', 30);
                this.dead = true;
                gameOver();
                return;
            }
        }

        // 与坦克碰撞
        const allTanks = [player, ...enemies].filter(t => t && !t.dead);
        for (const t of allTanks) {
            if (t.isPlayer === this.isPlayer) continue;
            const hb = t.getHitbox();
            if (this.x > hb.x && this.x < hb.x + hb.w &&
                this.y > hb.y && this.y < hb.y + hb.h) {
                this.dead = true;
                if (t.hit()) {
                    if (!t.isPlayer) {
                        score += 100;
                        updateUI();
                    }
                }
                return;
            }
        }
    }

    draw(ctx) {
        if (this.dead) return;
        ctx.fillStyle = COLORS.bullet;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();

        // 子弹光晕
        ctx.fillStyle = 'rgba(255, 255, 200, 0.3)';
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius + 3, 0, Math.PI * 2);
        ctx.fill();
    }
}

// ========== 爆炸效果 ==========
class Explosion {
    constructor(x, y, color, size = 20) {
        this.x = x;
        this.y = y;
        this.color = color;
        this.size = size;
        this.life = size;
        this.maxLife = size;
        this.dead = false;
    }

    update() {
        this.life--;
        if (this.life <= 0) this.dead = true;
    }

    draw(ctx) {
        const progress = 1 - this.life / this.maxLife;
        const r = this.size * (0.2 + progress * 0.8);
        const alpha = 1 - progress;

        ctx.fillStyle = this.color;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(this.x, this.y, r, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#f1c40f';
        ctx.beginPath();
        ctx.arc(this.x, this.y, r * 0.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = 1;
    }
}

// ========== 粒子效果 ==========
class Particle {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.color = color;
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 3 + 1;
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
        this.life = randomInt(15, 30);
        this.maxLife = this.life;
        this.size = randomInt(2, 5);
        this.dead = false;
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.vx *= 0.95;
        this.vy *= 0.95;
        this.life--;
        if (this.life <= 0) this.dead = true;
    }

    draw(ctx) {
        const alpha = this.life / this.maxLife;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x - this.size / 2, this.y - this.size / 2, this.size, this.size);
        ctx.globalAlpha = 1;
    }
}

function createExplosion(x, y, color, size = 20) {
    explosions.push(new Explosion(x, y, color, size));
}

function createParticles(x, y, color, count) {
    for (let i = 0; i < count; i++) {
        particles.push(new Particle(x, y, color));
    }
}

// ========== 绘制地图 ==========
function drawMap(ctx) {
    for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLS; col++) {
            const tile = map[row][col];
            const x = col * CELL_SIZE;
            const y = row * CELL_SIZE;

            switch (tile) {
                case TILE.BRICK:
                    drawBrick(ctx, x, y);
                    break;
                case TILE.STEEL:
                    drawSteel(ctx, x, y);
                    break;
                case TILE.WATER:
                    drawWater(ctx, x, y);
                    break;
                case TILE.GRASS:
                    drawGrass(ctx, x, y);
                    break;
                case TILE.BASE:
                    drawBase(ctx, x, y);
                    break;
            }
        }
    }
}

function drawBrick(ctx, x, y) {
    ctx.fillStyle = COLORS.brick;
    ctx.fillRect(x, y, CELL_SIZE, CELL_SIZE);
    ctx.fillStyle = COLORS.brickDark;
    ctx.fillRect(x + 2, y + 2, CELL_SIZE / 2 - 2, CELL_SIZE / 2 - 2);
    ctx.fillRect(x + CELL_SIZE / 2, y + CELL_SIZE / 2, CELL_SIZE / 2 - 2, CELL_SIZE / 2 - 2);
    ctx.fillRect(x + 2, y + CELL_SIZE / 2 + 2, CELL_SIZE / 2 - 4, CELL_SIZE / 2 - 4);
    ctx.fillRect(x + CELL_SIZE / 2 + 2, y + 2, CELL_SIZE / 2 - 4, CELL_SIZE / 2 - 4);
}

function drawSteel(ctx, x, y) {
    ctx.fillStyle = COLORS.steel;
    ctx.fillRect(x, y, CELL_SIZE, CELL_SIZE);
    ctx.fillStyle = COLORS.steelLight;
    ctx.fillRect(x + 4, y + 4, CELL_SIZE - 8, CELL_SIZE - 8);
    ctx.fillStyle = COLORS.steel;
    ctx.fillRect(x + 10, y + 10, CELL_SIZE - 20, CELL_SIZE - 20);
}

function drawWater(ctx, x, y) {
    ctx.fillStyle = COLORS.water;
    ctx.fillRect(x, y, CELL_SIZE, CELL_SIZE);
    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    ctx.fillRect(x + 5, y + 8, CELL_SIZE - 15, 4);
    ctx.fillRect(x + 10, y + 20, CELL_SIZE - 20, 3);
}

function drawGrass(ctx, x, y) {
    ctx.fillStyle = COLORS.grass;
    ctx.fillRect(x, y, CELL_SIZE, CELL_SIZE);
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    for (let i = 0; i < 3; i++) {
        const gx = x + randomInt(5, CELL_SIZE - 10);
        const gy = y + randomInt(5, CELL_SIZE - 10);
        ctx.fillRect(gx, gy, 3, 8);
    }
}

function drawBase(ctx, x, y) {
    // 基地周围砖墙保护
    ctx.fillStyle = COLORS.brick;
    ctx.fillRect(x, y, CELL_SIZE, CELL_SIZE);

    // 鹰标志
    const cx = x + CELL_SIZE / 2;
    const cy = y + CELL_SIZE / 2;
    ctx.fillStyle = COLORS.baseEagle;
    ctx.beginPath();
    ctx.arc(cx, cy, 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f39c12';
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('★', cx, cy);
}

// ========== 初始化游戏 ==========
function initGame() {
    canvas = getEl('gameCanvas');
    ctx = canvas.getContext('2d');

    // 绑定按钮事件
    getEl('startBtn').addEventListener('click', startGame);
    getEl('restartBtn').addEventListener('click', startGame);
    getEl('nextLevelBtn').addEventListener('click', nextLevel);

    // 键盘事件
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    // 绘制初始画面
    draw();
}

function loadLevel(levelIndex) {
    if (levelIndex >= LEVELS.length) {
        // 通关所有关卡，回到第一关但增加难度
        currentLevel = 0;
        maxEnemiesOnField = Math.min(maxEnemiesOnField + 1, 6);
    }

    map = copyMap(LEVELS[currentLevel]);
    enemies = [];
    bullets = [];
    explosions = [];
    particles = [];

    // 玩家出生位置
    player = new Tank(4 * CELL_SIZE + 2, 12 * CELL_SIZE + 2, DIR.UP, COLORS.player, true);
    player.invincible = 120;

    // 敌人数量和配置
    enemiesToSpawn = 10 + currentLevel * 4;
    spawnTimer = 0;

    updateUI();
}

function startGame() {
    score = 0;
    lives = 3;
    currentLevel = 0;
    maxEnemiesOnField = 4;
    gameState = 'PLAYING';

    hideAllOverlays();
    loadLevel(currentLevel);
    gameLoop();
}

function nextLevel() {
    currentLevel++;
    gameState = 'PLAYING';
    hideAllOverlays();
    loadLevel(currentLevel);
}

function gameOver() {
    gameState = 'GAMEOVER';
    getEl('finalScore').textContent = score;
    showOverlay('gameOverScreen');
}

function victory() {
    gameState = 'VICTORY';
    getEl('victoryScore').textContent = score;
    showOverlay('victoryScreen');
}

function pauseGame() {
    if (gameState === 'PLAYING') {
        gameState = 'PAUSED';
        showOverlay('pauseScreen');
    } else if (gameState === 'PAUSED') {
        gameState = 'PLAYING';
        hideAllOverlays();
        gameLoop();
    }
}

function showOverlay(id) {
    hideAllOverlays();
    getEl(id).classList.remove('hidden');
}

function hideAllOverlays() {
    getEl('startScreen').classList.add('hidden');
    getEl('gameOverScreen').classList.add('hidden');
    getEl('victoryScreen').classList.add('hidden');
    getEl('pauseScreen').classList.add('hidden');
}

function updateUI() {
    getEl('lives').textContent = lives;
    getEl('score').textContent = score;
    getEl('level').textContent = currentLevel + 1;
    getEl('enemies').textContent = enemiesToSpawn + enemies.filter(e => !e.dead).length;
}

// ========== 输入处理 ==========
function onKeyDown(e) {
    keys[e.code] = true;

    if (e.code === 'Space') {
        e.preventDefault();
        if (gameState === 'PLAYING' && player && !player.dead) {
            player.shoot();
        }
    }

    if (e.code === 'KeyP') {
        pauseGame();
    }
}

function onKeyUp(e) {
    keys[e.code] = false;
}

function handlePlayerInput() {
    if (!player || player.dead) return;

    let dx = 0, dy = 0;

    if (keys['ArrowUp'] || keys['KeyW']) {
        dy = -player.speed;
        player.dir = DIR.UP;
    } else if (keys['ArrowDown'] || keys['KeyS']) {
        dy = player.speed;
        player.dir = DIR.DOWN;
    } else if (keys['ArrowLeft'] || keys['KeyA']) {
        dx = -player.speed;
        player.dir = DIR.LEFT;
    } else if (keys['ArrowRight'] || keys['KeyD']) {
        dx = player.speed;
        player.dir = DIR.RIGHT;
    }

    if (dx !== 0 || dy !== 0) {
        player.move(dx, dy);
    }
}

// ========== 游戏逻辑更新 ==========
function update() {
    if (gameState !== 'PLAYING') return;

    // 玩家输入
    handlePlayerInput();

    // 生成敌人
    spawnTimer++;
    if (spawnTimer >= spawnInterval && enemiesToSpawn > 0 && enemies.filter(e => !e.dead).length < maxEnemiesOnField) {
        spawnTimer = 0;
        const spawnX = [0, 6, 12][randomInt(0, 2)] * CELL_SIZE + 2;
        const enemyColors = [COLORS.enemy1, COLORS.enemy2, COLORS.enemy3];
        const enemy = new Tank(spawnX, 0, DIR.DOWN, enemyColors[randomInt(0, 2)], false);
        enemies.push(enemy);
        enemiesToSpawn--;
        updateUI();
    }

    // 更新坦克
    if (player) player.update();
    enemies.forEach(e => e.update());

    // 移除死亡的敌人
    const beforeCount = enemies.length;
    enemies = enemies.filter(e => !e.dead);

    // 更新子弹
    bullets.forEach(b => b.update());
    bullets = bullets.filter(b => !b.dead);

    // 更新爆炸
    explosions.forEach(e => e.update());
    explosions = explosions.filter(e => !e.dead);

    // 更新粒子
    particles.forEach(p => p.update());
    particles = particles.filter(p => !p.dead);

    // 检查玩家死亡
    if (player && player.dead) {
        lives--;
        updateUI();
        if (lives <= 0) {
            gameOver();
            return;
        } else {
            // 重生玩家
            player = new Tank(4 * CELL_SIZE + 2, 12 * CELL_SIZE + 2, DIR.UP, COLORS.player, true);
            player.invincible = 120;
        }
    }

    // 检查胜利条件
    if (enemiesToSpawn <= 0 && enemies.filter(e => !e.dead).length === 0) {
        victory();
        return;
    }
}

// ========== 渲染 ==========
function draw() {
    // 清空画布
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    // 绘制网格线（微弱）
    ctx.strokeStyle = 'rgba(255,255,255,0.03)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= COLS; i++) {
        ctx.beginPath();
        ctx.moveTo(i * CELL_SIZE, 0);
        ctx.lineTo(i * CELL_SIZE, CANVAS_SIZE);
        ctx.stroke();
    }
    for (let i = 0; i <= ROWS; i++) {
        ctx.beginPath();
        ctx.moveTo(0, i * CELL_SIZE);
        ctx.lineTo(CANVAS_SIZE, i * CELL_SIZE);
        ctx.stroke();
    }

    // 绘制地图
    drawMap(ctx);

    // 绘制坦克
    enemies.forEach(e => e.draw(ctx));
    if (player) player.draw(ctx);

    // 绘制子弹
    bullets.forEach(b => b.draw(ctx));

    // 绘制爆炸
    explosions.forEach(e => e.draw(ctx));

    // 绘制粒子
    particles.forEach(p => p.draw(ctx));
}

// ========== 游戏循环 ==========
let lastTime = 0;
function gameLoop(timestamp) {
    if (gameState !== 'PLAYING') return;

    update();
    draw();

    requestAnimationFrame(gameLoop);
}

// ========== 启动 ==========
window.addEventListener('DOMContentLoaded', initGame);
