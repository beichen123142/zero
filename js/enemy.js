class Enemy {
    constructor(x, y, type = 'patrol') {
        this.x = x;
        this.y = y;
        this.width = CONFIG.ENEMY.WIDTH;
        this.height = CONFIG.ENEMY.HEIGHT;
        this.velocityX = 0;
        this.velocityY = 0;
        this.direction = Direction.RIGHT;
        this.type = type;

        this.health = CONFIG.ENEMY.HEALTH;
        this.maxHealth = CONFIG.ENEMY.HEALTH;
        this.damage = CONFIG.ENEMY.DAMAGE;
        this.speed = CONFIG.ENEMY.SPEED;
        this.score = CONFIG.ENEMY.SCORE;

        this.patrolStart = x;
        this.patrolEnd = x + CONFIG.ENEMY.PATROL_DISTANCE;
        this.chaseDistance = CONFIG.ENEMY.CHASE_DISTANCE;

        this.state = 'patrol';
        this.isActive = true;
        this.isHurt = false;
        this.hurtTimer = 0;

        this.animationFrame = 0;
        this.animationTimer = 0;

        this.grounded = false;
    }

    reset() {
        this.x = this.patrolStart;
        this.velocityX = 0;
        this.velocityY = 0;
        this.direction = Direction.RIGHT;
        this.health = this.maxHealth;
        this.state = 'patrol';
        this.isActive = true;
        this.isHurt = false;
        this.hurtTimer = 0;
    }

    update(player, platforms, level) {
        if (!this.isActive) return;

        if (this.isHurt) {
            this.hurtTimer--;
            if (this.hurtTimer <= 0) {
                this.isHurt = false;
            }
        }

        switch (this.state) {
            case 'patrol':
                this.patrol();
                this.checkChase(player);
                break;
            case 'chase':
                this.chase(player);
                this.checkPatrol(player);
                break;
        }

        this.velocityY += CONFIG.GRAVITY;
        if (this.velocityY > 15) {
            this.velocityY = 15;
        }

        this.x += this.velocityX;
        this.y += this.velocityY;

        this.grounded = Collision.resolveCollision(this, platforms);
        this.checkLevelBounds(level);
        this.checkEdge(platforms);

        this.updateAnimation();
    }

    patrol() {
        this.velocityX = this.direction * this.speed;

        if (this.x <= this.patrolStart) {
            this.direction = Direction.RIGHT;
            this.x = this.patrolStart;
        }

        if (this.x >= this.patrolEnd) {
            this.direction = Direction.LEFT;
            this.x = this.patrolEnd;
        }
    }

    chase(player) {
        const dx = player.x - this.x;

        if (Math.abs(dx) > 10) {
            this.direction = dx > 0 ? Direction.RIGHT : Direction.LEFT;
            this.velocityX = this.direction * this.speed * 1.5;
        } else {
            this.velocityX = 0;
        }
    }

    checkChase(player) {
        const distance = Utils.distance(
            this.x + this.width / 2,
            this.y + this.height / 2,
            player.x + player.width / 2,
            player.y + player.height / 2
        );

        if (distance < this.chaseDistance) {
            this.state = 'chase';
        }
    }

    checkPatrol(player) {
        const distance = Utils.distance(
            this.x + this.width / 2,
            this.y + this.height / 2,
            player.x + player.width / 2,
            player.y + player.height / 2
        );

        if (distance > this.chaseDistance * 1.5) {
            this.state = 'patrol';
            this.patrolStart = Math.min(this.x, this.patrolStart);
            this.patrolEnd = Math.max(this.x, this.patrolEnd);
        }
    }

    checkEdge(platforms) {
        if (!this.grounded) return;

        const checkX = this.direction > 0 ?
            this.x + this.width + 5 :
            this.x - 5;

        const checkY = this.y + this.height + 10;

        let hasPlatform = false;
        for (const platform of platforms) {
            if (checkX >= platform.x && checkX <= platform.x + platform.width &&
                checkY >= platform.y && checkY <= platform.y + platform.height + 20) {
                hasPlatform = true;
                break;
            }
        }

        if (!hasPlatform) {
            this.direction *= -1;
        }
    }

    checkLevelBounds(level) {
        if (this.x < 0) {
            this.x = 0;
            this.direction = Direction.RIGHT;
        }

        if (this.x + this.width > level.width) {
            this.x = level.width - this.width;
            this.direction = Direction.LEFT;
        }

        if (this.y > level.height + 100) {
            this.isActive = false;
        }
    }

    takeDamage(amount, knockbackDirection = 0) {
        this.health -= amount;
        this.isHurt = true;
        this.hurtTimer = 20;

        if (knockbackDirection !== 0) {
            this.velocityX = knockbackDirection * 5;
            this.velocityY = -3;
        }

        if (this.health <= 0) {
            this.die();
        }
    }

    die() {
        this.isActive = false;
        Particles.emitEnemyDeath(this.x + this.width / 2, this.y + this.height / 2);
    }

    updateAnimation() {
        this.animationTimer++;
        if (this.animationTimer >= 10) {
            this.animationTimer = 0;
            this.animationFrame = (this.animationFrame + 1) % 4;
        }
    }

    render(ctx) {
        if (!this.isActive) return;

        ctx.save();

        if (this.isHurt) {
            ctx.globalAlpha = 0.6;
            ctx.filter = 'brightness(2)';
        }

        ctx.fillStyle = CONFIG.COLORS.ENEMY;
        ctx.strokeStyle = CONFIG.COLORS.ENEMY_OUTLINE;
        ctx.lineWidth = 2;

        ctx.beginPath();
        ctx.roundRect(this.x, this.y, this.width, this.height, 4);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        const eyeOffsetX = this.direction > 0 ? 6 : -6;
        const eyeY = this.y + 10;

        ctx.beginPath();
        ctx.arc(this.x + this.width / 2 + eyeOffsetX, eyeY, 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#000000';
        ctx.beginPath();
        ctx.arc(this.x + this.width / 2 + eyeOffsetX + this.direction * 1, eyeY, 2, 0, Math.PI * 2);
        ctx.fill();

        if (this.health < this.maxHealth) {
            const barWidth = this.width;
            const barHeight = 4;
            const barY = this.y - 8;

            ctx.fillStyle = '#333333';
            ctx.fillRect(this.x, barY, barWidth, barHeight);

            ctx.fillStyle = '#FF0000';
            ctx.fillRect(this.x, barY, barWidth * (this.health / this.maxHealth), barHeight);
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

class FlyingEnemy extends Enemy {
    constructor(x, y) {
        super(x, y, 'flying');
        this.startY = y;
        this.floatOffset = 0;
        this.floatSpeed = 0.05;
    }

    update(player, platforms, level) {
        if (!this.isActive) return;

        if (this.isHurt) {
            this.hurtTimer--;
            if (this.hurtTimer <= 0) {
                this.isHurt = false;
            }
        }

        const distance = Utils.distance(
            this.x + this.width / 2,
            this.y + this.height / 2,
            player.x + player.width / 2,
            player.y + player.height / 2
        );

        if (distance < this.chaseDistance) {
            this.chase(player);
        } else {
            this.float();
        }

        this.checkLevelBounds(level);
        this.updateAnimation();
    }

    float() {
        this.floatOffset += this.floatSpeed;
        this.y = this.startY + Math.sin(this.floatOffset) * 30;
        this.velocityX = 0;
    }

    chase(player) {
        const dx = player.x - this.x;
        const dy = player.y - this.y;

        const speed = this.speed * 1.2;
        const angle = Math.atan2(dy, dx);

        this.velocityX = Math.cos(angle) * speed;
        this.velocityY = Math.sin(angle) * speed;

        this.x += this.velocityX;
        this.y += this.velocityY;

        this.direction = dx > 0 ? Direction.RIGHT : Direction.LEFT;
    }

    render(ctx) {
        if (!this.isActive) return;

        ctx.save();

        if (this.isHurt) {
            ctx.globalAlpha = 0.6;
            ctx.filter = 'brightness(2)';
        }

        ctx.fillStyle = '#9C27B0';
        ctx.strokeStyle = '#6A1B9A';
        ctx.lineWidth = 2;

        const wingOffset = Math.sin(this.animationTimer * 0.3) * 5;

        ctx.fillStyle = '#7B1FA2';
        ctx.beginPath();
        ctx.ellipse(this.x - 5, this.y + this.height / 2, 10, 8 + wingOffset, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(this.x + this.width + 5, this.y + this.height / 2, 10, 8 + wingOffset, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#9C27B0';
        ctx.beginPath();
        ctx.arc(this.x + this.width / 2, this.y + this.height / 2, this.width / 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        const eyeOffsetX = this.direction > 0 ? 4 : -4;
        ctx.beginPath();
        ctx.arc(this.x + this.width / 2 + eyeOffsetX, this.y + this.height / 2 - 3, 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FF0000';
        ctx.beginPath();
        ctx.arc(this.x + this.width / 2 + eyeOffsetX + this.direction * 1, this.y + this.height / 2 - 3, 2, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }
}
