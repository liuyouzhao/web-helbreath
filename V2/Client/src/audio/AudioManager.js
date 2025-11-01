/**
 * Audio Manager for Helbreath Web Client
 * Uses Web Audio API for sound effects and music
 */

class AudioManager {
    constructor() {
        this.audioContext = null;
        this.sounds = new Map();
        this.music = new Map();
        this.currentMusic = null;
        this.musicGainNode = null;
        this.soundGainNode = null;
        
        // Volume settings (0.0 - 1.0)
        this.musicVolume = 0.7;
        this.soundVolume = 0.8;
        this.masterVolume = 1.0;
        
        // State
        this.isInitialized = false;
        this.isMusicEnabled = true;
        this.isSoundEnabled = true;
    }
    
    /**
     * Initialize audio system
     */
    initialize() {
        if (this.isInitialized) return true;
        
        try {
            // Create AudioContext
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            this.audioContext = new AudioContext();
            
            // Create gain nodes for volume control
            this.musicGainNode = this.audioContext.createGain();
            this.soundGainNode = this.audioContext.createGain();
            
            this.musicGainNode.connect(this.audioContext.destination);
            this.soundGainNode.connect(this.audioContext.destination);
            
            this.updateVolumes();
            
            this.isInitialized = true;
            HBUtils.log('Audio Manager initialized');
            return true;
            
        } catch (error) {
            HBUtils.log(`Failed to initialize audio: ${error.message}`, 'error');
            return false;
        }
    }
    
    /**
     * Load a sound effect
     * @param {string} name 
     * @param {string} url 
     */
    async loadSound(name, url) {
        if (!this.isInitialized) return false;
        
        try {
            const response = await fetch(url);
            const arrayBuffer = await response.arrayBuffer();
            const audioBuffer = await this.audioContext.decodeAudioData(arrayBuffer);
            
            this.sounds.set(name, audioBuffer);
            HBUtils.log(`Loaded sound: ${name}`);
            return true;
            
        } catch (error) {
            HBUtils.log(`Failed to load sound ${name}: ${error.message}`, 'error');
            return false;
        }
    }
    
    /**
     * Load background music
     * @param {string} name 
     * @param {string} url 
     */
    async loadMusic(name, url) {
        if (!this.isInitialized) return false;
        
        try {
            // For music, we use HTMLAudioElement for streaming
            const audio = new Audio(url);
            audio.loop = true;
            audio.volume = this.musicVolume * this.masterVolume;
            
            this.music.set(name, audio);
            HBUtils.log(`Loaded music: ${name}`);
            return true;
            
        } catch (error) {
            HBUtils.log(`Failed to load music ${name}: ${error.message}`, 'error');
            return false;
        }
    }
    
    /**
     * Play a sound effect
     * @param {string} name 
     * @param {Object} options 
     */
    playSound(name, options = {}) {
        if (!this.isInitialized || !this.isSoundEnabled) return;
        
        const buffer = this.sounds.get(name);
        if (!buffer) {
            HBUtils.log(`Sound not loaded: ${name}`, 'warn');
            return;
        }
        
        const {
            volume = 1.0,
            pitch = 1.0,
            loop = false,
            pan = 0  // -1 (left) to 1 (right)
        } = options;
        
        try {
            // Create source node
            const source = this.audioContext.createBufferSource();
            source.buffer = buffer;
            source.loop = loop;
            source.playbackRate.value = pitch;
            
            // Create gain node for this sound
            const gainNode = this.audioContext.createGain();
            gainNode.gain.value = volume;
            
            // Create panner for positional audio
            const panner = this.audioContext.createStereoPanner();
            panner.pan.value = Math.max(-1, Math.min(1, pan));
            
            // Connect nodes
            source.connect(gainNode);
            gainNode.connect(panner);
            panner.connect(this.soundGainNode);
            
            // Play
            source.start(0);
            
        } catch (error) {
            HBUtils.log(`Error playing sound ${name}: ${error.message}`, 'error');
        }
    }
    
    /**
     * Play background music
     * @param {string} name 
     */
    playMusic(name) {
        if (!this.isInitialized || !this.isMusicEnabled) return;
        
        // Stop current music
        this.stopMusic();
        
        const audio = this.music.get(name);
        if (!audio) {
            HBUtils.log(`Music not loaded: ${name}`, 'warn');
            return;
        }
        
        try {
            this.currentMusic = audio;
            audio.currentTime = 0;
            audio.volume = this.musicVolume * this.masterVolume;
            audio.play();
            
            HBUtils.log(`Playing music: ${name}`);
            
        } catch (error) {
            HBUtils.log(`Error playing music ${name}: ${error.message}`, 'error');
        }
    }
    
    /**
     * Stop current music
     */
    stopMusic() {
        if (this.currentMusic) {
            this.currentMusic.pause();
            this.currentMusic.currentTime = 0;
            this.currentMusic = null;
        }
    }
    
    /**
     * Pause music
     */
    pauseMusic() {
        if (this.currentMusic) {
            this.currentMusic.pause();
        }
    }
    
    /**
     * Resume music
     */
    resumeMusic() {
        if (this.currentMusic && this.isMusicEnabled) {
            this.currentMusic.play();
        }
    }
    
    /**
     * Set music volume
     * @param {number} volume - 0.0 to 1.0
     */
    setMusicVolume(volume) {
        this.musicVolume = Math.max(0, Math.min(1, volume));
        this.updateVolumes();
    }
    
    /**
     * Set sound volume
     * @param {number} volume - 0.0 to 1.0
     */
    setSoundVolume(volume) {
        this.soundVolume = Math.max(0, Math.min(1, volume));
        this.updateVolumes();
    }
    
    /**
     * Set master volume
     * @param {number} volume - 0.0 to 1.0
     */
    setMasterVolume(volume) {
        this.masterVolume = Math.max(0, Math.min(1, volume));
        this.updateVolumes();
    }
    
    /**
     * Update volume nodes
     */
    updateVolumes() {
        if (!this.isInitialized) return;
        
        if (this.musicGainNode) {
            this.musicGainNode.gain.value = this.musicVolume * this.masterVolume;
        }
        
        if (this.soundGainNode) {
            this.soundGainNode.gain.value = this.soundVolume * this.masterVolume;
        }
        
        if (this.currentMusic) {
            this.currentMusic.volume = this.musicVolume * this.masterVolume;
        }
    }
    
    /**
     * Enable/disable music
     * @param {boolean} enabled 
     */
    setMusicEnabled(enabled) {
        this.isMusicEnabled = enabled;
        if (!enabled) {
            this.stopMusic();
        }
    }
    
    /**
     * Enable/disable sound effects
     * @param {boolean} enabled 
     */
    setSoundEnabled(enabled) {
        this.isSoundEnabled = enabled;
    }
    
    /**
     * Resume audio context (required for some browsers)
     */
    resume() {
        if (this.audioContext && this.audioContext.state === 'suspended') {
            this.audioContext.resume();
        }
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AudioManager;
}

