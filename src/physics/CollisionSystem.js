/*!
 * wx-minigame-toolkit / CollisionSystem.js
 * @license MIT
 * @author wx-minigame-toolkit contributors
 *
 * 通用 2D 空间哈希(Spatial Hash)+ 圆形碰撞检测系统
 * Generic 2D Spatial Hash + Circle Collision System for game development.
 *
 * 算法引用 (Algorithm References):
 *   - Spatial Hashing: https://en.wikipedia.org/wiki/Bin_(computational_geometry)
 *   - Real-Time Collision Detection (Christer Ericson, 2004), Chapter 7
 *   - https://en.wikipedia.org/wiki/Quadtree (替代方案)
 *
 * 复杂度 (Complexity):
 *   - insert  : O(1) 平均(实体最多跨 N 个格子,N ≈ 1-4)
 *   - query   : O(k) k 为附近实体数(通常远小于 n)
 *   - 整体 N×N 碰撞检测从 O(n²) 降为 O(n)
 *
 * 实体接口约定 (Entity Contract):
 *   实体必须有 { x, y, radius, alive, id, canEat?(other) }
 *   - x, y    : 世界坐标
 *   - radius  : 半径(用于跨格判定)
 *   - alive   : 是否存活(死亡实体跳过)
 *   - id      : 唯一标识(用于事件去重)
 *   - canEat  : 可选,判断 a 能否吞噬 b(用于 hole-hole 检测)
 *
 * 使用示例 (Usage):
 *   const { CollisionSystem, SpatialHash } = require('./CollisionSystem');
 *   const sys = new CollisionSystem(150);  // 格大小 150px
 *   const events = sys.checkHoleObjectCollisions(holes, gameObjects);
 *   events.forEach(({ hole, object }) => { ... });
 */

'use strict';

/**
 * 二维空间哈希
 * 2D Spatial Hash for fast O(1) neighbor queries
 */
class SpatialHash {
  /**
   * @param {number} cellSize - 格子边长(px),建议为实体平均半径的 2-3 倍
   */
  constructor(cellSize) {
    this.cellSize = cellSize;
    /** @type {Map<string, Array<any>>} */
    this.cells = new Map();
  }

  /** 清空所有格子(每帧重建前调用) */
  clear() {
    this.cells.clear();
  }

  /** 内部:坐标 → 格 key */
  _key(x, y) {
    const cx = Math.floor(x / this.cellSize);
    const cy = Math.floor(y / this.cellSize);
    return `${cx},${cy}`;
  }

  /**
   * 插入实体到所有它覆盖的格子(实体可能跨多个格子)
   * Insert entity into all cells it overlaps
   */
  insert(entity) {
    const x1 = Math.floor((entity.x - entity.radius) / this.cellSize);
    const x2 = Math.floor((entity.x + entity.radius) / this.cellSize);
    const y1 = Math.floor((entity.y - entity.radius) / this.cellSize);
    const y2 = Math.floor((entity.y + entity.radius) / this.cellSize);
    for (let cx = x1; cx <= x2; cx++) {
      for (let cy = y1; cy <= y2; cy++) {
        const key = `${cx},${cy}`;
        if (!this.cells.has(key)) this.cells.set(key, []);
        this.cells.get(key).push(entity);
      }
    }
  }

  /**
   * 查询一个圆形区域内可能碰撞的实体列表
   * Query entities potentially overlapping a circle region
   * @returns {Array<any>}
   */
  query(x, y, radius) {
    const x1 = Math.floor((x - radius) / this.cellSize);
    const x2 = Math.floor((x + radius) / this.cellSize);
    const y1 = Math.floor((y - radius) / this.cellSize);
    const y2 = Math.floor((y + radius) / this.cellSize);
    const results = new Set();
    for (let cx = x1; cx <= x2; cx++) {
      for (let cy = y1; cy <= y2; cy++) {
        const key = `${cx},${cy}`;
        if (this.cells.has(key)) {
          this.cells.get(key).forEach(e => results.add(e));
        }
      }
    }
    return Array.from(results);
  }
}

/**
 * 碰撞检测系统
 * - 实体 vs 物体:大圆吞小圆模式
 * - 实体 vs 实体:相互吞噬模式(可选 teamMates 避免队友碰撞)
 */
class CollisionSystem {
  /**
   * @param {number} [cellSize=100] - 空间哈希格大小
   */
  constructor(cellSize) {
    this.spatialHash = new SpatialHash(cellSize || 100);
  }

  /**
   * 用实体列表重建空间哈希
   * Rebuild the spatial hash with the given entity list
   */
  rebuild(entities) {
    this.spatialHash.clear();
    entities.forEach(e => {
      if (e.alive) this.spatialHash.insert(e);
    });
  }

  /**
   * 检查"大圆吞小圆"类碰撞(玩家/AI 黑洞 吃 场景物体)
   * Check "big-eats-small" collisions (e.g. holes eating game objects)
   *
   * 规则:
   *   - 物体半径 < 实体半径 → 可吞噬
   *   - 距离 < 实体半径 + 物体半径 × 0.4 → 触发吞噬
   *
   * @returns {Array<{type:'eat_object', hole, object}>}
   */
  checkHoleObjectCollisions(holes, gameObjects) {
    const events = [];
    this.spatialHash.clear();
    gameObjects.forEach(o => { if (o.alive) this.spatialHash.insert(o); });

    holes.forEach(hole => {
      if (!hole.alive) return;
      const nearby = this.spatialHash.query(hole.x, hole.y, hole.radius + 20);
      nearby.forEach(obj => {
        if (!obj.alive) return;
        if (obj.radius >= hole.radius) return; // 太大,吞不掉
        const dx = hole.x - obj.x;
        const dy = hole.y - obj.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < hole.radius + obj.radius * 0.4) {
          events.push({ type: 'eat_object', hole, object: obj });
        }
      });
    });
    return events;
  }

  /**
   * 检查实体相互吞噬(player-AI / AI-AI)
   * Check entity-vs-entity mutual collisions
   *
   * @param {Array} holes
   * @param {Map<string,number>} [teamMates] - 队友映射,同 id 视为队友不相吞
   * @returns {Array<{type:'eat_hole'|'shield_block', eater, eaten}>}
   */
  checkHoleHoleCollisions(holes, teamMates) {
    const events = [];
    for (let i = 0; i < holes.length; i++) {
      const a = holes[i];
      if (!a.alive) continue;
      for (let j = i + 1; j < holes.length; j++) {
        const b = holes[j];
        if (!b.alive) continue;

        // 队友不可相互吞噬
        if (teamMates && teamMates.has(a.id) && teamMates.get(a.id) === teamMates.get(b.id)) continue;

        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < (a.radius + b.radius) * 0.6) {
          if (a.canEat && a.canEat(b)) {
            if (b.hasShield) {
              b.hasShield = false;
              events.push({ type: 'shield_block', hole: a, other: b });
            } else {
              events.push({ type: 'eat_hole', eater: a, eaten: b });
            }
          } else if (b.canEat && b.canEat(a)) {
            if (a.hasShield) {
              a.hasShield = false;
              events.push({ type: 'shield_block', hole: b, other: a });
            } else {
              events.push({ type: 'eat_hole', eater: b, eaten: a });
            }
          }
        }
      }
    }
    return events;
  }
}

module.exports = CollisionSystem;
// 暴露 SpatialHash 供独立使用
module.exports.SpatialHash = SpatialHash;
