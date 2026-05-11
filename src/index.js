/*!
 * wx-minigame-toolkit — main entry
 * @license MIT
 */

'use strict';

module.exports = {
  Joystick:        require('./ui/Joystick'),
  UIKit:           require('./ui/UIKit'),
  SoundManager:    require('./audio/SoundManager'),
  CollisionSystem: require('./physics/CollisionSystem'),
  SpatialHash:     require('./physics/CollisionSystem').SpatialHash,
};
