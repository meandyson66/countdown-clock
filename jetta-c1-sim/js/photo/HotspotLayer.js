/**
 * HotspotLayer — debug hit rects only (P2-2). No VehicleState writes.
 */
export class HotspotLayer {
  /**
   * @param {HTMLElement} host
   * @param {{ width:number, height:number, hotspots: object }} opts
   */
  constructor(host, opts) {
    this.el = document.createElement("div");
    this.el.className = "photo-layer photo-hotspots";
    this.el.style.width = `${opts.width}px`;
    this.el.style.height = `${opts.height}px`;
    this.hotspots = opts.hotspots || {};
    this._on = false;
    this._boxes = [];
    host.appendChild(this.el);
    this.rebuild();
  }

  rebuild() {
    this.el.innerHTML = "";
    this._boxes = [];
    const w = parseFloat(this.el.style.width);
    const h = parseFloat(this.el.style.height);
    for (const [id, box] of Object.entries(this.hotspots)) {
      if (box?.x0 == null) continue;
      const d = document.createElement("div");
      d.className = "photo-hotspot";
      d.dataset.id = id;
      d.style.left = `${box.x0 * w}px`;
      d.style.top = `${box.y0 * h}px`;
      d.style.width = `${(box.x1 - box.x0) * w}px`;
      d.style.height = `${(box.y1 - box.y0) * h}px`;
      d.title = `${id}（预留，无交互）`;
      this.el.appendChild(d);
      this._boxes.push(d);
    }
    this.setVisible(this._on);
  }

  setVisible(on) {
    this._on = !!on;
    this.el.style.display = this._on ? "block" : "none";
  }

  dispose() {
    this.el.remove();
  }
}
