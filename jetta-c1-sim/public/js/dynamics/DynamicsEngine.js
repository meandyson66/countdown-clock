/**
 * DynamicsEngine — fixed-step vehicle dynamics (Phase 2).
 * Real physics integration — not animation playback.
 */
const FIXED_DT = 1 / 60;
const IDLE_RPM = 800;
const MAX_RPM = 6200;
const STALL_RPM = 700;
const MASS = 1320;
const WHEEL_RADIUS = 0.3;
const MAX_ENGINE_TORQUE = 210;

const GEAR_RATIO = {
  R: -3.5,
  N: 0,
  1: 3.6,
  2: 2.1,
  3: 1.4,
  4: 1.0,
  5: 0.8,
};
const FINAL_DRIVE = 4.1;

export class DynamicsEngine {
  /**
   * @param {{ vehicle: import('../state/VehicleState.js').VehicleState, bus: import('../state/ControlBus.js').ControlBus }} opts
   */
  constructor(opts) {
    this.vehicle = opts.vehicle;
    this.bus = opts.bus;
    this._acc = 0;
    this._rpm = IDLE_RPM;
    this._speed = 0; // m/s
    this._running = true;
    this._stallTimer = 0;
    this._lastStallReason = null;
    this._yaw = 0;
  }

  restart() {
    this._running = true;
    this._rpm = IDLE_RPM;
    this._stallTimer = 0;
    this._lastStallReason = null;
    this._publish(0, false, 0);
    this.bus.emit("sim:restarted", {});
  }

  update(dt) {
    this._acc += Math.min(0.05, Math.max(0, dt));
    while (this._acc >= FIXED_DT) {
      this._acc -= FIXED_DT;
      this._step(FIXED_DT);
    }
  }

  _engagement(clutch) {
    // clutch 1 = fully pressed (disengaged), 0 = released (engaged)
    const released = 1 - clutch;
    if (released < 0.15) return 0;
    if (released > 0.85) return 1;
    return (released - 0.15) / 0.7;
  }

  _step(dt) {
    const v = this.vehicle;
    const clutch = v.clutch;
    const brake = v.brake;
    const throttle = v.throttle;
    const handbrake = v.handbrake;
    const gear = v.gear;
    const ratio = GEAR_RATIO[gear] || 0;
    const engagement = this._engagement(clutch);
    const bitePoint = engagement > 0.12 && engagement < 0.85 && Math.abs(ratio) > 0;

    let rpm = this._rpm;
    if (!this._running) {
      if (clutch > 0.85 && (gear === "N" || engagement < 0.05)) {
        this._running = true;
        this._rpm = IDLE_RPM;
        this._stallTimer = 0;
        this._lastStallReason = null;
        this.bus.emit("sim:restarted", {});
        rpm = IDLE_RPM;
      } else {
        rpm = Math.max(0, rpm - 4000 * dt);
        this._speed *= Math.max(0, 1 - 0.5 * dt);
        this._rpm = rpm;
        this._publish(0, bitePoint, engagement);
        return;
      }
    }

    // Unloaded engine target
    const idleTarget = IDLE_RPM;
    const thrTarget = idleTarget + throttle * (MAX_RPM - idleTarget);
    let engineTorque = 0;

    if (Math.abs(ratio) < 1e-6 || engagement < 0.02) {
      rpm += (thrTarget - rpm) * Math.min(1, 4 * dt);
      engineTorque = 0;
    } else {
      const wheelOmega = this._speed / WHEEL_RADIUS;
      const engineFromWheel = (wheelOmega * Math.abs(ratio) * FINAL_DRIVE * 60) / (2 * Math.PI);
      const coupled = idleTarget * (1 - engagement) + engineFromWheel * engagement;
      const target = coupled * (1 - throttle * 0.15) + thrTarget * (throttle * 0.55 + 0.1);
      rpm += (target - rpm) * Math.min(1, (2 + engagement * 6) * dt);

      const torqueCurve = Math.sin(Math.min(1, rpm / 3500) * Math.PI * 0.5);
      engineTorque = MAX_ENGINE_TORQUE * torqueCurve * throttle * engagement;
      if (ratio < 0) engineTorque *= -0.7;
    }

    rpm = Math.max(0, Math.min(MAX_RPM, rpm));

    // Stall: clutch raised at low rpm in gear
    let stallReason = null;
    if (this._running && Math.abs(ratio) > 0 && engagement > 0.55 && rpm < STALL_RPM && throttle < 0.35) {
      this._stallTimer += dt;
      if (this._stallTimer > 0.35) {
        this._running = false;
        stallReason = "clutch_raised_low_rpm";
        this._lastStallReason = stallReason;
        rpm = 0;
        this.bus.emit("sim:stalled", { reason: stallReason });
      }
    } else if (rpm >= STALL_RPM || engagement < 0.2 || gear === "N") {
      this._stallTimer = Math.max(0, this._stallTimer - dt * 2);
    }

    // Lug-down when biting without throttle
    if (this._running && bitePoint && throttle < 0.12 && Math.abs(this._speed) < 2.5) {
      rpm -= 1800 * engagement * dt;
    }

    const driveForce =
      this._running && Math.abs(ratio) > 0
        ? (engineTorque * Math.abs(ratio) * FINAL_DRIVE * Math.sign(ratio || 1)) / WHEEL_RADIUS
        : 0;

    const brakeForce = -Math.sign(this._speed || 1) * (brake * 9000 + handbrake * 7000);
    const drag = -Math.sign(this._speed || 1) * (80 + 0.45 * this._speed * this._speed);
    const rolling = -Math.sign(this._speed || 1) * 180;

    let accel = (driveForce + brakeForce + drag + rolling) / MASS;
    if (Math.abs(this._speed) < 0.08 && (brake > 0.2 || handbrake > 0.5) && Math.abs(driveForce) < 900) {
      this._speed = 0;
      accel = 0;
    } else {
      this._speed += accel * dt;
    }

    if (handbrake > 0.85 && Math.abs(this._speed) < 1.2 && engagement < 0.85) {
      this._speed *= Math.max(0, 1 - 4 * dt);
    }

    // Yaw from steering
    const steer = v.getSteeringForDynamics().wheelAngleRad;
    if (Math.abs(this._speed) > 0.3) {
      this._yaw += (steer * this._speed * 0.35) * dt;
    }

    this._rpm = Math.max(0, rpm);
    this._publish(accel, bitePoint, engagement);
  }

  _publish(accel, bitePoint, engagement) {
    const speedKmh = Math.abs(this._speed) * 3.6;
    this.vehicle.applySim({
      running: this._running,
      rpm: Math.round(this._rpm),
      speed: speedKmh,
      speedMps: this._speed,
      bitePoint,
      engagement,
      stallReason: this._running ? null : this._lastStallReason,
      yaw: this._yaw,
      acceleration: accel,
    });
    this.bus.emit("sim:updated", this.vehicle.snapshot());
  }
}
