class Enemy {
    constructor(x, y, type = 'basic') {
        this.x = x;
        this.y = y;
        this.width = CONFIG.ENEMY_WIDTH;
        this.height = CONFIG.ENEMY_HEIGHT;
        this.velocityX = 0;
        this.velocityY = 0;
        this.onGround = false;
        this.health = 2;
        this.type = type;
        this.state = CONFIG.EnemyState.PATROL;
        this.direction = 1;
        this.speed = CONFIG.ENEMY_SPEED;
        this.patrolRange = 100;
        this.patrolStart = x;
        this.aggroRange = 200;
        this.attackRange = 50;
        this.stateMachine = new EnemyStateMachine(this);
        this.isActive = true;
    }

    update(player, collisionManager, particleSystem) {
        if (!this.isActive) return;
        
        this.stateMachine.update(player, collisionManager, particleSystem);
        this.applyGravity();
        this.updatePosition();
        this.checkGround(collisionManager);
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

    checkGround(collisionManager) {
        const groundCheck = {
            x: this.x + 5,
            y: this.y + this.height + 1,
            width: this.width - 10,
            height: 1
        };
        
        const collisions = collisionManager.checkCollision(groundCheck, 'platform');
        this.onGround = collisions.length > 0;
        
        if (this.onGround) {
            this.y = collisions[0].y - this.height;
            this.velocityY = 0;
        }
    }

    render(ctx, camera) {
        if (!this.isActive) return;
        
        ctx.save();
        ctx.fillStyle = CONFIG.COLORS.ENEMY;
        ctx.fillRect(
            this.x - camera.x,
            this.y - camera.y,
            this.width,
            this.height
        );
        ctx.restore();
    }

    hurt(damage, particleSystem) {
        this.health -= damage;
        this.state = CONFIG.EnemyState.HURT;
        
        // 受伤粒子
        particleSystem.emit(
            this.x + this.width / 2,
            this.y + this.height / 2,
            5,
            {
                color: '#F44336',
                life: 30
            }
        );
        
        if (this.health <= 0) {
            this.die(particleSystem);
        }
    }

    die(particleSystem) {
        this.isActive = false;
        
        // 死亡粒子
        particleSystem.emit(
            this.x + this.width / 2,
            this.y + this.height / 2,
            15,
            {
                color: '#F44336',
                life: 60
            }
        );
    }

    distanceToPlayer(player) {
        return Utils.distance(this.x, this.y, player.x, player.y);
    }

    reset() {
        this.health = 2;
        this.state = CONFIG.EnemyState.PATROL;
        this.isActive = true;
    }
}

class EnemyStateMachine {
    constructor(enemy) {
        this.enemy = enemy;
        this.states = {
            [CONFIG.EnemyState.PATROL]: this.patrolState.bind(this),
            [CONFIG.EnemyState.CHASE]: this.chaseState.bind(this),
            [CONFIG.EnemyState.ATTACK]: this.attackState.bind(this),
            [CONFIG.EnemyState.HURT]: this.hurtState.bind(this),
            [CONFIG.EnemyState.DEAD]: this.deadState.bind(this)
        };
        this.hurtTimer = 0;
    }

    update(player, collisionManager, particleSystem) {
        if (!this.enemy.isActive) return;
        
        if (this.hurtTimer > 0) {
            this.hurtTimer--;
            if (this.hurtTimer === 0) {
                this.enemy.state = CONFIG.EnemyState.PATROL;
            }
        }
        
        const stateFunction = this.states[this.enemy.state];
        if (stateFunction) {
            stateFunction(player, collisionManager, particleSystem);
        }
    }

    patrolState(player, collisionManager, particleSystem) {
        const distance = this.enemy.distanceToPlayer(player);
        
        if (distance < this.enemy.aggroRange) {
            this.enemy.state = CONFIG.EnemyState.CHASE;
            return;
        }
        
        this.enemy.velocityX = this.enemy.direction * this.enemy.speed;
        
        // 巡逻范围检查
        if (Math.abs(this.enemy.x - this.enemy.patrolStart) > this.enemy.patrolRange) {
            this.enemy.direction *= -1;
        }
        
        // 边缘检测
        const edgeCheck = {
            x: this.enemy.x + this.enemy.width / 2 + this.enemy.direction * 10,
            y: this.enemy.y + this.enemy.height + 1,
            width: 1,
            height: 1
        };
        
        const edgeCollisions = collisionManager.checkCollision(edgeCheck, 'platform');
        if (edgeCollisions.length === 0) {
            this.enemy.direction *= -1;
        }
    }

    chaseState(player, collisionManager, particleSystem) {
        const distance = this.enemy.distanceToPlayer(player);
        
        if (distance > this.enemy.aggroRange) {
            this.enemy.state = CONFIG.EnemyState.PATROL;
            return;
        }
        
        if (distance < this.enemy.attackRange) {
            this.enemy.state = CONFIG.EnemyState.ATTACK;
            return;
        }
        
        // 追逐玩家
        if (player.x > this.enemy.x) {
            this.enemy.direction = 1;
        } else {
            this.enemy.direction = -1;
        }
        
        this.enemy.velocityX = this.enemy.direction * this.enemy.speed * 1.2;
    }

    attackState(player, collisionManager, particleSystem) {
        const distance = this.enemy.distanceToPlayer(player);
        
        if (distance > this.enemy.attackRange) {
            this.enemy.state = CONFIG.EnemyState.CHASE;
            return;
        }
        
        // 简单攻击逻辑
        this.enemy.velocityX = this.enemy.direction * this.enemy.speed * 1.5;
    }

    hurtState(player, collisionManager, particleSystem) {
        this.enemy.velocityX = this.enemy.direction * -5;
        this.enemy.velocityY = -3;
        this.hurtTimer = 20;
    }

    deadState(player, collisionManager, particleSystem) {
        // 死亡状态
    }
}
