/**
 * 坦克大战游戏 - 优化版
 * 
 * 优化内容：
 * 1. 游戏循环执行顺序优化
 * 2. 地图生成算法改进
 * 3. 碰撞检测性能优化
 * 4. 敌人AI智能提升
 * 5. 边界情况处理
 * 6. 性能优化
 * 7. 音效系统改进
 */

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const TILE_SIZE = 20;
const GRID_WIDTH = 26;
const GRID_HEIGHT = 26;
const CANVAS_WIDTH = 520;
const CANVAS_HEIGHT = 520;

const DIRECTIONS = {
    UP: { x: 0, y: -1, angle: 0, name: 'UP' },
    DOWN: { x: 0, y: 1, angle: 180, name: 'DOWN' },
    LEFT: { x: -1, y: 0, angle: 270, name: 'LEFT' },
    RIGHT: { x: 1, y: 0, angle: 90, name: 'RIGHT' }
};

const DIRECTION_NAMES = ['UP', 'DOWN', 'LEFT', 'RIGHT'];

const DIFFICULTY_SETTINGS = {
    easy: { 
        enemySpawnInterval: 3500, 
        enemySpeedMultiplier: 0.8, 
        enemyShootInterval: 2500, 
        maxEnemies: 4,
        enemyAIAggressiveness: 0.15
    },
    normal: { 
        enemySpawnInterval: 2500, 
        enemySpeedMultiplier: 1.0, 
        enemyShootInterval: 1800, 
        maxEnemies: 6,
        enemyAIAggressiveness: 0.25
    },
    hard: { 
        enemySpawnInterval: 1800, 
        enemySpeedMultiplier: 1.2, 
        enemyShootInterval: 1200, 
        maxEnemies: 8,
        enemyAIAggressiveness: 0.4
    }
};

const POWERUP_TYPES = {
    SPEED: { color: '#00ff00', duration: 6000, effect: 'speed', name: '加速' },
    SHIELD: { color: '#00ffff', duration: 10000, effect: 'shield', name: '护盾' },
    POWER: { color: '#ff00ff', duration: 8000, effect: 'power', name: '强力炮弹' },
    LIFE: { color: '#ff0000', duration: 0, effect: 'life', name: '额外生命' },
    FREEZE: { color: '#ffffff', duration: 6000, effect: 'freeze', name: '冻结' },
    BOMB: { color: '#ff6600', duration: 0, effect: 'bomb', name: '炸弹' }
};

const TILE_TYPES = {
    EMPTY: 0,
    BRICK: 1,
    STEEL: 2,
    WATER: 3,
    BUSH: 4,
    ICE: 5,
    BASE: 6,
    BASE_DESTROYED: 7
};

const SCORING = {
    basic: 100,
    fast: 200,
    heavy: 400,
    powerup: 50,
    baseBonus: 1000
};

let gameState = {
    running: false,
    paused: false,
    score: 0,
    lives: 3,
    level: 1,
    difficulty: 'normal',
    enemiesKilled: 0,
    totalEnemies: 10,
    remainingEnemies: 10,
    highScore: 0,
    isInvincible: false,
    invincibleEndTime: 0
};

let player = null;
let enemies = [];
let bullets = [];
let explosions = [];
let powerups = [];
let map = [];
let spawnPoints = [];
let playerBase = null;
let particles = [];

let keys = {
    ArrowUp: false,
    ArrowDown: false,
    ArrowLeft: false,
    ArrowRight: false,
    ' ': false
};

let lastEnemySpawnTime = 0;
let animationId = null;
let audioContext = null;
let audioInitialized = false;
let lastFrameTime = 0;
let deltaTime = 0;

class ObjectPool {
    constructor(createFn, resetFn, initialSize = 10) {
        this.createFn = createFn;
        this.resetFn = resetFn;
        this.pool = [];
        this.active = [];
        
        for (let i = 0; i < initialSize; i++) {
            this.pool.push(createFn());
        }
    }
    
    acquire(...args) {
        let obj = this.pool.pop();
        if (!obj) {
            obj = this.createFn();
        }
        this.resetFn(obj, ...args);
        this.active.push(obj);
        return obj;
    }
    
    release(obj) {
        const index = this.active.indexOf(obj);
        if (index > -1) {
            this.active.splice(index, 1);
            this.pool.push(obj);
        }
    }
    
    releaseAll() {
        this.pool.push(...this.active);
        this.active = [];
    }
    
    getActive() {
        return this.active;
    }
}

function initAudio() {
    if (audioInitialized) return;
    
    try {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
        audioInitialized = true;
    } catch (e) {
        console.log('Audio not supported');
    }
}

function playSound(type) {
    if (!audioContext || !audioInitialized) return;
    
    try {
        if (audioContext.state === 'suspended') {
            audioContext.resume();
        }
        
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        const now = audioContext.currentTime;
        
        switch(type) {
            case 'shoot':
                oscillator.type = 'square';
                oscillator.frequency.setValueAtTime(600, now);
                oscillator.frequency.exponentialRampToValueAtTime(150, now + 0.1);
                gainNode.gain.setValueAtTime(0.08, now);
                gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
                oscillator.start(now);
                oscillator.stop(now + 0.1);
                break;
            case 'explosion':
                oscillator.type = 'sawtooth';
                oscillator.frequency.setValueAtTime(150, now);
                oscillator.frequency.exponentialRampToValueAtTime(30, now + 0.4);
                gainNode.gain.setValueAtTime(0.15, now);
                gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
                oscillator.start(now);
                oscillator.stop(now + 0.4);
                break;
            case 'powerup':
                oscillator.type = 'sine';
                oscillator.frequency.setValueAtTime(400, now);
                oscillator.frequency.exponentialRampToValueAtTime(800, now + 0.15);
                oscillator.frequency.exponentialRampToValueAtTime(400, now + 0.3);
                gainNode.gain.setValueAtTime(0.1, now);
                gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
                oscillator.start(now);
                oscillator.stop(now + 0.3);
                break;
            case 'hit':
                oscillator.type = 'square';
                oscillator.frequency.setValueAtTime(80, now);
                gainNode.gain.setValueAtTime(0.08, now);
                gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
                oscillator.start(now);
                oscillator.stop(now + 0.08);
                break;
            case 'levelComplete':
                oscillator.type = 'sine';
                oscillator.frequency.setValueAtTime(523, now);
                oscillator.frequency.setValueAtTime(659, now + 0.15);
                oscillator.frequency.setValueAtTime(784, now + 0.3);
                oscillator.frequency.setValueAtTime(1047, now + 0.45);
                gainNode.gain.setValueAtTime(0.1, now);
                gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
                oscillator.start(now);
                oscillator.stop(now + 0.6);
                break;
            case 'gameOver':
                oscillator.type = 'sawtooth';
                oscillator.frequency.setValueAtTime(200, now);
                oscillator.frequency.exponentialRampToValueAtTime(50, now + 0.8);
                gainNode.gain.setValueAtTime(0.15, now);
                gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
                oscillator.start(now);
                oscillator.stop(now + 0.8);
                break;
        }
    } catch (e) {
        console.log('Audio error:', e);
    }
}

function generateMap(level) {
    map = [];
    spawnPoints = [];
    
    for (let y = 0; y < GRID_HEIGHT; y++) {
        map[y] = [];
        for (let x = 0; x < GRID_WIDTH; x++) {
            map[y][x] = TILE_TYPES.EMPTY;
        }
    }
    
    const baseCenterX = 12;
    const baseCenterY = 24;
    const playerSpawnX = 12;
    const playerSpawnY = 20;
    
    const protectedArea = new Set();
    for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
            protectedArea.add(`${baseCenterX + dx},${baseCenterY + dy}`);
        }
    }
    for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
            protectedArea.add(`${playerSpawnX + dx},${playerSpawnY + dy}`);
        }
    }
    
    for (let dy = -1; dy <= 0; dy++) {
        for (let dx = -1; dx <= 2; dx++) {
            if (dx >= 0 && dx <= 1 && dy >= 0) continue;
            const x = baseCenterX + dx;
            const y = baseCenterY + dy;
            if (x >= 0 && x < GRID_WIDTH && y >= 0 && y < GRID_HEIGHT) {
                map[y][x] = TILE_TYPES.BRICK;
            }
        }
    }
    
    const baseClearAreas = [
        { x: baseCenterX, y: baseCenterY - 1, width: 2, height: 1 }
    ];
    
    for (const area of baseClearAreas) {
        for (let dy = 0; dy < area.height; dy++) {
            for (let dx = 0; dx < area.width; dx++) {
                const x = area.x + dx;
                const y = area.y + dy;
                if (x >= 0 && x < GRID_WIDTH && y >= 0 && y < GRID_HEIGHT) {
                    map[y][x] = TILE_TYPES.EMPTY;
                    protectedArea.add(`${x},${y}`);
                }
            }
        }
    }
    
    const brickCount = Math.min(35 + level * 4, 80);
    const steelCount = Math.min(8 + level * 2, 25);
    const waterCount = Math.min(4 + level, 15);
    const bushCount = Math.min(8, 12);
    const iceCount = Math.min(2 + Math.floor(level / 2), 8);
    
    for (let i = 0; i < 15; i++) {
        const x = Math.floor(Math.random() * (GRID_WIDTH - 4)) + 2;
        const y = Math.floor(Math.random() * (GRID_HEIGHT - 8)) + 2;
        if (!protectedArea.has(`${x},${y}`) && map[y][x] === TILE_TYPES.EMPTY) {
            map[y][x] = TILE_TYPES.BRICK;
        }
    }
    
    placeTilesSafely(TILE_TYPES.BRICK, brickCount, protectedArea);
    placeTilesSafely(TILE_TYPES.STEEL, steelCount, protectedArea);
    placeTilesSafely(TILE_TYPES.WATER, waterCount, protectedArea);
    placeTilesSafely(TILE_TYPES.BUSH, bushCount, protectedArea);
    placeTilesSafely(TILE_TYPES.ICE, iceCount, protectedArea);
    
    ensurePathExists(playerSpawnX, playerSpawnY, baseCenterX, baseCenterY);
    
    map[baseCenterY][baseCenterX] = TILE_TYPES.BASE;
    map[baseCenterY][baseCenterX + 1] = TILE_TYPES.BASE;
    map[baseCenterY + 1][baseCenterX] = TILE_TYPES.BASE;
    map[baseCenterY + 1][baseCenterX + 1] = TILE_TYPES.BASE;
    
    spawnPoints = [
        { x: 0, y: 0 },
        { x: GRID_WIDTH - 2, y: 0 },
        { x: Math.floor(GRID_WIDTH / 2) - 1, y: 0 }
    ];
    
    for (const point of spawnPoints) {
        for (let dy = 0; dy < 2; dy++) {
            for (let dx = 0; dx < 2; dx++) {
                const x = point.x + dx;
                const y = point.y + dy;
                if (x >= 0 && x < GRID_WIDTH && y >= 0 && y < GRID_HEIGHT) {
                    map[y][x] = TILE_TYPES.EMPTY;
                }
            }
        }
    }
    
    playerBase = {
        x: baseCenterX * TILE_SIZE,
        y: baseCenterY * TILE_SIZE,
        width: TILE_SIZE * 2,
        height: TILE_SIZE * 2
    };
}

function placeTilesSafely(tileType, count, protectedArea) {
    let placed = 0;
    let attempts = 0;
    const maxAttempts = count * 20;
    
    while (placed < count && attempts < maxAttempts) {
        attempts++;
        const x = Math.floor(Math.random() * (GRID_WIDTH - 2)) + 1;
        const y = Math.floor(Math.random() * (GRID_HEIGHT - 6)) + 1;
        
        if (protectedArea.has(`${x},${y}`)) continue;
        if (map[y][x] !== TILE_TYPES.EMPTY) continue;
        
        map[y][x] = tileType;
        placed++;
    }
}

function ensurePathExists(startX, startY, endX, endY) {
    const pathY = Math.floor((startY + endY) / 2);
    for (let x = Math.min(startX, endX); x <= Math.max(startX, endX); x++) {
        if (x >= 0 && x < GRID_WIDTH && pathY >= 0 && pathY < GRID_HEIGHT) {
            if (map[pathY][x] === TILE_TYPES.WATER) {
                map[pathY][x] = TILE_TYPES.EMPTY;
            }
        }
    }
    
    for (let y = Math.min(startY, endY); y <= Math.max(startY, endY); y++) {
        if (startX >= 0 && startX < GRID_WIDTH && y >= 0 && y < GRID_HEIGHT) {
            if (map[y][startX] === TILE_TYPES.WATER) {
                map[y][startX] = TILE_TYPES.EMPTY;
            }
        }
    }
}

class Tank {
    constructor(x, y, direction, speed, color, isPlayer = false) {
        this.x = x;
        this.y = y;
        this.width = TILE_SIZE * 1.8;
        this.height = TILE_SIZE * 1.8;
        this.direction = direction;
        this.baseSpeed = speed;
        this.speed = speed;
        this.color = color;
        this.isPlayer = isPlayer;
        this.lastShootTime = 0;
        this.shootCooldown = isPlayer ? 350 : 1500;
        this.health = 1;
        this.maxHealth = 1;
        this.active = true;
        this.shield = false;
        this.shieldEndTime = 0;
        this.speedBoost = false;
        this.speedBoostEndTime = 0;
        this.powerShot = false;
        this.powerShotEndTime = 0;
        this.frozen = false;
        this.frozenEndTime = 0;
        this.onIce = false;
        this.velocityX = 0;
        this.velocityY = 0;
        this.moveDirection = { ...DIRECTIONS[direction] };
    }
    
    updateSpeed() {
        this.speed = this.baseSpeed;
        
        if (this.speedBoost && Date.now() < this.speedBoostEndTime) {
            this.speed *= 1.8;
        } else {
            this.speedBoost = false;
        }
        
        if (this.onIce) {
            this.speed *= 1.3;
        }
    }
    
    move(dx, dy) {
        if (this.frozen && Date.now() < this.frozenEndTime) {
            return;
        }
        this.frozen = false;
        
        this.updateSpeed();
        
        const currentSpeed = this.speed;
        
        if (this.onIce) {
            const friction = 0.92;
            this.velocityX = this.velocityX * friction + dx * currentSpeed * (1 - friction);
            this.velocityY = this.velocityY * friction + dy * currentSpeed * (1 - friction);
            
            if (Math.abs(this.velocityX) < 0.1) this.velocityX = 0;
            if (Math.abs(this.velocityY) < 0.1) this.velocityY = 0;
        } else {
            this.velocityX = dx * currentSpeed;
            this.velocityY = dy * currentSpeed;
        }
        
        const newX = this.x + this.velocityX;
        const newY = this.y + this.velocityY;
        
        if (this.canMoveTo(newX, this.y)) {
            this.x = newX;
        } else {
            this.velocityX = 0;
        }
        
        if (this.canMoveTo(this.x, newY)) {
            this.y = newY;
        } else {
            this.velocityY = 0;
        }
        
        this.checkIceTile();
        this.keepInBounds();
    }
    
    checkIceTile() {
        const centerX = Math.floor((this.x + this.width / 2) / TILE_SIZE);
        const centerY = Math.floor((this.y + this.height / 2) / TILE_SIZE);
        
        if (centerX >= 0 && centerX < GRID_WIDTH && centerY >= 0 && centerY < GRID_HEIGHT) {
            this.onIce = map[centerY][centerX] === TILE_TYPES.ICE;
        } else {
            this.onIce = false;
        }
    }
    
    keepInBounds() {
        if (this.x < 0) this.x = 0;
        if (this.x + this.width > CANVAS_WIDTH) this.x = CANVAS_WIDTH - this.width;
        if (this.y < 0) this.y = 0;
        if (this.y + this.height > CANVAS_HEIGHT) this.y = CANVAS_HEIGHT - this.height;
    }
    
    canMoveTo(newX, newY) {
        const tankRect = { 
            x: newX + 1, 
            y: newY + 1, 
            width: this.width - 2, 
            height: this.height - 2 
        };
        
        if (tankRect.x < 0 || tankRect.x + tankRect.width > CANVAS_WIDTH ||
            tankRect.y < 0 || tankRect.y + tankRect.height > CANVAS_HEIGHT) {
            return false;
        }
        
        const left = Math.floor(tankRect.x / TILE_SIZE);
        const right = Math.floor((tankRect.x + tankRect.width - 1) / TILE_SIZE);
        const top = Math.floor(tankRect.y / TILE_SIZE);
        const bottom = Math.floor((tankRect.y + tankRect.height - 1) / TILE_SIZE);
        
        for (let y = top; y <= bottom; y++) {
            for (let x = left; x <= right; x++) {
                if (x < 0 || x >= GRID_WIDTH || y < 0 || y >= GRID_HEIGHT) continue;
                
                const tile = map[y][x];
                if (tile === TILE_TYPES.BRICK || tile === TILE_TYPES.STEEL || 
                    tile === TILE_TYPES.WATER || tile === TILE_TYPES.BASE) {
                    const tileRect = {
                        x: x * TILE_SIZE,
                        y: y * TILE_SIZE,
                        width: TILE_SIZE,
                        height: TILE_SIZE
                    };
                    if (this.checkCollision(tankRect, tileRect)) {
                        return false;
                    }
                }
            }
        }
        
        const allTanks = [player, ...enemies].filter(t => t && t.active && t !== this);
        for (const tank of allTanks) {
            const otherRect = {
                x: tank.x + 1,
                y: tank.y + 1,
                width: tank.width - 2,
                height: tank.height - 2
            };
            if (this.checkCollision(tankRect, otherRect)) {
                return false;
            }
        }
        
        return true;
    }
    
    checkCollision(rect1, rect2) {
        return rect1.x < rect2.x + rect2.width &&
               rect1.x + rect1.width > rect2.x &&
               rect1.y < rect2.y + rect2.height &&
               rect1.y + rect1.height > rect2.y;
    }
    
    shoot() {
        const now = Date.now();
        if (now - this.lastShootTime < this.shootCooldown) return;
        
        this.lastShootTime = now;
        
        const bulletX = this.x + this.width / 2 - 2;
        const bulletY = this.y + this.height / 2 - 2;
        
        const power = (this.powerShot && Date.now() < this.powerShotEndTime) ? 2 : 1;
        if (!(this.powerShot && Date.now() < this.powerShotEndTime)) {
            this.powerShot = false;
        }
        
        const dir = DIRECTIONS[this.direction];
        bullets.push(new Bullet(
            bulletX + dir.x * (this.width / 2 + 5),
            bulletY + dir.y * (this.height / 2 + 5),
            this.direction,
            this.isPlayer,
            power
        ));
        
        playSound('shoot');
    }
    
    takeDamage(damage = 1) {
        if (this.shield && Date.now() < this.shieldEndTime) {
            playSound('hit');
            return false;
        }
        if (!(this.shield && Date.now() < this.shieldEndTime)) {
            this.shield = false;
        }
        
        this.health -= damage;
        if (this.health <= 0) {
            this.active = false;
            createExplosion(this.x + this.width / 2, this.y + this.height / 2, this.isPlayer ? 1.5 : 1);
            playSound('explosion');
            return true;
        }
        
        playSound('hit');
        return false;
    }
    
    update() {
        if (!this.active) return;
        
        if (this.isPlayer) {
            let moved = false;
            
            if (keys.ArrowUp) {
                this.direction = 'UP';
                this.move(0, -1);
                moved = true;
            } else if (keys.ArrowDown) {
                this.direction = 'DOWN';
                this.move(0, 1);
                moved = true;
            } else if (keys.ArrowLeft) {
                this.direction = 'LEFT';
                this.move(-1, 0);
                moved = true;
            } else if (keys.ArrowRight) {
                this.direction = 'RIGHT';
                this.move(1, 0);
                moved = true;
            }
            
            if (!moved && !this.onIce) {
                this.velocityX = 0;
                this.velocityY = 0;
            }
            
            if (keys[' ']) {
                this.shoot();
            }
        }
    }
    
    draw() {
        if (!this.active) return;
        
        ctx.save();
        
        const centerX = this.x + this.width / 2;
        const centerY = this.y + this.height / 2;
        
        ctx.translate(centerX, centerY);
        ctx.rotate(DIRECTIONS[this.direction].angle * Math.PI / 180);
        ctx.translate(-centerX, -centerY);
        
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x + 2, this.y + 2, this.width - 4, this.height - 4);
        
        ctx.fillStyle = '#222';
        ctx.fillRect(this.x, this.y, 4, this.height);
        ctx.fillRect(this.x + this.width - 4, this.y, 4, this.height);
        
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x + 1, this.y + 2, 2, 2);
        ctx.fillRect(this.x + 1, this.y + this.height - 6, 2, 2);
        ctx.fillRect(this.x + this.width - 3, this.y + 2, 2, 2);
        ctx.fillRect(this.x + this.width - 3, this.y + this.height - 6, 2, 2);
        
        ctx.fillStyle = '#333';
        ctx.beginPath();
        ctx.arc(centerX, centerY, this.width / 4, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = this.color;
        ctx.fillRect(centerX - 2, this.y + 2, 4, this.height / 2 - 2);
        
        ctx.restore();
        
        const now = Date.now();
        
        if (this.shield && now < this.shieldEndTime) {
            const pulse = Math.sin(now / 100) * 0.3 + 0.7;
            ctx.strokeStyle = `rgba(0, 255, 255, ${pulse})`;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(centerX, centerY, this.width / 2 + 8, 0, Math.PI * 2);
            ctx.stroke();
        }
        
        if (this.speedBoost && now < this.speedBoostEndTime) {
            ctx.strokeStyle = 'rgba(0, 255, 0, 0.6)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(centerX, centerY, this.width / 2 + 4, 0, Math.PI * 2);
            ctx.stroke();
        }
        
        if (this.maxHealth > 1 && this.health < this.maxHealth) {
            const healthPercent = this.health / this.maxHealth;
            ctx.fillStyle = '#333';
            ctx.fillRect(this.x, this.y - 8, this.width, 4);
            ctx.fillStyle = healthPercent > 0.5 ? '#00ff00' : healthPercent > 0.25 ? '#ffff00' : '#ff0000';
            ctx.fillRect(this.x, this.y - 8, this.width * healthPercent, 4);
        }
    }
}

class EnemyTank extends Tank {
    constructor(x, y, type) {
        const configs = {
            basic: { color: '#8B0000', speed: 1.5, health: 1 },
            fast: { color: '#FFD700', speed: 3, health: 1 },
            heavy: { color: '#4A0080', speed: 1, health: 2 }
        };
        
        const config = configs[type];
        const settings = DIFFICULTY_SETTINGS[gameState.difficulty];
        const adjustedSpeed = config.speed * settings.enemySpeedMultiplier;
        
        super(x, y, 'DOWN', adjustedSpeed, config.color, false);
        
        this.type = type;
        this.health = config.health;
        this.maxHealth = config.health;
        this.shootCooldown = settings.enemyShootInterval;
        
        this.changeDirectionInterval = 1500 + Math.random() * 2500;
        this.lastDirectionChange = Date.now();
        this.moveDirection = { x: 0, y: 1 };
        
        this.targetPlayer = false;
        this.lastPathUpdate = 0;
        this.pathUpdateInterval = 2000;
    }
    
    update() {
        if (!this.active) return;
        
        const now = Date.now();
        const settings = DIFFICULTY_SETTINGS[gameState.difficulty];
        
        if (this.frozen && now < this.frozenEndTime) {
            return;
        }
        this.frozen = false;
        
        this.updateSpeed();
        
        if (player && player.active) {
            if (Math.random() < settings.enemyAIAggressiveness * 0.01) {
                this.targetPlayer = !this.targetPlayer;
            }
            
            if (this.targetPlayer && now - this.lastPathUpdate > this.pathUpdateInterval) {
                this.updatePathToTarget();
                this.lastPathUpdate = now;
            }
        }
        
        if (now - this.lastDirectionChange > this.changeDirectionInterval) {
            if (!this.targetPlayer) {
                this.smartChangeDirection();
            }
            this.lastDirectionChange = now;
            this.changeDirectionInterval = 1500 + Math.random() * 2000;
        }
        
        if (this.shouldShoot()) {
            this.shoot();
        }
        
        const newX = this.x + this.moveDirection.x * this.speed;
        const newY = this.y + this.moveDirection.y * this.speed;
        
        if (this.canMoveTo(newX, newY)) {
            this.x = newX;
            this.y = newY;
        } else {
            this.smartChangeDirection();
        }
        
        this.keepInBounds();
    }
    
    updatePathToTarget() {
        if (!player || !player.active) return;
        
        const dx = player.x - this.x;
        const dy = player.y - this.y;
        
        let preferredDirections = [];
        
        if (Math.abs(dx) > Math.abs(dy)) {
            preferredDirections = dx > 0 ? ['RIGHT', 'DOWN', 'UP', 'LEFT'] : ['LEFT', 'DOWN', 'UP', 'RIGHT'];
        } else {
            preferredDirections = dy > 0 ? ['DOWN', 'RIGHT', 'LEFT', 'UP'] : ['UP', 'RIGHT', 'LEFT', 'DOWN'];
        }
        
        for (const dirName of preferredDirections) {
            const dir = DIRECTIONS[dirName];
            const testX = this.x + dir.x * this.speed * 5;
            const testY = this.y + dir.y * this.speed * 5;
            
            if (this.canMoveTo(testX, testY) || this.canMoveTo(this.x + dir.x, this.y + dir.y)) {
                this.direction = dirName;
                this.moveDirection = { ...dir };
                return;
            }
        }
    }
    
    smartChangeDirection() {
        const validDirections = [];
        
        for (const dirName of DIRECTION_NAMES) {
            const dir = DIRECTIONS[dirName];
            const testX = this.x + dir.x * this.speed * 3;
            const testY = this.y + dir.y * this.speed * 3;
            
            if (this.canMoveTo(testX, testY)) {
                validDirections.push(dirName);
            }
        }
        
        if (validDirections.length > 0) {
            const oppositeDir = this.getOppositeDirection(this.direction);
            const filtered = validDirections.filter(d => d !== oppositeDir);
            
            const newDirection = filtered.length > 0 
                ? filtered[Math.floor(Math.random() * filtered.length)]
                : validDirections[Math.floor(Math.random() * validDirections.length)];
            
            this.direction = newDirection;
            this.moveDirection = { ...DIRECTIONS[newDirection] };
        } else {
            this.changeDirection();
        }
    }
    
    getOppositeDirection(dir) {
        const opposites = { UP: 'DOWN', DOWN: 'UP', LEFT: 'RIGHT', RIGHT: 'LEFT' };
        return opposites[dir];
    }
    
    changeDirection() {
        const newDirection = DIRECTION_NAMES[Math.floor(Math.random() * DIRECTION_NAMES.length)];
        this.direction = newDirection;
        this.moveDirection = { ...DIRECTIONS[newDirection] };
    }
    
    shouldShoot() {
        const now = Date.now();
        if (now - this.lastShootTime < this.shootCooldown) return false;
        
        const settings = DIFFICULTY_SETTINGS[gameState.difficulty];
        const baseChance = 0.02 + settings.enemyAIAggressiveness * 0.02;
        
        if (player && player.active) {
            const dir = DIRECTIONS[this.direction];
            const playerCenterX = player.x + player.width / 2;
            const playerCenterY = player.y + player.height / 2;
            const thisCenterX = this.x + this.width / 2;
            const thisCenterY = this.y + this.height / 2;
            
            if (dir.x !== 0 && Math.abs(playerCenterY - thisCenterY) < this.height) {
                if ((dir.x > 0 && playerCenterX > thisCenterX) || 
                    (dir.x < 0 && playerCenterX < thisCenterX)) {
                    return Math.random() < baseChance * 3;
                }
            }
            
            if (dir.y !== 0 && Math.abs(playerCenterX - thisCenterX) < this.width) {
                if ((dir.y > 0 && playerCenterY > thisCenterY) || 
                    (dir.y < 0 && playerCenterY < thisCenterY)) {
                    return Math.random() < baseChance * 3;
                }
            }
        }
        
        if (this.direction === 'DOWN') {
            return Math.random() < baseChance;
        }
        
        return Math.random() < baseChance * 0.5;
    }
}

class Bullet {
    constructor(x, y, direction, isPlayerBullet, power = 1) {
        this.x = x;
        this.y = y;
        this.width = 4;
        this.height = 4;
        this.direction = direction;
        this.speed = 6;
        this.isPlayerBullet = isPlayerBullet;
        this.power = power;
        this.active = true;
        this.damage = power;
    }
    
    update() {
        this.x += DIRECTIONS[this.direction].x * this.speed;
        this.y += DIRECTIONS[this.direction].y * this.speed;
        
        if (this.x < -10 || this.x > CANVAS_WIDTH + 10 ||
            this.y < -10 || this.y > CANVAS_HEIGHT + 10) {
            this.active = false;
            return;
        }
        
        this.checkMapCollision();
        this.checkTankCollision();
        this.checkBulletCollision();
    }
    
    checkMapCollision() {
        const checkPoints = [
            { x: this.x, y: this.y },
            { x: this.x + this.width - 1, y: this.y },
            { x: this.x, y: this.y + this.height - 1 },
            { x: this.x + this.width - 1, y: this.y + this.height - 1 }
        ];
        
        for (const point of checkPoints) {
            const gridX = Math.floor(point.x / TILE_SIZE);
            const gridY = Math.floor(point.y / TILE_SIZE);
            
            if (gridX < 0 || gridX >= GRID_WIDTH || gridY < 0 || gridY >= GRID_HEIGHT) continue;
            
            const tile = map[gridY][gridX];
            
            if (tile === TILE_TYPES.BRICK) {
                this.active = false;
                if (this.power >= 1) {
                    map[gridY][gridX] = TILE_TYPES.EMPTY;
                    createExplosion(
                        gridX * TILE_SIZE + TILE_SIZE / 2, 
                        gridY * TILE_SIZE + TILE_SIZE / 2, 
                        0.6
                    );
                    playSound('explosion');
                }
                return;
            }
            
            if (tile === TILE_TYPES.STEEL) {
                this.active = false;
                if (this.power >= 2) {
                    map[gridY][gridX] = TILE_TYPES.EMPTY;
                    createExplosion(
                        gridX * TILE_SIZE + TILE_SIZE / 2, 
                        gridY * TILE_SIZE + TILE_SIZE / 2, 
                        0.8
                    );
                    playSound('explosion');
                } else {
                    playSound('hit');
                }
                return;
            }
            
            if (tile === TILE_TYPES.BASE) {
                this.active = false;
                map[gridY][gridX] = TILE_TYPES.BASE_DESTROYED;
                createExplosion(
                    gridX * TILE_SIZE + TILE_SIZE / 2, 
                    gridY * TILE_SIZE + TILE_SIZE / 2, 
                    1.2
                );
                playSound('explosion');
                
                setTimeout(() => {
                    if (gameState.running) {
                        gameOver();
                    }
                }, 800);
                return;
            }
        }
    }
    
    checkTankCollision() {
        const bulletRect = { x: this.x, y: this.y, width: this.width, height: this.height };
        
        if (this.isPlayerBullet) {
            for (let i = enemies.length - 1; i >= 0; i--) {
                const enemy = enemies[i];
                if (enemy.active && this.checkCollision(bulletRect, enemy)) {
                    this.active = false;
                    const destroyed = enemy.takeDamage(this.damage);
                    
                    if (destroyed) {
                        gameState.score += SCORING[enemy.type];
                        gameState.enemiesKilled++;
                        enemies.splice(i, 1);
                        
                        spawnPowerup(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2);
                        updateUI();
                    }
                    return;
                }
            }
        } else {
            if (player && player.active && this.checkCollision(bulletRect, player)) {
                this.active = false;
                
                if (gameState.isInvincible && Date.now() < gameState.invincibleEndTime) {
                    playSound('hit');
                    return;
                }
                
                const destroyed = player.takeDamage(this.damage);
                
                if (destroyed) {
                    gameState.lives--;
                    updateUI();
                    
                    if (gameState.lives <= 0) {
                        setTimeout(() => {
                            if (gameState.running) {
                                gameOver();
                            }
                        }, 800);
                    } else {
                        setTimeout(() => {
                            if (gameState.running && gameState.lives > 0) {
                                respawnPlayer();
                            }
                        }, 2000);
                    }
                }
            }
        }
    }
    
    checkBulletCollision() {
        const bulletRect = { x: this.x, y: this.y, width: this.width, height: this.height };
        
        for (let i = bullets.length - 1; i >= 0; i--) {
            const other = bullets[i];
            if (other !== this && other.isPlayerBullet !== this.isPlayerBullet) {
                if (this.checkCollision(bulletRect, other)) {
                    this.active = false;
                    other.active = false;
                    createExplosion(this.x + this.width / 2, this.y + this.height / 2, 0.4);
                    return;
                }
            }
        }
    }
    
    checkCollision(rect1, rect2) {
        return rect1.x < rect2.x + rect2.width &&
               rect1.x + rect1.width > rect2.x &&
               rect1.y < rect2.y + rect2.height &&
               rect1.y + rect1.height > rect2.y;
    }
    
    draw() {
        if (!this.active) return;
        
        ctx.save();
        
        ctx.fillStyle = this.isPlayerBullet ? '#FFD700' : '#FF4444';
        ctx.shadowColor = this.isPlayerBullet ? '#FFD700' : '#FF4444';
        ctx.shadowBlur = 8;
        ctx.fillRect(this.x, this.y, this.width, this.height);
        
        ctx.shadowBlur = 0;
        ctx.restore();
    }
}

class Explosion {
    constructor(x, y, scale = 1) {
        this.x = x;
        this.y = y;
        this.radius = 3 * scale;
        this.maxRadius = 25 * scale;
        this.alpha = 1;
        this.scale = scale;
        this.active = true;
        this.particles = [];
        
        const particleCount = Math.floor(8 * scale);
        for (let i = 0; i < particleCount; i++) {
            const angle = (Math.PI * 2 / particleCount) * i + Math.random() * 0.5;
            this.particles.push({
                x: this.x,
                y: this.y,
                vx: Math.cos(angle) * (2 + Math.random() * 2),
                vy: Math.sin(angle) * (2 + Math.random() * 2),
                size: 2 + Math.random() * 3,
                alpha: 1
            });
        }
    }
    
    update() {
        this.radius += 1.5 * this.scale;
        this.alpha -= 0.04;
        
        for (const p of this.particles) {
            p.x += p.vx;
            p.y += p.vy;
            p.vx *= 0.95;
            p.vy *= 0.95;
            p.alpha -= 0.03;
        }
        
        if (this.alpha <= 0) {
            this.active = false;
        }
    }
    
    draw() {
        if (!this.active) return;
        
        ctx.save();
        
        ctx.globalAlpha = this.alpha;
        
        ctx.fillStyle = '#FF6600';
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#FFFF00';
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius * 0.6, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius * 0.3, 0, Math.PI * 2);
        ctx.fill();
        
        for (const p of this.particles) {
            if (p.alpha > 0) {
                ctx.globalAlpha = p.alpha;
                ctx.fillStyle = '#FF9900';
                ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
            }
        }
        
        ctx.restore();
    }
}

class Powerup {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = TILE_SIZE;
        this.height = TILE_SIZE;
        this.active = true;
        this.spawnTime = Date.now();
        this.lifetime = 12000;
        this.blinkStartTime = this.spawnTime + 8000;
        
        const types = Object.keys(POWERUP_TYPES);
        this.type = types[Math.floor(Math.random() * types.length)];
        this.data = POWERUP_TYPES[this.type];
    }
    
    update() {
        const now = Date.now();
        
        if (now - this.spawnTime > this.lifetime) {
            this.active = false;
        }
    }
    
    shouldDraw() {
        const now = Date.now();
        if (now < this.blinkStartTime) return true;
        
        const blinkCycle = (now - this.blinkStartTime) % 300;
        return blinkCycle < 150;
    }
    
    draw() {
        if (!this.active || !this.shouldDraw()) return;
        
        const pulse = Math.sin(Date.now() / 150) * 0.3 + 0.7;
        
        ctx.save();
        ctx.globalAlpha = pulse;
        
        ctx.fillStyle = this.data.color;
        ctx.fillRect(this.x + 1, this.y + 1, this.width - 2, this.height - 2);
        
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.strokeRect(this.x + 1, this.y + 1, this.width - 2, this.height - 2);
        
        ctx.fillStyle = '#000';
        ctx.font = '12px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        
        const icons = {
            SPEED: '⚡',
            SHIELD: '🛡',
            POWER: '💥',
            LIFE: '❤',
            FREEZE: '❄',
            BOMB: '💣'
        };
        
        ctx.fillText(icons[this.type] || '?', this.x + this.width / 2, this.y + this.height / 2);
        
        ctx.restore();
    }
}

function createExplosion(x, y, scale = 1) {
    explosions.push(new Explosion(x, y, scale));
}

function spawnPowerup(x, y) {
    if (Math.random() < 0.25) {
        const gridX = Math.floor(x / TILE_SIZE);
        const gridY = Math.floor(y / TILE_SIZE);
        
        const spawnX = Math.max(0, Math.min(gridX * TILE_SIZE, CANVAS_WIDTH - TILE_SIZE));
        const spawnY = Math.max(0, Math.min(gridY * TILE_SIZE, CANVAS_HEIGHT - TILE_SIZE));
        
        powerups.push(new Powerup(spawnX, spawnY));
    }
}

function spawnEnemy() {
    if (!gameState.running || gameState.paused) return;
    
    const settings = DIFFICULTY_SETTINGS[gameState.difficulty];
    
    if (enemies.length >= settings.maxEnemies || gameState.remainingEnemies <= 0) {
        return;
    }
    
    const now = Date.now();
    if (now - lastEnemySpawnTime < settings.enemySpawnInterval) {
        return;
    }
    
    for (const point of spawnPoints) {
        const x = point.x * TILE_SIZE;
        const y = point.y * TILE_SIZE;
        
        const spawnRect = { x, y, width: TILE_SIZE * 1.8, height: TILE_SIZE * 1.8 };
        let canSpawn = true;
        
        const allTanks = [player, ...enemies].filter(t => t && t.active);
        for (const tank of allTanks) {
            if (checkCollision(spawnRect, tank)) {
                canSpawn = false;
                break;
            }
        }
        
        for (const bullet of bullets) {
            if (checkCollision(spawnRect, bullet)) {
                canSpawn = false;
                break;
            }
        }
        
        if (canSpawn) {
            const types = ['basic', 'basic', 'basic', 'fast'];
            if (gameState.level >= 3) types.push('heavy');
            if (gameState.level >= 5) types.push('fast', 'heavy');
            
            const type = types[Math.floor(Math.random() * types.length)];
            
            const enemy = new EnemyTank(x, y, type);
            enemies.push(enemy);
            
            gameState.remainingEnemies--;
            lastEnemySpawnTime = now;
            updateUI();
            break;
        }
    }
}

function checkCollision(rect1, rect2) {
    if (!rect1 || !rect2) return false;
    return rect1.x < rect2.x + rect2.width &&
           rect1.x + rect1.width > rect2.x &&
           rect1.y < rect2.y + rect2.height &&
           rect1.y + rect1.height > rect2.y;
}

function updateBullets() {
    for (let i = bullets.length - 1; i >= 0; i--) {
        bullets[i].update();
        
        if (!bullets[i].active) {
            bullets.splice(i, 1);
        }
    }
}

function updatePowerups() {
    if (!player || !player.active) return;
    
    for (let i = powerups.length - 1; i >= 0; i--) {
        const powerup = powerups[i];
        powerup.update();
        
        if (!powerup.active) {
            powerups.splice(i, 1);
            continue;
        }
        
        if (checkCollision(player, powerup)) {
            applyPowerup(powerup);
            powerup.active = false;
            powerups.splice(i, 1);
            playSound('powerup');
            
            gameState.score += SCORING.powerup;
            updateUI();
        }
    }
}

function applyPowerup(powerup) {
    const now = Date.now();
    
    switch (powerup.data.effect) {
        case 'speed':
            player.speedBoost = true;
            player.speedBoostEndTime = now + powerup.data.duration;
            break;
        case 'shield':
            player.shield = true;
            player.shieldEndTime = now + powerup.data.duration;
            break;
        case 'power':
            player.powerShot = true;
            player.powerShotEndTime = now + powerup.data.duration;
            break;
        case 'life':
            gameState.lives = Math.min(gameState.lives + 1, 5);
            updateUI();
            break;
        case 'freeze':
            for (const enemy of enemies) {
                enemy.frozen = true;
                enemy.frozenEndTime = now + powerup.data.duration;
            }
            break;
        case 'bomb':
            for (let i = enemies.length - 1; i >= 0; i--) {
                const enemy = enemies[i];
                if (enemy.active) {
                    createExplosion(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, 1.2);
                    gameState.score += SCORING[enemy.type];
                    gameState.enemiesKilled++;
                    enemies.splice(i, 1);
                }
            }
            playSound('explosion');
            updateUI();
            break;
    }
}

function updateExplosions() {
    for (let i = explosions.length - 1; i >= 0; i--) {
        explosions[i].update();
        
        if (!explosions[i].active) {
            explosions.splice(i, 1);
        }
    }
}

function updateEnemies() {
    for (const enemy of enemies) {
        enemy.update();
    }
    
    enemies = enemies.filter(e => e.active);
}

function checkLevelComplete() {
    if (!gameState.running || gameState.paused) return;
    
    if (gameState.remainingEnemies <= 0 && enemies.length === 0) {
        levelComplete();
    }
}

function drawMap() {
    if (!map || map.length === 0) return;
    
    const now = Date.now();
    
    for (let y = 0; y < GRID_HEIGHT; y++) {
        if (!map[y]) continue;
        
        for (let x = 0; x < GRID_WIDTH; x++) {
            const tile = map[y][x];
            if (tile === TILE_TYPES.EMPTY) continue;
            
            const px = x * TILE_SIZE;
            const py = y * TILE_SIZE;
            
            switch (tile) {
                case TILE_TYPES.BRICK:
                    ctx.fillStyle = '#8B4513';
                    ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
                    ctx.fillStyle = '#A0522D';
                    for (let i = 0; i < 4; i++) {
                        for (let j = 0; j < 4; j++) {
                            if ((i + j) % 2 === 0) {
                                ctx.fillRect(px + i * 5, py + j * 5, 5, 5);
                            }
                        }
                    }
                    break;
                    
                case TILE_TYPES.STEEL:
                    ctx.fillStyle = '#708090';
                    ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
                    ctx.fillStyle = '#A9A9A9';
                    ctx.fillRect(px + 2, py + 2, TILE_SIZE - 4, TILE_SIZE - 4);
                    ctx.fillStyle = '#C0C0C0';
                    ctx.fillRect(px + 4, py + 4, TILE_SIZE - 8, 3);
                    ctx.fillRect(px + 4, py + 13, TILE_SIZE - 8, 3);
                    break;
                    
                case TILE_TYPES.WATER:
                    ctx.fillStyle = '#1E90FF';
                    ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
                    ctx.fillStyle = '#00BFFF';
                    const waveOffset = (now / 200) % 20;
                    for (let i = 0; i < 3; i++) {
                        const wx = (px + i * 7 + waveOffset) % (TILE_SIZE - 5);
                        ctx.fillRect(wx, py + 5 + i * 5, 5, 2);
                    }
                    break;
                    
                case TILE_TYPES.BUSH:
                    ctx.fillStyle = '#228B22';
                    ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
                    ctx.fillStyle = '#32CD32';
                    ctx.fillRect(px + 3, py + 2, 4, 6);
                    ctx.fillRect(px + 8, py + 4, 4, 8);
                    ctx.fillRect(px + 13, py + 3, 4, 7);
                    ctx.fillStyle = '#228B22';
                    ctx.fillRect(px + 1, py + 8, 3, 4);
                    ctx.fillRect(px + 15, py + 10, 4, 5);
                    break;
                    
                case TILE_TYPES.ICE:
                    ctx.fillStyle = '#E0FFFF';
                    ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
                    ctx.fillStyle = '#FFFFFF';
                    ctx.globalAlpha = 0.5;
                    ctx.fillRect(px + 2, py + 2, 6, 3);
                    ctx.fillRect(px + 12, py + 8, 5, 2);
                    ctx.fillRect(px + 5, py + 14, 4, 2);
                    ctx.globalAlpha = 1;
                    break;
                    
                case TILE_TYPES.BASE:
                    ctx.fillStyle = '#FFD700';
                    ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
                    ctx.fillStyle = '#FFA500';
                    ctx.fillRect(px + 3, py + 3, TILE_SIZE - 6, TILE_SIZE - 6);
                    ctx.fillStyle = '#FFD700';
                    ctx.font = '12px Arial';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText('🏠', px + TILE_SIZE / 2, py + TILE_SIZE / 2);
                    break;
                    
                case TILE_TYPES.BASE_DESTROYED:
                    ctx.fillStyle = '#333';
                    ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
                    ctx.fillStyle = '#555';
                    for (let i = 0; i < 6; i++) {
                        const bx = px + Math.random() * (TILE_SIZE - 4);
                        const by = py + Math.random() * (TILE_SIZE - 4);
                        ctx.fillRect(bx, by, 4, 4);
                    }
                    break;
            }
        }
    }
}

function draw() {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    
    drawMap();
    
    for (const powerup of powerups) {
        powerup.draw();
    }
    
    const sortedTanks = [...enemies, player].filter(t => t && t.active).sort((a, b) => {
        const aOnBush = isOnBush(a);
        const bOnBush = isOnBush(b);
        if (aOnBush && !bOnBush) return -1;
        if (!aOnBush && bOnBush) return 1;
        return 0;
    });
    
    for (const tank of sortedTanks) {
        if (!isOnBush(tank)) {
            tank.draw();
        }
    }
    
    for (const bullet of bullets) {
        bullet.draw();
    }
    
    for (const tank of sortedTanks) {
        if (isOnBush(tank)) {
            ctx.globalAlpha = 0.6;
            tank.draw();
            ctx.globalAlpha = 1;
        }
    }
    
    for (const explosion of explosions) {
        explosion.draw();
    }
    
    if (gameState.isInvincible && Date.now() < gameState.invincibleEndTime && player && player.active) {
        const blink = (Date.now() % 200) < 100;
        if (blink) {
            ctx.globalAlpha = 0.5;
            ctx.fillStyle = '#00FFFF';
            ctx.fillRect(player.x - 2, player.y - 2, player.width + 4, player.height + 4);
            ctx.globalAlpha = 1;
        }
    }
}

function isOnBush(tank) {
    if (!tank) return false;
    
    const centerX = Math.floor((tank.x + tank.width / 2) / TILE_SIZE);
    const centerY = Math.floor((tank.y + tank.height / 2) / TILE_SIZE);
    
    if (centerX >= 0 && centerX < GRID_WIDTH && centerY >= 0 && centerY < GRID_HEIGHT) {
        return map[centerY][centerX] === TILE_TYPES.BUSH;
    }
    return false;
}

function gameLoop() {
    const now = Date.now();
    deltaTime = now - lastFrameTime;
    lastFrameTime = now;
    
    if (!gameState.running) {
        draw();
        animationId = requestAnimationFrame(gameLoop);
        return;
    }
    
    if (gameState.paused) {
        draw();
        animationId = requestAnimationFrame(gameLoop);
        return;
    }
    
    if (gameState.isInvincible && now >= gameState.isInvincibleEndTime) {
        gameState.isInvincible = false;
    }
    
    if (player) {
        player.update();
    }
    
    spawnEnemy();
    updateEnemies();
    updateBullets();
    updatePowerups();
    updateExplosions();
    checkLevelComplete();
    
    draw();
    
    animationId = requestAnimationFrame(gameLoop);
}

function updateUI() {
    const scoreEl = document.getElementById('score');
    const livesEl = document.getElementById('lives');
    const levelEl = document.getElementById('level');
    const enemiesEl = document.getElementById('enemies');
    
    if (scoreEl) scoreEl.textContent = gameState.score;
    if (livesEl) livesEl.textContent = gameState.lives;
    if (levelEl) levelEl.textContent = gameState.level;
    if (enemiesEl) enemiesEl.textContent = gameState.remainingEnemies + enemies.length;
}

function respawnPlayer() {
    if (gameState.lives <= 0 || !gameState.running) return;
    
    const spawnX = 12 * TILE_SIZE;
    const spawnY = 20 * TILE_SIZE;
    
    const spawnRect = { x: spawnX, y: spawnY, width: TILE_SIZE * 1.8, height: TILE_SIZE * 1.8 };
    
    for (let y = 19; y <= 21; y++) {
        for (let x = 11; x <= 13; x++) {
            if (x >= 0 && x < GRID_WIDTH && y >= 0 && y < GRID_HEIGHT) {
                if (map[y][x] === TILE_TYPES.BRICK) {
                    map[y][x] = TILE_TYPES.EMPTY;
                }
            }
        }
    }
    
    player = new Tank(spawnX, spawnY, 'UP', 2, '#4169E1', true);
    player.active = true;
    
    gameState.isInvincible = true;
    gameState.invincibleEndTime = Date.now() + 3000;
}

function startGame() {
    initAudio();
    
    if (audioContext && audioContext.state === 'suspended') {
        audioContext.resume();
    }
    
    const savedHighScore = localStorage.getItem('tankBattleHighScore');
    if (savedHighScore) {
        gameState.highScore = parseInt(savedHighScore);
    }
    
    gameState = {
        running: true,
        paused: false,
        score: 0,
        lives: 3,
        level: 1,
        difficulty: gameState.difficulty,
        enemiesKilled: 0,
        totalEnemies: 10,
        remainingEnemies: 10,
        highScore: gameState.highScore,
        isInvincible: false,
        invincibleEndTime: 0
    };
    
    enemies = [];
    bullets = [];
    explosions = [];
    powerups = [];
    
    generateMap(1);
    respawnPlayer();
    
    updateUI();
    
    const startScreen = document.getElementById('startScreen');
    const gameOverScreen = document.getElementById('gameOverScreen');
    const pauseScreen = document.getElementById('pauseScreen');
    const levelCompleteScreen = document.getElementById('levelCompleteScreen');
    
    if (startScreen) startScreen.style.display = 'none';
    if (gameOverScreen) gameOverScreen.style.display = 'none';
    if (pauseScreen) pauseScreen.style.display = 'none';
    if (levelCompleteScreen) levelCompleteScreen.style.display = 'none';
    
    lastEnemySpawnTime = Date.now();
    lastFrameTime = Date.now();
    
    if (animationId) {
        cancelAnimationFrame(animationId);
    }
    gameLoop();
}

function gameOver() {
    gameState.running = false;
    
    if (gameState.score > gameState.highScore) {
        gameState.highScore = gameState.score;
        localStorage.setItem('tankBattleHighScore', gameState.score.toString());
    }
    
    playSound('gameOver');
    
    const finalScoreEl = document.getElementById('finalScore');
    const finalLevelEl = document.getElementById('finalLevel');
    const enemiesKilledEl = document.getElementById('enemiesKilled');
    const gameOverTitleEl = document.getElementById('gameOverTitle');
    const gameOverScreen = document.getElementById('gameOverScreen');
    
    if (finalScoreEl) finalScoreEl.textContent = gameState.score;
    if (finalLevelEl) finalLevelEl.textContent = gameState.level;
    if (enemiesKilledEl) enemiesKilledEl.textContent = gameState.enemiesKilled;
    if (gameOverTitleEl) {
        gameOverTitleEl.textContent = gameState.lives <= 0 ? '游戏结束' : '基地被摧毁';
    }
    if (gameOverScreen) gameOverScreen.style.display = 'flex';
}

function levelComplete() {
    gameState.paused = true;
    
    gameState.score += SCORING.baseBonus;
    
    playSound('levelComplete');
    
    const completedLevelEl = document.getElementById('completedLevel');
    const levelCompleteScreen = document.getElementById('levelCompleteScreen');
    
    if (completedLevelEl) completedLevelEl.textContent = gameState.level;
    if (levelCompleteScreen) levelCompleteScreen.style.display = 'flex';
    
    updateUI();
    
    setTimeout(() => {
        const screen = document.getElementById('levelCompleteScreen');
        if (screen) screen.style.display = 'none';
        nextLevel();
    }, 3000);
}

function nextLevel() {
    gameState.level++;
    gameState.totalEnemies = 10 + gameState.level * 2;
    gameState.remainingEnemies = gameState.totalEnemies;
    
    enemies = [];
    bullets = [];
    explosions = [];
    powerups = [];
    
    generateMap(gameState.level);
    respawnPlayer();
    
    gameState.paused = false;
    lastEnemySpawnTime = Date.now();
    
    updateUI();
}

function togglePause() {
    if (!gameState.running) return;
    
    gameState.paused = !gameState.paused;
    const pauseScreen = document.getElementById('pauseScreen');
    if (pauseScreen) {
        pauseScreen.style.display = gameState.paused ? 'flex' : 'none';
    }
}

function restartGame() {
    if (animationId) {
        cancelAnimationFrame(animationId);
    }
    startGame();
}

document.addEventListener('keydown', (e) => {
    if (e.key in keys) {
        keys[e.key] = true;
        e.preventDefault();
    }
    
    if (e.key === 'p' || e.key === 'P') {
        togglePause();
    }
    
    if (e.key === 'r' || e.key === 'R') {
        if (gameState.running) {
            restartGame();
        }
    }
});

document.addEventListener('keyup', (e) => {
    if (e.key in keys) {
        keys[e.key] = false;
    }
});

const startBtn = document.getElementById('startBtn');
if (startBtn) {
    startBtn.addEventListener('click', startGame);
}

const restartBtn = document.getElementById('restartBtn');
if (restartBtn) {
    restartBtn.addEventListener('click', startGame);
}

document.querySelectorAll('.difficulty-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
        document.querySelectorAll('.difficulty-btn').forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        gameState.difficulty = e.target.dataset.difficulty;
    });
});

try {
    draw();
} catch (e) {
    console.log('Initial draw skipped:', e);
}