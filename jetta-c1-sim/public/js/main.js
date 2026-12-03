import * as THREE from "three";
import { ControlBus } from "./state/ControlBus.js";
import { VehicleState } from "./state/VehicleState.js";
import { DynamicsEngine } from "./dynamics/DynamicsEngine.js";
import { selfTestDynamics } from "./dynamics/selfTestDynamics.js";
import { CockpitScene, MODEL_URL } from "./scene/CockpitScene.js";
import { ControlRig } from "./bind/ControlRig.js";
import { PointerRouter } from "./input/PointerRouter.js";
import { Hud } from "./ui/Hud.js";
import { InstrumentCluster } from "./ui/InstrumentCluster.js";
import { CabinSignals } from "./ui/CabinSignals.js";
import { ExamEngine } from "./exam/ExamEngine.js";

const qs = (id) => document.getElementById(id);

async function boot() {
  const host = qs("viewport");
  const hud = new Hud({
    loadingEl: qs("loading"),
    statusEl: qs("status"),
    speedEl: qs("hud-speed"),
    rpmEl: qs("hud-rpm"),
    gearEl: qs("hud-gear"),
    engineEl: qs("hud-engine"),
    biteEl: qs("hud-bite"),
    lightsEl: qs("hud-lights"),
    turnEl: qs("hud-turn"),
    hbEl: qs("hud-hb"),
    barClutch: qs("bar-clutch"),
    barBrake: qs("bar-brake"),
    barThrottle: qs("bar-throttle"),
    examEl: qs("exam-panel"),
    selfTestEl: qs("selftest"),
  });

  hud.setLoading("初始化座舱…");

  const bus = new ControlBus();
  const vehicle = new VehicleState(bus);
  const busTest = bus.selfTest();
  const stateTest = vehicle.selfTest();

  const scene = new CockpitScene(host);
  try {
    const info = await scene.loadModel(MODEL_URL, (pct) => {
      hud.setLoading(`加载舱体 ${pct}%`);
    });
    hud.setStatus(
      info.procedural
        ? "程序化座舱（原 GLB 只读；工作副本路径预留）"
        : `模型已加载 · ${info.meshCount} meshes`
    );
  } catch (err) {
    console.error(err);
    hud.showFatal(`舱体加载失败：${err.message || err}`);
    return;
  }

  const rig = new ControlRig({ root: scene.root, vehicle, bus });
  const cluster = new InstrumentCluster(scene.root);
  const signals = new CabinSignals(scene.scene, scene.world);

  PointerRouter.create(THREE, {
    dom: scene.renderer.domElement,
    camera: scene.camera,
    controls: scene.controls,
    getTargets: () => rig.getPickables(),
    onControlDown: (hit, e) => rig.beginDrag(hit, e),
    onControlMove: (e) => rig.moveDrag(e),
    onControlUp: (e) => rig.endDrag(e),
  });

  // Prevent browser context menu on orbit RMB
  scene.renderer.domElement.addEventListener("contextmenu", (e) => e.preventDefault());

  const dynamics = new DynamicsEngine({ vehicle, bus });
  const dynTest = selfTestDynamics(vehicle, bus);
  // Ensure parked boot after self-tests (selfTestDynamics restores HB=1; reinforce)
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
  dynamics.restart();
  hud.showSelfTest(busTest, {
    pass: stateTest.pass && dynTest.pass,
    results: [...stateTest.results, ...dynTest.results],
  });

  let examRules = { examName: "C1", items: [], passingScore: 80, globalFaults: [] };
  try {
    const res = await fetch("./config/exam_rules.json");
    if (!res.ok) throw new Error(`exam_rules HTTP ${res.status}`);
    examRules = await res.json();
  } catch (e) {
    console.warn("exam_rules.json load failed", e);
  }

  const exam = new ExamEngine({
    bus,
    vehicle,
    rules: examRules,
    getCheckpoints: () => scene.getCheckpoints(),
    onUpdate: (st) => hud.showExam(st),
  });
  hud.showExam(exam.status());

  qs("btn-exam")?.addEventListener("click", () => {
    exam.start();
    hud.setStatus("考试进行中 — 沿考场检查点完成科目");
  });
  qs("btn-restart")?.addEventListener("click", () => {
    vehicle.set({ clutch: 0, brake: 0, throttle: 0, gear: "N", handbrake: 1, steering: 0 });
    dynamics.restart();
  });
  qs("btn-reset-view")?.addEventListener("click", () => scene.resetView());

  // Debug-only keyboard (not acceptance for 1B)
  window.addEventListener("keydown", (e) => {
    if (e.code === "KeyR" && e.shiftKey) dynamics.restart();
    if (e.code === "KeyE" && e.shiftKey) exam.start();
  });

  bus.on("sim:stalled", ({ reason }) => {
    hud.setStatus(`熄火：${reason || "unknown"} — 踩离合挂空挡可重启`);
  });
  bus.on("sim:restarted", () => hud.setStatus("发动机已启动"));
  bus.on("exam:fault", (f) => hud.setStatus(`考试扣分：${f.name} -${f.deduct}`));
  bus.on("exam:finished", (st) => {
    hud.setStatus(st.passed ? `考试合格 · ${st.score}分` : `考试不合格 · ${st.score}分`);
  });

  hud.hideLoading();

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    dynamics.update(dt);
    const snap = vehicle.snapshot();
    scene.scrollRoad(snap.engine.speedMps || 0, dt);
    exam.update(scene.getProgressZ());
    cluster.draw(snap);
    signals.update(snap, dt);
    hud.showLive(snap);
    scene.render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // Expose for console/debug (debug channel; not acceptance)
  window.__C1__ = { bus, vehicle, dynamics, exam, scene, rig, THREE };
}

boot().catch((err) => {
  console.error(err);
  const el = document.getElementById("loading");
  if (el) {
    el.style.display = "grid";
    el.classList.add("err");
    el.textContent = String(err?.message || err);
  }
});
