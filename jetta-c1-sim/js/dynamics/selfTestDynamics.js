/**
 * Headless-ish dynamics self-test (Phase 2 acceptance).
 * Run from main after VehicleState/ControlBus exist.
 */
import { DynamicsEngine } from "./DynamicsEngine.js";

export function selfTestDynamics(vehicle, bus) {
  const results = [];
  const dyn = new DynamicsEngine({ vehicle, bus });

  // Reset (release HB for motion tests)
  vehicle.set({ clutch: 0, brake: 0, throttle: 0, handbrake: 0, gear: "N", steering: 0 });
  dyn.restart();

  // Idle in N
  for (let i = 0; i < 60; i++) dyn.update(1 / 60);
  results.push({
    name: "idle_rpm_in_neutral",
    pass: vehicle.engine.running && vehicle.engine.rpm >= 700 && vehicle.engine.rpm <= 1200,
  });

  // Stall: 1st gear, clutch dump, no throttle
  vehicle.set({ gear: "1", clutch: 1, throttle: 0, brake: 0, handbrake: 0 });
  for (let i = 0; i < 10; i++) dyn.update(1 / 60);
  vehicle.set({ clutch: 0 });
  for (let i = 0; i < 90; i++) dyn.update(1 / 60);
  results.push({
    name: "stall_on_clutch_dump",
    pass: !vehicle.engine.running && vehicle.engine.stallReason != null,
  });

  // Restart with clutch in
  vehicle.set({ clutch: 1, gear: "N" });
  for (let i = 0; i < 30; i++) dyn.update(1 / 60);
  results.push({
    name: "restart_with_clutch",
    pass: vehicle.engine.running === true,
  });

  // Launch: 1st + bite + throttle
  vehicle.set({ gear: "1", clutch: 1, throttle: 0, handbrake: 0, brake: 0 });
  for (let i = 0; i < 10; i++) dyn.update(1 / 60);
  // gradually release clutch while adding throttle
  for (let i = 0; i < 120; i++) {
    const t = i / 120;
    vehicle.set({ clutch: 1 - t * 0.55, throttle: 0.35 + t * 0.25 });
    dyn.update(1 / 60);
  }
  results.push({
    name: "launch_gains_speed",
    pass: vehicle.engine.running && vehicle.engine.speed > 3,
  });

  // Bite point flag observed during launch window
  let sawBite = false;
  vehicle.set({ gear: "1", clutch: 0.55, throttle: 0.2, brake: 0, handbrake: 0 });
  for (let i = 0; i < 40; i++) {
    dyn.update(1 / 60);
    if (vehicle.engine.bitePoint) sawBite = true;
  }
  results.push({ name: "bite_point_flag", pass: sawBite });

  // Brake stops
  vehicle.set({ brake: 1, throttle: 0, clutch: 1 });
  for (let i = 0; i < 180; i++) dyn.update(1 / 60);
  results.push({
    name: "brake_reduces_speed",
    pass: vehicle.engine.speed < 2,
  });

  // Restore parked idle for live sim (handbrake latched)
  vehicle.set({ clutch: 0, brake: 0, throttle: 0, handbrake: 1, gear: "N", steering: 0 });
  dyn.restart();

  return { pass: results.every((r) => r.pass), results };
}
