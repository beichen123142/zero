const Utils = {
    clamp(value, min, max) {
        return Math.max(min, Math.min(max, value));
    },

    random(min, max) {
        return Math.random() * (max - min) + min;
    },

    randomInt(min, max) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    },

    lerp(a, b, t) {
        return a + (b - a) * t;
    },

    distance(x1, y1, x2, y2) {
        const dx = x2 - x1;
        const dy = y2 - y1;
        return Math.sqrt(dx * dx + dy * dy);
    },

    distanceSquared(x1, y1, x2, y2) {
        const dx = x2 - x1;
        const dy = y2 - y1;
        return dx * dx + dy * dy;
    },

    angle(x1, y1, x2, y2) {
        return Math.atan2(y2 - y1, x2 - x1);
    },

    normalize(x, y) {
        const length = Math.sqrt(x * x + y * y);
        if (length === 0) return { x: 0, y: 0 };
        return { x: x / length, y: y / length };
    },

    rectContains(rect, x, y) {
        return x >= rect.x && x <= rect.x + rect.width &&
               y >= rect.y && y <= rect.y + rect.height;
    },

    rectOverlap(rect1, rect2) {
        return rect1.x < rect2.x + rect2.width &&
               rect1.x + rect1.width > rect2.x &&
               rect1.y < rect2.y + rect2.height &&
               rect1.y + rect1.height > rect2.y;
    },

    circleRectCollision(circle, rect) {
        const closestX = Utils.clamp(circle.x, rect.x, rect.x + rect.width);
        const closestY = Utils.clamp(circle.y, rect.y, rect.y + rect.height);
        const dx = circle.x - closestX;
        const dy = circle.y - closestY;
        return (dx * dx + dy * dy) < (circle.radius * circle.radius);
    },

    formatTime(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    },

    deepClone(obj) {
        return JSON.parse(JSON.stringify(obj));
    },

    arrayShuffle(array) {
        const result = [...array];
        for (let i = result.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [result[i], result[j]] = [result[j], result[i]];
        }
        return result;
    },

    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    },

    throttle(func, limit) {
        let inThrottle;
        return function(...args) {
            if (!inThrottle) {
                func.apply(this, args);
                inThrottle = true;
                setTimeout(() => inThrottle = false, limit);
            }
        };
    },

    easeInQuad(t) {
        return t * t;
    },

    easeOutQuad(t) {
        return t * (2 - t);
    },

    easeInOutQuad(t) {
        return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
    },

    easeInCubic(t) {
        return t * t * t;
    },

    easeOutCubic(t) {
        return (--t) * t * t + 1;
    },

    easeInOutCubic(t) {
        return t < 0.5 ? 4 * t * t * t : (t - 1) * (2 * t - 2) * (2 * t - 2) + 1;
    },

    // 存储管理
    Storage: {
        save(key, data) {
            try {
                const saveData = {
                    version: CONFIG.STORAGE.VERSION,
                    timestamp: Date.now(),
                    data: data
                };
                localStorage.setItem(key, JSON.stringify(saveData));
                return true;
            } catch (error) {
                console.error('保存失败:', error);
                return false;
            }
        },

        load(key) {
            try {
                const saveData = localStorage.getItem(key);
                if (!saveData) return null;
                
                const parsed = JSON.parse(saveData);
                if (parsed.version !== CONFIG.STORAGE.VERSION) {
                    console.warn('存档版本不兼容，已重置');
                    return null;
                }
                return parsed.data;
            } catch (error) {
                console.error('加载失败:', error);
                return null;
            }
        },

        remove(key) {
            try {
                localStorage.removeItem(key);
                return true;
            } catch (error) {
                console.error('删除失败:', error);
                return false;
            }
        },

        clear() {
            try {
                localStorage.clear();
                return true;
            } catch (error) {
                console.error('清空失败:', error);
                return false;
            }
        },

        has(key) {
            return localStorage.getItem(key) !== null;
        }
    },

    // 性能监控
    Performance: {
        startTime: 0,
        frameCount: 0,
        lastTime: 0,
        fps: 0,
        fpsHistory: [],
        maxFps: 0,
        minFps: 100,
        avgFps: 0,

        start() {
            this.startTime = performance.now();
            this.lastTime = this.startTime;
            this.frameCount = 0;
            this.fpsHistory = [];
        },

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
                
                this.frameCount = 0;
                this.lastTime = now;
            }
        },

        getStats() {
            return {
                fps: this.fps,
                maxFps: this.maxFps,
                minFps: this.minFps,
                avgFps: this.avgFps,
                frameCount: this.frameCount
            };
        },

        log() {
            const stats = this.getStats();
            console.log(`FPS: ${stats.fps} (Avg: ${stats.avgFps}, Min: ${stats.minFps}, Max: ${stats.maxFps})`);
        }
    }
};

const Vector2 = {
    create(x = 0, y = 0) {
        return { x, y };
    },

    add(v1, v2) {
        return { x: v1.x + v2.x, y: v1.y + v2.y };
    },

    subtract(v1, v2) {
        return { x: v1.x - v2.x, y: v1.y - v2.y };
    },

    multiply(v, scalar) {
        return { x: v.x * scalar, y: v.y * scalar };
    },

    divide(v, scalar) {
        if (scalar === 0) return { x: 0, y: 0 };
        return { x: v.x / scalar, y: v.y / scalar };
    },

    length(v) {
        return Math.sqrt(v.x * v.x + v.y * v.y);
    },

    lengthSquared(v) {
        return v.x * v.x + v.y * v.y;
    },

    normalize(v) {
        const length = Vector2.length(v);
        if (length === 0) return { x: 0, y: 0 };
        return { x: v.x / length, y: v.y / length };
    },

    dot(v1, v2) {
        return v1.x * v2.x + v1.y * v2.y;
    },

    angle(v1, v2) {
        return Math.atan2(v2.y - v1.y, v2.x - v1.x);
    },

    lerp(v1, v2, t) {
        return {
            x: v1.x + (v2.x - v1.x) * t,
            y: v1.y + (v2.y - v1.y) * t
        };
    },

    equals(v1, v2) {
        return v1.x === v2.x && v1.y === v2.y;
    },

    clone(v) {
        return { x: v.x, y: v.y };
    },

    distance(v1, v2) {
        const dx = v2.x - v1.x;
        const dy = v2.y - v1.y;
        return Math.sqrt(dx * dx + dy * dy);
    },

    distanceSquared(v1, v2) {
        const dx = v2.x - v1.x;
        const dy = v2.y - v1.y;
        return dx * dx + dy * dy;
    }
};

// 内存池实现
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

    size() {
        return this.pool.length + this.inUse.size;
    }

    inUseCount() {
        return this.inUse.size;
    }

    availableCount() {
        return this.pool.length;
    }
}
