class UIManager {
    constructor() {
        this.elements = {};
        this.initElements();
    }

    initElements() {
        this.elements = {
            gameMenu: document.getElementById('game-menu'),
            pauseMenu: document.getElementById('pause-menu'),
            gameOverMenu: document.getElementById('game-over-menu'),
            levelCompleteMenu: document.getElementById('level-complete-menu'),
            victoryMenu: document.getElementById('victory-menu'),
            hud: document.getElementById('hud'),

            healthDisplay: document.getElementById('health'),
            coinsDisplay: document.getElementById('coins'),
            levelDisplay: document.getElementById('level'),
            scoreDisplay: document.getElementById('score'),
            finalScore: document.getElementById('final-score'),
            levelScore: document.getElementById('level-score'),
            levelTime: document.getElementById('level-time'),
            totalScore: document.getElementById('total-score'),

            startBtn: document.getElementById('start-btn'),
            howToPlayBtn: document.getElementById('how-to-play-btn'),
            controlsInfo: document.getElementById('controls-info'),
            resumeBtn: document.getElementById('resume-btn'),
            restartBtn: document.getElementById('restart-btn'),
            mainMenuBtn: document.getElementById('main-menu-btn'),
            retryBtn: document.getElementById('retry-btn'),
            backToMenuBtn: document.getElementById('back-to-menu-btn'),
            nextLevelBtn: document.getElementById('next-level-btn'),
            playAgainBtn: document.getElementById('play-again-btn'),
            victoryMenuBtn: document.getElementById('victory-menu-btn')
        };
    }

    initEventListeners(game) {
        this.elements.startBtn.addEventListener('click', () => {
            Audio.init();
            game.startGame();
        });

        this.elements.howToPlayBtn.addEventListener('click', () => {
            const info = this.elements.controlsInfo;
            info.style.display = info.style.display === 'none' ? 'block' : 'none';
        });

        this.elements.resumeBtn.addEventListener('click', () => {
            game.resumeGame();
        });

        this.elements.restartBtn.addEventListener('click', () => {
            game.restartLevel();
        });

        this.elements.mainMenuBtn.addEventListener('click', () => {
            game.goToMainMenu();
        });

        this.elements.retryBtn.addEventListener('click', () => {
            game.restartLevel();
        });

        this.elements.backToMenuBtn.addEventListener('click', () => {
            game.goToMainMenu();
        });

        this.elements.nextLevelBtn.addEventListener('click', () => {
            game.nextLevel();
        });

        this.elements.playAgainBtn.addEventListener('click', () => {
            game.startGame();
        });

        this.elements.victoryMenuBtn.addEventListener('click', () => {
            game.goToMainMenu();
        });

        window.addEventListener('keydown', (e) => {
            if (Input.isPausePressed()) {
                if (game.state === GameState.PLAYING) {
                    game.pauseGame();
                } else if (game.state === GameState.PAUSED) {
                    game.resumeGame();
                }
            }
        });
    }

    updateHUD(player, level) {
        if (this.elements.healthDisplay) {
            this.elements.healthDisplay.textContent = player.health;
        }
        if (this.elements.coinsDisplay) {
            this.elements.coinsDisplay.textContent = player.coins;
        }
        if (this.elements.levelDisplay) {
            this.elements.levelDisplay.textContent = level.levelNumber;
        }
        if (this.elements.scoreDisplay) {
            this.elements.scoreDisplay.textContent = player.score;
        }
    }

    showMenu(menuType) {
        this.hideAllMenus();

        switch (menuType) {
            case GameState.MENU:
                this.elements.gameMenu.style.display = 'flex';
                this.elements.hud.style.display = 'none';
                break;
            case GameState.PAUSED:
                this.elements.pauseMenu.style.display = 'flex';
                this.elements.hud.style.display = 'flex';
                break;
            case GameState.GAME_OVER:
                this.elements.gameOverMenu.style.display = 'flex';
                this.elements.hud.style.display = 'none';
                break;
            case GameState.LEVEL_COMPLETE:
                this.elements.levelCompleteMenu.style.display = 'flex';
                this.elements.hud.style.display = 'none';
                break;
            case GameState.VICTORY:
                this.elements.victoryMenu.style.display = 'flex';
                this.elements.hud.style.display = 'none';
                break;
            case GameState.PLAYING:
                this.elements.hud.style.display = 'flex';
                break;
        }
    }

    hideAllMenus() {
        this.elements.gameMenu.style.display = 'none';
        this.elements.pauseMenu.style.display = 'none';
        this.elements.gameOverMenu.style.display = 'none';
        this.elements.levelCompleteMenu.style.display = 'none';
        this.elements.victoryMenu.style.display = 'none';
    }

    setFinalScore(score) {
        if (this.elements.finalScore) {
            this.elements.finalScore.textContent = score;
        }
    }

    setLevelScore(score) {
        if (this.elements.levelScore) {
            this.elements.levelScore.textContent = score;
        }
    }

    setLevelTime(time) {
        if (this.elements.levelTime) {
            this.elements.levelTime.textContent = Math.floor(time);
        }
    }

    setTotalScore(score) {
        if (this.elements.totalScore) {
            this.elements.totalScore.textContent = score;
        }
    }

    showMessage(text, duration = 2000) {
        let messageEl = document.getElementById('game-message');
        if (!messageEl) {
            messageEl = document.createElement('div');
            messageEl.id = 'game-message';
            messageEl.style.cssText = `
                position: absolute;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                background: rgba(0, 0, 0, 0.8);
                color: #FFD700;
                padding: 20px 40px;
                border-radius: 10px;
                font-size: 24px;
                font-weight: bold;
                z-index: 50;
                pointer-events: none;
                transition: opacity 0.3s;
            `;
            document.getElementById('ui-container').appendChild(messageEl);
        }

        messageEl.textContent = text;
        messageEl.style.opacity = '1';

        setTimeout(() => {
            messageEl.style.opacity = '0';
            setTimeout(() => {
                if (messageEl.parentNode) {
                    messageEl.parentNode.removeChild(messageEl);
                }
            }, 300);
        }, duration);
    }

    drawHealthBar(ctx, x, y, width, height, current, max, color = '#4CAF50') {
        const barBackground = '#333333';
        const barBorder = '#666666';

        ctx.fillStyle = barBackground;
        ctx.fillRect(x, y, width, height);

        ctx.strokeStyle = barBorder;
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, width, height);

        const fillWidth = width * (current / max);
        ctx.fillStyle = color;
        ctx.fillRect(x + 1, y + 1, fillWidth - 2, height - 2);
    }

    drawCenteredText(ctx, text, x, y, size, color, font = 'Arial') {
        ctx.save();
        ctx.font = `bold ${size}px ${font}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = color;
        ctx.fillText(text, x, y);
        ctx.restore();
    }

    drawShadowText(ctx, text, x, y, size, color, shadowColor, font = 'Arial') {
        ctx.save();
        ctx.font = `bold ${size}px ${font}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        ctx.fillStyle = shadowColor;
        ctx.fillText(text, x + 2, y + 2);

        ctx.fillStyle = color;
        ctx.fillText(text, x, y);

        ctx.restore();
    }
}

const UI = new UIManager();
