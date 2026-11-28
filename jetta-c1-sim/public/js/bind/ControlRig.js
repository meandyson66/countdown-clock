/**
 * ControlRig — visible interactive cabin controls aligned to 2017 Jetta C1 refs.
 * Pedals: hanging clutch/brake (metal + rubber strips), organ throttle.
 */
import * as THREE from "three";

const DEG = Math.PI / 180;
const PEDAL_TRAVEL = 24 * DEG;
const THROTTLE_TRAVEL = 16 * DEG;
const HANDBRAKE_TRAVEL = 40 * DEG;
const STEER_MAX = 90 * DEG;
const STALK_TRAVEL = 18 * DEG;
const LIGHT_MODES = ["off", "park", "low"];

const GEAR_SLOTS = {
  R: { x: -1, y: 0.95 },
  N: { x: 0, y: 0 },
  1: { x: -0.55, y: 1 },
  2: { x: -0.55, y: -1 },
  3: { x: 0, y: 1 },
  4: { x: 0, y: -1 },
  5: { x: 0.7, y: 1 },
};

export class ControlRig {
  constructor(opts) {
    this.root = opts.root;
    this.vehicle = opts.vehicle;
    this.bus = opts.bus;
    this.pickables = [];
    this.parts = {};
    this._drag = null;
    this._group = new THREE.Group();
    this._group.name = "C1_ControlProxies";
    this.root.add(this._group);

    this._mats = {
      rubber: new THREE.MeshStandardMaterial({ color: 0x121212, roughness: 0.95, metalness: 0.05 }),
      metal: new THREE.MeshStandardMaterial({ color: 0x8a9098, roughness: 0.35, metalness: 0.85 }),
      chrome: new THREE.MeshStandardMaterial({ color: 0xd8dde3, roughness: 0.2, metalness: 0.95 }),
      plastic: new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.7, metalness: 0.12 }),
      boot: new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.9, metalness: 0.04 }),
      strip: new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.9, metalness: 0.05 }),
    };

    this._build();
    this._unsub = this.bus.on("control:changed", () => this.syncFromState());
    this.syncFromState();
  }

  getPickables() {
    return this.pickables;
  }

  _find(name) {
    return this.root.getObjectByName(name);
  }

  _worldPos(obj, fallback) {
    const v = new THREE.Vector3();
    if (obj) {
      obj.getWorldPosition(v);
      return v;
    }
    return fallback.clone();
  }

  _placeWorld(pivot, worldPos) {
    const local = worldPos.clone();
    this.root.worldToLocal(local);
    pivot.position.copy(local);
  }

  _label(name, userData) {
    const g = new THREE.Group();
    g.name = name;
    Object.assign(g.userData, userData);
    return g;
  }

  _hideStock(name) {
    const o = this._find(name);
    if (!o) return;
    o.visible = false;
    o.traverse((c) => {
      c.visible = false;
    });
  }

  _build() {
    this.root.updateMatrixWorld(true);
    const steer = this._find("INT_STEERING_WHEEL");
    const pedalAnchor = this._find("Int#Pedal") || this._find("CTRL_FootBrake");
    const hbAnchor = this._find("CTRL_HandBrake");

    const steerPos = this._worldPos(steer, new THREE.Vector3(-0.22, 0.58, 0.28));
    // Prefer steer-relative layout (stock CTRL_* anchors are placeholders and can be wrong).
    // Camera looks +Z ⇒ screen-right ≈ world -X.
    void pedalAnchor;
    void hbAnchor;
    const pedalPos = steerPos.clone().add(new THREE.Vector3(0, -0.46, 0.2));
    const hbPos = steerPos.clone().add(new THREE.Vector3(-0.34, -0.18, -0.04));
    const gearPos = hbPos.clone().add(new THREE.Vector3(-0.1, 0.03, 0.14));

    const rootScale = Math.max(1e-6, this.root.scale.x || 1);
    const wu = 0.32;
    const lu = wu / rootScale;

    this._buildPedals(pedalPos, wu, lu);
    this._buildHandbrake(hbPos, wu, lu);
    this._buildGear(gearPos, wu, lu);
    this._buildSteering(steer);
    this._buildColumnControls(steerPos, wu, lu);

    this._hideStock("CTRL_FootBrake");
    this._hideStock("CTRL_HandBrake");
    this._hideStock("Int#Pedal");
    this._hideStock("CTRL_LightSwitch");
    this._hideStock("CTRL_TurnSignal");
  }

  /**
   * Real-car pedals (refs/pedals.png + handbrake.png):
   * - Clutch/Brake: hanging from dash, rectangular metal pad + horizontal rubber strips
   * - Throttle: narrower organ-style, floor-hinged, further right/back
   * - Dead pedal left of clutch
   */
  _buildPedals(pedalPos, wu, lu) {
    // Dead pedal — screen-left of clutch (world +X when camera looks +Z)
    {
      const pivot = this._label("PROXY_deadpedal_PIVOT", { kind: "decor" });
      this._placeWorld(pivot, pedalPos.clone().add(new THREE.Vector3(wu * 0.58, -wu * 0.08, wu * 0.05)));
      const rest = new THREE.Mesh(
        new THREE.BoxGeometry(lu * 0.22, lu * 0.04, lu * 0.35),
        this._mats.plastic
      );
      rest.name = "PROXY_deadpedal";
      rest.rotation.x = 18 * DEG;
      pivot.add(rest);
      this._group.add(pivot);
    }

    // Screen L→R clutch→brake→throttle ⇒ world +X → -X (look +Z)
    const defs = [
      { id: "clutch", x: wu * 0.3, hanging: true },
      { id: "brake", x: wu * 0.02, hanging: true },
      { id: "throttle", x: -wu * 0.28, hanging: false },
    ];

    defs.forEach((def) => {
      const pivot = this._label(`PROXY_${def.id}_PIVOT`, {
        controlId: def.id,
        kind: "pedal",
        stateKey: def.id,
        hanging: def.hanging,
      });

      if (def.hanging) {
        // Pivot at top of arm (under dash)
        this._placeWorld(pivot, pedalPos.clone().add(new THREE.Vector3(def.x, wu * 0.18, 0)));

        const arm = new THREE.Mesh(
          new THREE.BoxGeometry(lu * 0.035, lu * 0.42, lu * 0.03),
          this._mats.metal
        );
        arm.name = `PROXY_${def.id}_arm`;
        arm.position.set(0, -lu * 0.2, 0);

        // Rectangular metallic pad
        const pad = new THREE.Mesh(
          new THREE.BoxGeometry(lu * 0.2, lu * 0.22, lu * 0.035),
          this._mats.metal
        );
        pad.name = `PROXY_${def.id}`;
        pad.position.set(0, -lu * 0.4, lu * 0.02);
        pad.castShadow = true;

        // Horizontal rubber grip strips (handbrake.png style)
        for (let i = 0; i < 3; i++) {
          const strip = new THREE.Mesh(
            new THREE.BoxGeometry(lu * 0.18, lu * 0.025, lu * 0.02),
            this._mats.strip
          );
          strip.position.set(0, -lu * 0.34 - i * lu * 0.05, lu * 0.04);
          pivot.add(strip);
        }

        pivot.add(arm);
        pivot.add(pad);
        this.pickables.push(pad, arm);
        this.parts[def.id] = {
          pivot,
          mesh: pad,
          baseRotX: 10 * DEG,
          kind: "pedal",
          stateKey: def.id,
          hanging: true,
        };
      } else {
        // Organ throttle — longer, narrower, heel pivot; raised slightly for visibility
        this._placeWorld(pivot, pedalPos.clone().add(new THREE.Vector3(def.x, wu * 0.02, -wu * 0.02)));

        const pad = new THREE.Mesh(
          new THREE.BoxGeometry(lu * 0.14, lu * 0.035, lu * 0.48),
          this._mats.metal
        );
        pad.name = `PROXY_${def.id}`;
        pad.position.set(0, lu * 0.03, -lu * 0.14);
        pad.castShadow = true;

        for (let i = 0; i < 5; i++) {
          const rib = new THREE.Mesh(
            new THREE.BoxGeometry(lu * 0.12, lu * 0.014, lu * 0.04),
            this._mats.strip
          );
          rib.position.set(0, lu * 0.05, -lu * 0.02 - i * lu * 0.075);
          pivot.add(rib);
        }

        // Larger invisible-but-visible hit plate (slightly thicker metal slab, not a ghost box alone)
        const hit = new THREE.Mesh(
          new THREE.BoxGeometry(lu * 0.18, lu * 0.05, lu * 0.5),
          new THREE.MeshStandardMaterial({
            color: 0x2a2a2a,
            roughness: 0.9,
            metalness: 0.1,
            transparent: true,
            opacity: 0.35,
          })
        );
        hit.name = `PROXY_${def.id}_hit`;
        hit.position.copy(pad.position);
        pivot.add(pad, hit);
        this.pickables.push(pad, hit);
        this.parts[def.id] = {
          pivot,
          mesh: pad,
          baseRotX: 8 * DEG,
          kind: "pedal",
          stateKey: def.id,
          hanging: false,
        };
      }
      this._group.add(pivot);
    });
  }

  _buildHandbrake(hbPos, wu, lu) {
    const pivot = this._label("PROXY_handbrake_PIVOT", {
      controlId: "handbrake",
      kind: "handbrake",
      stateKey: "handbrake",
    });
    this._placeWorld(pivot, hbPos);

    const base = new THREE.Mesh(new THREE.BoxGeometry(lu * 0.22, lu * 0.06, lu * 0.34), this._mats.plastic);
    base.name = "PROXY_handbrake_base";
    const grip = new THREE.Mesh(new THREE.CapsuleGeometry(lu * 0.055, lu * 0.38, 6, 10), this._mats.rubber);
    grip.name = "PROXY_handbrake";
    grip.rotation.z = 90 * DEG;
    grip.position.set(lu * 0.06, lu * 0.12, 0);
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(lu * 0.035, lu * 0.035, lu * 0.04, 12), this._mats.chrome);
    btn.name = "PROXY_handbrake_btn";
    btn.rotation.z = 90 * DEG;
    btn.position.set(lu * 0.28, lu * 0.12, 0);

    pivot.add(base, grip, btn);
    this._group.add(pivot);
    this.pickables.push(grip, btn, base);
    this.parts.handbrake = { pivot, mesh: grip, baseRotX: -8 * DEG, kind: "handbrake", stateKey: "handbrake" };
  }

  _buildGear(gearPos, wu, lu) {
    const pivot = this._label("PROXY_gear_PIVOT", { controlId: "gear", kind: "gear", stateKey: "gear" });
    this._placeWorld(pivot, gearPos);

    const gate = new THREE.Mesh(new THREE.BoxGeometry(lu * 0.5, lu * 0.04, lu * 0.4), this._mats.plastic);
    gate.name = "PROXY_gear_gate";
    gate.userData.controlId = "gear";
    const boot = new THREE.Mesh(new THREE.ConeGeometry(lu * 0.12, lu * 0.2, 12, 1, true), this._mats.boot);
    boot.name = "PROXY_gear_boot";
    boot.position.y = lu * 0.12;
    boot.userData.controlId = "gear";
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(lu * 0.035, lu * 0.04, lu * 0.26, 10), this._mats.plastic);
    stick.name = "PROXY_gear";
    stick.position.y = lu * 0.26;
    stick.userData.controlId = "gear";
    const ball = new THREE.Mesh(new THREE.SphereGeometry(lu * 0.1, 16, 12), this._mats.plastic);
    ball.name = "PROXY_gear_knob";
    ball.position.y = lu * 0.44;
    ball.userData.controlId = "gear";
    const cap = new THREE.Mesh(
      new THREE.CircleGeometry(lu * 0.07, 16),
      new THREE.MeshStandardMaterial({ color: 0x333333, metalness: 0.5, roughness: 0.4 })
    );
    cap.name = "PROXY_gear_cap";
    cap.rotation.x = -90 * DEG;
    cap.position.y = lu * 0.535;
    cap.userData.controlId = "gear";

    pivot.add(gate, boot, stick, ball, cap);
    this._group.add(pivot);
    this.pickables.push(stick, ball, gate, boot, cap);
    this.parts.gear = {
      pivot,
      stick,
      ball,
      boot,
      gate,
      kind: "gear",
      stateKey: "gear",
      gateScale: lu * 0.16,
      stickBaseY: lu * 0.26,
      ballBaseY: lu * 0.44,
    };
  }

  _buildSteering(steerObj) {
    if (!steerObj) return;
    steerObj.userData.controlId = "steering";
    steerObj.userData.kind = "steering";
    steerObj.traverse((o) => {
      if (o.isMesh) {
        o.userData.controlId = "steering";
        o.userData.kind = "steering";
        this.pickables.push(o);
      }
    });
    this.parts.steering = {
      pivot: steerObj,
      baseRotZ: steerObj.rotation.z,
      kind: "steering",
      stateKey: "steering",
    };
  }

  _buildColumnControls(steerPos, wu, lu) {
    // Turn stalk — slim, left of wheel
    const stalkPivot = this._label("PROXY_turnSignal_PIVOT", {
      controlId: "turnSignal",
      kind: "turnSignal",
      stateKey: "turnSignal",
    });
    // Turn stalk — screen-left of wheel rim (world +X when look +Z)
    this._placeWorld(stalkPivot, steerPos.clone().add(new THREE.Vector3(wu * 0.42, -wu * 0.02, 0)));
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(lu * 0.02, lu * 0.024, lu * 0.38, 10), this._mats.plastic);
    arm.name = "PROXY_turnSignal";
    arm.rotation.z = 90 * DEG;
    arm.position.x = lu * 0.16;
    const tip = new THREE.Mesh(new THREE.BoxGeometry(lu * 0.06, lu * 0.045, lu * 0.045), this._mats.plastic);
    tip.position.x = lu * 0.36;
    stalkPivot.add(arm, tip);
    this._group.add(stalkPivot);
    this.pickables.push(arm, tip);
    this.parts.turnSignal = { pivot: stalkPivot, baseRotX: 0, kind: "turnSignal", stateKey: "turnSignal" };

    // Light rotary — dash left of wheel
    const lightPivot = this._label("PROXY_lights_PIVOT", {
      controlId: "lights",
      kind: "lights",
      stateKey: "lights",
    });
    // Light rotary — screen-left dash outboard (world +X)
    this._placeWorld(lightPivot, steerPos.clone().add(new THREE.Vector3(wu * 0.75, -wu * 0.3, wu * 0.2)));
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(lu * 0.12, lu * 0.12, lu * 0.02, 20), this._mats.plastic);
    plate.name = "PROXY_lights_plate";
    plate.rotation.x = 90 * DEG;
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(lu * 0.07, lu * 0.075, lu * 0.05, 18), this._mats.plastic);
    knob.name = "PROXY_lights";
    knobbSafe(knob, lu);
    const chrome = new THREE.Mesh(new THREE.BoxGeometry(lu * 0.03, lu * 0.07, lu * 0.015), this._mats.chrome);
    chrome.position.set(0, 0, lu * 0.05);
    lightPivot.add(plate, knob, chrome);
    this._group.add(lightPivot);
    this.pickables.push(knob, plate, chrome);
    this.parts.lights = { pivot: lightPivot, knob, baseRotZ: 0, kind: "lights", stateKey: "lights" };

    function knobbSafe(k, u) {
      k.rotation.x = 90 * DEG;
      k.position.z = u * 0.03;
    }
  }

  resolveControl(obj) {
    let cur = obj;
    while (cur) {
      if (cur.userData?.controlId) return cur.userData.controlId;
      if (cur.name?.startsWith("PROXY_")) {
        const id = cur.name
          .replace(/^PROXY_/, "")
          .replace(/_PIVOT$|_knob$|_btn$|_gate$|_arm$|_boot$|_cap$|_base$|_plate$|_tip$|_hit$/, "");
        if (this.parts[id]) return id;
        if (id.startsWith("turnSignal")) return "turnSignal";
        if (id.startsWith("lights")) return "lights";
        if (id.startsWith("handbrake")) return "handbrake";
        if (id.startsWith("gear")) return "gear";
      }
      cur = cur.parent;
    }
    return null;
  }

  beginDrag(hit, event) {
    const id = this.resolveControl(hit.object);
    if (!id || !this.parts[id]) return;
    const part = this.parts[id];
    this._drag = {
      id,
      kind: part.kind,
      startX: event.clientX,
      startY: event.clientY,
      startSteering: this.vehicle.steering,
      startHandbrake: this.vehicle.handbrake,
      startLights: this.vehicle.lights,
      lightMoved: false,
      startGearXY: { ...(GEAR_SLOTS[this.vehicle.gear] || GEAR_SLOTS.N) },
      gearXY: { ...(GEAR_SLOTS[this.vehicle.gear] || GEAR_SLOTS.N) },
    };
  }

  moveDrag(event) {
    if (!this._drag) return;
    const { id, kind, startX, startY } = this._drag;
    const dx = event.clientX - startX;
    const dy = event.clientY - startY;

    if (kind === "pedal") {
      this.vehicle.set({ [id]: Math.min(1, Math.max(0, dy / 110)) });
      return;
    }
    if (kind === "handbrake") {
      this.vehicle.set({ handbrake: Math.min(1, Math.max(0, this._drag.startHandbrake - dy / 120)) });
      return;
    }
    if (kind === "steering") {
      this.vehicle.set({ steering: Math.min(1, Math.max(-1, this._drag.startSteering + dx / 160)) });
      return;
    }
    if (kind === "lights") {
      if (Math.abs(dx) > 18 || Math.abs(dy) > 18) {
        this._drag.lightMoved = true;
        const idx = Math.max(0, LIGHT_MODES.indexOf(this._drag.startLights || "off"));
        const delta = dx - dy;
        let next = idx;
        if (delta > 28) next = Math.min(LIGHT_MODES.length - 1, idx + 1);
        else if (delta < -28) next = Math.max(0, idx - 1);
        if (LIGHT_MODES[next] !== this.vehicle.lights) this.vehicle.set({ lights: LIGHT_MODES[next] });
      }
      return;
    }
    if (kind === "turnSignal") {
      if (Math.abs(dy) > 20 && Math.abs(dy) >= Math.abs(dx) * 0.6) {
        this.vehicle.set({ turnSignal: dy > 0 ? "left" : "right" });
      }
      return;
    }
    if (kind === "gear") {
      const xy = {
        x: Math.min(1, Math.max(-1, this._drag.startGearXY.x + dx / 90)),
        y: Math.min(1, Math.max(-1, this._drag.startGearXY.y - dy / 90)),
      };
      const prev = this._drag.gearXY;
      if (Math.sign(prev.x || 0.0001) !== Math.sign(xy.x || 0.0001) && Math.abs(xy.x) > 0.2 && Math.abs(xy.y) > 0.35) {
        xy.y *= 0.2;
      }
      this._drag.gearXY = xy;
      this._updateGearKnob(xy);
      const gear = this._snapGear(xy);
      if (gear && gear !== this.vehicle.gear) this.vehicle.set({ gear });
    }
  }

  endDrag(event) {
    if (!this._drag) return;
    const { kind, startX, startY } = this._drag;
    const dx = event ? event.clientX - startX : 0;
    const dy = event ? event.clientY - startY : 0;

    if (kind === "pedal") this.vehicle.set({ [this._drag.id]: 0 });
    if (kind === "handbrake") {
      const v = this.vehicle.handbrake >= 0.72 ? 1 : this.vehicle.handbrake <= 0.28 ? 0 : this.vehicle.handbrake;
      this.vehicle.set({ handbrake: v });
    }
    if (kind === "steering") this.vehicle.set({ steering: 0 });
    if (kind === "lights" && !this._drag.lightMoved && Math.hypot(dx, dy) < 12) {
      const idx = LIGHT_MODES.indexOf(this.vehicle.lights);
      this.vehicle.set({ lights: LIGHT_MODES[(Math.max(0, idx) + 1) % LIGHT_MODES.length] });
    }
    if (kind === "turnSignal") {
      if (Math.hypot(dx, dy) < 16) this.vehicle.set({ turnSignal: "off" });
      else if (Math.abs(dy) > 20) this.vehicle.set({ turnSignal: dy > 0 ? "left" : "right" });
    }
    if (kind === "gear") {
      const gear = this._snapGear(this._drag.gearXY || GEAR_SLOTS.N) || "N";
      this.vehicle.set({ gear });
      this._updateGearKnob(GEAR_SLOTS[gear]);
    }
    this._drag = null;
  }

  _snapGear(xy) {
    if (Math.hypot(xy.x, xy.y) < 0.28) return "N";
    let best = null;
    let bestDist = Infinity;
    for (const [g, slot] of Object.entries(GEAR_SLOTS)) {
      if (g === "N") continue;
      if (g === "R" && xy.x > -0.82) continue;
      if (g === "1" && xy.x < -0.82) continue;
      const d = Math.hypot(xy.x - slot.x, xy.y - slot.y);
      if (d < bestDist) {
        bestDist = d;
        best = g;
      }
    }
    return bestDist < 0.55 ? best : "N";
  }

  _updateGearKnob(xy) {
    const part = this.parts.gear;
    if (!part) return;
    const s = part.gateScale;
    part.ball.position.x = xy.x * s;
    part.ball.position.z = -xy.y * s;
    part.ball.position.y = part.ballBaseY;
    part.stick.position.x = xy.x * s * 0.55;
    part.stick.position.z = -xy.y * s * 0.55;
    part.stick.position.y = part.stickBaseY;
    part.stick.rotation.z = -xy.x * 14 * DEG;
    part.stick.rotation.x = xy.y * 14 * DEG;
    if (part.boot) {
      part.boot.position.x = xy.x * s * 0.25;
      part.boot.position.z = -xy.y * s * 0.25;
    }
  }

  syncFromState() {
    const v = this.vehicle;
    for (const [, part] of Object.entries(this.parts)) {
      if (part.kind === "pedal") {
        const travel = part.hanging === false ? THROTTLE_TRAVEL : PEDAL_TRAVEL;
        part.pivot.rotation.x = part.baseRotX + (v[part.stateKey] || 0) * travel;
      } else if (part.kind === "handbrake") {
        part.pivot.rotation.x = part.baseRotX - v.handbrake * HANDBRAKE_TRAVEL;
      } else if (part.kind === "steering") {
        part.pivot.rotation.z = (part.baseRotZ || 0) - v.steering * STEER_MAX;
      } else if (part.kind === "turnSignal") {
        let x = part.baseRotX || 0;
        if (v.turnSignal === "left") x += STALK_TRAVEL;
        if (v.turnSignal === "right") x -= STALK_TRAVEL;
        part.pivot.rotation.x = x;
      } else if (part.kind === "lights") {
        const idx = Math.max(0, LIGHT_MODES.indexOf(v.lights));
        part.pivot.rotation.z = (part.baseRotZ || 0) - idx * (40 * DEG);
      } else if (part.kind === "gear") {
        this._updateGearKnob(GEAR_SLOTS[v.gear] || GEAR_SLOTS.N);
      }
    }
  }

  dispose() {
    this._unsub?.();
    this._group.parent?.remove(this._group);
  }
}
