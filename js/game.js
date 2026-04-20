class Game {
    constructor() {
        this.canvas = document.getElementById('game-canvas');
        this.ctx = this.canvas.getContext('2d');

        this.state = GameState.MENU;
        this.previousState = null;

        this.player = null;
        this.currentLevel = null;
        this.currentLevelNumber = 1;

        this.camera = { x: 0, y: 0 };

        this.score = 0;
        this.levelStartTime = 0;
        this.totalPlayTime = 0;

        this.gameLoopId = null;
        this.lastTime = 0;
        this.deltaTime = 0;
        this.accumulator = 0;
        this.fixedTimeStep = 16.666;

        this.frameCount = 0;
        this.fps = 0;
        this.fpsTimer = 0;

        this.saveData = null;
        this.levelData = [];

        this.init();
    }

    init() {
        Particles.init();
        UI.initEventListeners(this);

        this.resizeCanvas();
        window.addEventListener('resize', () => this.resizeCanvas());

        this.loadSaveData();
        this.setState(GameState.MENU);
    }

    resizeCanvas() {
        const container = document.getElementById('game-container');
        const maxWidth = Math.min(container.clientWidth, CONFIG.CANVAS.WIDTH);
        const scale = maxWidth / CONFIG.CANVAS.WIDTH;

        this.canvas.style.width = `${CONFIG.CANVAS.WIDTH * scale}px`;
        this.canvas.style.height = `${CONFIG.CANVAS.HEIGHT * scale}px`;
    }

    loadSaveData() {
        const saveData = Utils.Storage.load(CONFIG.STORAGE.SAVE_KEY);
        if (saveData) {
            this.saveData = saveData;
            this.currentLevelNumber = saveData.currentLevel || 1;
            this.score = saveData.totalScore || 0;
            this.levelData = saveData.levels || [];
        } else {
            this.saveData = {
                currentLevel: 1,
                totalScore: 0,
                levels: []
            };
        }
    }

    saveGame() {
        if (this.currentLevel) {
            const levelSaveData = this.currentLevel.getSaveData();
            const levelIndex = this.saveData.levels.findIndex(l => l.levelNumber === this.currentLevel.levelNumber);
            
            if (levelIndex !== -1) {
                this.saveData.levels[levelIndex] = {
                    levelNumber: this.currentLevel.levelNumber,
                    ...levelSaveData
                };
            } else {
                this.saveData.levels.push({
                    levelNumber: this.currentLevel.levelNumber,
                    ...levelSaveData
                });
            }

            this.saveData.currentLevel = this.currentLevelNumber;
            this.saveData.totalScore = this.score;
            this.saveData.lastPlayed = Date.now();

            Utils.Storage.save(CONFIG.STORAGE.SAVE_KEY, this.saveData);
        }
    }

    setState(newState) {
        this.previousState = this.state;
        this.state = newState;
        UI.showMenu(newState);
    }

    startGame() {
        this.currentLevelNumber = 1;
        this.score = 0;
        this.totalPlayTime = 0;

        this.loadLevel(this.currentLevelNumber);
        this.setState(GameState.PLAYING);

        if (!this.gameLoopId) {
            this.lastTime = performance.now();
            this.gameLoop();
        }
    }

    loadLevel(levelNumber) {
        const level = LevelData.getLevel(levelNumber);
        if (!level) {
            this.setState(GameState.VICTORY);
            return;
        }

        this.currentLevel = level;
        
        const levelSaveData = this.saveData.levels.find(l => l.levelNumber === levelNumber);
        if (levelSaveData) {
            level.loadSaveData(levelSaveData);
        }

        if (!this.player) {
            this.player = new Player(
                this.currentLevel.playerStartX,
                this.currentLevel.playerStartY
            );
        } else {
            this.player.x = this.currentLevel.playerStartX;
            this.player.y = this.currentLevel.playerStartY;
            this.player.setSpawnPoint(
                this.currentLevel.playerStartX,
                this.currentLevel.playerStartY
            );
            this.player.reset();
        }

        this.player.coins = 0;
        this.player.hasKey = false;
        this.player.score = this.score;

        this.camera = { x: 0, y: 0 };
        this.levelStartTime = performance.now();

        Input.clear();
        Particles.clear();
    }

    pauseGame() {
        if (this.state === GameState.PLAYING) {
            this.setState(GameState.PAUSED);
        }
    }

    resumeGame() {
        if (this.state === GameState.PAUSED) {
            this.setState(GameState.PLAYING);
            Input.resetJustPressed();
        }
    }

    restartLevel() {
        this.loadLevel(this.currentLevelNumber);
        this.setState(GameState.PLAYING);
    }

    nextLevel() {
        this.currentLevelNumber++;

        if (this.currentLevelNumber > LevelData.getTotalLevels()) {
            UI.setTotalScore(this.score);
            this.setState(GameState.VICTORY);
        } else {
            this.loadLevel(this.currentLevelNumber);
            this.setState(GameState.PLAYING);
        }
    }

    goToMainMenu() {
        this.setState(GameState.MENU);
        this.player = null;
        this.currentLevel = null;
        Particles.clear();
    }

    goToLevelSelect() {
        this.setState(GameState.LEVEL_SELECT);
        UI.renderLevelSelect(this.saveData.levels);
    }

    selectLevel(levelNumber) {
        this.currentLevelNumber = levelNumber;
        this.loadLevel(levelNumber);
        this.setState(GameState.PLAYING);
    }

    gameLoop(currentTime = performance.now()) {
        this.deltaTime = currentTime - this.lastTime;
        this.lastTime = currentTime;

        this.accumulator += this.deltaTime;

        if (CONFIG.OPTIMIZATION.ENABLE_FRAME_SKIP) {
            let framesSkipped = 0;
            while (this.accumulator >= this.fixedTimeStep && framesSkipped < CONFIG.OPTIMIZATION.MAX_FRAME_SKIP) {
                this.updateFixed();
                this.accumulator -= this.fixedTimeStep;
                framesSkipped++;
            }
        } else {
            this.update();
        }

        this.render();

        this.gameLoopId = requestAnimationFrame((t) => this.gameLoop(t));
    }

    updateFixed() {
        this.update();
    }

    update() {
        Input.update();

        if (this.state === GameState.PLAYING) {
            this.updateGame();
        }

        Particles.update();
    }

    updateGame() {
        if (!this.currentLevel || !this.player) return;

        this.player.update(Input, this.currentLevel.platforms, this.currentLevel.enemies, this.currentLevel.items, this.currentLevel);

        this.currentLevel.update(this.player);

        this.currentLevel.checkEnemyCollisions(this.player);
        this.currentLevel.checkItemCollisions(this.player);
        this.currentLevel.checkCheckpointCollisions(this.player);
        this.currentLevel.checkSpikeCollisions(this.player);

        if (this.currentLevel.checkDoorCollision(this.player)) {
            this.completeLevel();
        }

        if (this.player.health <= 0) {
            this.gameOver();
        }

        this.updateCamera();

        this.score = this.player.score;

        UI.updateHUD(this.player, this.currentLevel);
    }

    updateCamera() {
        if (!this.player || !this.currentLevel) return;

        const targetX = this.player.x - CONFIG.CANVAS.WIDTH / 2 + this.player.width / 2;
        const targetY = this.player.y - CONFIG.CANVAS.HEIGHT / 2 + this.player.height / 2;

        this.camera.x = Utils.lerp(this.camera.x, targetX, 0.1);
        this.camera.y = Utils.lerp(this.camera.y, targetY, 0.1);

        this.camera.x = Utils.clamp(this.camera.x, 0, this.currentLevel.width - CONFIG.CANVAS.WIDTH);
        this.camera.y = Utils.clamp(this.camera.y, 0, this.currentLevel.height - CONFIG.CANVAS.HEIGHT);
    }

    completeLevel() {
        const levelTime = (performance.now() - this.levelStartTime) / 1000;
        this.totalPlayTime += levelTime;

        const timeBonus = Math.max(0, 1000 - Math.floor(levelTime * 10));
        this.player.addScore(timeBonus);

        const itemsLeft = this.currentLevel.getActiveItemsCount();
        const enemiesLeft = this.currentLevel.getActiveEnemiesCount();

        if (itemsLeft === 0) {
            this.player.addScore(200);
        }
        if (enemiesLeft === 0) {
            this.player.addScore(300);
        }

        this.player.addScore(CONFIG.LEVELS.COMPLETE_SCORE);

        this.currentLevel.markCompleted(levelTime, this.player.score);
        this.saveGame();

        UI.setLevelScore(this.player.score);
        UI.setLevelTime(levelTime);

        this.setState(GameState.LEVEL_COMPLETE);
    }

    gameOver() {
        UI.setFinalScore(this.player.score);
        this.setState(GameState.GAME_OVER);
    }

    render() {
        this.ctx.clearRect(0, 0, CONFIG.CANVAS.WIDTH, CONFIG.CANVAS.HEIGHT);

        switch (this.state) {
            case GameState.PLAYING:
            case GameState.PAUSED:
                this.renderGame();
                break;
            case GameState.MENU:
                this.renderMenuBackground();
                break;
            case GameState.LEVEL_SELECT:
                this.renderLevelSelectBackground();
                break;
            case GameState.GAME_OVER:
            case GameState.LEVEL_COMPLETE:
            case GameState.VICTORY:
                this.renderGame();
                break;
        }
    }

    renderGame() {
        if (!this.currentLevel) return;

        this.currentLevel.render(this.ctx, this.camera);

        this.ctx.save();
        this.ctx.translate(-this.camera.x, -this.camera.y);

        if (this.player) {
            this.player.render(this.ctx);
        }

        Particles.render(this.ctx);

        this.ctx.restore();

        if (this.state === GameState.PAUSED) {
            this.renderPauseOverlay();
        }
    }

    renderMenuBackground() {
        const gradient = this.ctx.createLinearGradient(0, 0, 0, CONFIG.CANVAS.HEIGHT);
        gradient.addColorStop(0, '#1a1a2e');
        gradient.addColorStop(0.5, '#16213e');
        gradient.addColorStop(1, '#0f3460');
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, CONFIG.CANVAS.WIDTH, CONFIG.CANVAS.HEIGHT);

        const time = Date.now() / 1000;
        this.ctx.save();
        this.ctx.fillStyle = '#FFD700';

        for (let i = 0; i < 50; i++) {
            const x = (i * 37 + Math.sin(time + i) * 20) % CONFIG.CANVAS.WIDTH;
            const y = (i * 23 + Math.cos(time * 0.8 + i) * 15) % CONFIG.CANVAS.HEIGHT;
            const alpha = 0.3 + Math.sin(time * 2 + i) * 0.2;
            const size = 1 + Math.sin(time + i * 0.5) * 1;

            this.ctx.globalAlpha = alpha;
            this.ctx.beginPath();
            this.ctx.arc(x, y, size, 0, Math.PI * 2);
            this.ctx.fill();
        }

        this.ctx.restore();
    }

    renderLevelSelectBackground() {
        const gradient = this.ctx.createLinearGradient(0, 0, 0, CONFIG.CANVAS.HEIGHT);
        gradient.addColorStop(0, '#1a1a2e');
        gradient.addColorStop(0.5, '#16213e');
        gradient.addColorStop(1, '#0f3460');
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, CONFIG.CANVAS.WIDTH, CONFIG.CANVAS.HEIGHT);

        const time = Date.now() / 1000;
        this.ctx.save();
        this.ctx.fillStyle = '#4CAF50';

        for (let i = 0; i < 30; i++) {
            const x = (i * 50 + Math.sin(time + i) * 30) % CONFIG.CANVAS.WIDTH;
            const y = (i * 30 + Math.cos(time * 0.8 + i) * 20) % CONFIG.CANVAS.HEIGHT;
            const alpha = 0.2 + Math.sin(time * 2 + i) * 0.1;
            const size = 2 + Math.sin(time + i * 0.5) * 1;

            this.ctx.globalAlpha = alpha;
            this.ctx.beginPath();
            this.ctx.arc(x, y, size, 0, Math.PI * 2);
            this.ctx.fill();
        }

        this.ctx.restore();
    }

    renderPauseOverlay() {
        this.ctx.save();
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        this.ctx.fillRect(0, 0, CONFIG.CANVAS.WIDTH, CONFIG.CANVAS.HEIGHT);

        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        this.ctx.font = 'bold 48px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('游戏暂停', CONFIG.CANVAS.WIDTH / 2, CONFIG.CANVAS.HEIGHT / 2 - 50);

        this.ctx.font = '24px Arial';
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
        this.ctx.fillText('按 ESC 继续游戏', CONFIG.CANVAS.WIDTH / 2, CONFIG.CANVAS.HEIGHT / 2 + 20);
        this.ctx.restore();
    }

    getFPS() {
        return this.fps;
    }

    getSaveData() {
        return this.saveData;
    }

    resetSaveData() {
        this.saveData = {
            currentLevel: 1,
            totalScore: 0,
            levels: []
        };
        Utils.Storage.save(CONFIG.STORAGE.SAVE_KEY, this.saveData);
    }
}
