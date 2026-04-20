class Utils {
    static random(min, max) {
        return Math.random() * (max - min) + min;
    }

    static clamp(value, min, max) {
        return Math.max(min, Math.min(max, value));
    }

    static distance(x1, y1, x2, y2) {
        return Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2));
    }

    static angle(x1, y1, x2, y2) {
        return Math.atan2(y2 - y1, x2 - x1);
    }

    static normalizeVector(x, y) {
        const length = Math.sqrt(x * x + y * y);
        if (length === 0) return { x: 0, y: 0 };
        return { x: x / length, y: y / length };
    }
}

class ObjectPool {
    constructor(createFn, maxSize = 100) {
        this.createFn = createFn;
        this.maxSize = maxSize;
        this.pool = [];
        this.inUse = new Set();
    }

    get() {
        if (this.pool.length > 0) {
            const obj = this.pool.pop();
            this.inUse.add(obj);
            return obj;
        }
        if (this.inUse.size < this.maxSize) {
            const obj = this.createFn();
            this.inUse.add(obj);
            return obj;
        }
        return null;
    }

    release(obj) {
        if (this.inUse.has(obj)) {
            this.inUse.delete(obj);
            if (this.pool.length < this.maxSize) {
                this.pool.push(obj);
            }
        }
    }

    clear() {
        this.pool = [];
        this.inUse.clear();
    }

    getSize() {
        return this.pool.length + this.inUse.size;
    }

    getInUseSize() {
        return this.inUse.size;
    }
}

class PerformanceMonitor {
    constructor() {
        this.startTime = performance.now();
        this.frameCount = 0;
        this.lastTime = this.startTime;
        this.fps = 0;
        this.fpsHistory = [];
        this.maxFps = 0;
        this.minFps = 100;
        this.avgFps = 0;
        this.memoryHistory = [];
    }

    tick() {
        this.frameCount++;
        const now = performance.now();
        const delta = now - this.lastTime;
        
        if (delta >= 1000) {
            this.fps = Math.round((this.frameCount * 1000) / delta);
            this.fpsHistory.push(this.fps);
            if (this.fpsHistory.length > 60) {
                this.fpsHistory.shift();
            }
            
            this.maxFps = Math.max(this.maxFps, this.fps);
            this.minFps = Math.min(this.minFps, this.fps);
            this.avgFps = Math.round(this.fpsHistory.reduce((a, b) => a + b, 0) / this.fpsHistory.length);
            
            if (performance.memory) {
                this.memoryHistory.push(performance.memory.usedJSHeapSize / 1024 / 1024);
                if (this.memoryHistory.length > 60) {
                    this.memoryHistory.shift();
                }
            }
            
            this.frameCount = 0;
            this.lastTime = now;
        }
    }

    getStats() {
        return {
            fps: this.fps,
            maxFps: this.maxFps,
            minFps: this.minFps,
            avgFps: this.avgFps,
            memory: performance.memory ? performance.memory.usedJSHeapSize / 1024 / 1024 : 0
        };
    }

    log() {
        const stats = this.getStats();
        console.log(`FPS: ${stats.fps} (Avg: ${stats.avgFps}, Min: ${stats.minFps}, Max: ${stats.maxFps})`);
        console.log(`Memory: ${stats.memory.toFixed(2)} MB`);
    }
}

class StorageManager {
    static save(key, data) {
        try {
            localStorage.setItem(key, JSON.stringify(data));
            return true;
        } catch (error) {
            console.error('保存数据失败:', error);
            return false;
        }
    }

    static load(key, defaultValue = null) {
        try {
            const data = localStorage.getItem(key);
            return data ? JSON.parse(data) : defaultValue;
        } catch (error) {
            console.error('加载数据失败:', error);
            return defaultValue;
        }
    }

    static remove(key) {
        try {
            localStorage.removeItem(key);
            return true;
        } catch (error) {
            console.error('删除数据失败:', error);
            return false;
        }
    }

    static clear() {
        try {
            localStorage.clear();
            return true;
        } catch (error) {
            console.error('清空数据失败:', error);
            return false;
        }
    }
}

class GameSave {
    constructor() {
        this.saveData = {
            levels: [],
            currentLevel: 0,
            totalScore: 0,
            totalTime: 0,
            bestTimes: [],
            bestScores: []
        };
    }

    load() {
        const data = StorageManager.load(CONFIG.STORAGE_KEY, this.saveData);
        this.saveData = data;
        return data;
    }

    save() {
        return StorageManager.save(CONFIG.STORAGE_KEY, this.saveData);
    }

    updateLevel(levelIndex, completed = false, score = 0, time = 0) {
        if (!this.saveData.levels[levelIndex]) {
            this.saveData.levels[levelIndex] = {
                completed: false,
                score: 0,
                time: 0
            };
        }
        
        if (completed) {
            this.saveData.levels[levelIndex].completed = true;
            if (score > (this.saveData.levels[levelIndex].score || 0)) {
                this.saveData.levels[levelIndex].score = score;
            }
            if (time < (this.saveData.levels[levelIndex].time || Infinity)) {
                this.saveData.levels[levelIndex].time = time;
            }
        }
        
        this.saveData.currentLevel = levelIndex;
        this.save();
    }

    getLevelData(levelIndex) {
        return this.saveData.levels[levelIndex] || {
            completed: false,
            score: 0,
            time: 0
        };
    }

    getCurrentLevel() {
        return this.saveData.currentLevel || 0;
    }

    getTotalScore() {
        return this.saveData.totalScore || 0;
    }

    setTotalScore(score) {
        this.saveData.totalScore = score;
        this.save();
    }
}
