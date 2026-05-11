# Changelog

All notable changes to this project will be documented in this file.

## [1.0.0] - 2026-05-11

### Added — 首次公开发布
- `src/ui/Joystick.js` — 虚拟摇杆控件,触摸触发、归一化方向输出
- `src/ui/UIKit.js` — Canvas UI 组件库(Button/Panel/Mask/ProgressBar/Toggle/Badge/ListRow)
- `src/audio/SoundManager.js` — wx.createInnerAudioContext 封装,BGM/SFX 单例管理 + 节流
- `src/physics/CollisionSystem.js` — 通用 2D Spatial Hash + 圆形碰撞检测(大圆吞小圆 / 实体相互吞噬)
- `src/index.js` — 统一入口
- `examples/usage.md` — 用法示例

### Notes
- 全部代码为 MIT 协议无业务逻辑的工具代码,可被任何小游戏项目自由使用
- 不依赖任何外部 npm 包,仅依赖 wx 环境提供的 `wx.createInnerAudioContext` 等基础 API
- 所有算法引用源在文件内 JSDoc 中标注
