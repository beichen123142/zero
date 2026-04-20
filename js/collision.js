class CollisionManager {
    constructor(cellSize = 64) {
        this.cellSize = cellSize;
        this.grid = new Map();
        this.objects = [];
        this.broadPhasePairs = [];
    }

    clearGrid() {
        this.grid.clear();
        this.objects = [];
        this.broadPhasePairs = [];
    }

    addObject(obj) {
        this.objects.push(obj);
        this.insertIntoGrid(obj);
    }

    insertIntoGrid(obj) {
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

    checkAABB(a, b) {
        return a.x < b.x + b.width &&
               a.x + a.width > b.x &&
               a.y < b.y + b.height &&
               a.y + a.height > b.y;
    }

    getCollisionSide(a, b) {
        if (!this.checkAABB(a, b)) {
            return { x: 0, y: 0 };
        }

        const overlapLeft = (a.x + a.width) - b.x;
        const overlapRight = (b.x + b.width) - a.x;
        const overlapTop = (a.y + a.height) - b.y;
        const overlapBottom = (b.y + b.height) - a.y;

        const minOverlapX = Math.min(overlapLeft, overlapRight);
        const minOverlapY = Math.min(overlapTop, overlapBottom);

        let sideX = 0;
        let sideY = 0;

        if (minOverlapX < minOverlapY) {
            if (overlapLeft < overlapRight) {
                sideX = -1;
            } else {
                sideX = 1;
            }
        } else {
            if (overlapTop < overlapBottom) {
                sideY = -1;
            } else {
                sideY = 1;
            }
        }

        return { x: sideX, y: sideY, overlapX: minOverlapX, overlapY: minOverlapY };
    }

    resolveCollision(entity, platforms, callback) {
        let grounded = false;

        for (const platform of platforms) {
            if (this.checkAABB(entity, platform)) {
                const side = this.getCollisionSide(entity, platform);

                if (side.x !== 0) {
                    if (side.x < 0) {
                        entity.x = platform.x - entity.width;
                        entity.velocityX = 0;
                    } else {
                        entity.x = platform.x + platform.width;
                        entity.velocityX = 0;
                    }
                    if (callback) callback('left', platform);
                }

                if (side.y !== 0) {
                    if (side.y < 0) {
                        entity.y = platform.y - entity.height;
                        entity.velocityY = 0;
                        grounded = true;
                        if (callback) callback('top', platform);
                    } else {
                        entity.y = platform.y + platform.height;
                        entity.velocityY = 0;
                        if (callback) callback('bottom', platform);
                    }
                }
            }
        }

        return grounded;
    }

    checkBroadPhase() {
        this.broadPhasePairs = [];
        const checked = new Set();

        for (let i = 0; i < this.objects.length; i++) {
            for (let j = i + 1; j < this.objects.length; j++) {
                const a = this.objects[i];
                const b = this.objects[j];
                const key = `${Math.min(i, j)},${Math.max(i, j)}`;

                if (!checked.has(key)) {
                    checked.add(key);
                    
                    if (this.checkAABB(
                        { x: a.x - 50, y: a.y - 50, width: a.width + 100, height: a.height + 100 },
                        { x: b.x - 50, y: b.y - 50, width: b.width + 100, height: b.height + 100 }
                    )) {
                        this.broadPhasePairs.push({ a, b });
                    }
                }
            }
        }

        return this.broadPhasePairs;
    }

    checkGridBroadPhase() {
        this.broadPhasePairs = [];
        const checked = new Set();

        for (const [cellKey, cellObjects] of this.grid.entries()) {
            for (let i = 0; i < cellObjects.length; i++) {
                for (let j = i + 1; j < cellObjects.length; j++) {
                    const a = cellObjects[i];
                    const b = cellObjects[j];
                    const key = `${Math.min(i, j)},${Math.max(i, j)}`;

                    if (!checked.has(key)) {
                        checked.add(key);
                        this.broadPhasePairs.push({ a, b });
                    }
                }
            }
        }

        return this.broadPhasePairs;
    }

    checkPointInRect(x, y, rect) {
        return x >= rect.x && x <= rect.x + rect.width &&
               y >= rect.y && y <= rect.y + rect.height;
    }

    checkCircleRect(circle, rect) {
        const closestX = Utils.clamp(circle.x, rect.x, rect.x + rect.width);
        const closestY = Utils.clamp(circle.y, rect.y, rect.y + rect.height);
        const dx = circle.x - closestX;
        const dy = circle.y - closestY;
        return (dx * dx + dy * dy) < (circle.radius * circle.radius);
    }

    checkRayRect(ray, rect) {
        let tmin = -Infinity;
        let tmax = Infinity;

        if (ray.direction.x !== 0) {
            const t1 = (rect.x - ray.origin.x) / ray.direction.x;
            const t2 = (rect.x + rect.width - ray.origin.x) / ray.direction.x;
            tmin = Math.max(tmin, Math.min(t1, t2));
            tmax = Math.min(tmax, Math.max(t1, t2));
        }

        if (ray.direction.y !== 0) {
            const t1 = (rect.y - ray.origin.y) / ray.direction.y;
            const t2 = (rect.y + rect.height - ray.origin.y) / ray.direction.y;
            tmin = Math.max(tmin, Math.min(t1, t2));
            tmax = Math.min(tmax, Math.max(t1, t2));
        }

        return tmax >= tmin && tmax >= 0;
    }

    checkLineSegment(line, rect) {
        const ray = {
            origin: { x: line.x1, y: line.y1 },
            direction: {
                x: line.x2 - line.x1,
                y: line.y2 - line.y1
            }
        };

        const length = Math.sqrt(ray.direction.x * ray.direction.x + ray.direction.y * ray.direction.y);
        if (length > 0) {
            ray.direction.x /= length;
            ray.direction.y /= length;
        }

        if (!this.checkRayRect(ray, rect)) {
            return null;
        }

        const p1 = { x: line.x1, y: line.y1 };
        const p2 = { x: line.x2, y: line.y2 };

        if (this.checkPointInRect(p1.x, p1.y, rect)) {
            return { x: p1.x, y: p1.y, t: 0 };
        }
        if (this.checkPointInRect(p2.x, p2.y, rect)) {
            return { x: p2.x, y: p2.y, t: 1 };
        }

        return null;
    }

    getObjectsInArea(rect) {
        const objects = [];
        const cells = this.getCells(rect);

        for (const cell of cells) {
            const key = `${Math.floor(cell.x / this.cellSize)},${Math.floor(cell.y / this.cellSize)}`;
            if (this.grid.has(key)) {
                for (const obj of this.grid.get(key)) {
                    if (this.checkAABB(obj, rect) && !objects.includes(obj)) {
                        objects.push(obj);
                    }
                }
            }
        }

        return objects;
    }

    getStats() {
        return {
            gridSize: this.grid.size,
            totalObjects: this.objects.length,
            broadPhasePairs: this.broadPhasePairs.length
        };
    }
}

const Collision = new CollisionManager();
