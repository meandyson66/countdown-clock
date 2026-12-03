#!/usr/bin/env node
/**
 * Phase 2/3 headless self-test (no browser / no WebGL).
 */
import { ControlBus } from "../public/js/state/ControlBus.js";
import { VehicleState } from "../public/js/state/VehicleState.js";
import { selfTestDynamics } from "../public/js/dynamics/selfTestDynamics.js";
import { ExamEngine } from "../public/js/exam/ExamEngine.js";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const rules = JSON.parse(readFileSync(join(root, "public/config/exam_rules.json"), "utf8"));

const bus = new ControlBus();
const vehicle = new VehicleState(bus);
const busT = bus.selfTest();
const stateT = vehicle.selfTest();
const dynT = selfTestDynamics(vehicle, bus);

const examResults = [];

function freshCheckpoints() {
  return [
    { id: "start", z: 8, passed: false },
    { id: "change_lane", z: 35, passed: false },
    { id: "turn", z: 70, passed: false },
    { id: "pull_over", z: 105, passed: false },
    { id: "finish", z: 130, passed: false },
  ];
}

{
  const cps = freshCheckpoints();
  const exam = new ExamEngine({ bus, vehicle, rules, getCheckpoints: () => cps });
  vehicle.set({ gear: "1", handbrake: 0, turnSignal: "off" });
  exam.start();
  exam.update(10);
  examResults.push({
    name: "exam_start_checkpoint_ok",
    pass: exam.status().itemIndex === 1 && exam.status().score === 100,
  });
}

{
  // Pre-existing turn signal must not arm without a fresh edge after start()
  const cps = freshCheckpoints();
  const exam = new ExamEngine({ bus, vehicle, rules, getCheckpoints: () => cps });
  vehicle.set({ gear: "1", handbrake: 0, turnSignal: "left" });
  exam.start();
  // Skip start item
  exam.update(10);
  // Reach change_lane without a new edge — should deduct
  exam.update(40);
  const st = exam.status();
  examResults.push({
    name: "exam_stale_turn_does_not_arm",
    pass: st.faults.some((f) => f.id === "change_lane") && st.score < 100,
  });
}

{
  // Fresh edge after start arms turnSignalBefore
  const cps = freshCheckpoints();
  const exam = new ExamEngine({ bus, vehicle, rules, getCheckpoints: () => cps });
  vehicle.set({ gear: "1", handbrake: 0, turnSignal: "off" });
  exam.start();
  exam.update(10); // start ok
  vehicle.set({ turnSignal: "left" }); // fresh edge
  exam.update(40); // change_lane
  examResults.push({
    name: "exam_fresh_turn_edge_passes_change_lane",
    pass: exam.status().itemIndex === 2 && !exam.status().faults.some((f) => f.id === "change_lane"),
  });
}

{
  // Continuous lamp after checkpoint must not satisfy next item without re-edge
  const cps = freshCheckpoints();
  const exam = new ExamEngine({ bus, vehicle, rules, getCheckpoints: () => cps });
  vehicle.set({ gear: "1", handbrake: 0, turnSignal: "off" });
  exam.start();
  exam.update(10);
  vehicle.set({ turnSignal: "left" });
  exam.update(40); // change_lane ok, armed consumed
  // leave signal on, reach turn — should fail turnSignalBefore
  exam.update(75);
  examResults.push({
    name: "exam_turn_not_carried_across_checkpoints",
    pass: exam.status().faults.some((f) => f.id === "turn"),
  });
}

const examOk = examResults.every((r) => r.pass);
vehicle.set({
  clutch: 0,
  brake: 0,
  throttle: 0,
  handbrake: 1,
  gear: "N",
  steering: 0,
  lights: "off",
  turnSignal: "off",
});
const report = {
  pass: busT.pass && stateT.pass && dynT.pass && examOk,
  bus: busT.pass,
  state: stateT.pass,
  dynamics: dynT.pass,
  exam: examOk,
  examResults,
  bootHandbrake: vehicle.handbrake === 1,
};
console.log(JSON.stringify(report, null, 2));
if (!report.pass || !report.bootHandbrake) process.exit(1);
