class Player {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = CONFIG.PLAYER_WIDTH;
        this.height = CONFIG.PLAYER_HEIGHT;
        this.velocityX = 0;
        this.velocityY = 0;
        this.onGround = false;
        this.lives = CONFIG.PLAYER_MAX_LIVES;
        this.score = 0;
        this.keys = 0;
        this.state = CONFIG.PlayerState.IDLE;
        this.direction = 1; // 1 = 右, -1 = 左
        this.attacking = false;
        this.attackTimer = 0;
        this.hurtTimer = 0;
        this.invulnerable = false;
        this.stateMachine = new PlayerStateMachine(this);
    }

    update(input, collisionManager, particleSystem) {
        this.stateMachine.update(input, collisionManager, particleSystem);
        this.applyGravity();
        this.updatePosition();
    }

    applyGravity() {
        if (!this.onGround) {
            this.velocityY += CONFIG.PLAYER_GRAVITY;
        }
    }

    updatePosition() {
        this.x += this.velocityX;
        this.y += this.velocityY;
    }

    render(ctx, camera) {
        ctx.save();
        
        if (this.invulnerable && Math.floor(Date.now() / 100) % 2 === 0) {
            ctx.globalAlpha = 0.5;
        }
        
        ctx.fillStyle = CONFIG.COLORS.PLAYER;
        ctx.fillRect(
            this.x - camera.x,
            this.y - camera.y,
            this.width,
            this.height
        );
        
        ctx.restore();
    }

    jump() {
        if (this.onGround && !this.attacking) {
            this.velocityY = -CONFIG.PLAYER_JUMP_FORCE;
            this.onGround = false;
            this.state = CONFIG.PlayerState.JUMP;
        }
    }

    attack(particleSystem) {
        if (!this.attacking && !this.invulnerable) {
            this.attacking = true;
            this.attackTimer = 20;
            this.state = CONFIG.PlayerState.ATTACK;
            
            // 发射攻击粒子
            particleSystem.emit(
                this.x + this.width / 2 + this.direction * 20,
                this.y + this.height / 2,
                5,
                {
                    velocityX: this.direction * 5,
                    velocityY: 0,
                    color: '#FF5722',
                    life: 30
                }
            );
        }
    }

    hurt(damage, particleSystem) {
        if (!this.invulnerable) {
            this.lives -= damage;
            this.invulnerable = true;
            this.hurtTimer = 60;
            this.state = CONFIG.PlayerState.HURT;
            this.velocityX = this.direction * -10;
            this.velocityY = -5;
            
            // 受伤粒子
            particleSystem.emit(
                this.x + this.width / 2,
                this.y + this.height / 2,
                10,
                {
                    color: '#F44336',
                    life: 40
                }
            );
        }
    }

    collect(item, particleSystem) {
        if (item.type === 'coin') {
            this.score += CONFIG.COIN_VALUE;
            particleSystem.emit(
                item.x + item.width / 2,
                item.y + item.height / 2,
                8,
                {
                    color: CONFIG.COLORS.COIN,
                    life: 50
                }
            );
        } else if (item.type === 'key') {
            this.keys++;
            particleSystem.emit(
                item.x + item.width / 2,
                item.y + item.height / 2,
                6,
                {
                    color: CONFIG.COLORS.KEY,
                    life: 40
                }
            );
        }
    }

    isDead() {
        return this.lives <= 0;
    }

    reset(x, y) {
        this.x = x;
        this.y = y;
        this.velocityX = 0;
        this.velocityY = 0;
        this.onGround = false;
        this.state = CONFIG.PlayerState.IDLE;
        this.attacking = false;
        this.attackTimer = 0;
        this.hurtTimer = 0;
        this.invulnerable = false;
    }
}

class PlayerStateMachine {
    constructor(player) {
        this.player = player;
        this.states = {
            [CONFIG.PlayerState.IDLE]: this.idleState.bind(this),
            [CONFIG.PlayerState.RUN]: this.runState.bind(this),
            [CONFIG.PlayerState.JUMP]: this.jumpState.bind(this),
            [CONFIG.PlayerState.FALL]: this.fallState.bind(this),
            [CONFIG.PlayerState.ATTACK]: this.attackState.bind(this),
            [CONFIG.PlayerState.HURT]: this.hurtState.bind(this),
            [CONFIG.PlayerState.DEAD]: this.deadState.bind(this)
        };
    }

    update(input, collisionManager, particleSystem) {
        if (this.player.isDead()) {
            this.player.state = CONFIG.PlayerState.DEAD;
        }
        
        if (this.player.hurtTimer > 0) {
            this.player.hurtTimer--;
            if (this.player.hurtTimer === 0) {
                this.player.invulnerable = false;
            }
        }
        
        if (this.player.attackTimer > 0) {
            this.player.attackTimer--;
            if (this.player.attackTimer === 0) {
                this.player.attacking = false;
            }
        }
        
        const stateFunction = this.states[this.player.state];
        if (stateFunction) {
            stateFunction(input, collisionManager, particleSystem);
        }
    }

    idleState(input, collisionManager, particleSystem) {
        this.player.velocityX = 0;
        
        if (input.getHorizontalAxis() !== 0) {
            this.player.state = CONFIG.PlayerState.RUN;
            this.player.direction = input.getHorizontalAxis();
        }
        
        if (input.isKeyJustPressed(input.keyCodes.SPACE)) {
            this.player.jump();
        }
        
        if (input.isKeyJustPressed(input.keyCodes.UP)) {
            this.player.attack(particleSystem);
        }
    }

    runState(input, collisionManager, particleSystem) {
        this.player.velocityX = input.getHorizontalAxis() * CONFIG.PLAYER_SPEED;
        this.player.direction = input.getHorizontalAxis();
        
        if (input.getHorizontalAxis() === 0) {
            this.player.state = CONFIG.PlayerState.IDLE;
        }
        
        if (input.isKeyJustPressed(input.keyCodes.SPACE)) {
            this.player.jump();
        }
        
        if (input.isKeyJustPressed(input.keyCodes.UP)) {
            this.player.attack(particleSystem);
        }
    }

    jumpState(input, collisionManager, particleSystem) {
        this.player.velocityX = input.getHorizontalAxis() * CONFIG.PLAYER_SPEED * 0.8;
        
        if (this.player.velocityY > 0) {
            this.player.state = CONFIG.PlayerState.FALL;
        }
        
        if (input.isKeyJustPressed(input.keyCodes.UP)) {
            this.player.attack(particleSystem);
        }
    }

    fallState(input, collisionManager, particleSystem) {
        this.player.velocityX = input.getHorizontalAxis() * CONFIG.PLAYER_SPEED * 0.8;
        
        if (this.player.onGround) {
            this.player.state = CONFIG.PlayerState.IDLE;
            
            // 跳跃着陆粒子
            particleSystem.emit(
                this.player.x + this.player.width / 2,
                this.player.y + this.player.height,
                4,
                {
                    velocityY: -2,
                    color: '#9E9E9E',
                    life: 30
                }
            );
        }
        
        if (input.isKeyJustPressed(input.keyCodes.UP)) {
            this.player.attack(particleSystem);
        }
    }

    attackState(input, collisionManager, particleSystem) {
        this.player.velocityX = this.player.direction * CONFIG.PLAYER_SPEED * 0.5;
        
        if (!this.player.attacking) {
            if (this.player.onGround) {
                this.player.state = CONFIG.PlayerState.IDLE;
            } else {
                this.player.state = CONFIG.PlayerState.FALL;
            }
        }
    }

    hurtState(input, collisionManager, particleSystem) {
        // 受伤状态下玩家无法控制
    }

    deadState(input, collisionManager, particleSystem) {
        // 死亡状态
    }
}
