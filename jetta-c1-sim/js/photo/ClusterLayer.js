/**
 * ClusterLayer — instrument cluster reserve (P2-2: outline only, no fake needles as finished).
 */
export class ClusterLayer {
  /**
   * @param {HTMLElement} host
   * @param {{ width:number, height:number, anchors: object }} opts
   */
  constructor(host, opts) {
    this.canvas = document.createElement("canvas");
    this.canvas.className = "photo-layer photo-cluster";
    this.canvas.width = opts.width;
    this.canvas.height = opts.height;
    this.ctx = this.canvas.getContext("2d");
    this.anchors = opts.anchors || {};
    this._debug = false;
    host.appendChild(this.canvas);
  }

  setDebug(on) {
    this._debug = !!on;
    this.draw(null);
  }

  /** @param {object|null} snap */
  draw(snap) {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    ctx.clearRect(0, 0, w, h);
    if (!this._debug) return;

    const box = { x0: 0.3 * w, y0: 0.22 * h, x1: 0.62 * w, y1: 0.48 * h };
    ctx.strokeStyle = "rgba(255,220,60,0.85)";
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(box.x0, box.y0, box.x1 - box.x0, box.y1 - box.y0);
    ctx.setLineDash([]);
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.fillRect(box.x0, box.y0 - 22, 160, 20);
    ctx.fillStyle = "#ffe066";
    ctx.font = "12px sans-serif";
    ctx.fillText("ClusterLayer 预留（未接真表）", box.x0 + 6, box.y0 - 7);

    const mark = (p, label) => {
      if (!p) return;
      ctx.strokeStyle = "#fff";
      ctx.beginPath();
      ctx.moveTo(p.x - 8, p.y);
      ctx.lineTo(p.x + 8, p.y);
      ctx.moveTo(p.x, p.y - 8);
      ctx.lineTo(p.x, p.y + 8);
      ctx.stroke();
      ctx.fillStyle = "#fff";
      ctx.fillText(label, p.x + 10, p.y - 6);
    };
    mark(this.anchors.tach_center, "tach");
    mark(this.anchors.speed_center, "speed");

    if (snap?.engine) {
      ctx.fillStyle = "rgba(0,0,0,0.5)";
      ctx.fillRect(box.x0 + 8, box.y1 - 36, 120, 28);
      ctx.fillStyle = "#9fefb0";
      ctx.fillText(`SPD ${Math.round(snap.engine.speed || 0)}`, box.x0 + 14, box.y1 - 18);
      ctx.fillText(`RPM ${Math.round(snap.engine.rpm || 0)}`, box.x0 + 14, box.y1 - 6);
    }
  }

  dispose() {
    this.canvas.remove();
  }
}
