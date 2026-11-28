/**
 * VehicleState — single source of truth.
 * clutch/brake/throttle/handbrake: 0=released, 1=fully pressed/latched
 * gear: R|N|1|2|3|4|5 only
 */

const GEARS = Object.freeze(["R", "N", "1", "2", "3", "4", "5"]);
/** Verified on 2017 Jetta C1 ref photos: off / park / low. AUTO 待核实 — not in cycle. */
const VERIFIED_LIGHTS = Object.freeze(["off", "park", "low"]);

function clamp01(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return 0;
  return Math.min(1, Math.max(0, n));
}

function clampSteer(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return 0;
  return Math.min(1, Math.max(-1, n));
}

export class VehicleState {
  constructor(bus) {
    if (!bus) throw new Error("VehicleState requires a ControlBus");
    this._bus = bus;

    this.clutch = 0;
    this.brake = 0;
    this.throttle = 0;
    this.handbrake = 1; // parked / latched at boot
    this.steering = 0;
    this.gear = "N";
    this.lights = "off";
    this.turnSignal = "off";

    this.engine = {
      running: true,
      rpm: 800,
      speed: 0,
      bitePoint: false,
      stallReason: null,
      engagement: 0,
      yaw: 0,
      speedMps: 0,
    };
    this.acceleration = 0;
  }

  static get GEARS() {
    return GEARS;
  }

  static get VERIFIED_LIGHTS() {
    return VERIFIED_LIGHTS;
  }

  snapshot() {
    return {
      clutch: this.clutch,
      brake: this.brake,
      throttle: this.throttle,
      handbrake: this.handbrake,
      steering: this.steering,
      gear: this.gear,
      lights: this.lights,
      turnSignal: this.turnSignal,
      acceleration: this.acceleration,
      engine: { ...this.engine },
      derived: this.derived(),
    };
  }

  derived() {
    return {
      brakeLights: this.brake > 0.05 || this.handbrake > 0.72,
      parkLights: this.lights === "park" || this.lights === "low",
      lowBeam: this.lights === "low",
      handbrakeLatched: this.handbrake >= 0.72,
      turning: this.turnSignal === "left" || this.turnSignal === "right",
    };
  }

  set(patch) {
    const before = this.snapshot();
    if (patch.clutch !== undefined) this.clutch = clamp01(patch.clutch);
    if (patch.brake !== undefined) this.brake = clamp01(patch.brake);
    if (patch.throttle !== undefined) this.throttle = clamp01(patch.throttle);
    if (patch.handbrake !== undefined) this.handbrake = clamp01(patch.handbrake);
    if (patch.steering !== undefined) this.steering = clampSteer(patch.steering);
    if (patch.gear !== undefined) {
      const g = String(patch.gear);
      if (!GEARS.includes(g)) throw new Error(`Invalid gear: ${g}`);
      this.gear = g;
    }
    if (patch.lights !== undefined) {
      const L = String(patch.lights);
      // AUTO / fog-pull not verified — reject, do not alias
      if (!VERIFIED_LIGHTS.includes(L)) throw new Error(`Invalid lights: ${L}`);
      this.lights = L;
    }
    if (patch.turnSignal !== undefined) {
      const t = String(patch.turnSignal);
      if (!["off", "left", "right"].includes(t)) throw new Error(`Invalid turnSignal: ${t}`);
      this.turnSignal = t;
    }

    const after = this.snapshot();
    this._bus.emit("control:changed", { before, after, patch });
    return after;
  }

  /** Dynamics-only writer. HUD/Animator must not call this. */
  applySim(sim) {
    if (sim.running !== undefined) this.engine.running = !!sim.running;
    if (sim.rpm !== undefined) this.engine.rpm = sim.rpm;
    if (sim.speed !== undefined) this.engine.speed = sim.speed;
    if (sim.bitePoint !== undefined) this.engine.bitePoint = !!sim.bitePoint;
    if (sim.stallReason !== undefined) this.engine.stallReason = sim.stallReason;
    if (sim.engagement !== undefined) this.engine.engagement = sim.engagement;
    if (sim.yaw !== undefined) this.engine.yaw = sim.yaw;
    if (sim.speedMps !== undefined) this.engine.speedMps = sim.speedMps;
    if (sim.acceleration !== undefined) this.acceleration = sim.acceleration;
  }

  getSteeringForDynamics() {
    return {
      steeringNorm: this.steering,
      wheelAngleRad: this.steering * (Math.PI / 6),
    };
  }

  selfTest() {
    const results = [];
    this.set({ clutch: 0, brake: 0, throttle: 0, handbrake: 1, steering: 0, gear: "N" });
    this.set({ clutch: 1 });
    results.push({ name: "clutch_1_is_fully_pressed", pass: this.clutch === 1 });
    this.set({ clutch: 0 });
    results.push({ name: "clutch_0_is_released", pass: this.clutch === 0 });
    this.set({ brake: 0.5, throttle: 0.25, handbrake: 1 });
    results.push({
      name: "pedals_clamp_and_handbrake",
      pass: this.brake === 0.5 && this.throttle === 0.25 && this.handbrake === 1,
    });
    this.set({ steering: -0.5 });
    results.push({ name: "steering_continuous", pass: this.steering === -0.5 });
    let invalidGear = false;
    try {
      this.set({ gear: "D" });
    } catch {
      invalidGear = true;
    }
    results.push({ name: "reject_invalid_gear", pass: invalidGear && this.gear !== "D" });
    this.set({ gear: "1" });
    results.push({ name: "accept_gear_1", pass: this.gear === "1" });
    let invalidLights = false;
    try {
      this.set({ lights: "auto" });
    } catch {
      invalidLights = true;
    }
    results.push({
      name: "reject_unverified_auto_lights",
      pass: invalidLights && this.lights !== "auto",
    });
    this.set({ lights: "low" });
    results.push({ name: "accept_verified_low", pass: this.lights === "low" });
    this.applySim({ rpm: 1200, speed: 10, running: true });
    results.push({ name: "applySim_writes_outputs", pass: this.engine.rpm === 1200 && this.engine.speed === 10 });
    this.set({ clutch: 0, brake: 0, throttle: 0, handbrake: 1, steering: 0, gear: "N", lights: "off", turnSignal: "off" });
    return { pass: results.every((r) => r.pass), results, snapshot: this.snapshot() };
  }
}
