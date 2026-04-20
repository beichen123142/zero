class Particle {
    constructor() {
        this.x = 0;
        this.y = 0;
        this.velocityX = 0;
        this.velocityY = 0;
        this.size = 0;
        this.color = '#FFF';
        this.alpha = 1;
        this.life = 0;
        this.maxLife = 0;
        this.active = false;
    }

    init(x, y, velocityX, velocityY, size, color, life) {
        this.x = x;
        this.y = y;
        this.velocityX = velocityX;
        this.velocityY = velocityY;
        this.size = size;
        this.color = color;
        this.alpha = 1;
        this.life = 0;
        this.maxLife = life;
        this.active = true;
    }

    update() {
        if (!this.active) return;
        
        this.life++;
        if (this.life >= this.maxLife) {
            this.active = false;
            return;
        }
        
        this.x += this.velocityX;
        this.y += this.velocityY;
        this.velocityY += 0.2; // 重力
        this.alpha = 1 - (this.life / this.maxLife);
    }
}

class ParticleSystem {
    constructor(maxParticles = CONFIG.MAX_PARTICLES) {
        this.particlePool = new ObjectPool(() => new Particle(), maxParticles);
        this.activeParticles = [];
        this.renderBatch = new Map();
    }

    emit(x, y, count = 10, options = {}) {
        const {
            velocityX = 0,
            velocityY = 0,
            velocityRange = 2,
            size = 5,
            sizeRange = 2,
            color = '#FFD700',
            life = 60
        } = options;

        for (let i = 0; i < count; i++) {
            const particle = this.particlePool.get();
            if (particle) {
                const vx = velocityX + Utils.random(-velocityRange, velocityRange);
                const vy = velocityY + Utils.random(-velocityRange, velocityRange);
                const s = size + Utils.random(-sizeRange, sizeRange);
                
                particle.init(x, y, vx, vy, s, color, life);
                this.activeParticles.push(particle);
            }
        }
    }

    update() {
        for (let i = this.activeParticles.length - 1; i >= 0; i--) {
            const particle = this.activeParticles[i];
            particle.update();
            if (!particle.active) {
                this.particlePool.release(particle);
                this.activeParticles.splice(i, 1);
            }
        }
    }

    render(ctx) {
        if (this.activeParticles.length === 0) return;

        // 按颜色和透明度分组
        this.renderBatch.clear();
        for (const particle of this.activeParticles) {
            if (!particle.active) continue;
            const key = `${particle.color},${particle.alpha}`;
            if (!this.renderBatch.has(key)) {
                this.renderBatch.set(key, []);
            }
            this.renderBatch.get(key).push(particle);
        }

        // 批量渲染
        ctx.save();
        for (const [key, particles] of this.renderBatch.entries()) {
            const [color, alpha] = key.split(',');
            ctx.fillStyle = color;
            ctx.globalAlpha = parseFloat(alpha);
            
            for (const particle of particles) {
                ctx.fillRect(
                    particle.x - particle.size / 2,
                    particle.y - particle.size / 2,
                    particle.size,
                    particle.size
                );
            }
        }
        ctx.restore();
    }

    clear() {
        for (const particle of this.activeParticles) {
            this.particlePool.release(particle);
        }
        this.activeParticles = [];
        this.renderBatch.clear();
    }

    getActiveCount() {
        return this.activeParticles.length;
    }

    getPoolSize() {
        return this.particlePool.getSize();
    }
}
