class Level {
    constructor(levelIndex) {
        this.levelIndex = levelIndex;
        this.data = CONFIG.LEVELS[levelIndex];
        this.platforms = [];
        this.enemies = [];
        this.items = [];
        this.playerStart = null;
        this.door = null;
        this.completed = false;
        this.bestTime = Infinity;
        this.bestScore = 0;
        this.loaded = false;
    }

    load(itemSystem, collisionManager) {
        if (!this.data) return false;
        
        // 加载平台
        this.platforms = this.data.platforms.map(platform => ({
            ...platform,
            type: 'platform'
        }));
        
        // 加载敌人
        this.enemies = this.data.enemies.map(enemyData => {
            const enemy = new Enemy(enemyData.x, enemyData.y, enemyData.type);
            collisionManager.addObject(enemy);
            return enemy;
        });
        
        // 加载物品
        this.items = this.data.items.map(itemData => {
            const item = itemSystem.createItem(itemData.x, itemData.y, itemData.type);
            if (item) {
                collisionManager.addObject(item);
            }
            return item;
        }).filter(Boolean);
        
        // 加载玩家起点
        this.playerStart = this.data.player;
        
        // 加载门
        this.door = this.data.door;
        
        // 加载平台到碰撞管理器
        this.platforms.forEach(platform => {
            collisionManager.addObject(platform);
        });
        
        this.loaded = true;
        return true;
    }

    update(player, input, collisionManager, particleSystem, itemSystem) {
        if (!this.loaded) return;
        
        // 更新敌人
        this.enemies.forEach(enemy => {
            if (enemy.isActive) {
                enemy.update(player, collisionManager, particleSystem);
                
                // 敌人碰撞检测
                if (player.invulnerable) return;
                if (enemy.x < player.x + player.width &&
                    enemy.x + enemy.width > player.x &&
                    enemy.y < player.y + player.height &&
                    enemy.y + enemy.height > player.y) {
                    player.hurt(1, particleSystem);
                }
            }
        });
        
        // 物品收集检测
        const collectedItems = itemSystem.checkCollection(player);
        collectedItems.forEach(item => {
            player.collect(item, particleSystem);
        });
        
        // 门检测
        if (this.door && player.keys > 0) {
            if (player.x < this.door.x + this.door.width &&
                player.x + player.width > this.door.x &&
                player.y < this.door.y + this.door.height &&
                player.y + player.height > this.door.y) {
                this.completed = true;
            }
        }
    }

    render(ctx, camera) {
        if (!this.loaded) return;
        
        // 渲染平台
        ctx.fillStyle = CONFIG.COLORS.PLATFORM;
        for (const platform of this.platforms) {
            if (this.isInView(platform, camera)) {
                ctx.fillRect(
                    platform.x - camera.x,
                    platform.y - camera.y,
                    platform.width,
                    platform.height
                );
            }
        }
        
        // 渲染门
        if (this.door) {
            ctx.fillStyle = CONFIG.COLORS.DOOR;
            ctx.fillRect(
                this.door.x - camera.x,
                this.door.y - camera.y,
                this.door.width,
                this.door.height
            );
        }
    }

    isInView(obj, camera) {
        return obj.x < camera.x + CONFIG.CANVAS_WIDTH + CONFIG.RENDER_MARGIN &&
               obj.x + (obj.width || 0) > camera.x - CONFIG.RENDER_MARGIN &&
               obj.y < camera.y + CONFIG.CANVAS_HEIGHT + CONFIG.RENDER_MARGIN &&
               obj.y + (obj.height || 0) > camera.y - CONFIG.RENDER_MARGIN;
    }

    reset(itemSystem, collisionManager) {
        this.completed = false;
        
        // 重置敌人
        this.enemies.forEach(enemy => {
            enemy.reset();
        });
        
        // 重置物品
        this.items.forEach(item => {
            item.reset(item.x, item.y, item.type);
        });
        
        // 重新添加到碰撞管理器
        collisionManager.clearGrid();
        this.platforms.forEach(platform => {
            collisionManager.addObject(platform);
        });
        this.enemies.forEach(enemy => {
            collisionManager.addObject(enemy);
        });
        this.items.forEach(item => {
            collisionManager.addObject(item);
        });
    }

    getPlayerStart() {
        return this.playerStart;
    }

    isCompleted() {
        return this.completed;
    }

    getName() {
        return this.data ? this.data.name : `关卡 ${this.levelIndex + 1}`;
    }

    getEnemyCount() {
        return this.enemies.length;
    }

    getItemCount() {
        return this.items.length;
    }
}

class LevelManager {
    constructor() {
        this.currentLevel = 0;
        this.levels = [];
        this.saveManager = new GameSave();
        this.loadSaveData();
    }

    loadSaveData() {
        const saveData = this.saveManager.load();
        this.currentLevel = saveData.currentLevel || 0;
    }

    loadLevel(levelIndex, itemSystem, collisionManager) {
        if (levelIndex < 0 || levelIndex >= CONFIG.LEVELS.length) return null;
        
        if (!this.levels[levelIndex]) {
            this.levels[levelIndex] = new Level(levelIndex);
        }
        
        const level = this.levels[levelIndex];
        level.load(itemSystem, collisionManager);
        this.currentLevel = levelIndex;
        
        return level;
    }

    getCurrentLevel() {
        return this.levels[this.currentLevel];
    }

    getLevelData(levelIndex) {
        return this.saveManager.getLevelData(levelIndex);
    }

    updateLevelStatus(levelIndex, completed, score, time) {
        this.saveManager.updateLevel(levelIndex, completed, score, time);
    }

    getTotalLevels() {
        return CONFIG.LEVELS.length;
    }

    getNextLevelIndex() {
        const nextLevel = this.currentLevel + 1;
        return nextLevel < CONFIG.LEVELS.length ? nextLevel : null;
    }

    reset() {
        this.levels = [];
        this.currentLevel = 0;
    }
}
