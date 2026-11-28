/**
 * ControlBus — pub/sub for vehicle control and sim events.
 */
export class ControlBus {
  constructor() {
    this._subs = new Map();
  }

  on(event, fn) {
    if (!this._subs.has(event)) this._subs.set(event, new Set());
    this._subs.get(event).add(fn);
    return () => this._subs.get(event)?.delete(fn);
  }

  emit(event, payload) {
    const set = this._subs.get(event);
    if (!set) return;
    for (const fn of set) {
      try {
        fn(payload);
      } catch (err) {
        console.error(`[ControlBus] ${event}`, err);
      }
    }
  }

  selfTest() {
    const results = [];
    let hit = false;
    const off = this.on("selftest:ping", () => {
      hit = true;
    });
    this.emit("selftest:ping", {});
    off();
    results.push({ name: "subscribe_emit", pass: hit });
    return { pass: results.every((r) => r.pass), results };
  }
}
