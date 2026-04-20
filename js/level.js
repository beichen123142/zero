class Level {
    constructor(levelData) {
        this.data = levelData;
        this.width = levelData.width;
        this.height = levelData.height;
        this.name = levelData.name;
        this.levelNumber = levelData.levelNumber;

        this.platforms = [];
        this.enemies = [];
        this.items = [];
        this.checkpoints = [];
        this.spikes = [];
        this.door = null;

        this.playerStartX = levelData.playerStart.x;
        this.playerStartY = levelData.playerStart.y;

        this.background = levelData.background || 'default';
        this.gravity = levelData.gravity || CONFIG.GRAVITY;

        this.completed = false;
        this.bestTime = Infinity;
        this.bestScore = 0;
        this.collectedCoins = 0;
        this.totalCoins = 0;

        this.parseLevelData();
    }

    parseLevelData() {
        this.platforms = this.data.platforms.map(p => ({
            x: p.x,
            y: p.y,
            width: p.width,
            height: p.height,
            type: p.type || 'normal'
        }));

        this.enemies = this.data.enemies.map(e => {
            if (e.type === 'flying') {
                const enemy = new FlyingEnemy(e.x, e.y);
                if (e.speed) enemy.speed = e.speed;
                if (e.health) {
                    enemy.health = e.health;
                    enemy.maxHealth = e.health;
                }
                return enemy;
            }
            const enemy = new Enemy(e.x, e.y);
            if (e.patrolDistance) {
                enemy.patrolEnd = e.x + e.patrolDistance;
            }
            if (e.speed) enemy.speed = e.speed;
            if (e.health) {
                enemy.health = e.health;
                enemy.maxHealth = e.health;
            }
            return enemy;
        });

        this.items = this.data.items.map(i => {
            const item = ItemPools.get(i.type);
            if (item) {
                item.init(i.x, i.y);
                if (i.type === 'coin') this.totalCoins++;
                return item;
            }
            return null;
        }).filter(Boolean);

        this.checkpoints = this.data.checkpoints ?
            this.data.checkpoints.map(c => {
                const checkpoint = ItemPools.get('checkpoint');
                if (checkpoint) {
                    checkpoint.init(c.x, c.y);
                    return checkpoint;
                }
                return null;
            }).filter(Boolean) : [];

        this.spikes = this.data.spikes ?
            this.data.spikes.map(s => {
                const spike = ItemPools.get('spike');
                if (spike) {
                    spike.init(s.x, s.y, s.width);
                    return spike;
                }
                return null;
            }).filter(Boolean) : [];

        if (this.data.door) {
            const door = ItemPools.get('door');
            if (door) {
                door.init(
                    this.data.door.x,
                    this.data.door.y,
                    this.data.door.requiresKey || false
                );
                this.door = door;
            }
        }
    }

    update(player) {
        for (const enemy of this.enemies) {
            enemy.update(player, this.platforms, this);
        }

        for (const item of this.items) {
            item.update();
        }

        for (const checkpoint of this.checkpoints) {
            checkpoint.update();
        }

        if (this.door) {
            this.door.update();
        }
    }

    isInView(bounds, camera, margin = 100) {
        return bounds.x < camera.x + CONFIG.CANVAS.WIDTH + margin &&
               bounds.x + bounds.width > camera.x - margin &&
               bounds.y < camera.y + CONFIG.CANVAS.HEIGHT + margin &&
               bounds.y + bounds.height > camera.y - margin;
    }

    render(ctx, camera) {
        ctx.save();
        ctx.translate(-camera.x, -camera.y);

        this.renderBackground(ctx, camera);
        this.renderPlatforms(ctx, camera);
        this.renderSpikes(ctx, camera);

        for (const item of this.items) {
            if (item.isActive && !item.isCollected && this.isInView(item, camera)) {
                item.render(ctx);
            }
        }

        for (const checkpoint of this.checkpoints) {
            if (this.isInView(checkpoint, camera)) {
                checkpoint.render(ctx);
            }
        }

        if (this.door && this.isInView(this.door, camera)) {
            this.door.render(ctx);
        }

        for (const enemy of this.enemies) {
            if (enemy.isActive && this.isInView(enemy, camera)) {
                enemy.render(ctx);
            }
        }

        ctx.restore();
    }

    renderBackground(ctx, camera) {
        const gradient = ctx.createLinearGradient(0, 0, 0, CONFIG.CANVAS.HEIGHT);
        gradient.addColorStop(0, '#87CEEB');
        gradient.addColorStop(1, '#E0F6FF');
        ctx.fillStyle = gradient;
        ctx.fillRect(camera.x, camera.y, CONFIG.CANVAS.WIDTH, CONFIG.CANVAS.HEIGHT);

        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        const time = Date.now() / 5000;

        for (let i = 0; i < 5; i++) {
            const cloudX = (i * 250 + time * 30 + camera.x * 0.1) % (this.width + 400) - 100;
            const cloudY = 50 + i * 40;

            ctx.beginPath();
            ctx.arc(cloudX, cloudY, 30, 0, Math.PI * 2);
            ctx.arc(cloudX + 25, cloudY - 5, 25, 0, Math.PI * 2);
            ctx.arc(cloudX + 50, cloudY, 20, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.fillStyle = '#8BC34A';
        const hillOffset = camera.x * 0.2;
        for (let i = 0; i < 10; i++) {
            const hillX = (i * 200 - hillOffset) % (this.width + 400) - 100;
            ctx.beginPath();
            ctx.arc(hillX, CONFIG.CANVAS.HEIGHT + 50, 150, Math.PI, 0);
            ctx.fill();
        }
    }

    renderPlatforms(ctx, camera) {
        for (const platform of this.platforms) {
            if (this.isInView(platform, camera)) {
                if (platform.type === 'moving') {
                    this.renderMovingPlatform(ctx, platform);
                } else {
                    this.renderNormalPlatform(ctx, platform);
                }
            }
        }
    }

    renderNormalPlatform(ctx, platform) {
        ctx.fillStyle = CONFIG.COLORS.PLATFORM;
        ctx.fillRect(platform.x, platform.y, platform.width, platform.height);

        ctx.fillStyle = CONFIG.COLORS.PLATFORM_TOP;
        ctx.fillRect(platform.x, platform.y, platform.width, 6);

        ctx.strokeStyle = '#5D4037';
        ctx.lineWidth = 1;

        for (let i = 0; i < platform.width; i += 20) {
            ctx.beginPath();
            ctx.moveTo(platform.x + i, platform.y + 6);
            ctx.lineTo(platform.x + i, platform.y + platform.height);
            ctx.stroke();
        }

        for (let j = 0; j < platform.height; j += 10) {
            ctx.beginPath();
            ctx.moveTo(platform.x, platform.y + j);
            ctx.lineTo(platform.x + platform.width, platform.y + j);
            ctx.stroke();
        }
    }

    renderMovingPlatform(ctx, platform) {
        ctx.fillStyle = '#78909C';
        ctx.fillRect(platform.x, platform.y, platform.width, platform.height);

        ctx.fillStyle = '#607D8B';
        ctx.fillRect(platform.x, platform.y, platform.width, 4);

        ctx.strokeStyle = '#455A64';
        ctx.lineWidth = 2;
        ctx.strokeRect(platform.x, platform.y, platform.width, platform.height);

        ctx.fillStyle = '#37474F';
        for (let i = 0; i < 3; i++) {
            const indicatorX = platform.x + platform.width / 4 * (i + 1);
            ctx.beginPath();
            ctx.arc(indicatorX, platform.y + platform.height / 2, 3, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    renderSpikes(ctx, camera) {
        for (const spike of this.spikes) {
            if (this.isInView(spike, camera)) {
                spike.render(ctx);
            }
        }
    }

    checkEnemyCollisions(player) {
        const attackHitbox = player.getAttackHitbox();

        for (const enemy of this.enemies) {
            if (!enemy.isActive) continue;

            if (attackHitbox && Collision.checkAABB(attackHitbox, enemy)) {
                enemy.takeDamage(attackHitbox.damage, attackHitbox.direction);
                if (!enemy.isActive) {
                    player.addScore(enemy.score);
                }
            }

            if (Collision.checkAABB(player, enemy)) {
                const playerCenterY = player.y + player.height / 2;
                const enemyTop = enemy.y;

                if (player.velocityY > 0 && playerCenterY < enemyTop + 10) {
                    enemy.takeDamage(1);
                    player.velocityY = -8;
                    if (!enemy.isActive) {
                        player.addScore(enemy.score);
                    }
                } else if (!player.isInvincible) {
                    player.takeDamage(1);
                    const knockbackDir = player.x < enemy.x ? -1 : 1;
                    player.velocityX = knockbackDir * 8;
                    player.velocityY = -6;
                }
            }
        }
    }

    checkItemCollisions(player) {
        for (const item of this.items) {
            if (!item.isActive || item.isCollected) continue;

            if (Collision.checkAABB(player, item)) {
                if (item.collect(player)) {
                    if (item.type === 'coin') {
                        this.collectedCoins++;
                    }
                }
            }
        }
    }

    checkCheckpointCollisions(player) {
        for (const checkpoint of this.checkpoints) {
            if (checkpoint.isActivated) continue;

            if (Collision.checkAABB(player, checkpoint)) {
                checkpoint.activate();
                player.setSpawnPoint(checkpoint.x + checkpoint.width / 2 - player.width / 2, checkpoint.y);
            }
        }
    }

    checkSpikeCollisions(player) {
        if (player.isInvincible) return;

        for (const spike of this.spikes) {
            if (Collision.checkAABB(player, spike)) {
                player.takeDamage(1);
                player.velocityY = -10;
            }
        }
    }

    checkDoorCollision(player) {
        if (!this.door) return false;

        if (Collision.checkAABB(player, this.door)) {
            if (this.door.tryOpen(player)) {
                return true;
            }
        }

        return false;
    }

    reset() {
        for (const enemy of this.enemies) {
            enemy.reset();
        }

        for (const item of this.items) {
            item.reset();
        }

        for (const checkpoint of this.checkpoints) {
            checkpoint.reset();
        }

        if (this.door) {
            this.door.reset();
        }

        this.collectedCoins = 0;
    }

    getActiveItemsCount() {
        return this.items.filter(i => i.isActive && !i.isCollected).length;
    }

    getActiveEnemiesCount() {
        return this.enemies.filter(e => e.isActive).length;
    }

    getCompletionPercentage() {
        return Math.round((this.collectedCoins / this.totalCoins) * 100);
    }

    markCompleted(time, score) {
        this.completed = true;
        if (time < this.bestTime) {
            this.bestTime = time;
        }
        if (score > this.bestScore) {
            this.bestScore = score;
        }
    }

    getSaveData() {
        return {
            completed: this.completed,
            bestTime: this.bestTime,
            bestScore: this.bestScore,
            collectedCoins: this.collectedCoins,
            totalCoins: this.totalCoins
        };
    }

    loadSaveData(data) {
        if (data) {
            this.completed = data.completed || false;
            this.bestTime = data.bestTime || Infinity;
            this.bestScore = data.bestScore || 0;
            this.collectedCoins = data.collectedCoins || 0;
        }
    }
}

const LevelData = {
    levels: [
        {
            levelNumber: 1,
            name: '新手教程',
            width: 1920,
            height: 540,
            playerStart: { x: 100, y: 400 },
            platforms: [
                { x: 0, y: 480, width: 1920, height: 60 },
                { x: 300, y: 400, width: 150, height: 20 },
                { x: 550, y: 350, width: 150, height: 20 },
                { x: 800, y: 400, width: 200, height: 20 },
                { x: 1100, y: 350, width: 150, height: 20 },
                { x: 1350, y: 300, width: 150, height: 20 },
                { x: 1600, y: 400, width: 200, height: 20 }
            ],
            enemies: [
                { x: 400, y: 448, type: 'patrol', patrolDistance: 100, speed: 1 }
            ],
            items: [
                { x: 350, y: 360, type: 'coin' },
                { x: 380, y: 360, type: 'coin' },
                { x: 600, y: 310, type: 'coin' },
                { x: 630, y: 310, type: 'coin' },
                { x: 850, y: 360, type: 'coin' },
                { x: 880, y: 360, type: 'coin' },
                { x: 1150, y: 310, type: 'coin' },
                { x: 1400, y: 260, type: 'health' },
                { x: 1650, y: 360, type: 'coin' }
            ],
            checkpoints: [
                { x: 850, y: 336 }
            ],
            spikes: [],
            door: { x: 1750, y: 336, requiresKey: false }
        },
        {
            levelNumber: 2,
            name: '初入险境',
            width: 2400,
            height: 600,
            playerStart: { x: 100, y: 400 },
            platforms: [
                { x: 0, y: 480, width: 800, height: 120 },
                { x: 900, y: 480, width: 600, height: 120 },
                { x: 1600, y: 480, width: 800, height: 120 },
                { x: 300, y: 380, width: 120, height: 20 },
                { x: 500, y: 300, width: 120, height: 20 },
                { x: 700, y: 380, width: 120, height: 20 },
                { x: 1000, y: 380, width: 150, height: 20 },
                { x: 1250, y: 320, width: 150, height: 20 },
                { x: 1500, y: 380, width: 120, height: 20 },
                { x: 1750, y: 300, width: 150, height: 20 },
                { x: 2000, y: 380, width: 200, height: 20 }
            ],
            enemies: [
                { x: 350, y: 348, type: 'patrol', patrolDistance: 80, speed: 1.2 },
                { x: 1050, y: 348, type: 'patrol', patrolDistance: 100, speed: 1.5 },
                { x: 550, y: 200, type: 'flying' }
            ],
            items: [
                { x: 350, y: 340, type: 'coin' },
                { x: 380, y: 340, type: 'coin' },
                { x: 550, y: 260, type: 'coin' },
                { x: 580, y: 260, type: 'coin' },
                { x: 750, y: 340, type: 'health' },
                { x: 1050, y: 340, type: 'coin' },
                { x: 1080, y: 340, type: 'coin' },
                { x: 1300, y: 280, type: 'coin' },
                { x: 1330, y: 280, type: 'coin' },
                { x: 1550, y: 340, type: 'powerup' },
                { x: 1800, y: 260, type: 'coin' },
                { x: 1830, y: 260, type: 'coin' },
                { x: 2050, y: 340, type: 'coin' }
            ],
            checkpoints: [
                { x: 1000, y: 416 },
                { x: 1750, y: 236 }
            ],
            spikes: [
                { x: 820, y: 464, width: 60 }
            ],
            door: { x: 2150, y: 416, requiresKey: false }
        },
        {
            levelNumber: 3,
            name: '钥匙之谜',
            width: 2800,
            height: 700,
            playerStart: { x: 100, y: 500 },
            platforms: [
                { x: 0, y: 580, width: 1200, height: 120 },
                { x: 1400, y: 580, width: 600, height: 120 },
                { x: 2100, y: 580, width: 700, height: 120 },
                { x: 200, y: 480, width: 150, height: 20 },
                { x: 450, y: 400, width: 150, height: 20 },
                { x: 700, y: 320, width: 150, height: 20 },
                { x: 950, y: 400, width: 200, height: 20 },
                { x: 1500, y: 480, width: 150, height: 20 },
                { x: 1750, y: 400, width: 150, height: 20 },
                { x: 2000, y: 320, width: 150, height: 20 },
                { x: 2250, y: 400, width: 200, height: 20 },
                { x: 2500, y: 480, width: 150, height: 20 }
            ],
            enemies: [
                { x: 300, y: 448, type: 'patrol', patrolDistance: 100, speed: 1.5 },
                { x: 750, y: 288, type: 'patrol', patrolDistance: 100, speed: 1.2 },
                { x: 1000, y: 368, type: 'patrol', patrolDistance: 150, speed: 1.8 },
                { x: 500, y: 250, type: 'flying' },
                { x: 1800, y: 300, type: 'flying' }
            ],
            items: [
                { x: 250, y: 440, type: 'coin' },
                { x: 280, y: 440, type: 'coin' },
                { x: 500, y: 360, type: 'coin' },
                { x: 530, y: 360, type: 'coin' },
                { x: 750, y: 280, type: 'key' },
                { x: 1000, y: 360, type: 'coin' },
                { x: 1030, y: 360, type: 'coin' },
                { x: 1550, y: 440, type: 'health' },
                { x: 1800, y: 360, type: 'coin' },
                { x: 1830, y: 360, type: 'coin' },
                { x: 2050, y: 280, type: 'powerup' },
                { x: 2300, y: 360, type: 'coin' },
                { x: 2330, y: 360, type: 'coin' }
            ],
            checkpoints: [
                { x: 950, y: 336 },
                { x: 2000, y: 256 }
            ],
            spikes: [
                { x: 1220, y: 564, width: 160 },
                { x: 2020, y: 564, width: 60 }
            ],
            door: { x: 2550, y: 516, requiresKey: true }
        },
        {
            levelNumber: 4,
            name: '危机四伏',
            width: 3200,
            height: 800,
            playerStart: { x: 100, y: 600 },
            platforms: [
                { x: 0, y: 680, width: 600, height: 120 },
                { x: 800, y: 680, width: 400, height: 120 },
                { x: 1400, y: 680, width: 500, height: 120 },
                { x: 2100, y: 680, width: 500, height: 120 },
                { x: 2800, y: 680, width: 400, height: 120 },
                { x: 150, y: 580, width: 100, height: 20 },
                { x: 350, y: 500, width: 100, height: 20 },
                { x: 550, y: 420, width: 100, height: 20 },
                { x: 350, y: 340, width: 100, height: 20 },
                { x: 150, y: 260, width: 150, height: 20 },
                { x: 850, y: 580, width: 150, height: 20 },
                { x: 1100, y: 500, width: 150, height: 20 },
                { x: 1350, y: 420, width: 150, height: 20 },
                { x: 1500, y: 580, width: 150, height: 20 },
                { x: 1750, y: 500, width: 150, height: 20 },
                { x: 2000, y: 420, width: 150, height: 20 },
                { x: 2200, y: 580, width: 150, height: 20 },
                { x: 2450, y: 500, width: 150, height: 20 },
                { x: 2700, y: 420, width: 150, height: 20 },
                { x: 2900, y: 500, width: 200, height: 20 }
            ],
            enemies: [
                { x: 200, y: 548, type: 'patrol', patrolDistance: 60, speed: 1.5 },
                { x: 400, y: 468, type: 'patrol', patrolDistance: 60, speed: 1.5 },
                { x: 600, y: 388, type: 'patrol', patrolDistance: 60, speed: 1.8 },
                { x: 900, y: 548, type: 'patrol', patrolDistance: 100, speed: 2 },
                { x: 1150, y: 468, type: 'patrol', patrolDistance: 100, speed: 2 },
                { x: 1400, y: 388, type: 'patrol', patrolDistance: 100, speed: 2 },
                { x: 1550, y: 548, type: 'patrol', patrolDistance: 100, speed: 2.2 },
                { x: 400, y: 280, type: 'flying' },
                { x: 1000, y: 350, type: 'flying' },
                { x: 1800, y: 350, type: 'flying' },
                { x: 2500, y: 350, type: 'flying' }
            ],
            items: [
                { x: 200, y: 540, type: 'coin' },
                { x: 400, y: 460, type: 'coin' },
                { x: 600, y: 380, type: 'coin' },
                { x: 400, y: 300, type: 'coin' },
                { x: 200, y: 220, type: 'key' },
                { x: 900, y: 540, type: 'coin' },
                { x: 1200, y: 460, type: 'health' },
                { x: 1400, y: 380, type: 'coin' },
                { x: 1550, y: 540, type: 'coin' },
                { x: 1800, y: 460, type: 'coin' },
                { x: 2050, y: 380, type: 'powerup' },
                { x: 2250, y: 540, type: 'coin' },
                { x: 2500, y: 460, type: 'health' },
                { x: 2750, y: 380, type: 'coin' },
                { x: 2950, y: 460, type: 'coin' }
            ],
            checkpoints: [
                { x: 850, y: 516 },
                { x: 1500, y: 516 },
                { x: 2200, y: 516 }
            ],
            spikes: [
                { x: 620, y: 664, width: 160 },
                { x: 1220, y: 664, width: 160 },
                { x: 1920, y: 664, width: 160 },
                { x: 2620, y: 664, width: 160 }
            ],
            door: { x: 3000, y: 616, requiresKey: true }
        },
        {
            levelNumber: 5,
            name: '最终挑战',
            width: 3600,
            height: 900,
            playerStart: { x: 100, y: 700 },
            platforms: [
                { x: 0, y: 780, width: 500, height: 120 },
                { x: 700, y: 780, width: 300, height: 120 },
                { x: 1200, y: 780, width: 300, height: 120 },
                { x: 1700, y: 780, width: 300, height: 120 },
                { x: 2200, y: 780, width: 300, height: 120 },
                { x: 2700, y: 780, width: 300, height: 120 },
                { x: 3200, y: 780, width: 400, height: 120 },
                { x: 150, y: 680, width: 100, height: 20 },
                { x: 350, y: 600, width: 100, height: 20 },
                { x: 550, y: 520, width: 100, height: 20 },
                { x: 350, y: 440, width: 100, height: 20 },
                { x: 150, y: 360, width: 150, height: 20 },
                { x: 750, y: 680, width: 150, height: 20 },
                { x: 1000, y: 600, width: 150, height: 20 },
                { x: 1250, y: 520, width: 150, height: 20 },
                { x: 1000, y: 440, width: 150, height: 20 },
                { x: 750, y: 360, width: 150, height: 20 },
                { x: 1750, y: 680, width: 150, height: 20 },
                { x: 2000, y: 600, width: 150, height: 20 },
                { x: 2250, y: 520, width: 150, height: 20 },
                { x: 2500, y: 440, width: 150, height: 20 },
                { x: 2250, y: 360, width: 150, height: 20 },
                { x: 2750, y: 680, width: 150, height: 20 },
                { x: 3000, y: 600, width: 150, height: 20 },
                { x: 3250, y: 520, width: 200, height: 20 }
            ],
            enemies: [
                { x: 200, y: 648, type: 'patrol', patrolDistance: 60, speed: 2 },
                { x: 400, y: 568, type: 'patrol', patrolDistance: 60, speed: 2 },
                { x: 600, y: 488, type: 'patrol', patrolDistance: 60, speed: 2.2 },
                { x: 800, y: 648, type: 'patrol', patrolDistance: 100, speed: 2.2 },
                { x: 1050, y: 568, type: 'patrol', patrolDistance: 100, speed: 2.2 },
                { x: 1300, y: 488, type: 'patrol', patrolDistance: 100, speed: 2.5 },
                { x: 1050, y: 408, type: 'patrol', patrolDistance: 100, speed: 2.5 },
                { x: 800, y: 328, type: 'patrol', patrolDistance: 100, speed: 2.5 },
                { x: 1800, y: 648, type: 'patrol', patrolDistance: 100, speed: 2.5 },
                { x: 2050, y: 568, type: 'patrol', patrolDistance: 100, speed: 2.5 },
                { x: 2300, y: 488, type: 'patrol', patrolDistance: 100, speed: 3 },
                { x: 2550, y: 408, type: 'patrol', patrolDistance: 100, speed: 3 },
                { x: 2300, y: 328, type: 'patrol', patrolDistance: 100, speed: 3 },
                { x: 2800, y: 648, type: 'patrol', patrolDistance: 100, speed: 3 },
                { x: 3050, y: 568, type: 'patrol', patrolDistance: 100, speed: 3 },
                { x: 400, y: 350, type: 'flying' },
                { x: 900, y: 250, type: 'flying' },
                { x: 1500, y: 350, type: 'flying' },
                { x: 2000, y: 250, type: 'flying' },
                { x: 2600, y: 300, type: 'flying' },
                { x: 3100, y: 350, type: 'flying' }
            ],
            items: [
                { x: 200, y: 640, type: 'coin' },
                { x: 230, y: 640, type: 'coin' },
                { x: 400, y: 560, type: 'coin' },
                { x: 430, y: 560, type: 'coin' },
                { x: 600, y: 480, type: 'coin' },
                { x: 630, y: 480, type: 'coin' },
                { x: 400, y: 400, type: 'coin' },
                { x: 200, y: 320, type: 'key' },
                { x: 800, y: 640, type: 'coin' },
                { x: 830, y: 640, type: 'coin' },
                { x: 1050, y: 560, type: 'health' },
                { x: 1300, y: 480, type: 'coin' },
                { x: 1330, y: 480, type: 'coin' },
                { x: 1050, y: 400, type: 'powerup' },
                { x: 800, y: 320, type: 'coin' },
                { x: 1800, y: 640, type: 'coin' },
                { x: 1830, y: 640, type: 'coin' },
                { x: 2050, y: 560, type: 'health' },
                { x: 2300, y: 480, type: 'coin' },
                { x: 2330, y: 480, type: 'coin' },
                { x: 2550, y: 400, type: 'powerup' },
                { x: 2300, y: 320, type: 'coin' },
                { x: 2800, y: 640, type: 'coin' },
                { x: 2830, y: 640, type: 'coin' },
                { x: 3050, y: 560, type: 'health' },
                { x: 3300, y: 480, type: 'coin' },
                { x: 3330, y: 480, type: 'coin' }
            ],
            checkpoints: [
                { x: 750, y: 716 },
                { x: 1700, y: 716 },
                { x: 2700, y: 716 }
            ],
            spikes: [
                { x: 520, y: 764, width: 160 },
                { x: 1020, y: 764, width: 160 },
                { x: 1520, y: 764, width: 160 },
                { x: 2020, y: 764, width: 160 },
                { x: 2520, y: 764, width: 160 },
                { x: 3020, y: 764, width: 160 }
            ],
            door: { x: 3400, y: 716, requiresKey: true }
        }
    ],

    getLevel(levelNumber) {
        const levelData = this.levels.find(l => l.levelNumber === levelNumber);
        if (levelData) {
            const level = new Level(levelData);
            return level;
        }
        return null;
    },

    getTotalLevels() {
        return this.levels.length;
    },

    getAllLevels() {
        return this.levels.map(data => new Level(data));
    }
};
