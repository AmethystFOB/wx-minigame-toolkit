# 使用示例 / Usage Examples

## Joystick 摇杆

```js
const { Joystick } = require('wx-minigame-toolkit');

const stick = new Joystick();
stick.setExcludeRects([{ x: 0, y: 0, w: 80, h: 80 }]); // 排除返回按钮区域

wx.onTouchStart(e => stick.onTouchStart(e.touches));
wx.onTouchMove(e => stick.onTouchMove(e.touches));
wx.onTouchEnd(e => stick.onTouchEnd(e.touches));

// 每帧
function tick() {
  stick.draw(ctx);
  const vx = stick.dx, vy = stick.dy;  // -1..1 归一化方向
  player.x += vx * speed;
  player.y += vy * speed;
}
```

## UIKit Canvas UI

```js
const { UIKit } = require('wx-minigame-toolkit');

// 按钮
UIKit.drawButton(ctx, {
  x: 50, y: 100, w: 200, h: 50,
  label: '开始', style: 'primary'
});

// 命中检测
wx.onTouchEnd(e => {
  const t = e.changedTouches[0];
  if (UIKit.hitTest(t, { x: 50, y: 100, w: 200, h: 50 })) {
    onStartGame();
  }
});

// 面板
UIKit.drawPanel(ctx, { x: 20, y: 20, w: 300, h: 200, alpha: 0.9 });

// 进度条
UIKit.drawProgressBar(ctx, { x: 30, y: 240, w: 280, progress: 0.6 });
```

## SoundManager 音频

```js
const { SoundManager } = require('wx-minigame-toolkit');

// 同步系统设置(从 globalData)
SoundManager.syncSettings({ soundEnabled: true });

// 预加载(可选)
SoundManager.preload();

// 播放 BGM
SoundManager.playBgm('bgm_menu');

// 播放音效
SoundManager.playSfx('sfx_btn');

// 注册自定义音效
SoundManager.setSound('sfx_custom', { src: 'audio/my.mp3', volume: 0.7 });
SoundManager.playSfx('sfx_custom');
```

## CollisionSystem 碰撞检测

```js
const { CollisionSystem, SpatialHash } = require('wx-minigame-toolkit');

// 实体接口约定:{ x, y, radius, alive, id, canEat?(other) }

// 方式 1:直接用 SpatialHash 做空间查询
const hash = new SpatialHash(150);
entities.forEach(e => { if (e.alive) hash.insert(e); });
const nearby = hash.query(player.x, player.y, 1000);

// 方式 2:用 CollisionSystem 高层接口
const sys = new CollisionSystem(150);
const events1 = sys.checkHoleObjectCollisions(players, gameObjects);
events1.forEach(({ hole, object }) => {
  hole.grow(object.value);
  object.alive = false;
});

const events2 = sys.checkHoleHoleCollisions([player, ...enemies]);
events2.forEach(evt => {
  if (evt.type === 'eat_hole') {
    evt.eater.eatHole(evt.eaten);
    evt.eaten.alive = false;
  }
});
```

## 完整集成示例

```js
const { Joystick, UIKit, SoundManager, CollisionSystem } = require('wx-minigame-toolkit');

class Game {
  constructor(canvas) {
    this.ctx = canvas.getContext('2d');
    this.joystick = new Joystick();
    this.collision = new CollisionSystem(150);
    this.entities = [];

    SoundManager.syncSettings({ soundEnabled: true });
    SoundManager.playBgm('bgm_game');

    wx.onTouchStart(e => this.joystick.onTouchStart(e.touches));
    wx.onTouchMove(e => this.joystick.onTouchMove(e.touches));
    wx.onTouchEnd(e => this.joystick.onTouchEnd(e.touches));
  }

  tick() {
    // 更新
    this.player.x += this.joystick.dx * 5;
    this.player.y += this.joystick.dy * 5;

    // 碰撞
    const events = this.collision.checkHoleHoleCollisions([this.player, ...this.entities]);
    events.forEach(evt => {
      if (evt.type === 'eat_hole') {
        SoundManager.playSfx('sfx_eat_hole');
        evt.eaten.alive = false;
      }
    });

    // 渲染
    UIKit.drawBg(this.ctx, canvas.width, canvas.height);
    // ... draw entities
    this.joystick.draw(this.ctx);
    UIKit.drawDiamondBadge(this.ctx, { x: 100, y: 30, count: this.score });
  }
}
```
