/*!
 * wx-minigame-toolkit / Joystick.js
 * @license MIT
 * @author wx-minigame-toolkit contributors
 *
 * 通用虚拟摇杆控件(Canvas 绘制 + 触摸响应)
 * Generic virtual joystick control for WeChat MiniGame Canvas.
 *
 * 算法:落指即定位摇杆中心,摇柄受 maxDist 限制,归一化方向向量 (dx, dy) ∈ [-1, 1]。
 * Algorithm: drop-position-as-base; knob clamped to base radius; output normalized (dx, dy) in [-1, 1].
 *
 * 用法 (Usage):
 *   const Joystick = require('./Joystick');
 *   const stick = new Joystick(app);  // app 提供画布尺寸 (可选)
 *   stick.setExcludeRects([{ x:0, y:0, w:80, h:80 }]); // 排除区域,如返回按钮
 *   // 每帧:
 *   stick.draw(ctx);
 *   const vx = stick.dx, vy = stick.dy;
 *   // wx 触摸事件:
 *   wx.onTouchStart(e => stick.onTouchStart(e.touches));
 *   wx.onTouchMove(e => stick.onTouchMove(e.touches));
 *   wx.onTouchEnd(e => stick.onTouchEnd(e.touches));
 *
 * 字段说明:
 *   baseX/baseY — 底座中心
 *   knobX/knobY — 摇柄当前位置
 *   baseRadius — 底座半径,默认 56px
 *   knobRadius — 摇柄半径,默认 24px
 *   dx, dy     — 归一化方向(-1..1),距离<5px 时为 0(死区)
 *   active     — 是否处于触摸激活态
 */

'use strict';

class Joystick {
  /**
   * @param {object} app - 可选的应用上下文(目前未使用,保留以便未来扩展)
   */
  constructor(app) {
    this.app = app;
    this.baseX = 0;
    this.baseY = 0;
    this.knobX = 0;
    this.knobY = 0;
    this.baseRadius = 56;  // 底座半径 px
    this.knobRadius = 24;  // 摇柄半径 px
    this.active = false;
    this.touchId = null;
    this.dx = 0;          // 归一化方向 -1~1
    this.dy = 0;
    this._maxDist = this.baseRadius - this.knobRadius;
    // 排除区域:右上角 UI 按钮区域(不触发摇杆)
    // Exclude rects: prevent joystick activation on UI button areas
    this._excludeRects = [];
  }

  /**
   * 设置不响应摇杆触摸的矩形区域
   * @param {Array<{x:number,y:number,w:number,h:number}>} rects
   */
  setExcludeRects(rects) {
    this._excludeRects = rects || [];
  }

  _isExcluded(x, y) {
    return this._excludeRects.some(r => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
  }

  /**
   * 触摸开始:在任意未排除区域落指即生成摇杆
   * Touch start: spawn joystick at touch position (if not in excluded area)
   */
  onTouchStart(touches) {
    for (const t of touches) {
      if (this.touchId !== null) continue;
      if (this._isExcluded(t.x, t.y)) continue;
      this.baseX = t.x;
      this.baseY = t.y;
      this.knobX = t.x;
      this.knobY = t.y;
      this.touchId = t.identifier;
      this.active = true;
    }
  }

  /**
   * 触摸移动:更新摇柄位置和归一化方向
   * Touch move: update knob position and normalized direction vector
   */
  onTouchMove(touches) {
    if (this.touchId === null) return;
    const t = touches.find(t => t.identifier === this.touchId);
    if (!t) return;

    const dx = t.x - this.baseX;
    const dy = t.y - this.baseY;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const clamp = Math.min(dist, this._maxDist);
    const nx = dist > 0 ? (dx / dist) * clamp : 0;
    const ny = dist > 0 ? (dy / dist) * clamp : 0;

    this.knobX = this.baseX + nx;
    this.knobY = this.baseY + ny;
    // 死区:小位移视为 0,避免抖动
    this.dx = dist > 5 ? dx / dist : 0;
    this.dy = dist > 5 ? dy / dist : 0;
  }

  /**
   * 触摸结束:重置摇杆状态
   * Touch end: reset joystick state to inactive
   */
  onTouchEnd(touches) {
    if (this.touchId === null) return;
    const ended = touches.find(t => t.identifier === this.touchId);
    if (ended || touches.length === 0) {
      this.touchId = null;
      this.active = false;
      this.dx = 0;
      this.dy = 0;
    }
  }

  /**
   * 绘制摇杆(在 Canvas 上)
   * Render joystick on Canvas 2D context
   */
  draw(ctx) {
    // 未激活时不绘制
    if (!this.active) return;
    ctx.save();

    // 底座
    ctx.beginPath();
    ctx.arc(this.baseX, this.baseY, this.baseRadius, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // 摇柄(带径向渐变)
    ctx.beginPath();
    ctx.arc(this.knobX, this.knobY, this.knobRadius, 0, Math.PI * 2);
    const grad = ctx.createRadialGradient(
      this.knobX - this.knobRadius * 0.3, this.knobY - this.knobRadius * 0.3, 2,
      this.knobX, this.knobY, this.knobRadius
    );
    grad.addColorStop(0, this.active ? '#a855f7' : '#7c3aed');
    grad.addColorStop(1, this.active ? '#6c63ff' : '#4c1d95');
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.shadowColor = 'rgba(108,99,255,0.6)';
    ctx.shadowBlur = this.active ? 16 : 8;
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.restore();
  }
}

module.exports = Joystick;
