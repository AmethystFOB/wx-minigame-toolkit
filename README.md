# wx-minigame-toolkit

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
![JavaScript](https://img.shields.io/badge/Lang-JavaScript-yellow.svg)
![Platform](https://img.shields.io/badge/Platform-WeChat%20MiniGame-09BB07.svg)

> 微信小游戏通用工具库:虚拟摇杆、Canvas UI 组件、音频管理器、空间哈希碰撞系统
> Public-domain toolkit for WeChat MiniGame — Virtual Joystick, Canvas UIKit, Audio Manager, Spatial-Hash Collision System.

**纯 JS · 无 DOM 依赖 · 无业务逻辑 · MIT 开源 · 无加密无混淆**

---

## 📦 包含模块 / Modules

| 模块 | 文件 | 功能 |
|---|---|---|
| **Joystick** | `src/ui/Joystick.js` | 虚拟摇杆控件,触摸触发,归一化方向输出 |
| **UIKit** | `src/ui/UIKit.js` | Canvas UI 组件:Button / Panel / Mask / ProgressBar / Toggle / Badge / ListRow |
| **SoundManager** | `src/audio/SoundManager.js` | wx.createInnerAudioContext 封装,BGM/SFX 单例管理 |
| **CollisionSystem** | `src/physics/CollisionSystem.js` | 2D Spatial Hash + 圆形碰撞检测 |
| **SpatialHash** | (CollisionSystem 内) | 通用 2D 空间哈希算法 |

---

## 🚀 快速开始 / Quick Start

```js
// 引入(根据你的目录调整路径)
const { Joystick, UIKit, SoundManager, CollisionSystem } = require('./wx-minigame-toolkit/src/index.js');

// 摇杆
const stick = new Joystick();
wx.onTouchStart(e => stick.onTouchStart(e.touches));
wx.onTouchMove(e => stick.onTouchMove(e.touches));
wx.onTouchEnd(e => stick.onTouchEnd(e.touches));

// UI
UIKit.drawButton(ctx, { x: 50, y: 100, w: 200, h: 50, label: '开始', style: 'primary' });

// 音频
SoundManager.playBgm('bgm_menu');
SoundManager.playSfx('sfx_btn');

// 碰撞
const sys = new CollisionSystem(150);
const events = sys.checkHoleObjectCollisions(holes, objects);
```

更多用法见 [`examples/usage.md`](examples/usage.md)。

---

## 🧮 算法说明 / Algorithm References

### Spatial Hash
- 参考:[Bin (computational geometry) - Wikipedia](https://en.wikipedia.org/wiki/Bin_(computational_geometry))
- 教程:Real-Time Collision Detection (Christer Ericson, Morgan Kaufmann 2004), Chapter 7
- 复杂度:N×N 碰撞检测从 O(n²) 降为 O(n+k),k 为附近实体数

### Joystick(Dynamic Pad-Based)
- 设计参考:Unity Standard Assets / Unreal Mobile Touch Input 通用模式
- 死区(deadzone):距离 < 5px 时视为 0,避免抖动

### Canvas Rounded Rectangle
- 参考:[MDN: CanvasRenderingContext2D - roundRect polyfill](https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D)
- 使用 `quadraticCurveTo` 绘制 4 个圆角,兼容老版本基础库

---

## 📁 目录结构 / Directory Structure

```
wx-minigame-toolkit/
├── README.md
├── LICENSE              ← MIT
├── CHANGELOG.md
├── package.json
├── .gitignore
├── src/
│   ├── index.js         ← 统一入口
│   ├── ui/
│   │   ├── Joystick.js
│   │   └── UIKit.js
│   ├── audio/
│   │   └── SoundManager.js
│   └── physics/
│       └── CollisionSystem.js
└── examples/
    └── usage.md         ← 用法示例
```

---

## ✅ 设计原则 / Design Principles

- **纯 JS,无加密无混淆**:所有源码可被任何人阅读、修改、贡献
- **无 DOM 依赖**:适用于微信小游戏纯 Canvas 环境(无 document/window 假设)
- **无业务逻辑**:不依赖任何具体游戏的设定、玩法、剧情、数据
- **零外部依赖**:不需要 npm install 任何东西,直接 require 使用
- **JSDoc 注释完整**:每个公开方法都有参数/返回值/用法说明
- **算法引用源透明**:每个算法都在 JSDoc 中标注引用教科书/Wikipedia

---

## 📜 许可证 / License

[MIT](LICENSE) — 可自由用于商业项目、闭源项目、教学、衍生作品,只需保留版权声明。

---

## 🔧 贡献 / Contributing

欢迎 PR。建议方向:
- 增加更多 UI 组件(SegmentedControl / TabBar / Toast)
- 增加四叉树/八叉树替代 SpatialHash 作为对比
- 增加 WebAudio 替代方案(用于非 wx 环境)
- 单元测试 + 性能 benchmark

---

## 📝 维护日志

见 [CHANGELOG.md](CHANGELOG.md)。
