/**
 * InstrumentCluster — canvas texture on Int#IP_Screen_Welcome (pose only; values from VehicleState).
 */
import * as THREE from "three";

export class InstrumentCluster {
  constructor(root) {
    this.root = root;
    this.canvas = document.createElement("canvas");
    this.canvas.width = 512;
    this.canvas.height = 256;
    this.ctx = this.canvas.getContext("2d");
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.flipY = true;

    const host = root.getObjectByName("Int#IP_Screen_Welcome");
    if (host?.isMesh) {
      host.material = new THREE.MeshBasicMaterial({ map: this.texture });
    } else if (host) {
      const plane = new THREE.Mesh(
        new THREE.PlaneGeometry(0.4, 0.15),
        new THREE.MeshBasicMaterial({ map: this.texture })
      );
      plane.name = "CLUSTER_CANVAS";
      plane.position.set(0, 0, 0.05);
      host.add(plane);
    }
  }

  draw(snap) {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const e = snap.engine || {};
    const d = snap.derived || {};

    ctx.fillStyle = "#0a1018";
    ctx.fillRect(0, 0, w, h);

    // Speed dial left
    this._dial(ctx, 130, 140, 95, (e.speed || 0) / 160, "#7dd3fc", String(Math.round(e.speed || 0)), "km/h");
    // RPM dial right
    this._dial(ctx, 380, 140, 95, (e.rpm || 0) / 7000, "#fbbf24", String(Math.round((e.rpm || 0) / 100) / 10), "x1000");

    ctx.fillStyle = "#e2e8f0";
    ctx.font = "bold 36px ui-monospace, monospace";
    ctx.textAlign = "center";
    ctx.fillText(snap.gear || "N", w / 2, 48);

    ctx.font = "14px ui-sans-serif, system-ui";
    ctx.fillStyle = e.running ? "#86efac" : "#f87171";
    ctx.fillText(e.running ? "ENG" : "STALL", w / 2, 72);

    // Indicators
    const y = 220;
    ctx.font = "16px ui-sans-serif, system-ui";
    ctx.fillStyle = d.lowBeam ? "#93c5fd" : "#334155";
    ctx.fillText("≡D", 80, y);
    ctx.fillStyle = d.parkLights ? "#fde68a" : "#334155";
    ctx.fillText("P", 130, y);
    ctx.fillStyle = snap.turnSignal === "left" ? "#4ade80" : "#334155";
    ctx.fillText("◀", 200, y);
    ctx.fillStyle = snap.turnSignal === "right" ? "#4ade80" : "#334155";
    ctx.fillText("▶", 250, y);
    ctx.fillStyle = d.brakeLights ? "#f87171" : "#334155";
    ctx.fillText("BRAKE", 340, y);
    ctx.fillStyle = d.handbrakeLatched ? "#f87171" : "#334155";
    ctx.fillText("(!)", 430, y);
    if (e.bitePoint) {
      ctx.fillStyle = "#fbbf24";
      ctx.fillText("半联动", w / 2, 100);
    }

    this.texture.needsUpdate = true;
  }

  _dial(ctx, cx, cy, r, t, color, value, unit) {
    const a0 = Math.PI * 0.75;
    const a1 = Math.PI * 2.25;
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, r, a0, a1);
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.arc(cx, cy, r, a0, a0 + (a1 - a0) * Math.min(1, Math.max(0, t)));
    ctx.stroke();
    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 28px ui-monospace, monospace";
    ctx.textAlign = "center";
    ctx.fillText(value, cx, cy + 8);
    ctx.fillStyle = "#94a3b8";
    ctx.font = "12px ui-sans-serif, system-ui";
    ctx.fillText(unit, cx, cy + 28);
  }
}
