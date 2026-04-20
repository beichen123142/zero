const CONFIG = {
    // 游戏基本设置
    GAME_TITLE: '优化后的2D平台游戏',
    CANVAS_WIDTH: 800,
    CANVAS_HEIGHT: 600,
    FPS: 60,
    FIXED_TIME_STEP: 16.666, // ~60FPS
    MAX_FRAME_SKIP: 5,
    
    // 玩家设置
    PLAYER_SPEED: 5,
    PLAYER_JUMP_FORCE: 15,
    PLAYER_GRAVITY: 0.8,
    PLAYER_WIDTH: 32,
    PLAYER_HEIGHT: 48,
    PLAYER_MAX_LIVES: 3,
    
    // 敌人设置
    ENEMY_SPEED: 2,
    ENEMY_WIDTH: 32,
    ENEMY_HEIGHT: 32,
    
    // 物品设置
    ITEM_SIZE: 20,
    COIN_VALUE: 10,
    
    // 碰撞设置
    CELL_SIZE: 64, // 空间分区网格大小
    
    // 粒子系统设置
    MAX_PARTICLES: 200,
    PARTICLE_LIFETIME: 1000,
    
    // 渲染设置
    RENDER_MARGIN: 100, // 视距裁剪边缘
    
    // 存储设置
    STORAGE_KEY: 'platformer_game_save',
    
    // 游戏状态
    GameState: {
        MENU: 'menu',
        PLAYING: 'playing',
        PAUSED: 'paused',
        GAME_OVER: 'gameOver',
        LEVEL_COMPLETE: 'levelComplete',
        LEVEL_SELECT: 'levelSelect'
    },
    
    // 玩家状态
    PlayerState: {
        IDLE: 'idle',
        RUN: 'run',
        JUMP: 'jump',
        FALL: 'fall',
        ATTACK: 'attack',
        HURT: 'hurt',
        DEAD: 'dead'
    },
    
    // 敌人状态
    EnemyState: {
        PATROL: 'patrol',
        CHASE: 'chase',
        ATTACK: 'attack',
        HURT: 'hurt',
        DEAD: 'dead'
    },
    
    // 按键设置
    KEYS: {
        LEFT: 37,
        RIGHT: 39,
        UP: 38,
        DOWN: 40,
        SPACE: 32,
        ENTER: 13,
        ESC: 27
    },
    
    // 颜色设置
    COLORS: {
        BACKGROUND: '#111',
        PLAYER: '#4CAF50',
        ENEMY: '#F44336',
        PLATFORM: '#666',
        COIN: '#FFD700',
        KEY: '#E91E63',
        DOOR: '#2196F3',
        TEXT: '#FFF'
    },
    
    // 关卡数据
    LEVELS: [
        {
            name: '第一关',
            platforms: [
                { x: 0, y: 560, width: 800, height: 40 },
                { x: 100, y: 480, width: 150, height: 20 },
                { x: 300, y: 400, width: 150, height: 20 },
                { x: 500, y: 320, width: 150, height: 20 },
                { x: 200, y: 240, width: 150, height: 20 },
                { x: 400, y: 160, width: 150, height: 20 }
            ],
            enemies: [
                { x: 200, y: 450, type: 'basic' },
                { x: 400, y: 370, type: 'basic' },
                { x: 600, y: 290, type: 'basic' }
            ],
            items: [
                { x: 150, y: 450, type: 'coin' },
                { x: 350, y: 370, type: 'coin' },
                { x: 550, y: 290, type: 'coin' },
                { x: 250, y: 210, type: 'key' },
                { x: 450, y: 130, type: 'coin' }
            ],
            player: { x: 50, y: 500 },
            door: { x: 700, y: 130, width: 50, height: 50 }
        },
        {
            name: '第二关',
            platforms: [
                { x: 0, y: 560, width: 800, height: 40 },
                { x: 0, y: 480, width: 150, height: 20 },
                { x: 200, y: 400, width: 150, height: 20 },
                { x: 400, y: 480, width: 150, height: 20 },
                { x: 600, y: 400, width: 200, height: 20 },
                { x: 100, y: 320, width: 150, height: 20 },
                { x: 300, y: 240, width: 150, height: 20 },
                { x: 500, y: 160, width: 150, height: 20 }
            ],
            enemies: [
                { x: 100, y: 450, type: 'basic' },
                { x: 300, y: 370, type: 'basic' },
                { x: 500, y: 450, type: 'basic' },
                { x: 700, y: 370, type: 'basic' },
                { x: 200, y: 290, type: 'basic' }
            ],
            items: [
                { x: 50, y: 450, type: 'coin' },
                { x: 250, y: 370, type: 'coin' },
                { x: 450, y: 450, type: 'coin' },
                { x: 650, y: 370, type: 'coin' },
                { x: 150, y: 290, type: 'key' },
                { x: 350, y: 210, type: 'coin' },
                { x: 550, y: 130, type: 'coin' }
            ],
            player: { x: 50, y: 500 },
            door: { x: 700, y: 130, width: 50, height: 50 }
        },
        {
            name: '第三关',
            platforms: [
                { x: 0, y: 560, width: 800, height: 40 },
                { x: 0, y: 480, width: 100, height: 20 },
                { x: 150, y: 400, width: 100, height: 20 },
                { x: 300, y: 480, width: 100, height: 20 },
                { x: 450, y: 400, width: 100, height: 20 },
                { x: 600, y: 480, width: 200, height: 20 },
                { x: 100, y: 320, width: 100, height: 20 },
                { x: 250, y: 240, width: 100, height: 20 },
                { x: 400, y: 160, width: 100, height: 20 },
                { x: 550, y: 80, width: 100, height: 20 }
            ],
            enemies: [
                { x: 50, y: 450, type: 'basic' },
                { x: 200, y: 370, type: 'basic' },
                { x: 350, y: 450, type: 'basic' },
                { x: 500, y: 370, type: 'basic' },
                { x: 650, y: 450, type: 'basic' },
                { x: 150, y: 290, type: 'basic' },
                { x: 300, y: 210, type: 'basic' },
                { x: 450, y: 130, type: 'basic' }
            ],
            items: [
                { x: 50, y: 450, type: 'coin' },
                { x: 200, y: 370, type: 'coin' },
                { x: 350, y: 450, type: 'coin' },
                { x: 500, y: 370, type: 'coin' },
                { x: 650, y: 450, type: 'coin' },
                { x: 150, y: 290, type: 'key' },
                { x: 300, y: 210, type: 'coin' },
                { x: 450, y: 130, type: 'coin' },
                { x: 600, y: 50, type: 'coin' }
            ],
            player: { x: 50, y: 500 },
            door: { x: 600, y: 50, width: 50, height: 50 }
        },
        {
            name: '第四关',
            platforms: [
                { x: 0, y: 560, width: 800, height: 40 },
                { x: 0, y: 480, width: 120, height: 20 },
                { x: 180, y: 400, width: 120, height: 20 },
                { x: 340, y: 320, width: 120, height: 20 },
                { x: 500, y: 240, width: 120, height: 20 },
                { x: 660, y: 160, width: 140, height: 20 },
                { x: 120, y: 480, width: 60, height: 20 },
                { x: 280, y: 400, width: 60, height: 20 },
                { x: 440, y: 320, width: 60, height: 20 },
                { x: 600, y: 240, width: 60, height: 20 },
                { x: 740, y: 160, width: 60, height: 20 }
            ],
            enemies: [
                { x: 60, y: 450, type: 'basic' },
                { x: 240, y: 370, type: 'basic' },
                { x: 400, y: 290, type: 'basic' },
                { x: 560, y: 210, type: 'basic' },
                { x: 720, y: 130, type: 'basic' },
                { x: 150, y: 450, type: 'basic' },
                { x: 310, y: 370, type: 'basic' },
                { x: 470, y: 290, type: 'basic' },
                { x: 630, y: 210, type: 'basic' }
            ],
            items: [
                { x: 60, y: 450, type: 'coin' },
                { x: 240, y: 370, type: 'coin' },
                { x: 400, y: 290, type: 'coin' },
                { x: 560, y: 210, type: 'coin' },
                { x: 720, y: 130, type: 'coin' },
                { x: 150, y: 450, type: 'coin' },
                { x: 310, y: 370, type: 'coin' },
                { x: 470, y: 290, type: 'key' },
                { x: 630, y: 210, type: 'coin' },
                { x: 770, y: 130, type: 'coin' }
            ],
            player: { x: 50, y: 500 },
            door: { x: 770, y: 130, width: 50, height: 50 }
        },
        {
            name: '第五关',
            platforms: [
                { x: 0, y: 560, width: 800, height: 40 },
                { x: 0, y: 480, width: 100, height: 20 },
                { x: 200, y: 400, width: 100, height: 20 },
                { x: 400, y: 320, width: 100, height: 20 },
                { x: 600, y: 240, width: 100, height: 20 },
                { x: 700, y: 160, width: 100, height: 20 },
                { x: 100, y: 400, width: 100, height: 20 },
                { x: 300, y: 320, width: 100, height: 20 },
                { x: 500, y: 240, width: 100, height: 20 },
                { x: 600, y: 160, width: 100, height: 20 },
                { x: 200, y: 320, width: 100, height: 20 },
                { x: 400, y: 240, width: 100, height: 20 },
                { x: 500, y: 160, width: 100, height: 20 },
                { x: 300, y: 240, width: 100, height: 20 },
                { x: 400, y: 160, width: 100, height: 20 }
            ],
            enemies: [
                { x: 50, y: 450, type: 'basic' },
                { x: 250, y: 370, type: 'basic' },
                { x: 450, y: 290, type: 'basic' },
                { x: 650, y: 210, type: 'basic' },
                { x: 750, y: 130, type: 'basic' },
                { x: 150, y: 370, type: 'basic' },
                { x: 350, y: 290, type: 'basic' },
                { x: 550, y: 210, type: 'basic' },
                { x: 650, y: 130, type: 'basic' },
                { x: 250, y: 290, type: 'basic' },
                { x: 450, y: 210, type: 'basic' },
                { x: 550, y: 130, type: 'basic' },
                { x: 350, y: 210, type: 'basic' },
                { x: 450, y: 130, type: 'basic' }
            ],
            items: [
                { x: 50, y: 450, type: 'coin' },
                { x: 250, y: 370, type: 'coin' },
                { x: 450, y: 290, type: 'coin' },
                { x: 650, y: 210, type: 'coin' },
                { x: 750, y: 130, type: 'coin' },
                { x: 150, y: 370, type: 'coin' },
                { x: 350, y: 290, type: 'coin' },
                { x: 550, y: 210, type: 'key' },
                { x: 650, y: 130, type: 'coin' },
                { x: 250, y: 290, type: 'coin' },
                { x: 450, y: 210, type: 'coin' },
                { x: 550, y: 130, type: 'coin' },
                { x: 350, y: 210, type: 'coin' },
                { x: 450, y: 130, type: 'coin' }
            ],
            player: { x: 50, y: 500 },
            door: { x: 450, y: 130, width: 50, height: 50 }
        }
    ]
};
