/**
 * WheelLayer — independent transparent steering wheel (visual rotate test only).
 */
export class WheelLayer {
  /**
   * @param {HTMLElement} host
   * @param {{ src: string, pivot: {x:number,y:number}, size: {w:number,h:number} }} opts
   */
  constructor(host, opts) {
    this.wrap = document.createElement("div");
    this.wrap.className = "photo-layer photo-wheel-wrap";
    this.img = document.createElement("img");
    this.img.className = "photo-wheel";
    this.img.alt = "方向盘独立层（临时抠图）";
    this.img.draggable = false;
    this.img.src = opts.src;
    this.pivot = opts.pivot;
    this.size = opts.size;
    this._angleDeg = 0;
    this.wrap.appendChild(this.img);
    host.appendChild(this.wrap);
    this.ready = this.img.decode?.().catch(() => {}) || Promise.resolve();
    this._apply();
  }

  /** Visual-only angle in degrees (CW positive). Not vehicle control. */
  setAngleDeg(deg) {
    this._angleDeg = Number(deg) || 0;
    this._apply();
  }

  getAngleDeg() {
    return this._angleDeg;
  }

  _apply() {
    const px = this.pivot.x;
    const py = this.pivot.y;
    this.img.style.transformOrigin = `${px}px ${py}px`;
    this.img.style.transform = `rotate(${this._angleDeg}deg)`;
  }

  dispose() {
    this.wrap.remove();
  }
}
