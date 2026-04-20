class CollisionManager {
    constructor(cellSize = CONFIG.CELL_SIZE) {
        this.cellSize = cellSize;
        this.grid = new Map();
        this.objects = [];
    }

    clearGrid() {
        this.grid.clear();
        this.objects = [];
    }

    addObject(obj) {
        this.objects.push(obj);
        this.insertIntoGrid(obj);
    }

    insertIntoGrid(obj) {
        if (!obj || !obj.x || !obj.y || !obj.width || !obj.height) return;
        
        const cells = this.getCells(obj);
        for (const cell of cells) {
            const key = `${Math.floor(cell.x / this.cellSize)},${Math.floor(cell.y / this.cellSize)}`;
            if (!this.grid.has(key)) {
                this.grid.set(key, []);
            }
            this.grid.get(key).push(obj);
        }
    }

    getCells(obj) {
        if (!obj || !obj.x || !obj.y || !obj.width || !obj.height) return [];
        
        const cells = [];
        const startX = Math.floor(obj.x / this.cellSize);
        const startY = Math.floor(obj.y / this.cellSize);
        const endX = Math.floor((obj.x + obj.width) / this.cellSize);
        const endY = Math.floor((obj.y + obj.height) / this.cellSize);

        for (let x = startX; x <= endX; x++) {
            for (let y = startY; y <= endY; y++) {
                cells.push({ x, y });
            }
        }
        return cells;
    }

    checkGridBroadPhase() {
        const pairs = [];
        const checked = new Set();

        for (const [cellKey, cellObjects] of this.grid.entries()) {
            for (let i = 0; i < cellObjects.length; i++) {
                for (let j = i + 1; j < cellObjects.length; j++) {
                    const a = cellObjects[i];
                    const b = cellObjects[j];
                    const pairKey = `${Math.min(i, j)},${Math.max(i, j)}`;
                    if (!checked.has(pairKey)) {
                        checked.add(pairKey);
                        pairs.push({ a, b });
                    }
                }
            }
        }
        return pairs;
    }

    checkAABB(a, b) {
        if (!a || !b) return false;
        return a.x < b.x + b.width &&
               a.x + a.width > b.x &&
               a.y < b.y + b.height &&
               a.y + a.height > b.y;
    }

    resolveCollision(a, b) {
        if (!a || !b) return;
        
        const overlapX = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
        const overlapY = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
        
        if (overlapX < overlapY) {
            if (a.x < b.x) {
                a.x -= overlapX;
            } else {
                a.x += overlapX;
            }
        } else {
            if (a.y < b.y) {
                a.y -= overlapY;
                if (a.velocityY) a.velocityY = 0;
                if (a.onGround !== undefined) a.onGround = true;
            } else {
                a.y += overlapY;
                if (a.velocityY) a.velocityY = 0;
            }
        }
    }

    resolveCollisions() {
        const pairs = this.checkGridBroadPhase();
        for (const { a, b } of pairs) {
            if (this.checkAABB(a, b)) {
                this.resolveCollision(a, b);
            }
        }
    }

    checkCollision(obj, type = null) {
        const cells = this.getCells(obj);
        const collisions = [];
        
        for (const cell of cells) {
            const key = `${Math.floor(cell.x / this.cellSize)},${Math.floor(cell.y / this.cellSize)}`;
            const cellObjects = this.grid.get(key) || [];
            
            for (const other of cellObjects) {
                if (other !== obj && (!type || other.type === type)) {
                    if (this.checkAABB(obj, other)) {
                        collisions.push(other);
                    }
                }
            }
        }
        
        return collisions;
    }

    getObjectsInArea(x, y, width, height) {
        const area = { x, y, width, height };
        const cells = this.getCells(area);
        const objects = new Set();
        
        for (const cell of cells) {
            const key = `${Math.floor(cell.x / this.cellSize)},${Math.floor(cell.y / this.cellSize)}`;
            const cellObjects = this.grid.get(key) || [];
            for (const obj of cellObjects) {
                objects.add(obj);
            }
        }
        
        return Array.from(objects);
    }

    getObjectCount() {
        return this.objects.length;
    }

    getGridSize() {
        return this.grid.size;
    }
}
