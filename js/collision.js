class CollisionManager {
    constructor() {
        this.broadPhasePairs = [];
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

    checkEntityCollision(a, b) {
        return this.checkAABB(a, b);
    }

    getOverlapAmount(a, b) {
        if (!this.checkAABB(a, b)) {
            return { x: 0, y: 0 };
        }

        const overlapLeft = (a.x + a.width) - b.x;
        const overlapRight = (b.x + b.width) - a.x;
        const overlapTop = (a.y + a.height) - b.y;
        const overlapBottom = (b.y + b.height) - a.y;

        return {
            left: overlapLeft,
            right: overlapRight,
            top: overlapTop,
            bottom: overlapBottom
        };
    }

    isOnTop(entity, platform) {
        return entity.y + entity.height >= platform.y &&
               entity.y + entity.height <= platform.y + 10 &&
               entity.x + entity.width > platform.x &&
               entity.x < platform.x + platform.width;
    }

    checkBroadPhase(entities) {
        this.broadPhasePairs = [];

        for (let i = 0; i < entities.length; i++) {
            for (let j = i + 1; j < entities.length; j++) {
                const a = entities[i];
                const b = entities[j];
                
                if (this.checkAABB(
                    { x: a.x - 50, y: a.y - 50, width: a.width + 100, height: a.height + 100 },
                    { x: b.x - 50, y: b.y - 50, width: b.width + 100, height: b.height + 100 }
                )) {
                    this.broadPhasePairs.push({ a, b });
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
}

const Collision = new CollisionManager();
