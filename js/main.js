window.addEventListener('DOMContentLoaded', () => {
    console.log('=== 冒险闯关游戏初始化 ===');
    console.log('游戏版本: 1.0.0');
    console.log('画布尺寸:', CONFIG.CANVAS.WIDTH, 'x', CONFIG.CANVAS.HEIGHT);
    console.log('总关卡数:', LevelData.getTotalLevels());

    const game = new Game();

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
            }
        }

        if (e.code === 'Digit1' && e.ctrlKey) {
            game.currentLevelNumber = 1;
            game.loadLevel(1);
            game.setState(GameState.PLAYING);
            console.log('跳转到关卡 1');
        }
        if (e.code === 'Digit2' && e.ctrlKey) {
            game.currentLevelNumber = 2;
            game.loadLevel(2);
            game.setState(GameState.PLAYING);
            console.log('跳转到关卡 2');
        }
        if (e.code === 'Digit3' && e.ctrlKey) {
            game.currentLevelNumber = 3;
            game.loadLevel(3);
            game.setState(GameState.PLAYING);
            console.log('跳转到关卡 3');
        }
        if (e.code === 'Digit4' && e.ctrlKey) {
            game.currentLevelNumber = 4;
            game.loadLevel(4);
            game.setState(GameState.PLAYING);
            console.log('跳转到关卡 4');
        }
        if (e.code === 'Digit5' && e.ctrlKey) {
            game.currentLevelNumber = 5;
            game.loadLevel(5);
            game.setState(GameState.PLAYING);
            console.log('跳转到关卡 5');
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
});
