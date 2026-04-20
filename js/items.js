class Item {
    constructor(x, y, type) {
        this.x = x;
        this.y = y;
        this.width = CONFIG.ITEM_SIZE;
        this.height = CONFIG.ITEM_SIZE;
        this.type = type;
        this.isActive = true;
        this.isCollected = false;
        this.spinTimer = 0;
    }

    update() {
        if (!this.isActive || this.isCollected) return;
        
        this.spinTimer++;
    }

    render(ctx, camera) {
        if (!this.isActive || this.isCollected) return;
        
        ctx.save();
        ctx.translate(
            this.x + this.width / 2 - camera.x,
            this.y + this.height / 2 - camera.y
        );
        ctx.rotate(this.spinTimer * 0.05);
        
        let color;
        switch (this.type) {
            case 'coin':
                color = CONFIG.COLORS.COIN;
                break;
            case 'key':
                color = CONFIG.COLORS.KEY;
                break;
            default:
                color = '#FFF';
        }
        
        ctx.fillStyle = color;
        ctx.fillRect(-this.width / 2, -this.height / 2, this.width, this.height);
        
        ctx.restore();
    }

    collect() {
        this.isCollected = true;
        this.isActive = false;
    }

    reset(x, y, type) {
        this.x = x;
        this.y = y;
        this.type = type;
        this.isActive = true;
        this.isCollected = false;
        this.spinTimer = 0;
    }
}

class ItemSystem {
    constructor() {
        this.itemPool = new ObjectPool(() => new Item(0, 0, 'coin'), 100);
        this.activeItems = [];
    }

    createItem(x, y, type) {
        const item = this.itemPool.get();
        if (item) {
            item.reset(x, y, type);
            this.activeItems.push(item);
            return item;
        }
        return null;
    }

    update() {
        for (const item of this.activeItems) {
            item.update();
        }
    }

    render(ctx, camera) {
        for (const item of this.activeItems) {
            if (this.isInView(item, camera)) {
                item.render(ctx, camera);
            }
        }
    }

    isInView(item, camera) {
        return item.x < camera.x + CONFIG.CANVAS_WIDTH + CONFIG.RENDER_MARGIN &&
               item.x + item.width > camera.x - CONFIG.RENDER_MARGIN &&
               item.y < camera.y + CONFIG.CANVAS_HEIGHT + CONFIG.RENDER_MARGIN &&
               item.y + item.height > camera.y - CONFIG.RENDER_MARGIN;
    }

    checkCollection(player) {
        const collectedItems = [];
        
        for (let i = this.activeItems.length - 1; i >= 0; i--) {
            const item = this.activeItems[i];
            if (item.isActive && !item.isCollected) {
                if (player.x < item.x + item.width &&
                    player.x + player.width > item.x &&
                    player.y < item.y + item.height &&
                    player.y + player.height > item.y) {
                    item.collect();
                    collectedItems.push(item);
                }
            }
        }
        
        return collectedItems;
    }

    clear() {
        for (const item of this.activeItems) {
            this.itemPool.release(item);
        }
        this.activeItems = [];
    }

    getActiveCount() {
        return this.activeItems.length;
    }

    getPoolSize() {
        return this.itemPool.getSize();
    }
}
