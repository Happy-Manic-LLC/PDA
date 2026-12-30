// Go-kart test: more than half of everything in the world is switched off at any moment, and three.js works out where all of it stands
// every frame anyway. Here a thing that is not being drawn is left alone until it is, and catches up then. (Asking for a place with
// getWorldPosition or updateWorldMatrix works it out as before, drawn or not.)
import { Object3D } from 'three';
const all = Object3D.prototype.updateMatrixWorld;
Object3D.prototype.updateMatrixWorld = function (force) {
  if (this.visible === false && this.parent) { if (force) this.matrixWorldNeedsUpdate = true; return; }
  all.call(this, force);
};
