class InputManager {
    constructor() {
        this.keys = new Array(256).fill(false);
        this.keysJustPressed = new Array(256).fill(false);
        this.keysJustReleased = new Array(256).fill(false);
        this.keysHeld = new Array(256).fill(0);
        
        this.keyCodes = {
            LEFT: [37, 65],     // ArrowLeft, A
            RIGHT: [39, 68],    // ArrowRight, D
            UP: [38, 87, 32],   // ArrowUp, W, Space
            JUMP: [38, 87, 32], // ArrowUp, W, Space
            ATTACK: [88, 74],   // X, J
            PAUSE: [27, 80]     // Escape, P
        };

        this.frame = 0;
        this.events = [];
        this.eventQueue = [];

        this.init();
    }

    init() {
        window.addEventListener('keydown', (e) => {
            if (e.code === 'Space') {
                e.preventDefault();
            }
            this.keys[e.keyCode] = true;
            this.eventQueue.push({ type: 'keydown', keyCode: e.keyCode, timestamp: Date.now() });
        });

        window.addEventListener('keyup', (e) => {
            this.keys[e.keyCode] = false;
            this.eventQueue.push({ type: 'keyup', keyCode: e.keyCode, timestamp: Date.now() });
        });

        window.addEventListener('blur', () => {
            this.clear();
        });
    }

    update() {
        this.frame++;

        // 处理事件队列
        while (this.eventQueue.length > 0) {
            const event = this.eventQueue.shift();
            this.processEvent(event);
        }

        // 更新按键状态
        for (let i = 0; i < 256; i++) {
            if (this.keys[i]) {
                this.keysHeld[i]++;
            } else {
                this.keysHeld[i] = 0;
            }
        }
    }

    processEvent(event) {
        const { type, keyCode } = event;
        
        if (type === 'keydown') {
            if (!this.keysJustPressed[keyCode]) {
                this.keysJustPressed[keyCode] = true;
            }
            this.keysJustReleased[keyCode] = false;
        } else if (type === 'keyup') {
            this.keysJustPressed[keyCode] = false;
            this.keysJustReleased[keyCode] = true;
        }
    }

    isKeyDown(keyCode) {
        return this.keys[keyCode] === true;
    }

    isKeyJustPressed(keyCode) {
        return this.keysJustPressed[keyCode] === true;
    }

    isKeyJustReleased(keyCode) {
        return this.keysJustReleased[keyCode] === true;
    }

    isKeyHeld(keyCode, frames) {
        return this.keysHeld[keyCode] >= frames;
    }

    isAnyKeyDown(keys) {
        for (const key of keys) {
            if (this.keys[key]) {
                return true;
            }
        }
        return false;
    }

    isAnyKeyJustPressed(keys) {
        for (const key of keys) {
            if (this.keysJustPressed[key]) {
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
        return this.getAxis(this.keyCodes.LEFT, this.keyCodes.RIGHT);
    }

    getVerticalAxis() {
        return this.getAxis([40, 83], [38, 87]); // Down, S / Up, W
    }

    isJumpPressed() {
        return this.isAnyKeyJustPressed(this.keyCodes.JUMP);
    }

    isJumpHeld() {
        return this.isAnyKeyDown(this.keyCodes.JUMP);
    }

    isAttackPressed() {
        return this.isAnyKeyJustPressed(this.keyCodes.ATTACK);
    }

    isPausePressed() {
        return this.isAnyKeyJustPressed(this.keyCodes.PAUSE);
    }

    clear() {
        for (let i = 0; i < 256; i++) {
            this.keys[i] = false;
            this.keysJustPressed[i] = false;
            this.keysJustReleased[i] = false;
            this.keysHeld[i] = 0;
        }
        this.eventQueue = [];
    }

    resetJustPressed() {
        for (let i = 0; i < 256; i++) {
            this.keysJustPressed[i] = false;
            this.keysJustReleased[i] = false;
        }
    }

    getKeyCode(code) {
        switch (code) {
            case 'ArrowLeft': return 37;
            case 'ArrowRight': return 39;
            case 'ArrowUp': return 38;
            case 'ArrowDown': return 40;
            case 'Space': return 32;
            case 'KeyA': return 65;
            case 'KeyD': return 68;
            case 'KeyW': return 87;
            case 'KeyS': return 83;
            case 'KeyX': return 88;
            case 'KeyJ': return 74;
            case 'Escape': return 27;
            case 'KeyP': return 80;
            default: return null;
        }
    }

    getStats() {
        return {
            keysDown: this.keys.filter(k => k).length,
            eventsPending: this.eventQueue.length,
            frame: this.frame
        };
    }
}

const Input = new InputManager();
