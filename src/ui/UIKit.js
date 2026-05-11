/*!
 * wx-minigame-toolkit / UIKit.js
 * @license MIT
 * @author wx-minigame-toolkit contributors
 *
 * 通用 Canvas UI 组件库(无 DOM 依赖,适用于微信小游戏纯 Canvas 环境)
 * Generic Canvas UI Toolkit for WeChat MiniGame (no DOM, pure Canvas 2D).
 *
 * 提供的组件 (Components):
 *   - drawButton  : 4 种风格按钮(primary/gold/secondary/success/danger)
 *   - drawPanel   : 圆角面板背景
 *   - drawMask    : 半透明全屏遮罩
 *   - drawProgressBar : 渐变进度条
 *   - drawToggle  : Switch 开关
 *   - drawDiamondBadge : 数值徽章
 *   - drawTitle   : 标题文字
 *   - drawBg      : 渐变背景
 *   - drawListRow : 列表行(icon + title + subtitle + 右值)
 *   - roundRect   : 圆角矩形路径(辅助)
 *   - hitTest     : 矩形点击命中
 *
 * 设计原则 (Design Principles):
 *   - 纯函数式 static 方法,无内部状态
 *   - 每个方法只做绘制,返回 void(hitTest 例外)
 *   - 通过 { } 参数对象传配置,便于扩展
 *   - 使用 ctx.save/restore 保证不污染调用方状态
 *
 * 用法示例 (Usage):
 *   const UIKit = require('./UIKit');
 *   UIKit.drawButton(ctx, { x: 50, y: 100, w: 200, h: 50, label: '开始', style: 'primary' });
 *   if (UIKit.hitTest(touch, { x: 50, y: 100, w: 200, h: 50 })) onStart();
 */

'use strict';

class UIKit {
  // ─── 绘图辅助 ────────────────────────────────────────────────────────
  /**
   * 在 ctx 当前路径上绘制圆角矩形(不 fill/stroke)
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} x, y, w, h, r
   */
  static roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  // ─── 按钮 ────────────────────────────────────────────────────────────
  /**
   * 绘制按钮
   * @param {object} opts - { x, y, w, h, label, style, fontSize, disabled }
   *   style: 'primary' | 'gold' | 'secondary' | 'success' | 'danger'
   */
  static drawButton(ctx, { x, y, w, h, label, style = 'primary', fontSize = 18, disabled = false }) {
    const r = h / 2;
    ctx.save();

    if (style === 'primary') {
      const grad = ctx.createLinearGradient(x, y, x + w, y + h);
      grad.addColorStop(0, disabled ? '#555' : '#7c3aed');
      grad.addColorStop(1, disabled ? '#444' : '#a855f7');
      UIKit.roundRect(ctx, x, y, w, h, r);
      ctx.fillStyle = grad;
      ctx.fill();
      if (!disabled) {
        ctx.shadowColor = 'rgba(108,99,255,0.5)';
        ctx.shadowBlur = 12;
      }
    } else if (style === 'gold') {
      const grad = ctx.createLinearGradient(x, y, x + w, y + h);
      grad.addColorStop(0, '#f6d365');
      grad.addColorStop(1, '#fda085');
      UIKit.roundRect(ctx, x, y, w, h, r);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.shadowColor = 'rgba(253,160,133,0.5)';
      ctx.shadowBlur = 12;
    } else if (style === 'secondary') {
      UIKit.roundRect(ctx, x, y, w, h, r);
      ctx.fillStyle = 'rgba(255,255,255,0.1)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.25)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else if (style === 'success') {
      UIKit.roundRect(ctx, x, y, w, h, r);
      ctx.fillStyle = disabled ? '#555' : '#059669';
      ctx.fill();
    } else if (style === 'danger') {
      UIKit.roundRect(ctx, x, y, w, h, r);
      ctx.fillStyle = disabled ? '#555' : '#dc2626';
      ctx.fill();
      ctx.strokeStyle = 'rgba(239,68,68,0.5)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    ctx.shadowBlur = 0;
    ctx.fillStyle = disabled ? 'rgba(255,255,255,0.3)' : '#fff';
    ctx.font = `bold ${fontSize}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + w / 2, y + h / 2);
    ctx.restore();
  }

  /** 矩形命中检测 */
  static hitTest(touch, { x, y, w, h }) {
    return touch.x >= x && touch.x <= x + w && touch.y >= y && touch.y <= y + h;
  }

  // ─── 面板背景 ────────────────────────────────────────────────────────
  /** 绘制圆角面板(半透明深色背景 + 边框) */
  static drawPanel(ctx, { x, y, w, h, r = 20, alpha = 0.9, borderColor = 'rgba(108,99,255,0.3)' }) {
    ctx.save();
    UIKit.roundRect(ctx, x, y, w, h, r);
    ctx.fillStyle = `rgba(30,30,63,${alpha})`;
    ctx.fill();
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  // ─── 遮罩背景 ────────────────────────────────────────────────────────
  /** 全屏半透明黑色遮罩(用于弹窗背景) */
  static drawMask(ctx, width, height, alpha = 0.7) {
    ctx.save();
    ctx.fillStyle = `rgba(0,0,0,${alpha})`;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  // ─── 进度条 ──────────────────────────────────────────────────────────
  /** 渐变进度条 */
  static drawProgressBar(ctx, { x, y, w, h = 8, progress, color = '#6c63ff', bgColor = 'rgba(255,255,255,0.1)' }) {
    const r = h / 2;
    ctx.save();
    UIKit.roundRect(ctx, x, y, w, h, r);
    ctx.fillStyle = bgColor;
    ctx.fill();
    if (progress > 0) {
      const fw = Math.max(h, w * Math.min(1, progress));
      UIKit.roundRect(ctx, x, y, fw, h, r);
      const grad = ctx.createLinearGradient(x, y, x + fw, y);
      grad.addColorStop(0, color);
      grad.addColorStop(1, '#a855f7');
      ctx.fillStyle = grad;
      ctx.fill();
    }
    ctx.restore();
  }

  // ─── Toggle 开关 ─────────────────────────────────────────────────────
  /** 绘制 Switch 开关,返回点击区域 */
  static drawToggle(ctx, { x, y, on }) {
    const w = 48, h = 26, r = 13;
    ctx.save();
    UIKit.roundRect(ctx, x, y, w, h, r);
    ctx.fillStyle = on ? '#6c63ff' : 'rgba(255,255,255,0.15)';
    ctx.fill();
    const knobX = on ? x + w - r - 2 : x + r + 2;
    ctx.beginPath();
    ctx.arc(knobX, y + r, r - 4, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.restore();
    return { x, y, w, h };
  }

  // ─── 数值徽章 ────────────────────────────────────────────────────────
  /** 圆角徽章,带 emoji 前缀(默认 💎),用于显示游戏货币数量 */
  static drawDiamondBadge(ctx, { x, y, count, fontSize = 18 }) {
    ctx.save();
    const text = `💎${count}`;
    ctx.font = `${fontSize}px sans-serif`;
    const tw = ctx.measureText(text).width;
    const pw = tw + 24, ph = fontSize + 14;
    UIKit.roundRect(ctx, x - pw / 2, y - ph / 2, pw, ph, ph / 2);
    ctx.fillStyle = 'rgba(167,139,250,0.2)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(167,139,250,0.4)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#c4b5fd';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  // ─── 标题 ────────────────────────────────────────────────────────────
  static drawTitle(ctx, { x, y, text, fontSize = 32, color = '#fff', align = 'center' }) {
    ctx.save();
    ctx.font = `bold ${fontSize}px sans-serif`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  // ─── 渐变背景 ────────────────────────────────────────────────────────
  /** 紫色系深空渐变背景,适用于科幻/太空主题 */
  static drawBg(ctx, width, height) {
    const grad = ctx.createLinearGradient(0, 0, width * 0.5, height);
    grad.addColorStop(0, '#0d0d2b');
    grad.addColorStop(0.5, '#1a0a3e');
    grad.addColorStop(1, '#0d1a3e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }

  // ─── 列表行 ──────────────────────────────────────────────────────────
  /** 通用列表行:左 icon + 中 title/subtitle + 右数值 */
  static drawListRow(ctx, { x, y, w, h = 60, icon, title, subtitle, rightText, highlight = false }) {
    ctx.save();
    UIKit.roundRect(ctx, x, y, w, h, 12);
    ctx.fillStyle = highlight ? 'rgba(167,139,250,0.12)' : 'rgba(255,255,255,0.05)';
    ctx.fill();
    if (highlight) {
      ctx.strokeStyle = 'rgba(167,139,250,0.3)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    let textX = x + 16;
    if (icon) {
      ctx.font = '24px sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fff';
      ctx.fillText(icon, x + 14, y + h / 2);
      textX = x + 52;
    }

    ctx.font = 'bold 16px sans-serif';
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'left';
    ctx.textBaseline = subtitle ? 'alphabetic' : 'middle';
    ctx.fillText(title, textX, subtitle ? y + h / 2 - 4 : y + h / 2);

    if (subtitle) {
      ctx.font = '12px sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.fillText(subtitle, textX, y + h / 2 + 14);
    }

    if (rightText) {
      ctx.font = 'bold 16px sans-serif';
      ctx.fillStyle = '#a78bfa';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(rightText, x + w - 14, y + h / 2);
    }
    ctx.restore();
  }
}

module.exports = UIKit;
