class AudioManager {
    constructor() {
        this.audioContext = null;
        this.masterGain = null;
        this.sounds = {};
        this.music = null;
        this.musicGain = null;
        this.sfxGain = null;

        this.enabled = true;
        this.musicVolume = 0.3;
        this.sfxVolume = 0.7;

        this.initialized = false;
    }

    init() {
        if (this.initialized) return;

        try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            this.audioContext = new AudioContext();

            this.masterGain = this.audioContext.createGain();
            this.masterGain.gain.value = 1.0;
            this.masterGain.connect(this.audioContext.destination);

            this.musicGain = this.audioContext.createGain();
            this.musicGain.gain.value = this.musicVolume;
            this.musicGain.connect(this.masterGain);

            this.sfxGain = this.audioContext.createGain();
            this.sfxGain.gain.value = this.sfxVolume;
            this.sfxGain.connect(this.masterGain);

            this.generateSounds();
            this.initialized = true;
        } catch (e) {
            console.warn('Web Audio API not supported:', e);
            this.enabled = false;
        }
    }

    resume() {
        if (this.audioContext && this.audioContext.state === 'suspended') {
            this.audioContext.resume();
        }
    }

    generateSounds() {
        this.sounds.jump = this.generateTone(400, 600, 0.1, 'sine');
        this.sounds.coin = this.generateTone(800, 1200, 0.15, 'sine');
        this.sounds.hurt = this.generateTone(200, 100, 0.2, 'sawtooth');
        this.sounds.attack = this.generateNoise(0.1, 'white');
        this.sounds.powerup = this.generateTone(300, 800, 0.3, 'sine');
        this.sounds.enemyDeath = this.generateTone(400, 100, 0.3, 'square');
        this.sounds.levelComplete = this.generateTone(523, 784, 0.5, 'sine');
        this.sounds.gameOver = this.generateTone(400, 200, 0.5, 'sawtooth');
    }

    generateTone(startFreq, endFreq, duration, type) {
        return {
            type: 'tone',
            startFreq,
            endFreq,
            duration,
            oscillatorType: type
        };
    }

    generateNoise(duration, type) {
        return {
            type: 'noise',
            duration,
            noiseType: type
        };
    }

    playSound(soundName) {
        if (!this.enabled || !this.initialized) return;

        const sound = this.sounds[soundName];
        if (!sound) return;

        this.resume();

        if (sound.type === 'tone') {
            this.playTone(sound);
        } else if (sound.type === 'noise') {
            this.playNoise(sound);
        }
    }

    playTone(sound) {
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();

        oscillator.type = sound.oscillatorType;
        oscillator.frequency.setValueAtTime(sound.startFreq, this.audioContext.currentTime);
        
        if (sound.startFreq !== sound.endFreq) {
            oscillator.frequency.exponentialRampToValueAtTime(
                sound.endFreq,
                this.audioContext.currentTime + sound.duration
            );
        }

        gainNode.gain.setValueAtTime(0.3, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(
            0.01,
            this.audioContext.currentTime + sound.duration
        );

        oscillator.connect(gainNode);
        gainNode.connect(this.sfxGain);

        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + sound.duration + 0.1);
    }

    playNoise(sound) {
        const bufferSize = this.audioContext.sampleRate * sound.duration;
        const buffer = this.audioContext.createBuffer(1, bufferSize, this.audioContext.sampleRate);
        const data = buffer.getChannelData(0);

        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }

        const source = this.audioContext.createBufferSource();
        source.buffer = buffer;

        const gainNode = this.audioContext.createGain();
        gainNode.gain.setValueAtTime(0.2, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(
            0.01,
            this.audioContext.currentTime + sound.duration
        );

        source.connect(gainNode);
        gainNode.connect(this.sfxGain);

        source.start(this.audioContext.currentTime);
    }

    playBackgroundMusic() {
        if (!this.enabled || !this.initialized || this.music) return;

        this.resume();
        this.startAmbientDrone();
    }

    startAmbientDrone() {
        if (!this.enabled || !this.initialized) return;

        const playNote = () => {
            if (!this.enabled) return;

            const oscillator = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();

            const notes = [261.63, 329.63, 392.00, 523.25];
            const note = notes[Math.floor(Math.random() * notes.length)];

            oscillator.type = 'sine';
            oscillator.frequency.setValueAtTime(note, this.audioContext.currentTime);
            oscillator.frequency.exponentialRampToValueAtTime(
                note * 0.995,
                this.audioContext.currentTime + 2
            );

            gainNode.gain.setValueAtTime(0, this.audioContext.currentTime);
            gainNode.gain.linearRampToValueAtTime(
                0.1,
                this.audioContext.currentTime + 0.5
            );
            gainNode.gain.linearRampToValueAtTime(
                0,
                this.audioContext.currentTime + 2
            );

            oscillator.connect(gainNode);
            gainNode.connect(this.musicGain);

            oscillator.start(this.audioContext.currentTime);
            oscillator.stop(this.audioContext.currentTime + 2.5);

            setTimeout(playNote, 1500 + Math.random() * 1000);
        };

        playNote();
    }

    stopBackgroundMusic() {
        this.enabled = false;
    }

    setMasterVolume(value) {
        if (this.masterGain) {
            this.masterGain.gain.value = Utils.clamp(value, 0, 1);
        }
    }

    setMusicVolume(value) {
        this.musicVolume = Utils.clamp(value, 0, 1);
        if (this.musicGain) {
            this.musicGain.gain.value = this.musicVolume;
        }
    }

    setSfxVolume(value) {
        this.sfxVolume = Utils.clamp(value, 0, 1);
        if (this.sfxGain) {
            this.sfxGain.gain.value = this.sfxVolume;
        }
    }

    toggleMute() {
        this.enabled = !this.enabled;
        if (this.masterGain) {
            this.masterGain.gain.value = this.enabled ? 1.0 : 0;
        }
        return this.enabled;
    }

    playJump() {
        this.playSound('jump');
    }

    playCoin() {
        this.playSound('coin');
    }

    playHurt() {
        this.playSound('hurt');
    }

    playAttack() {
        this.playSound('attack');
    }

    playPowerup() {
        this.playSound('powerup');
    }

    playEnemyDeath() {
        this.playSound('enemyDeath');
    }

    playLevelComplete() {
        this.playSound('levelComplete');
    }

    playGameOver() {
        this.playSound('gameOver');
    }
}

const Audio = new AudioManager();
