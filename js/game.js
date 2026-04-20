class Game {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.input = new InputManager();
        this.collisionManager = new CollisionManager();
        this.particleSystem = new ParticleSystem();
        this.itemSystem = new ItemSystem();
        this.levelManager = new LevelManager();
        this.player = null;
        this.currentLevel = null;
        this.gameState = CONFIG.GameState.MENU;
        this.score = 0;
        this.time = 0;
        this.timer = 0;
        this.camera = { x: 0, y: 0 };
        this.performanceMonitor = new PerformanceMonitor();
        this.lastTime = performance.now();
        this.accumulator = 0;
    }

    init() {
        this.player = new Player(0, 0);
        this.resetGame();
        this.gameLoop();
    }

    resetGame() {
        this.score = 0;
        this.time = 0;
        this.timer = 0;
        this.camera = { x: 0, y: 0 };
        this.collisionManager.clearGrid();
        this.particleSystem.clear();
        this.itemSystem.clear();
    }

    startGame() {
        this.gameState = CONFIG.GameState.PLAYING;
        this.loadLevel(this.levelManager.currentLevel);
    }

    loadLevel(levelIndex) {
        this.resetGame();
        this.currentLevel = this.levelManager.loadLevel(levelIndex, this.itemSystem, this.collisionManager);
        if (this.currentLevel) {
            const start = this.currentLevel.getPlayerStart();
            if (start) {
                this.player.reset(start.x, start.y);
                this.collisionManager.addObject(this.player);
            }
        }
    }

    gameLoop(currentTime) {
        const deltaTime = currentTime - this.lastTime;
        this.lastTime = currentTime;
        this.accumulator += deltaTime;

        // 固定时间步长更新
        let framesSkipped = 0;
        while (this.accumulator >= CONFIG.FIXED_TIME_STEP && framesSkipped < CONFIG.MAX_FRAME_SKIP) {
            this.update();
            this.accumulator -= CONFIG.FIXED_TIME_STEP;
            framesSkipped++;
        }

        this.render();
        this.performanceMonitor.tick();
        this.updatePerformanceStats();

        requestAnimationFrame((t) => this.gameLoop(t));
    }

    update() {
        this.input.update();
        
        if (this.gameState === CONFIG.GameState.PLAYING) {
            this.updatePlaying();
        }
    }

    updatePlaying() {
        if (!this.currentLevel || !this.player) return;
        
        // 更新计时器
        this.timer++;
        if (this.timer % 60 === 0) {
            this.time++;
        }
        
        // 更新玩家
        this.player.update(this.input, this.collisionManager, this.particleSystem);
        
        // 更新关卡
        this.currentLevel.update(this.player, this.input, this.collisionManager, this.particleSystem, this.itemSystem);
        
        // 更新粒子
        this.particleSystem.update();
        
        // 更新物品
        this.itemSystem.update();
        
        // 处理碰撞
        this.collisionManager.resolveCollisions();
        
        // 更新相机
        this.updateCamera();
        
        // 检查游戏状态
        this.checkGameState();
    }

    updateCamera() {
        if (!this.player) return;
        
        // 平滑相机跟随
        this.camera.x += (this.player.x - this.camera.x - CONFIG.CANVAS_WIDTH / 2 + this.player.width / 2) * 0.1;
        this.camera.y += (this.player.y - this.camera.y - CONFIG.CANVAS_HEIGHT / 2 + this.player.height / 2) * 0.1;
        
        // 限制相机范围
        this.camera.x = Math.max(0, this.camera.x);
        this.camera.y = Math.max(0, this.camera.y);
    }

    checkGameState() {
        if (!this.player || !this.currentLevel) return;
        
        // 检查游戏结束
        if (this.player.isDead()) {
            this.gameState = CONFIG.GameState.GAME_OVER;
            this.updateUI();
            return;
        }
        
        // 检查关卡完成
        if (this.currentLevel.isCompleted()) {
            this.gameState = CONFIG.GameState.LEVEL_COMPLETE;
            this.levelManager.updateLevelStatus(
                this.levelManager.currentLevel,
                true,
                this.player.score,
                this.time
            );
            this.updateUI();
        }
    }

    render() {
        this.ctx.fillStyle = CONFIG.COLORS.BACKGROUND;
        this.ctx.fillRect(0, 0, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);
        
        if (this.gameState === CONFIG.GameState.PLAYING) {
            this.renderPlaying();
        }
    }

    renderPlaying() {
        if (!this.currentLevel || !this.player) return;
        
        // 渲染关卡
        this.currentLevel.render(this.ctx, this.camera);
        
        // 渲染物品
        this.itemSystem.render(this.ctx, this.camera);
        
        // 渲染敌人
        this.currentLevel.enemies.forEach(enemy => {
            if (enemy.isActive && this.currentLevel.isInView(enemy, this.camera)) {
                enemy.render(this.ctx, this.camera);
            }
        });
        
        // 渲染玩家
        this.player.render(this.ctx, this.camera);
        
        // 渲染粒子
        this.particleSystem.render(this.ctx);
    }

    updateUI() {
        if (this.gameState === CONFIG.GameState.GAME_OVER) {
            document.getElementById('finalScore').textContent = this.player.score;
            document.getElementById('gameOver').style.display = 'block';
        } else if (this.gameState === CONFIG.GameState.LEVEL_COMPLETE) {
            document.getElementById('levelScore').textContent = this.player.score;
            document.getElementById('levelTime').textContent = this.time;
            document.getElementById('levelComplete').style.display = 'block';
        }
        
        // 更新HUD
        if (this.player) {
            document.getElementById('score').textContent = this.player.score;
            document.getElementById('lives').textContent = this.player.lives;
            document.getElementById('keys').textContent = this.player.keys;
            document.getElementById('time').textContent = this.time;
        }
    }

    updatePerformanceStats() {
        const stats = this.performanceMonitor.getStats();
        document.getElementById('fps').textContent = stats.fps;
        document.getElementById('memory').textContent = stats.memory.toFixed(1);
        
        let objectCount = 0;
        if (this.currentLevel) {
            objectCount += this.currentLevel.getEnemyCount();
            objectCount += this.currentLevel.getItemCount();
        }
        objectCount += this.particleSystem.getActiveCount();
        document.getElementById('objects').textContent = objectCount;
    }

    nextLevel() {
        const nextLevelIndex = this.levelManager.getNextLevelIndex();
        if (nextLevelIndex !== null) {
            this.loadLevel(nextLevelIndex);
            this.gameState = CONFIG.GameState.PLAYING;
            document.getElementById('levelComplete').style.display = 'none';
        }
    }

    restartGame() {
        this.loadLevel(this.levelManager.currentLevel);
        this.gameState = CONFIG.GameState.PLAYING;
        document.getElementById('gameOver').style.display = 'none';
    }

    showLevelSelect() {
        this.gameState = CONFIG.GameState.LEVEL_SELECT;
        document.getElementById('mainMenu').style.display = 'none';
        document.getElementById('levelSelect').style.display = 'block';
        this.renderLevelSelect();
    }

    renderLevelSelect() {
        const levelGrid = document.getElementById('levelGrid');
        levelGrid.innerHTML = '';
        
        for (let i = 0; i < this.levelManager.getTotalLevels(); i++) {
            const levelData = this.levelManager.getLevelData(i);
            const levelCard = document.createElement('div');
            levelCard.className = 'level-card';
            if (levelData.completed) {
                levelCard.classList.add('completed');
            }
            if (i === this.levelManager.currentLevel) {
                levelCard.classList.add('current');
            }
            
            levelCard.innerHTML = `
                <div>关卡 ${i + 1}</div>
                ${levelData.completed ? `
                    <div class="level-info">最佳时间: ${levelData.time}s</div>
                    <div class="level-info">最高分: ${levelData.score}</div>
                ` : ''}
            `;
            
            levelCard.onclick = () => {
                this.loadLevel(i);
                this.gameState = CONFIG.GameState.PLAYING;
                document.getElementById('levelSelect').style.display = 'none';
            };
            
            levelGrid.appendChild(levelCard);
        }
    }

    backToMainMenu() {
        this.gameState = CONFIG.GameState.MENU;
        document.getElementById('levelSelect').style.display = 'none';
        document.getElementById('gameOver').style.display = 'none';
        document.getElementById('levelComplete').style.display = 'none';
        document.getElementById('mainMenu').style.display = 'block';
    }

    showOptimizationDemo() {
        window.open('optimization-demo.html', '_blank');
    }
}
