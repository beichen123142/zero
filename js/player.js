class Player {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = CONFIG.PLAYER.WIDTH;
        this.height = CONFIG.PLAYER.HEIGHT;
        this.velocityX = 0;
        this.velocityY = 0;
        this.speed = CONFIG.PLAYER.SPEED;
        this.jumpForce = CONFIG.PLAYER.JUMP_FORCE;
        this.direction = Direction.RIGHT;
        this.grounded = false;
        this.wasGrounded = false;

        this.health = CONFIG.PLAYER.MAX_HEALTH;
        this.maxHealth = CONFIG.PLAYER.MAX_HEALTH;
        this.invincibleTime = 0;
        this.isInvincible = false;

        this.isAttacking = false;
        this.attackCooldown = 0;
        this.attackFrame = 0;
        this.attackRange = CONFIG.PLAYER.ATTACK_RANGE;
        this.attackDamage = CONFIG.PLAYER.ATTACK_DAMAGE;

        this.coins = 0;
        this.score = 0;
        this.hasKey = false;
        this.powerupTimer = 0;
        this.isPoweredUp = false;

        this.animationFrame = 0;
        this.animationTimer = 0;
        this.state = 'idle';

        this.spawnX = x;
        this.spawnY = y;
    }

    reset() {
        this.x = this.spawnX;
        this.y = this.spawnY;
        this.velocityX = 0;
        this.velocityY = 0;
        this.direction = Direction.RIGHT;
        this.grounded = false;
        this.health = this.maxHealth;
        this.invincibleTime = 0;
        this.isInvincible = false;
        this.isAttacking = false;
        this.attackCooldown = 0;
        this.attackFrame = 0;
        this.hasKey = false;
        this.powerupTimer = 0;
        this.isPoweredUp = false;
        this.state = 'idle';
    }

    setSpawnPoint(x, y) {
        this.spawnX = x;
        this.spawnY = y;
    }

    update(input, platforms, enemies, items, level) {
        this.wasGrounded = this.grounded;

        this.handleInput(input);
        this.velocityY += CONFIG.GRAVITY;

        if (this.velocityY > 15) {
            this.velocityY = 15;
        }

        this.x += this.velocityX;
        this.y += this.velocityY;

        this.grounded = Collision.resolveCollision(this, platforms);

        if (this.grounded && !this.wasGrounded) {
            Particles.emitJump(this.x + this.width / 2, this.y + this.height);
        }

        this.checkLevelBounds(level);

        if (this.invincibleTime > 0) {
            this.invincibleTime--;
            this.isInvincible = this.invincibleTime > 0;
        }

        if (this.attackCooldown > 0) {
            this.attackCooldown--;
        }

        if (this.isAttacking) {
            this.attackFrame++;
            if (this.attackFrame > 15) {
                this.isAttacking = false;
                this.attackFrame = 0;
            }
        }

        if (this.powerupTimer > 0) {
            this.powerupTimer--;
            this.isPoweredUp = this.powerupTimer > 0;
        }

        this.updateState();
        this.updateAnimation();
    }

    handleInput(input) {
        const horizontalAxis = input.getHorizontalAxis();

        if (horizontalAxis !== 0) {
            this.velocityX = horizontalAxis * this.speed;
            this.direction = horizontalAxis > 0 ? Direction.RIGHT : Direction.LEFT;
        } else {
            this.velocityX *= 0.8;
            if (Math.abs(this.velocityX) < 0.1) {
                this.velocityX = 0;
            }
        }

        if (input.isJumpPressed() && this.grounded) {
            this.velocityY = -this.jumpForce;
            this.grounded = false;
        }

        if (!input.isJumpHeld() && this.velocityY < 0) {
            this.velocityY *= 0.7;
        }

        if (input.isAttackPressed() && this.attackCooldown <= 0) {
            this.attack();
        }
    }

    attack() {
        this.isAttacking = true;
        this.attackFrame = 0;
        this.attackCooldown = CONFIG.PLAYER.ATTACK_COOLDOWN;

        Particles.emitAttack(
            this.x + this.width / 2,
            this.y + this.height / 2,
            this.direction
        );
    }

    getAttackHitbox() {
        if (!this.isAttacking || this.attackFrame < 5 || this.attackFrame > 12) {
            return null;
        }

        const damage = this.isPoweredUp ? this.attackDamage * 2 : this.attackDamage;

        return {
            x: this.direction > 0 ? this.x + this.width : this.x - this.attackRange,
            y: this.y,
            width: this.attackRange,
            height: this.height,
            damage: damage,
            direction: this.direction
        };
    }

    checkLevelBounds(level) {
        if (this.x < 0) {
            this.x = 0;
            this.velocityX = 0;
        }

        if (this.x + this.width > level.width) {
            this.x = level.width - this.width;
            this.velocityX = 0;
        }

        if (this.y > level.height + 100) {
            this.takeDamage(1);
            this.respawn();
        }
    }

    takeDamage(amount) {
        if (this.isInvincible) return;

        this.health -= amount;
        this.isInvincible = true;
        this.invincibleTime = CONFIG.PLAYER.INVINCIBLE_TIME;

        Particles.emitDamage(this.x + this.width / 2, this.y + this.height / 2);

        if (this.health <= 0) {
            this.health = 0;
        }
    }

    respawn() {
        this.x = this.spawnX;
        this.y = this.spawnY;
        this.velocityX = 0;
        this.velocityY = 0;
    }

    heal(amount) {
        this.health = Math.min(this.health + amount, this.maxHealth);
    }

    addCoins(amount) {
        this.coins += amount;
    }

    addScore(amount) {
        this.score += amount;
    }

    activatePowerup(duration) {
        this.powerupTimer = duration;
        this.isPoweredUp = true;
    }

    updateState() {
        if (this.isAttacking) {
            this.state = 'attack';
        } else if (!this.grounded) {
            this.state = this.velocityY < 0 ? 'jump' : 'fall';
        } else if (Math.abs(this.velocityX) > 0.5) {
            this.state = 'run';
        } else {
            this.state = 'idle';
        }
    }

    updateAnimation() {
        this.animationTimer++;
        if (this.animationTimer >= 8) {
            this.animationTimer = 0;
            this.animationFrame = (this.animationFrame + 1) % 4;
        }
    }

    render(ctx) {
        ctx.save();

        if (this.isInvincible && Math.floor(this.invincibleTime / 4) % 2 === 0) {
            ctx.globalAlpha = 0.5;
        }

        const centerX = this.x + this.width / 2;
        const centerY = this.y + this.height / 2;

        ctx.fillStyle = this.isPoweredUp ? '#FFD700' : CONFIG.COLORS.PLAYER;
        ctx.strokeStyle = CONFIG.COLORS.PLAYER_OUTLINE;
        ctx.lineWidth = 2;

        ctx.beginPath();
        ctx.roundRect(this.x, this.y, this.width, this.height, 4);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        const eyeOffsetX = this.direction > 0 ? 8 : -8;
        const eyeY = this.y + 15;
        ctx.beginPath();
        ctx.arc(centerX + eyeOffsetX, eyeY, 5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#000000';
        ctx.beginPath();
        ctx.arc(centerX + eyeOffsetX + this.direction * 2, eyeY, 2, 0, Math.PI * 2);
        ctx.fill();

        if (this.isAttacking) {
            ctx.globalAlpha = 0.5;
            ctx.fillStyle = '#FFFF00';
            const attackX = this.direction > 0 ?
                this.x + this.width :
                this.x - this.attackRange;
            ctx.fillRect(attackX, this.y + 5, this.attackRange, this.height - 10);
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
