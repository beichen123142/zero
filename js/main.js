window.addEventListener('DOMContentLoaded', () => {
    console.log('=== 冒险闯关游戏初始化 ===');
    console.log('游戏版本: 1.0.0');
    console.log('画布尺寸:', CONFIG.CANVAS.WIDTH, 'x', CONFIG.CANVAS.HEIGHT);
    console.log('总关卡数:', LevelData.getTotalLevels());
    console.log('存储键:', CONFIG.STORAGE.SAVE_KEY);

    const game = window.game = new Game();

    // 添加关卡选择按钮
    const startBtn = document.getElementById('start-btn');
    if (startBtn) {
        const levelSelectBtn = document.createElement('button');
        levelSelectBtn.id = 'level-select-btn';
        levelSelectBtn.className = 'menu-btn';
        levelSelectBtn.textContent = '选择关卡';
        startBtn.parentNode.insertBefore(levelSelectBtn, startBtn.nextSibling);
    }

    // 添加CSS样式
    const style = document.createElement('style');
    style.textContent = `
        .level-grid {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 20px;
            margin: 30px 0;
            max-width: 600px;
        }
        
        .level-card {
            background: rgba(255, 255, 255, 0.1);
            border: 2px solid #333;
            border-radius: 10px;
            padding: 20px;
            text-align: center;
            cursor: pointer;
            transition: all 0.3s ease;
        }
        
        .level-card:hover {
            transform: translateY(-5px);
            box-shadow: 0 5px 15px rgba(0, 0, 0, 0.3);
        }
        
        .level-card.completed {
            border-color: #4CAF50;
            background: rgba(76, 175, 80, 0.2);
        }
        
        .level-card.unlocked {
            border-color: #2196F3;
            background: rgba(33, 150, 243, 0.2);
        }
        
        .level-card.locked {
            border-color: #666;
            background: rgba(102, 102, 102, 0.2);
            cursor: not-allowed;
        }
        
        .level-number {
            font-size: 36px;
            font-weight: bold;
            color: #FFD700;
            margin-bottom: 10px;
        }
        
        .level-name {
            font-size: 16px;
            color: #fff;
            margin-bottom: 15px;
        }
        
        .level-info {
            font-size: 14px;
            color: #aaa;
        }
        
        .level-completed {
            color: #4CAF50;
            margin-bottom: 5px;
        }
        
        .level-time {
            margin-bottom: 5px;
        }
        
        .level-score {
            color: #FFD700;
        }
        
        .level-locked {
            color: #666;
        }
    `;
    document.head.appendChild(style);

    window.addEventListener('keydown', (e) => {
        if (e.code === 'F12') {
            console.log('=== 游戏调试信息 ===');
            console.log('当前状态:', game.state);
            console.log('当前关卡:', game.currentLevelNumber);
            console.log('FPS:', game.getFPS());
            if (game.player) {
                console.log('玩家位置:', Math.round(game.player.x), Math.round(game.player.y));
                console.log('玩家生命值:', game.player.health);
                console.log('玩家金币:', game.player.coins);
                console.log('玩家得分:', game.player.score);
                console.log('是否持有钥匙:', game.player.hasKey);
                console.log('是否无敌:', game.player.isPoweredUp);
            }
            if (game.currentLevel) {
                console.log('剩余敌人:', game.currentLevel.getActiveEnemiesCount());
                console.log('剩余物品:', game.currentLevel.getActiveItemsCount());
                console.log('收集进度:', game.currentLevel.getCompletionPercentage(), '%');
            }
            console.log('存储数据:', game.getSaveData());
        }

        if (e.code === 'Digit1' && e.ctrlKey) {
            game.selectLevel(1);
            console.log('跳转到关卡 1');
        }
        if (e.code === 'Digit2' && e.ctrlKey) {
            game.selectLevel(2);
            console.log('跳转到关卡 2');
        }
        if (e.code === 'Digit3' && e.ctrlKey) {
            game.selectLevel(3);
            console.log('跳转到关卡 3');
        }
        if (e.code === 'Digit4' && e.ctrlKey) {
            game.selectLevel(4);
            console.log('跳转到关卡 4');
        }
        if (e.code === 'Digit5' && e.ctrlKey) {
            game.selectLevel(5);
            console.log('跳转到关卡 5');
        }

        if (e.code === 'KeyR' && e.ctrlKey) {
            game.resetSaveData();
            console.log('重置存档数据');
        }
    });

    console.log('游戏已准备就绪！');
    console.log('=== 操作说明 ===');
    console.log('← → 或 A D: 移动');
    console.log('↑ 或 W 或 空格: 跳跃');
    console.log('X 或 J: 攻击');
    console.log('ESC 或 P: 暂停');
    console.log('F12: 显示调试信息');
    console.log('Ctrl + 1-5: 跳转到对应关卡');
    console.log('Ctrl + R: 重置存档');
});
