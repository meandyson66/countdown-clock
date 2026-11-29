/**
 * PhotoCabinView — P2-2 2D photo cockpit prototype (DOM/CSS + Canvas).
 * Temporary base: steering-wheel.jpg derived assets — NOT frozen.
 */
import { RoadLayer } from "./RoadLayer.js";
import { CabinBaseLayer } from "./CabinBaseLayer.js";
import { ClusterLayer } from "./ClusterLayer.js";
import { WheelLayer } from "./WheelLayer.js";
import { ControlLayer } from "./ControlLayer.js";
import { HotspotLayer } from "./HotspotLayer.js";
import { LookPresetController } from "./LookPresetController.js";

const ASSET = "./assets/cabin2d/temp";

export class PhotoCabinView {
  /**
   * @param {HTMLElement} host
   * @param {{ manifest?: object }} [opts]
   */
  constructor(host, opts = {}) {
    this.host = host;
    this.manifest = opts.manifest || null;
    this._disposed = false;
    this._debug = false;

    this.root = document.createElement("div");
    this.root.className = "photo-cabin";
    this.root.setAttribute("data-temp-base", "steering-wheel.jpg");
    this.stage = document.createElement("div");
    this.stage.className = "photo-stage";
    this.root.appendChild(this.stage);
    host.appendChild(this.root);

    this.banner = document.createElement("div");
    this.banner.className = "photo-temp-banner";
    this.banner.innerHTML =
      "临时开发底图 steering-wheel.jpg · <b>未冻结</b> · 存在 mph / °F / 市场配置未确认风险 · P2-2 视觉原型";
    this.root.appendChild(this.banner);

    this._size = { width: 1280, height: 853 };
    this._buildLayers();
  }

  async loadManifest() {
    if (this.manifest) return this.manifest;
    const res = await fetch(`${ASSET}/manifest.json`);
    if (!res.ok) throw new Error(`manifest HTTP ${res.status}`);
    this.manifest = await res.json();
    this._size = {
      width: this.manifest.image_size.w,
      height: this.manifest.image_size.h,
    };
    this.stage.style.aspectRatio = `${this._size.width} / ${this._size.height}`;
    return this.manifest;
  }

  _buildLayers() {
    // Placeholder until manifest loaded; rebuilt in init()
  }

  async init() {
    const m = await this.loadManifest();
    this.stage.innerHTML = "";
    this.stage.style.aspectRatio = `${m.image_size.w} / ${m.image_size.h}`;

    this.road = new RoadLayer(this.stage, { width: m.image_size.w, height: m.image_size.h });
    this.road.draw();

    this.cabin = new CabinBaseLayer(this.stage, `${ASSET}/cabin_base.png`);
    await this.cabin.ready;

    this.cluster = new ClusterLayer(this.stage, {
      width: m.image_size.w,
      height: m.image_size.h,
      anchors: m.anchors,
    });

    this.wheel = new WheelLayer(this.stage, {
      src: `${ASSET}/wheel.png`,
      pivot: m.anchors.wheel_center,
      size: m.image_size,
    });
    await this.wheel.ready;

    this.controls = new ControlLayer(this.stage, {
      width: m.image_size.w,
      height: m.image_size.h,
      hotspots: m.hotspots_norm,
    });

    this.hotspots = new HotspotLayer(this.stage, {
      width: m.image_size.w,
      height: m.image_size.h,
      hotspots: m.hotspots_norm,
    });

    this.look = new LookPresetController({
      presets: m.look_presets,
      onChange: (id) => {
        this.stage.dataset.look = id;
      },
    });
    this.look.set("look_front");

    this.setDebug(false);
    this._fit();
    this._onResize = () => this._fit();
    window.addEventListener("resize", this._onResize);
    return m;
  }

  _fit() {
    // object-fit: contain via CSS; stage uses aspect-ratio. No stretch.
    const rect = this.host.getBoundingClientRect();
    const aw = this._size.width;
    const ah = this._size.height;
    const scale = Math.min(rect.width / aw, rect.height / ah);
    const sw = aw * scale;
    const sh = ah * scale;
    this.stage.style.width = `${sw}px`;
    this.stage.style.height = `${sh}px`;
  }

  setDebug(on) {
    this._debug = !!on;
    this.controls?.setVisible(on);
    this.hotspots?.setVisible(on);
    this.cluster?.setDebug(on);
    this.root.classList.toggle("is-debug", on);
  }

  /** Visual wheel rotate test (degrees). Not a driving control. */
  setWheelTestAngle(deg) {
    this.wheel?.setAngleDeg(deg);
  }

  tryLook(id) {
    return this.look.set(id);
  }

  /**
   * @param {{ engine?: { speedMps?: number } }} snap
   * @param {number} dt
   */
  update(snap, dt) {
    if (this._disposed) return;
    const mps = snap?.engine?.speedMps || 0;
    this.road?.update(mps, dt);
    this.cluster?.draw(this._debug ? snap : null);
  }

  resetView() {
    this.look?.set("look_front");
    this.setWheelTestAngle(0);
  }

  dispose() {
    this._disposed = true;
    window.removeEventListener("resize", this._onResize);
    this.road?.dispose();
    this.cabin?.dispose();
    this.cluster?.dispose();
    this.wheel?.dispose();
    this.controls?.dispose();
    this.hotspots?.dispose();
    this.root.remove();
  }
}
