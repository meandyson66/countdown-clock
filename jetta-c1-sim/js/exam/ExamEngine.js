/**
 * ExamEngine — Phase 3/4 configurable C1 exam (rules from exam_rules.json).
 * Subscribes to VehicleState / sim events; does not invent unverified rules.
 */
export class ExamEngine {
  /**
   * @param {{
   *   bus: import('../state/ControlBus.js').ControlBus,
   *   vehicle: import('../state/VehicleState.js').VehicleState,
   *   rules: object,
   *   getCheckpoints: () => Array<{id:string,z:number,passed:boolean,mesh?:any}>,
   *   onUpdate?: (status: object) => void,
   * }} opts
   */
  constructor(opts) {
    this.bus = opts.bus;
    this.vehicle = opts.vehicle;
    this.rules = opts.rules;
    this.getCheckpoints = opts.getCheckpoints;
    this.onUpdate = opts.onUpdate;

    this.active = false;
    this.score = 100;
    this.faults = [];
    this.itemIndex = 0;
    this._turnArmed = false;
    this._lastTurn = "off";

    this.bus.on("sim:stalled", () => {
      if (!this.active) return;
      this._fault("stall", "熄火", this._globalDeduct("stall"));
    });
    this.bus.on("control:changed", () => this._onControl());
  }

  start() {
    this.active = true;
    this.score = 100;
    this.faults = [];
    this.itemIndex = 0;
    this._turnArmed = false;
    // Sync so a pre-existing stalk position does not fake an edge
    this._lastTurn = this.vehicle.turnSignal || "off";
    const cps = this.getCheckpoints?.() || [];
    cps.forEach((c) => {
      c.passed = false;
      if (c.mesh?.material) {
        c.mesh.material.emissiveIntensity = 0.4;
        c.mesh.material.color?.setHex?.(0x3eb575);
      }
    });
    this._emit();
  }

  stop() {
    this.active = false;
    this._emit();
  }

  _globalDeduct(id) {
    const g = (this.rules.globalFaults || []).find((x) => x.id === id);
    return g?.deduct ?? 10;
  }

  _onControl() {
    if (!this.active) return;
    const t = this.vehicle.turnSignal;
    // Fresh edge off→left/right (or side change) arms "打灯" for the current item only
    if (t !== "off" && t !== this._lastTurn) this._turnArmed = true;
    // Cancelling does not clear arm until checkpoint consumes it
    this._lastTurn = t;
  }

  /**
   * Call each frame with road progress (approx distance along course).
   * @param {number} progressZ world-ish progress
   */
  update(progressZ) {
    if (!this.active) return;
    const items = this.rules.items || [];
    if (this.itemIndex >= items.length) return;

    const item = items[this.itemIndex];
    const cps = this.getCheckpoints?.() || [];
    const cp = cps.find((c) => c.id === item.checkpoint);
    if (!cp || cp.passed) return;

    // When driver "reaches" checkpoint (progress past marker)
    if (progressZ < (cp.z || 0) - 2) return;

    const ok = this._checkItem(item);
    cp.passed = true;
    if (cp.mesh?.material) {
      cp.mesh.material.color?.setHex?.(ok ? 0x86efac : 0xf87171);
      cp.mesh.material.emissiveIntensity = 0.8;
    }
    if (!ok) {
      this._fault(item.id, item.name, item.deduct || 10);
    }
    // Next item needs a new signal edge (continuous lamp from prior segment does not carry)
    this._turnArmed = false;
    this._lastTurn = this.vehicle.turnSignal || "off";
    this.itemIndex += 1;
    if (this.itemIndex >= items.length) {
      this.active = false;
      this.bus.emit("exam:finished", this.status());
    }
    this._emit();
  }

  _checkItem(item) {
    const req = item.require || {};
    const snap = this.vehicle.snapshot();
    const d = snap.derived || {};

    if (req.gear && snap.gear !== req.gear) return false;
    if (req.handbrakeReleased && snap.handbrake > 0.2) return false;
    if (req.handbrakeLatched && !d.handbrakeLatched) return false;
    if (req.turnSignalBefore && !this._turnArmed) return false;
    if (req.turnSignal && snap.turnSignal !== req.turnSignal) return false;
    if (req.brake && snap.brake < 0.15 && !d.brakeLights) return false;
    if (req.maxSpeed != null && (snap.engine?.speed || 0) > req.maxSpeed) return false;
    return true;
  }

  _fault(id, name, deduct) {
    this.faults.push({ id, name, deduct, at: Date.now() });
    this.score = Math.max(0, this.score - deduct);
    this.bus.emit("exam:fault", { id, name, deduct, score: this.score });
  }

  status() {
    const items = this.rules.items || [];
    const finished = this.itemIndex >= items.length && items.length > 0;
    const passed = this.score >= (this.rules.passingScore || 80);
    return {
      active: this.active,
      score: this.score,
      faults: [...this.faults],
      itemIndex: this.itemIndex,
      current: this.active && !finished ? items[this.itemIndex] || null : null,
      finished,
      passed: finished ? passed : null,
      examName: this.rules.examName,
    };
  }

  _emit() {
    this.onUpdate?.(this.status());
  }
}
