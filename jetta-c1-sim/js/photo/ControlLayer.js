/**
 * ControlLayer — reserved control labels (P2-2: no interaction logic).
 */
export class ControlLayer {
  /**
   * @param {HTMLElement} host
   * @param {{ width:number, height:number, hotspots: object }} opts
   */
  constructor(host, opts) {
    this.canvas = document.createElement("canvas");
    this.canvas.className = "photo-layer photo-controls";
    this.canvas.width = opts.width;
    this.canvas.height = opts.height;
    this.ctx = this.canvas.getContext("2d");
    this.hotspots = opts.hotspots || {};
    this._visible = false;
    host.appendChild(this.canvas);
  }

  setVisible(on) {
    this._visible = !!on;
    this.draw();
  }

  draw() {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    ctx.clearRect(0, 0, w, h);
    if (!this._visible) return;

    const colors = {
      lights: "#6fdb9a",
      turnSignal: "#e8a05a",
      steering: "#f07178",
      cluster: "#ffe066",
      handbrake: "#d48cff",
      gear: "#7ec8ff",
      clutch: "#aaa",
      brake: "#aaa",
      throttle: "#aaa",
    };

    ctx.font = "12px IBM Plex Sans, sans-serif";
    for (const [id, box] of Object.entries(this.hotspots)) {
      const color = colors[id] || "#fff";
      if (box?.status === "素材待补充" || box?.status === "pending") {
        ctx.fillStyle = "rgba(0,0,0,0.45)";
        ctx.fillRect(8, 8 + Object.keys(this.hotspots).indexOf(id) * 18, 220, 16);
        ctx.fillStyle = "#c0c8d0";
        ctx.fillText(`${id}: 素材待补充`, 12, 20 + Object.keys(this.hotspots).indexOf(id) * 18);
        continue;
      }
      if (box?.x0 == null) continue;
      const x = box.x0 * w;
      const y = box.y0 * h;
      const bw = (box.x1 - box.x0) * w;
      const bh = (box.y1 - box.y0) * h;
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.9;
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, bw, bh);
      ctx.fillStyle = "rgba(0,0,0,0.55)";
      ctx.fillRect(x, y - 18, Math.min(140, bw + 40), 16);
      ctx.fillStyle = color;
      ctx.fillText(id, x + 4, y - 5);
      ctx.globalAlpha = 1;
    }
  }

  dispose() {
    this.canvas.remove();
  }
}
