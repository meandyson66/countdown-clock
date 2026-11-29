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
import { PhotoCabinView } from "./photo/PhotoCabinView.js";

const qs = (id) => document.getElementById(id);

async function loadCabinMode() {
  const params = new URLSearchParams(location.search);
  const fromQuery = params.get("cabin");
  let cfg = { defaultMode: "photo2d" };
  try {
    const res = await fetch("./config/cabin_mode.json");
    if (res.ok) cfg = await res.json();
  } catch {
    /* keep default */
  }
  const mode = fromQuery === "legacy3d" || fromQuery === "photo2d" ? fromQuery : cfg.defaultMode || "photo2d";
  return { mode, cfg };
}

function parkVehicle(vehicle, dynamics) {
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
}

async function bootPhoto2d(ctx) {
  const { host, hud, bus, vehicle, dynamics, busTest, stateTest, dynTest } = ctx;
  document.body.dataset.cabinMode = "photo2d";
  hud.setLoading("加载 2D 照片驾驶舱（临时底图）…");

  const photo = new PhotoCabinView(host);
  const manifest = await photo.init();
  hud.setStatus("2D 照片舱 · 临时底图未冻结 · 视觉原型 P2-2");

  // Formal drive view: hide large selftest; telemetry via debug switch
  document.body.classList.add("cabin-photo2d");
  document.body.classList.remove("debug-on");

  qs("btn-reset-view")?.addEventListener("click", () => photo.resetView());
  qs("btn-debug")?.addEventListener("click", () => {
    const on = !document.body.classList.contains("debug-on");
    document.body.classList.toggle("debug-on", on);
    photo.setDebug(on);
    qs("btn-debug").textContent = on ? "隐藏调试" : "显示调试";
  });
  qs("btn-wheel-test")?.addEventListener("click", () => {
    const cur = photo.wheel?.getAngleDeg() || 0;
    const next = cur >= 35 ? -35 : cur + 35;
    photo.setWheelTestAngle(next);
    hud.setStatus(`方向盘视觉旋转测试 ${next}°（非车辆操控）`);
  });
  qs("btn-look-front")?.addEventListener("click", () => {
    photo.tryLook("look_front");
    hud.setStatus("观察：look_front");
  });
  qs("btn-look-left")?.addEventListener("click", () => {
    const r = photo.tryLook("look_left");
    hud.setStatus(r.ok ? "look_left" : `look_left：${r.status}（${r.note || "需补拍"}）`);
  });
  qs("btn-look-right")?.addEventListener("click", () => {
    const r = photo.tryLook("look_right");
    hud.setStatus(r.ok ? "look_right" : `look_right：${r.status}（${r.note || "需补拍"}）`);
  });
  qs("btn-look-down")?.addEventListener("click", () => {
    const r = photo.tryLook("look_down");
    hud.setStatus(r.ok ? "look_down" : `look_down：${r.status}（${r.note || "需补拍"}）`);
  });

  let examRules = { examName: "C1", items: [], passingScore: 80, globalFaults: [] };
  try {
    const res = await fetch("./config/exam_rules.json");
    if (res.ok) examRules = await res.json();
  } catch (e) {
    console.warn("exam_rules.json load failed", e);
  }

  // Exam engine kept alive but progress stubs (no 3D checkpoints / no full road exam in P2-2)
  const exam = new ExamEngine({
    bus,
    vehicle,
    rules: examRules,
    getCheckpoints: () => [],
    onUpdate: (st) => hud.showExam(st),
  });
  hud.showExam(exam.status());
  qs("btn-exam")?.addEventListener("click", () => {
    hud.setStatus("P2-2 不开发完整考试流程 — ExamEngine 保留未改");
  });
  qs("btn-restart")?.addEventListener("click", () => parkVehicle(vehicle, dynamics));

  bus.on("sim:stalled", ({ reason }) => {
    hud.setStatus(`熄火：${reason || "unknown"}`);
  });

  // Selftest results only when debug on
  hud.showSelfTest(busTest, {
    pass: stateTest.pass && dynTest.pass,
    results: [...stateTest.results, ...dynTest.results],
  });

  hud.hideLoading();
  window.__C1__ = { bus, vehicle, dynamics, exam, photo, mode: "photo2d", manifest, THREE };

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    dynamics.update(dt);
    const snap = vehicle.snapshot();
    photo.update(snap, dt);
    hud.showLive(snap);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

async function bootLegacy3d(ctx) {
  const { host, hud, bus, vehicle, dynamics, busTest, stateTest, dynTest } = ctx;
  document.body.dataset.cabinMode = "legacy3d";
  document.body.classList.remove("cabin-photo2d");
  document.body.classList.add("debug-on");
  hud.setLoading("初始化 3D 座舱（归档路径）…");

  const scene = new CockpitScene(host);
  try {
    const info = await scene.loadModel(MODEL_URL, (pct) => {
      hud.setLoading(`加载舱体 ${pct}%`);
    });
    hud.setStatus(
      info.procedural
        ? "程序化座舱（归档 legacy3d；原 GLB 只读）"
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

  scene.renderer.domElement.addEventListener("contextmenu", (e) => e.preventDefault());

  hud.showSelfTest(busTest, {
    pass: stateTest.pass && dynTest.pass,
    results: [...stateTest.results, ...dynTest.results],
  });

  let examRules = { examName: "C1", items: [], passingScore: 80, globalFaults: [] };
  try {
    const res = await fetch("./config/exam_rules.json");
    if (res.ok) examRules = await res.json();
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
  qs("btn-restart")?.addEventListener("click", () => parkVehicle(vehicle, dynamics));
  qs("btn-reset-view")?.addEventListener("click", () => scene.resetView());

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
  window.__C1__ = { bus, vehicle, dynamics, exam, scene, rig, mode: "legacy3d", THREE };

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
}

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

  const { mode, cfg } = await loadCabinMode();
  const modeLabel = qs("cabin-mode-label");
  if (modeLabel) modeLabel.textContent = mode === "photo2d" ? "2D照片舱" : "3D归档舱";

  qs("btn-mode-2d")?.addEventListener("click", () => {
    location.search = "?cabin=photo2d";
  });
  qs("btn-mode-3d")?.addEventListener("click", () => {
    location.search = "?cabin=legacy3d";
  });

  const bus = new ControlBus();
  const vehicle = new VehicleState(bus);
  const busTest = bus.selfTest();
  const stateTest = vehicle.selfTest();
  const dynamics = new DynamicsEngine({ vehicle, bus });
  const dynTest = selfTestDynamics(vehicle, bus);
  parkVehicle(vehicle, dynamics);

  const ctx = { host, hud, bus, vehicle, dynamics, busTest, stateTest, dynTest, cfg };

  if (mode === "legacy3d") await bootLegacy3d(ctx);
  else await bootPhoto2d(ctx);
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
