#!/usr/bin/env node
/**
 * Phase 2/3 headless self-test (no browser / no WebGL).
 */
import { ControlBus } from "../js/state/ControlBus.js";
import { VehicleState } from "../js/state/VehicleState.js";
import { selfTestDynamics } from "../js/dynamics/selfTestDynamics.js";
import { ExamEngine } from "../js/exam/ExamEngine.js";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const rules = JSON.parse(readFileSync(join(root, "config/exam_rules.json"), "utf8"));

const bus = new ControlBus();
const vehicle = new VehicleState(bus);
const busT = bus.selfTest();
const stateT = vehicle.selfTest();
const dynT = selfTestDynamics(vehicle, bus);

const cps = [
  { id: "start", z: 8, passed: false },
  { id: "change_lane", z: 35, passed: false },
  { id: "turn", z: 70, passed: false },
  { id: "pull_over", z: 105, passed: false },
  { id: "finish", z: 130, passed: false },
];
const exam = new ExamEngine({
  bus,
  vehicle,
  rules,
  getCheckpoints: () => cps,
});
exam.start();
vehicle.set({ gear: "1", handbrake: 0, turnSignal: "left" });
exam.update(10); // pass start
const examOk = exam.status().itemIndex === 1 && exam.status().score === 100;

const report = {
  bus: busT.pass,
  state: stateT.pass,
  dynamics: dynT.pass,
  exam_checkpoint: examOk,
  details: { busT, stateT, dynT, exam: exam.status() },
};
console.log(JSON.stringify({ pass: Object.values(report).slice(0, 4).every(Boolean), ...report }, null, 2));
if (!(busT.pass && stateT.pass && dynT.pass && examOk)) process.exit(1);
