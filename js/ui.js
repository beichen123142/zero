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
            levelSelectMenu: document.getElementById('level-select-menu'),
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
            levelSelectBtn: document.getElementById('level-select-btn'),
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

        this.createLevelSelectMenu();
    }

    createLevelSelectMenu() {
        if (!this.elements.levelSelectMenu) {
            const uiContainer = document.getElementById('ui-container');
            const levelSelectMenu = document.createElement('div');
            levelSelectMenu.id = 'level-select-menu';
            levelSelectMenu.className = 'menu';
            levelSelectMenu.style.display = 'none';
            levelSelectMenu.innerHTML = `
                <h2 class="menu-title">选择关卡</h2>
                <div id="level-grid" class="level-grid"></div>
                <button id="back-to-menu-btn2" class="menu-btn">返回主菜单</button>
            `;
            uiContainer.appendChild(levelSelectMenu);
            this.elements.levelSelectMenu = levelSelectMenu;
            this.elements.levelGrid = document.getElementById('level-grid');
            this.elements.backToMenuBtn2 = document.getElementById('back-to-menu-btn2');
        }
    }

    initEventListeners(game) {
        this.elements.startBtn.addEventListener('click', () => {
            game.startGame();
        });

        this.elements.howToPlayBtn.addEventListener('click', () => {
            const info = this.elements.controlsInfo;
            info.style.display = info.style.display === 'none' ? 'block' : 'none';
        });

        if (this.elements.levelSelectBtn) {
            this.elements.levelSelectBtn.addEventListener('click', () => {
                game.goToLevelSelect();
            });
        }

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

        if (this.elements.backToMenuBtn2) {
            this.elements.backToMenuBtn2.addEventListener('click', () => {
                game.goToMainMenu();
            });
        }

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
            case GameState.LEVEL_SELECT:
                this.elements.levelSelectMenu.style.display = 'flex';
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
        this.elements.levelSelectMenu.style.display = 'none';
        this.elements.pauseMenu.style.display = 'none';
        this.elements.gameOverMenu.style.display = 'none';
        this.elements.levelCompleteMenu.style.display = 'none';
        this.elements.victoryMenu.style.display = 'none';
    }

    renderLevelSelect(levelData) {
        if (!this.elements.levelGrid) return;

        this.elements.levelGrid.innerHTML = '';

        const totalLevels = LevelData.getTotalLevels();
        
        for (let i = 1; i <= totalLevels; i++) {
            const level = LevelData.getLevel(i);
            const saveData = levelData.find(l => l.levelNumber === i);
            
            const levelCard = document.createElement('div');
            levelCard.className = 'level-card';
            levelCard.innerHTML = `
                <div class="level-number">${i}</div>
                <div class="level-name">${level.name}</div>
                <div class="level-info">
                    ${saveData && saveData.completed ? `
                        <div class="level-completed">✓ 已完成</div>
                        <div class="level-time">${Utils.formatTime(saveData.bestTime)}</div>
                        <div class="level-score">${saveData.bestScore} 分</div>
                    ` : `
                        <div class="level-locked">🔒 未解锁</div>
                    `}
                </div>
            `;
            
            levelCard.addEventListener('click', () => {
                if (saveData && saveData.completed) {
                    game.selectLevel(i);
                } else if (i === 1) {
                    game.selectLevel(i);
                }
            });
            
            if (saveData && saveData.completed) {
                levelCard.classList.add('completed');
            } else if (i === 1) {
                levelCard.classList.add('unlocked');
            } else {
                levelCard.classList.add('locked');
            }
            
            this.elements.levelGrid.appendChild(levelCard);
        }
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
