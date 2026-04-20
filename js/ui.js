class UIManager {
    constructor() {
        this.elements = {};
        this.initElements();
    }

    initElements() {
        this.elements = {
            mainMenu: document.getElementById('mainMenu'),
            levelSelect: document.getElementById('levelSelect'),
            gameOver: document.getElementById('gameOver'),
            levelComplete: document.getElementById('levelComplete'),
            hud: {
                score: document.getElementById('score'),
                lives: document.getElementById('lives'),
                keys: document.getElementById('keys'),
                time: document.getElementById('time')
            },
            performance: {
                fps: document.getElementById('fps'),
                memory: document.getElementById('memory'),
                objects: document.getElementById('objects')
            }
        };
    }

    showMenu(menuId) {
        this.hideAllMenus();
        if (this.elements[menuId]) {
            this.elements[menuId].style.display = 'block';
        }
    }

    hideAllMenus() {
        Object.keys(this.elements).forEach(key => {
            if (typeof this.elements[key] === 'object' && this.elements[key].style) {
                this.elements[key].style.display = 'none';
            }
        });
    }

    updateHUD(data) {
        if (data.score !== undefined) {
            this.elements.hud.score.textContent = data.score;
        }
        if (data.lives !== undefined) {
            this.elements.hud.lives.textContent = data.lives;
        }
        if (data.keys !== undefined) {
            this.elements.hud.keys.textContent = data.keys;
        }
        if (data.time !== undefined) {
            this.elements.hud.time.textContent = data.time;
        }
    }

    updatePerformance(data) {
        if (data.fps !== undefined) {
            this.elements.performance.fps.textContent = data.fps;
        }
        if (data.memory !== undefined) {
            this.elements.performance.memory.textContent = data.memory.toFixed(1);
        }
        if (data.objects !== undefined) {
            this.elements.performance.objects.textContent = data.objects;
        }
    }

    updateGameOver(score) {
        document.getElementById('finalScore').textContent = score;
    }

    updateLevelComplete(score, time) {
        document.getElementById('levelScore').textContent = score;
        document.getElementById('levelTime').textContent = time;
    }

    createLevelCards(levels, currentLevel, onLevelSelect) {
        const levelGrid = document.getElementById('levelGrid');
        levelGrid.innerHTML = '';
        
        levels.forEach((level, index) => {
            const levelCard = document.createElement('div');
            levelCard.className = 'level-card';
            if (level.completed) {
                levelCard.classList.add('completed');
            }
            if (index === currentLevel) {
                levelCard.classList.add('current');
            }
            
            levelCard.innerHTML = `
                <div>关卡 ${index + 1}</div>
                ${level.completed ? `
                    <div class="level-info">最佳时间: ${level.time}s</div>
                    <div class="level-info">最高分: ${level.score}</div>
                ` : ''}
            `;
            
            levelCard.onclick = () => onLevelSelect(index);
            levelGrid.appendChild(levelCard);
        });
    }
}
