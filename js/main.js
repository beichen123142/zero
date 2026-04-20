let game;

function initGame() {
    const canvas = document.getElementById('gameCanvas');
    canvas.width = CONFIG.CANVAS_WIDTH;
    canvas.height = CONFIG.CANVAS_HEIGHT;
    
    game = new Game(canvas);
    game.init();
}

function startGame() {
    if (game) {
        game.startGame();
        document.getElementById('mainMenu').style.display = 'none';
    }
}

function showLevelSelect() {
    if (game) {
        game.showLevelSelect();
    }
}

function showOptimizationDemo() {
    window.open('optimization-demo.html', '_blank');
}

function backToMainMenu() {
    if (game) {
        game.backToMainMenu();
    }
}

function restartGame() {
    if (game) {
        game.restartGame();
    }
}

function nextLevel() {
    if (game) {
        game.nextLevel();
    }
}

// 页面加载完成后初始化游戏
window.addEventListener('load', initGame);
