class InputManager {
    constructor() {
        this.keys = new Array(256).fill(false);
        this.keysJustPressed = new Array(256).fill(false);
        this.keysJustReleased = new Array(256).fill(false);
        this.keysHeld = new Array(256).fill(0);
        this.eventQueue = [];
        this.frame = 0;
        this.keyCodes = CONFIG.KEYS;

        this.initEventListeners();
    }

    initEventListeners() {
        window.addEventListener('keydown', (e) => {
            this.eventQueue.push({ type: 'keydown', keyCode: e.keyCode, timestamp: Date.now() });
        });

        window.addEventListener('keyup', (e) => {
            this.eventQueue.push({ type: 'keyup', keyCode: e.keyCode, timestamp: Date.now() });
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
            if (!this.keys[keyCode]) {
                this.keys[keyCode] = true;
                this.keysJustPressed[keyCode] = true;
            }
            this.keysJustReleased[keyCode] = false;
        } else if (type === 'keyup') {
            this.keys[keyCode] = false;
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

    getKeyHeldDuration(keyCode) {
        return this.keysHeld[keyCode];
    }

    isAnyKeyDown(...keyCodes) {
        for (const keyCode of keyCodes) {
            if (this.isKeyDown(keyCode)) {
                return true;
            }
        }
        return false;
    }

    getHorizontalAxis() {
        let axis = 0;
        if (this.isAnyKeyDown(this.keyCodes.LEFT)) axis -= 1;
        if (this.isAnyKeyDown(this.keyCodes.RIGHT)) axis += 1;
        return axis;
    }

    getVerticalAxis() {
        let axis = 0;
        if (this.isAnyKeyDown(this.keyCodes.UP)) axis -= 1;
        if (this.isAnyKeyDown(this.keyCodes.DOWN)) axis += 1;
        return axis;
    }

    reset() {
        this.keys.fill(false);
        this.keysJustPressed.fill(false);
        this.keysJustReleased.fill(false);
        this.keysHeld.fill(0);
        this.eventQueue = [];
    }
}
