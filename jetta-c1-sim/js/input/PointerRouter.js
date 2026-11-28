/**
 * PointerRouter — LMB on controls = drag; RMB / empty = orbit.
 */
export class PointerRouter {
  static create(THREE, opts) {
    return new PointerRouter(THREE, opts);
  }

  constructor(THREE, opts) {
    this.THREE = THREE;
    this.dom = opts.dom;
    this.camera = opts.camera;
    this.controls = opts.controls;
    this.getTargets = opts.getTargets;
    this.onControlDown = opts.onControlDown;
    this.onControlMove = opts.onControlMove;
    this.onControlUp = opts.onControlUp;

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this._dragging = false;
    this._orbitWasEnabled = true;

    this._onDown = (e) => this._down(e);
    this._onMove = (e) => this._move(e);
    this._onUp = (e) => this._up(e);
    this.dom.addEventListener("pointerdown", this._onDown);
    window.addEventListener("pointermove", this._onMove);
    window.addEventListener("pointerup", this._onUp);
  }

  _ndc(e) {
    const r = this.dom.getBoundingClientRect();
    this.pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    this.pointer.y = -((e.clientY - r.top) / r.height) * 2 + 1;
  }

  _hit() {
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const targets = this.getTargets?.() || [];
    const hits = this.raycaster.intersectObjects(targets, true);
    return hits[0] || null;
  }

  _down(e) {
    if (e.button === 2) return; // orbit
    this._ndc(e);
    const hit = this._hit();
    if (!hit) return;
    this._dragging = true;
    this._orbitWasEnabled = this.controls.enabled;
    this.controls.enabled = false;
    // Stop OrbitControls from also consuming this left-drag
    e.stopPropagation();
    this.dom.setPointerCapture?.(e.pointerId);
    this.onControlDown?.(hit, e);
    e.preventDefault();
  }

  _move(e) {
    if (!this._dragging) return;
    this.onControlMove?.(e);
  }

  _up(e) {
    if (!this._dragging) return;
    this._dragging = false;
    this.controls.enabled = this._orbitWasEnabled;
    this.onControlUp?.(e);
  }

  dispose() {
    this.dom.removeEventListener("pointerdown", this._onDown);
    window.removeEventListener("pointermove", this._onMove);
    window.removeEventListener("pointerup", this._onUp);
  }
}
