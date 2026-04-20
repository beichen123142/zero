class InputManager {
    constructor() {
        this.keys = {};
        this.keysJustPressed = {};
        this.keysJustReleased = {};
        this.lastKeys = {};
        
        this.init();
    }

    init() {
        window.addEventListener('keydown', (e) => {
            if (e.code === 'Space') {
                e.preventDefault();
            }
            this.keys[e.code] = true;
        });

        window.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
        });

        window.addEventListener('blur', () => {
            this.clear();
        });
    }

    update() {
        for (const code in this.keys) {
            this.keysJustPressed[code] = this.keys[code] && !this.lastKeys[code];
            this.keysJustReleased[code] = !this.keys[code] && this.lastKeys[code];
            this.lastKeys[code] = this.keys[code];
        }
    }

    isKeyDown(code) {
        return this.keys[code] === true;
    }

    isKeyJustPressed(code) {
        return this.keysJustPressed[code] === true;
    }

    isKeyJustReleased(code) {
        return this.keysJustReleased[code] === true;
    }

    isAnyKeyDown(codes) {
        for (const code of codes) {
            if (this.isKeyDown(code)) {
                return true;
            }
        }
        return false;
    }

    isAnyKeyJustPressed(codes) {
        for (const code of codes) {
            if (this.isKeyJustPressed(code)) {
                return true;
            }
        }
        return false;
    }

    getAxis(negativeKeys, positiveKeys) {
        let axis = 0;
        if (this.isAnyKeyDown(negativeKeys)) axis -= 1;
        if (this.isAnyKeyDown(positiveKeys)) axis += 1;
        return axis;
    }

    getHorizontalAxis() {
        return this.getAxis(CONFIG.KEYS.LEFT, CONFIG.KEYS.RIGHT);
    }

    getVerticalAxis() {
        return this.getAxis(CONFIG.KEYS.UP, ['ArrowDown', 'KeyS']);
    }

    isJumpPressed() {
        return this.isAnyKeyJustPressed(CONFIG.KEYS.JUMP);
    }

    isJumpHeld() {
        return this.isAnyKeyDown(CONFIG.KEYS.JUMP);
    }

    isAttackPressed() {
        return this.isAnyKeyJustPressed(CONFIG.KEYS.ATTACK);
    }

    isPausePressed() {
        return this.isAnyKeyJustPressed(CONFIG.KEYS.PAUSE);
    }

    clear() {
        for (const code in this.keys) {
            this.keys[code] = false;
            this.lastKeys[code] = false;
            this.keysJustPressed[code] = false;
            this.keysJustReleased[code] = false;
        }
    }

    resetJustPressed() {
        for (const code in this.keysJustPressed) {
            this.keysJustPressed[code] = false;
        }
        for (const code in this.keysJustReleased) {
            this.keysJustReleased[code] = false;
        }
    }
}

const Input = new InputManager();
