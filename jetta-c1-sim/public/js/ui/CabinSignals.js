/**
 * CabinSignals — brake / turn / light visual feedback from VehicleState derived flags.
 * Pose/emissive only — not fake dynamics.
 */
import * as THREE from "three";

export class CabinSignals {
  constructor(scene, world) {
    this.group = new THREE.Group();
    this.group.name = "C1_CabinSignals";
    (world || scene).add(this.group);

    this.brakeL = this._lamp(-0.55, 0.35, -0.4, 0xef4444);
    this.brakeR = this._lamp(0.55, 0.35, -0.4, 0xef4444);
    this.turnL = this._lamp(-0.65, 0.45, 0.9, 0xfbbf24);
    this.turnR = this._lamp(0.65, 0.45, 0.9, 0xfbbf24);
    this.headL = this._lamp(-0.5, 0.4, 1.05, 0xe0f2fe);
    this.headR = this._lamp(0.5, 0.4, 1.05, 0xe0f2fe);
    this._blink = 0;
  }

  _lamp(x, y, z, color) {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(0.04, 10, 8),
      new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.05,
        roughness: 0.4,
        metalness: 0.2,
      })
    );
    m.position.set(x, y, z);
    this.group.add(m);
    return m;
  }

  update(snap, dt) {
    const d = snap.derived || {};
    this._blink += dt;
    const on = Math.sin(this._blink * Math.PI * 2.4) > 0;

    this._set(this.brakeL, d.brakeLights ? 1.8 : 0.05);
    this._set(this.brakeR, d.brakeLights ? 1.8 : 0.05);

    const left = snap.turnSignal === "left" && on;
    const right = snap.turnSignal === "right" && on;
    this._set(this.turnL, left ? 2.2 : 0.05);
    this._set(this.turnR, right ? 2.2 : 0.05);

    const head = d.lowBeam ? 2.4 : d.parkLights ? 0.9 : 0.05;
    this._set(this.headL, head);
    this._set(this.headR, head);
  }

  _set(mesh, intensity) {
    if (mesh?.material) mesh.material.emissiveIntensity = intensity;
  }
}
