/*!
 * wx-minigame-toolkit / SoundManager.js
 * @license MIT
 * @author wx-minigame-toolkit contributors
 *
 * 微信小游戏音频管理器(BGM + SFX,基于 wx.createInnerAudioContext)
 * Audio Manager for WeChat MiniGame, wraps wx.createInnerAudioContext.
 *
 * 功能 (Features):
 *   - BGM 单实例切换(playBgm 自动停旧的)
 *   - SFX 节流(同一音效 60ms 内不重复播放)
 *   - 全局开关(soundEnabled)从 app.globalData 同步
 *   - 懒加载 AudioContext(首次 play 才创建)
 *   - 提供 preload 主动预热,降低首次延迟
 *
 * 音频资源约定 (Audio Asset Convention):
 *   - 默认目录:audio/  (相对路径,小游戏中即根目录下的 audio 文件夹)
 *   - 命名规则:bgm_* (循环) / sfx_* (一次性)
 *   - 推荐 < 50KB SFX、< 300KB BGM,128kbps mp3
 *
 * 推荐免费开源音效来源 (Free Audio Resource Sites):
 *   - https://freesound.org           (CC0 / CC-BY 筛选)
 *   - https://opengameart.org         (CC0 游戏素材集合)
 *   - https://kenney.nl/assets         (CC0 UI 音效集)
 *   - https://pixabay.com/sound-effects/  (免费商用)
 *   - https://freemusicarchive.org    (Free Music Archive)
 *
 * 用法示例 (Usage):
 *   const SoundManager = require('./SoundManager');  // 单例
 *   SoundManager.syncSettings(app.globalData);
 *   SoundManager.preload();        // 可选,启动时预热
 *   SoundManager.playBgm('bgm_menu');
 *   SoundManager.playSfx('sfx_btn');
 */

'use strict';

const BASE = 'audio/';

// 默认音频配置 — 可在使用时覆盖或追加自定义条目
// Default sound registry. Add more by mutating SOUNDS or use setSound API.
const SOUNDS = {
  // BGM 背景音乐
  bgm_menu:        { src: BASE + 'bgm_menu.mp3',       loop: true,  volume: 0.45, type: 'bgm' },
  bgm_game:        { src: BASE + 'bgm_game.mp3',       loop: true,  volume: 0.40, type: 'bgm' },
  // SFX 音效(generic categories)
  sfx_eat_small:   { src: BASE + 'sfx_eat_small.mp3',  loop: false, volume: 0.55, type: 'sfx' },
  sfx_eat_medium:  { src: BASE + 'sfx_eat_medium.mp3', loop: false, volume: 0.65, type: 'sfx' },
  sfx_eat_large:   { src: BASE + 'sfx_eat_large.mp3',  loop: false, volume: 0.75, type: 'sfx' },
  sfx_eat_hole:    { src: BASE + 'sfx_eat_hole.mp3',   loop: false, volume: 0.80, type: 'sfx' },
  sfx_levelup:     { src: BASE + 'sfx_levelup.mp3',    loop: false, volume: 0.70, type: 'sfx' },
  sfx_gameover:    { src: BASE + 'sfx_gameover.mp3',   loop: false, volume: 0.75, type: 'sfx' },
  sfx_btn:         { src: BASE + 'sfx_btn.mp3',        loop: false, volume: 0.50, type: 'sfx' },
  sfx_revive:      { src: BASE + 'sfx_revive.mp3',     loop: false, volume: 0.70, type: 'sfx' },
  sfx_shield:      { src: BASE + 'sfx_shield.mp3',     loop: false, volume: 0.60, type: 'sfx' },
  sfx_boost:       { src: BASE + 'sfx_boost.mp3',      loop: false, volume: 0.60, type: 'sfx' },
  sfx_countdown:   { src: BASE + 'sfx_countdown.mp3',  loop: false, volume: 0.65, type: 'sfx' },
  sfx_go:          { src: BASE + 'sfx_go.mp3',         loop: false, volume: 0.70, type: 'sfx' },
};

class SoundManager {
  constructor() {
    /** @type {Object.<string, InnerAudioContext>} */
    this._contexts = {};
    this._currentBgm = null;
    this._enabled = true;
    this._sfxEnabled = true;
    this._bgmEnabled = true;
    // 同音效节流,避免一帧内重复播放
    this._lastPlay = {};
    this._THROTTLE_MS = 60;
  }

  /**
   * 从应用全局数据同步设置
   * @param {{ soundEnabled?: boolean }} globalData
   */
  syncSettings(globalData) {
    this._enabled    = globalData.soundEnabled !== false;
    this._bgmEnabled = this._enabled;
    this._sfxEnabled = this._enabled;
    if (!this._enabled) this.stopAllBgm();
  }

  /** 预加载所有音频(减少首次播放延迟) */
  preload() {
    Object.keys(SOUNDS).forEach(id => this._getCtx(id));
  }

  /** 注册/覆盖一个音频条目 */
  setSound(id, cfg) {
    SOUNDS[id] = Object.assign({ loop: false, volume: 0.6, type: 'sfx' }, cfg);
  }

  /**
   * 播放/切换 BGM(同 id 不重复)
   * @param {string} id
   */
  playBgm(id) {
    if (!this._bgmEnabled) return;
    if (this._currentBgm === id) return;
    this.stopAllBgm();
    this._currentBgm = id;
    const ctx = this._getCtx(id);
    if (!ctx) return;
    ctx.seek(0);
    ctx.play();
  }

  stopAllBgm() {
    Object.keys(SOUNDS).forEach(id => {
      if (SOUNDS[id].type !== 'bgm') return;
      const ctx = this._contexts[id];
      if (ctx) { try { ctx.stop(); } catch (e) {} }
    });
    this._currentBgm = null;
  }

  /**
   * 播放音效(带节流)
   * @param {string} id
   */
  playSfx(id) {
    if (!this._sfxEnabled) return;
    const now = Date.now();
    if (this._lastPlay[id] && now - this._lastPlay[id] < this._THROTTLE_MS) return;
    this._lastPlay[id] = now;
    const ctx = this._getCtx(id);
    if (!ctx) return;
    try {
      ctx.stop();
      ctx.seek(0);
      ctx.play();
    } catch (e) {}
  }

  /**
   * 按对象大小类别播放对应"吸入"音效
   * Play categorized "absorb" sfx by object size.
   * @param {'small'|'medium'|'large'} category
   */
  playEatSfx(category) {
    if (category === 'small')       this.playSfx('sfx_eat_small');
    else if (category === 'medium') this.playSfx('sfx_eat_medium');
    else                            this.playSfx('sfx_eat_large');
  }

  /** 暂停所有音频 */
  pause() {
    Object.values(this._contexts).forEach(c => { try { c.pause(); } catch (e) {} });
  }

  /** 恢复当前 BGM */
  resume() {
    if (!this._enabled) return;
    if (this._currentBgm) {
      const ctx = this._contexts[this._currentBgm];
      if (ctx) { try { ctx.play(); } catch (e) {} }
    }
  }

  /** 销毁所有音频上下文 */
  destroy() {
    Object.values(this._contexts).forEach(c => { try { c.destroy(); } catch (e) {} });
    this._contexts = {};
    this._currentBgm = null;
  }

  // 内部:懒创建 InnerAudioContext
  _getCtx(id) {
    if (this._contexts[id]) return this._contexts[id];
    const cfg = SOUNDS[id];
    if (!cfg) return null;
    try {
      const ctx = wx.createInnerAudioContext();
      // 先注册 onError 再赋 src,避免赋值瞬间错误未被捕获
      ctx.onError(() => {});
      ctx.loop = cfg.loop;
      ctx.volume = cfg.volume;
      ctx.src = cfg.src;
      this._contexts[id] = ctx;
      return ctx;
    } catch (e) {
      return null;
    }
  }
}

// 导出单例
const instance = new SoundManager();
module.exports = instance;
