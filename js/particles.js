class Particle {
    constructor(x, y, velocityX, velocityY, color, size, lifetime, gravity) {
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

    reset(x, y, velocityX, velocityY, color, size, lifetime, gravity) {
        this.x = x;
        this.y = y;
        this.velocityX = velocityX;
        this.velocityY = velocityY;
        this.color = color || this.color;
        this.size = size || this.size;
        this.lifetime = lifetime || this.maxLifetime;
        this.maxLifetime = lifetime || this.maxLifetime;
        this.gravity = gravity || 0;
        this.active = true;
        this.alpha = 1;
    }
}

class ParticleSystem {
    constructor(maxParticles = CONFIG.PARTICLES.MAX_COUNT) {
        this.maxParticles = maxParticles;
        this.particles = [];
        this.pool = [];
    }

    init() {
        for (let i = 0; i < this.maxParticles; i++) {
            this.pool.push(new Particle(0, 0, 0, 0, '#ffffff', 4, 30, 0));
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
            const particle = this.getParticle();
            if (particle) {
                const velocityX = Utils.random(minVelocityX, maxVelocityX);
                const velocityY = Utils.random(minVelocityY, maxVelocityY);
                const size = Utils.random(minSize, maxSize);
                const lifetime = Utils.randomInt(minLifetime, maxLifetime);

                particle.reset(x, y, velocityX, velocityY, color, size, lifetime, gravity);
                this.particles.push(particle);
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

    getParticle() {
        if (this.pool.length > 0) {
            return this.pool.pop();
        }

        if (this.particles.length < this.maxParticles) {
            return new Particle(0, 0, 0, 0, '#ffffff', 4, 30, 0);
        }

        return null;
    }

    update() {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const particle = this.particles[i];
            particle.update();

            if (!particle.active) {
                this.pool.push(particle);
                this.particles.splice(i, 1);
            }
        }
    }

    render(ctx) {
        if (this.particles.length === 0) return;

        ctx.save();

        let currentColor = null;
        let currentAlpha = null;

        for (const particle of this.particles) {
            if (!particle.active) continue;

            if (particle.color !== currentColor) {
                ctx.fillStyle = particle.color;
                currentColor = particle.color;
            }

            if (particle.alpha !== currentAlpha) {
                ctx.globalAlpha = particle.alpha;
                currentAlpha = particle.alpha;
            }

            ctx.fillRect(
                particle.x - particle.size / 2,
                particle.y - particle.size / 2,
                particle.size,
                particle.size
            );
        }

        ctx.restore();
    }

    clear() {
        for (const particle of this.particles) {
            particle.active = false;
            this.pool.push(particle);
        }
        this.particles = [];
    }
}

const Particles = new ParticleSystem();
