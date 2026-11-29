/**
 * RoadLayer — windshield-behind road display (P2-2 visual only).
 * Motion reads DynamicsEngine speed via caller; never invents speed.
 */
export class RoadLayer {
  /**
   * @param {HTMLElement} host
   * @param {{ width: number, height: number }} size
   */
  constructor(host, size) {
    this.canvas = document.createElement("canvas");
    this.canvas.className = "photo-layer photo-road";
    this.canvas.width = size.width;
    this.canvas.height = size.height;
    this.ctx = this.canvas.getContext("2d");
    this._scroll = 0;
    host.appendChild(this.canvas);
  }

  /**
   * @param {number} speedMps from VehicleState.engine.speedMps only
   * @param {number} dt
   */
  update(speedMps, dt) {
    const v = Number(speedMps) || 0;
    // Parked => no fake motion
    if (v > 0.05) this._scroll += v * dt * 48;
    this.draw();
  }

  draw() {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#7a93a8");
    g.addColorStop(0.35, "#5a6570");
    g.addColorStop(1, "#2a2e34");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Horizon band
    ctx.fillStyle = "rgba(200,210,220,0.35)";
    ctx.fillRect(0, 0, w, h * 0.22);

    // Road trapezoid cue
    ctx.fillStyle = "#3a3f46";
    ctx.beginPath();
    ctx.moveTo(w * 0.2, h);
    ctx.lineTo(w * 0.45, h * 0.28);
    ctx.lineTo(w * 0.55, h * 0.28);
    ctx.lineTo(w * 0.8, h);
    ctx.closePath();
    ctx.fill();

    const period = 56;
    const off = ((this._scroll % period) + period) % period;
    ctx.fillStyle = "#e8e6dc";
    for (let y = h * 0.3 - off; y < h; y += period) {
      const t = (y - h * 0.28) / (h * 0.72);
      const mw = 6 + t * 14;
      const cx = w * 0.5;
      ctx.fillRect(cx - mw / 2, y, mw, 18 + t * 10);
    }

    // Soft buildings silhouettes (decor only)
    ctx.fillStyle = "rgba(160,170,180,0.45)";
    for (let i = 0; i < 6; i++) {
      const bx = w * (0.08 + i * 0.15);
      const bh = 40 + ((i * 37) % 50);
      ctx.fillRect(bx, h * 0.22 - bh, 36, bh);
    }
  }

  dispose() {
    this.canvas.remove();
  }
}
