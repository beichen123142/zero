const CONFIG = {
    CANVAS: {
        WIDTH: 960,
        HEIGHT: 540
    },
    
    GRAVITY: 0.6,
    
    PLAYER: {
        WIDTH: 32,
        HEIGHT: 48,
        SPEED: 5,
        JUMP_FORCE: 14,
        MAX_HEALTH: 3,
        INVINCIBLE_TIME: 60,
        ATTACK_RANGE: 50,
        ATTACK_DAMAGE: 1,
        ATTACK_COOLDOWN: 30
    },
    
    ENEMY: {
        WIDTH: 32,
        HEIGHT: 32,
        SPEED: 1.5,
        DAMAGE: 1,
        PATROL_DISTANCE: 100,
        CHASE_DISTANCE: 150,
        HEALTH: 2,
        SCORE: 100
    },
    
    ITEMS: {
        COIN: {
            WIDTH: 20,
            HEIGHT: 20,
            SCORE: 10,
            ANIMATION_SPEED: 0.1
        },
        KEY: {
            WIDTH: 24,
            HEIGHT: 24
        },
        HEALTH: {
            WIDTH: 24,
            HEIGHT: 24,
            RESTORE: 1
        },
        POWERUP: {
            WIDTH: 28,
            HEIGHT: 28,
            DURATION: 300
        }
    },
    
    LEVELS: {
        TOTAL: 5,
        COMPLETE_SCORE: 500
    },
    
    PARTICLES: {
        MAX_COUNT: 100,
        DEFAULT_LIFETIME: 30
    },
    
    COLORS: {
        PLAYER: '#4FC3F7',
        PLAYER_OUTLINE: '#0288D1',
        ENEMY: '#F44336',
        ENEMY_OUTLINE: '#B71C1C',
        PLATFORM: '#8D6E63',
        PLATFORM_TOP: '#A1887F',
        COIN: '#FFD700',
        KEY: '#FFC107',
        HEALTH: '#E91E63',
        POWERUP: '#9C27B0',
        SPIKE: '#424242',
        DOOR: '#795548',
        DOOR_OPEN: '#4CAF50',
        BG_CLOUD: '#FFFFFF',
        BG_GROUND: '#8BC34A',
        BG_SKY: '#87CEEB'
    },
    
    KEYS: {
        LEFT: ['ArrowLeft', 'KeyA'],
        RIGHT: ['ArrowRight', 'KeyD'],
        UP: ['ArrowUp', 'KeyW', 'Space'],
        JUMP: ['ArrowUp', 'KeyW', 'Space'],
        ATTACK: ['KeyX', 'KeyJ'],
        PAUSE: ['Escape', 'KeyP']
    },
    
    STORAGE: {
        SAVE_KEY: 'adventure_game_save',
        VERSION: '1.0'
    },
    
    OPTIMIZATION: {
        ENABLE_FRAME_SKIP: true,
        MAX_FRAME_SKIP: 5,
        ENABLE_CACHE: true,
        CACHE_SIZE: 100
    }
};

const GameState = {
    MENU: 'menu',
    LEVEL_SELECT: 'levelSelect',
    PLAYING: 'playing',
    PAUSED: 'paused',
    GAME_OVER: 'gameOver',
    LEVEL_COMPLETE: 'levelComplete',
    VICTORY: 'victory'
};

const Direction = {
    LEFT: -1,
    RIGHT: 1,
    UP: -1,
    DOWN: 1
};
