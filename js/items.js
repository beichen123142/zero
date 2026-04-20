class Item {
    constructor(x, y, type) {
        this.x = x;
        this.y = y;
        this.type = type;
        this.isCollected = false;
        this.isActive = true;
        
        this.animationFrame = 0;
        this.animationTimer = 0;
        this.floatOffset = 0;
        this.floatSpeed = 0.05;
        this.baseY = y;

        this.setupByType();
    }

    setupByType() {
        switch (this.type) {
            case 'coin':
                this.width = CONFIG.ITEMS.COIN.WIDTH;
                this.height = CONFIG.ITEMS.COIN.HEIGHT;
                this.score = CONFIG.ITEMS.COIN.SCORE;
                this.color = CONFIG.COLORS.COIN;
                break;
            case 'key':
                this.width = CONFIG.ITEMS.KEY.WIDTH;
                this.height = CONFIG.ITEMS.KEY.HEIGHT;
                this.color = CONFIG.COLORS.KEY;
                break;
            case 'health':
                this.width = CONFIG.ITEMS.HEALTH.WIDTH;
                this.height = CONFIG.ITEMS.HEALTH.HEIGHT;
                this.restoreAmount = CONFIG.ITEMS.HEALTH.RESTORE;
                this.color = CONFIG.COLORS.HEALTH;
                break;
            case 'powerup':
                this.width = CONFIG.ITEMS.POWERUP.WIDTH;
                this.height = CONFIG.ITEMS.POWERUP.HEIGHT;
                this.duration = CONFIG.ITEMS.POWERUP.DURATION;
                this.color = CONFIG.COLORS.POWERUP;
                break;
        }
    }

    update() {
        if (!this.isActive || this.isCollected) return;

        this.floatOffset += this.floatSpeed;
        this.y = this.baseY + Math.sin(this.floatOffset) * 5;

        this.animationTimer++;
        if (this.animationTimer >= 10) {
            this.animationTimer = 0;
            this.animationFrame = (this.animationFrame + 1) % 4;
        }
    }

    collect(player) {
        if (this.isCollected || !this.isActive) return false;

        switch (this.type) {
            case 'coin':
                player.addCoins(1);
                player.addScore(this.score);
                Particles.emitCoinCollect(this.x + this.width / 2, this.y + this.height / 2);
                break;
            case 'key':
                player.hasKey = true;
                Particles.emitBurst(this.x + this.width / 2, this.y + this.height / 2, 10, this.color);
                break;
            case 'health':
                if (player.health < player.maxHealth) {
                    player.heal(this.restoreAmount);
                    Particles.emitBurst(this.x + this.width / 2, this.y + this.height / 2, 10, this.color);
                } else {
                    return false;
                }
                break;
            case 'powerup':
                player.activatePowerup(this.duration);
                Particles.emitPowerup(this.x + this.width / 2, this.y + this.height / 2);
                break;
        }

        this.isCollected = true;
        this.isActive = false;
        return true;
    }

    render(ctx) {
        if (!this.isActive || this.isCollected) return;

        ctx.save();

        switch (this.type) {
            case 'coin':
                this.renderCoin(ctx);
                break;
            case 'key':
                this.renderKey(ctx);
                break;
            case 'health':
                this.renderHealth(ctx);
                break;
            case 'powerup':
                this.renderPowerup(ctx);
                break;
        }

        ctx.restore();
    }

    renderCoin(ctx) {
        const centerX = this.x + this.width / 2;
        const centerY = this.y + this.height / 2;
        const radius = this.width / 2;

        const gradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, radius);
        gradient.addColorStop(0, '#FFE082');
        gradient.addColorStop(0.5, '#FFD700');
        gradient.addColorStop(1, '#FFA000');

        ctx.fillStyle = gradient;
        ctx.strokeStyle = '#E65100';
        ctx.lineWidth = 2;

        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FFE082';
        ctx.font = 'bold 12px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('$', centerX, centerY);
    }

    renderKey(ctx) {
        const centerX = this.x + this.width / 2;
        const centerY = this.y + this.height / 2;

        ctx.fillStyle = this.color;
        ctx.strokeStyle = '#FF8F00';
        ctx.lineWidth = 2;

        ctx.beginPath();
        ctx.arc(centerX, centerY - 4, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(centerX, centerY - 4, 3, 0, Math.PI * 2);
        ctx.fillStyle = '#FFF';
        ctx.fill();

        ctx.fillStyle = this.color;
        ctx.fillRect(centerX - 2, centerY - 2, 4, 12);
        ctx.strokeRect(centerX - 2, centerY - 2, 4, 12);

        ctx.fillRect(centerX + 2, centerY + 5, 5, 2);
        ctx.fillRect(centerX + 2, centerY + 9, 3, 2);
    }

    renderHealth(ctx) {
        const centerX = this.x + this.width / 2;
        const centerY = this.y + this.height / 2;

        ctx.fillStyle = this.color;
        ctx.strokeStyle = '#C2185B';
        ctx.lineWidth = 2;

        ctx.beginPath();
        ctx.moveTo(centerX, centerY + 4);
        ctx.bezierCurveTo(
            centerX - 8, centerY - 4,
            centerX - 8, centerY - 10,
            centerX, centerY - 6
        );
        ctx.bezierCurveTo(
            centerX + 8, centerY - 10,
            centerX + 8, centerY - 4,
            centerX, centerY + 4
        );
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FCE4EC';
        ctx.beginPath();
        ctx.arc(centerX - 3, centerY - 6, 2, 0, Math.PI * 2);
        ctx.fill();
    }

    renderPowerup(ctx) {
        const centerX = this.x + this.width / 2;
        const centerY = this.y + this.height / 2;

        const time = Date.now() / 1000;
        const glowSize = 15 + Math.sin(time * 4) * 3;

        const glowGradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, glowSize);
        glowGradient.addColorStop(0, 'rgba(156, 39, 176, 0.8)');
        glowGradient.addColorStop(0.5, 'rgba(156, 39, 176, 0.4)');
        glowGradient.addColorStop(1, 'rgba(156, 39, 176, 0)');

        ctx.fillStyle = glowGradient;
        ctx.beginPath();
        ctx.arc(centerX, centerY, glowSize, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = this.color;
        ctx.strokeStyle = '#7B1FA2';
        ctx.lineWidth = 2;

        ctx.beginPath();
        for (let i = 0; i < 5; i++) {
            const angle = (i * 2 * Math.PI / 5) - Math.PI / 2;
            const x = centerX + Math.cos(angle) * 10;
            const y = centerY + Math.sin(angle) * 10;

            if (i === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }

            const innerAngle = angle + Math.PI / 5;
            const innerX = centerX + Math.cos(innerAngle) * 5;
            const innerY = centerY + Math.sin(innerAngle) * 5;
            ctx.lineTo(innerX, innerY);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
    }

    getBounds() {
        return {
            x: this.x,
            y: this.y,
            width: this.width,
            height: this.height
        };
    }
}

class Checkpoint {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = 32;
        this.height = 64;
        this.isActivated = false;
        this.animationTimer = 0;
    }

    update() {
        this.animationTimer++;
    }

    activate() {
        if (!this.isActivated) {
            this.isActivated = true;
            Particles.emitBurst(this.x + this.width / 2, this.y + this.height / 2, 15, '#4CAF50');
        }
    }

    render(ctx) {
        ctx.save();

        ctx.fillStyle = '#5D4037';
        ctx.fillRect(this.x + this.width / 2 - 2, this.y, 4, this.height);

        const flagY = this.isActivated ? this.y : this.y + 20 + Math.sin(this.animationTimer * 0.05) * 5;
        const flagColor = this.isActivated ? '#4CAF50' : '#F44336';

        ctx.fillStyle = flagColor;
        ctx.beginPath();
        ctx.moveTo(this.x + this.width / 2 + 2, flagY);
        ctx.lineTo(this.x + this.width / 2 + 25, flagY + 8);
        ctx.lineTo(this.x + this.width / 2 + 2, flagY + 16);
        ctx.closePath();
        ctx.fill();

        if (this.isActivated) {
            const gradient = ctx.createRadialGradient(
                this.x + this.width / 2, this.y + 15, 0,
                this.x + this.width / 2, this.y + 15, 20
            );
            gradient.addColorStop(0, 'rgba(76, 175, 80, 0.5)');
            gradient.addColorStop(1, 'rgba(76, 175, 80, 0)');
            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.arc(this.x + this.width / 2, this.y + 15, 20, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.restore();
    }

    getBounds() {
        return {
            x: this.x,
            y: this.y,
            width: this.width,
            height: this.height
        };
    }
}

class Door {
    constructor(x, y, requiresKey = false) {
        this.x = x;
        this.y = y;
        this.width = 48;
        this.height = 64;
        this.requiresKey = requiresKey;
        this.isOpen = false;
        this.animationTimer = 0;
    }

    update() {
        this.animationTimer++;
    }

    tryOpen(player) {
        if (this.isOpen) return true;

        if (this.requiresKey && !player.hasKey) {
            return false;
        }

        this.isOpen = true;
        Particles.emitBurst(this.x + this.width / 2, this.y + this.height / 2, 15, '#8D6E63');
        return true;
    }

    render(ctx) {
        ctx.save();

        ctx.fillStyle = '#5D4037';
        ctx.strokeStyle = '#3E2723';
        ctx.lineWidth = 3;

        ctx.fillRect(this.x, this.y, this.width, this.height);
        ctx.strokeRect(this.x, this.y, this.width, this.height);

        if (!this.isOpen) {
            ctx.fillStyle = '#8D6E63';
            ctx.fillRect(this.x + 4, this.y + 4, this.width - 8, this.height - 8);

            ctx.fillStyle = '#FFD700';
            ctx.beginPath();
            ctx.arc(this.x + this.width - 12, this.y + this.height / 2, 5, 0, Math.PI * 2);
            ctx.fill();

            if (this.requiresKey) {
                ctx.fillStyle = '#FFC107';
                ctx.font = 'bold 16px Arial';
                ctx.textAlign = 'center';
                ctx.fillText('🔒', this.x + this.width / 2, this.y + this.height / 2 - 10);
            }
        } else {
            const openOffset = Math.sin(this.animationTimer * 0.1) * 5;
            
            ctx.fillStyle = '#4CAF50';
            ctx.fillRect(this.x + 4, this.y + 4, this.width - 8, this.height - 8);

            ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
            ctx.fillRect(this.x + 8 + openOffset, this.y + 8, this.width - 16, this.height - 16);

            ctx.fillStyle = '#FFF';
            ctx.font = 'bold 20px Arial';
            ctx.textAlign = 'center';
            ctx.fillText('→', this.x + this.width / 2, this.y + this.height / 2 + 5);
        }

        ctx.restore();
    }

    getBounds() {
        return {
            x: this.x,
            y: this.y,
            width: this.width,
            height: this.height
        };
    }
}

class Spike {
    constructor(x, y, width) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = 16;
        this.damage = 1;
        this.spikeCount = Math.floor(width / 16);
    }

    render(ctx) {
        ctx.save();
        ctx.fillStyle = CONFIG.COLORS.SPIKE;
        ctx.strokeStyle = '#212121';
        ctx.lineWidth = 1;

        const spikeWidth = this.width / this.spikeCount;

        for (let i = 0; i < this.spikeCount; i++) {
            const spikeX = this.x + i * spikeWidth;

            ctx.beginPath();
            ctx.moveTo(spikeX, this.y + this.height);
            ctx.lineTo(spikeX + spikeWidth / 2, this.y);
            ctx.lineTo(spikeX + spikeWidth, this.y + this.height);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
        }

        ctx.restore();
    }

    getBounds() {
        return {
            x: this.x,
            y: this.y + 4,
            width: this.width,
            height: this.height - 4
        };
    }
}
