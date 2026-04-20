class Particle {
    constructor() {
        this.x = 0;
        this.y = 0;
        this.velocityX = 0;
        this.velocityY = 0;
        this.color = '#ffffff';
        this.size = 4;
        this.lifetime = 30;
        this.maxLifetime = 30;
        this.gravity = 0;
        this.active = false;
        this.alpha = 1;
    }

    init(x, y, velocityX, velocityY, color, size, lifetime, gravity) {
        this.x = x;
        this.y = y;
        this.velocityX = velocityX;
        this.velocityY = velocityY;
        this.color = color;
        this.size = size;
        this.lifetime = lifetime;
        this.maxLifetime = lifetime;
        this.gravity = gravity || 0;
        this.active = true;
        this.alpha = 1;
        return this;
    }

    update() {
        if (!this.active) return;

        this.velocityY += this.gravity;
        this.x += this.velocityX;
        this.y += this.velocityY;
        this.lifetime--;

        if (this.lifetime <= 0) {
            this.active = false;
        }

        this.alpha = this.lifetime / this.maxLifetime;
    }

    render(ctx) {
        if (!this.active) return;

        ctx.globalAlpha = this.alpha;
        ctx.fillStyle = this.color;
        ctx.fillRect(
            this.x - this.size / 2,
            this.y - this.size / 2,
            this.size,
            this.size
        );
    }

    reset() {
        this.active = false;
        this.alpha = 1;
    }
}

class ParticleSystem {
    constructor(maxParticles = CONFIG.PARTICLES.MAX_COUNT) {
        this.maxParticles = maxParticles;
        this.particles = [];
        this.pool = new ObjectPool(() => new Particle(), maxParticles);
        this.activeParticles = [];
        this.renderBatch = new Map();
    }

    init() {
        for (let i = 0; i < this.maxParticles; i++) {
            this.pool.get();
        }
    }

    emit(x, y, count, options = {}) {
        const {
            color = '#ffffff',
            minVelocityX = -2,
            maxVelocityX = 2,
            minVelocityY = -2,
            maxVelocityY = 2,
            minSize = 2,
            maxSize = 6,
            minLifetime = 20,
            maxLifetime = 40,
            gravity = 0
        } = options;

        for (let i = 0; i < count; i++) {
            const particle = this.pool.get();
            if (particle) {
                const velocityX = Utils.random(minVelocityX, maxVelocityX);
                const velocityY = Utils.random(minVelocityY, maxVelocityY);
                const size = Utils.random(minSize, maxSize);
                const lifetime = Utils.randomInt(minLifetime, maxLifetime);

                particle.init(x, y, velocityX, velocityY, color, size, lifetime, gravity);
                this.activeParticles.push(particle);
            }
        }
    }

    emitBurst(x, y, count, color) {
        this.emit(x, y, count, {
            color: color,
            minVelocityX: -3,
            maxVelocityX: 3,
            minVelocityY: -3,
            maxVelocityY: 1,
            minSize: 3,
            maxSize: 5,
            minLifetime: 20,
            maxLifetime: 40,
            gravity: 0.1
        });
    }

    emitCoinCollect(x, y) {
        this.emit(x, y, 8, {
            color: CONFIG.COLORS.COIN,
            minVelocityX: -2,
            maxVelocityX: 2,
            minVelocityY: -4,
            maxVelocityY: -2,
            minSize: 3,
            maxSize: 5,
            minLifetime: 20,
            maxLifetime: 35,
            gravity: 0.15
        });
    }

    emitDamage(x, y) {
        this.emit(x, y, 10, {
            color: CONFIG.COLORS.ENEMY,
            minVelocityX: -3,
            maxVelocityX: 3,
            minVelocityY: -3,
            maxVelocityY: 1,
            minSize: 4,
            maxSize: 8,
            minLifetime: 15,
            maxLifetime: 30,
            gravity: 0.2
        });
    }

    emitJump(x, y) {
        this.emit(x, y, 4, {
            color: '#aaaaaa',
            minVelocityX: -1,
            maxVelocityX: 1,
            minVelocityY: 0.5,
            maxVelocityY: 1.5,
            minSize: 3,
            maxSize: 5,
            minLifetime: 10,
            maxLifetime: 20,
            gravity: 0
        });
    }

    emitAttack(x, y, direction) {
        this.emit(x + direction * 20, y, 6, {
            color: CONFIG.COLORS.PLAYER,
            minVelocityX: direction * 2,
            maxVelocityX: direction * 4,
            minVelocityY: -1,
            maxVelocityY: 1,
            minSize: 3,
            maxSize: 6,
            minLifetime: 10,
            maxLifetime: 20,
            gravity: 0
        });
    }

    emitEnemyDeath(x, y) {
        this.emit(x, y, 15, {
            color: CONFIG.COLORS.ENEMY,
            minVelocityX: -4,
            maxVelocityX: 4,
            minVelocityY: -5,
            maxVelocityY: 1,
            minSize: 4,
            maxSize: 8,
            minLifetime: 25,
            maxLifetime: 50,
            gravity: 0.2
        });
    }

    emitPowerup(x, y) {
        this.emit(x, y, 12, {
            color: CONFIG.COLORS.POWERUP,
            minVelocityX: -3,
            maxVelocityX: 3,
            minVelocityY: -4,
            maxVelocityY: -1,
            minSize: 4,
            maxSize: 7,
            minLifetime: 25,
            maxLifetime: 45,
            gravity: 0.15
        });
    }

    update() {
        for (let i = this.activeParticles.length - 1; i >= 0; i--) {
            const particle = this.activeParticles[i];
            particle.update();

            if (!particle.active) {
                this.pool.release(particle);
                this.activeParticles.splice(i, 1);
            }
        }
    }

    render(ctx) {
        if (this.activeParticles.length === 0) return;

        this.renderBatch.clear();

        for (const particle of this.activeParticles) {
            if (!particle.active) continue;

            const key = `${particle.color},${particle.alpha}`;
            if (!this.renderBatch.has(key)) {
                this.renderBatch.set(key, []);
            }
            this.renderBatch.get(key).push(particle);
        }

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
            particle.reset();
            this.pool.release(particle);
        }
        this.activeParticles = [];
        this.renderBatch.clear();
    }

    getStats() {
        return {
            activeParticles: this.activeParticles.length,
            availableParticles: this.pool.availableCount(),
            totalParticles: this.pool.size(),
            batchCount: this.renderBatch.size
        };
    }
}

const Particles = new ParticleSystem();
