/**
 * CockpitScene — procedural C1 cabin (GLB optional overlay later).
 * Work-copy GLB path reserved; originals never written.
 */
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

export const MODEL_URL = "../public/models/c1/vw_cockpit_c1_work.glb";

export class CockpitScene {
  constructor(host) {
    this.host = host;
    this.root = null;
    this.world = null;
    this._disposed = false;
    this._roadScroll = 0;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87a0b8);
    this.scene.fog = new THREE.Fog(0x9aafc2, 12, 55);

    this.camera = new THREE.PerspectiveCamera(58, 1, 0.02, 200);
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.shadowMap.enabled = true;
    host.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.enablePan = false;
    this.controls.rotateSpeed = 0.45;
    // LMB reserved for 3D controls; orbit with RMB only
    this.controls.mouseButtons = {
      LEFT: null,
      MIDDLE: THREE.MOUSE.DOLLY,
      RIGHT: THREE.MOUSE.ROTATE,
    };

    this.scene.add(new THREE.AmbientLight(0xdde6f0, 0.85));
    this.scene.add(new THREE.HemisphereLight(0xc8daf0, 0x3a322c, 1.05));
    this.sun = new THREE.DirectionalLight(0xfff2dd, 1.7);
    this.sun.position.set(6, 12, 4);
    this.sun.castShadow = true;
    this.scene.add(this.sun);
    this.footLight = new THREE.PointLight(0xfff0dd, 2.4, 3.2, 1.6);
    this.scene.add(this.footLight);
    this.dashLight = new THREE.PointLight(0xc5d4ff, 1.1, 3.5, 1.5);
    this.scene.add(this.dashLight);
    this.cabinFill = new THREE.PointLight(0xffe8d2, 0.9, 4, 1.4);
    this.cabinFill.position.set(0.15, 0.9, 0.1);
    this.scene.add(this.cabinFill);

    this._buildWorld();
    this._onResize = () => this.resize();
    window.addEventListener("resize", this._onResize);
    this.resize();
  }

  _buildWorld() {
    const g = new THREE.Group();
    g.name = "C1_World";

    const skyTex = this._gradientTex(["#6a8bab", "#a8bdd0", "#d9dde2", "#b7b4aa"]);
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(80, 24, 16),
      new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, depthWrite: false })
    );
    g.add(sky);

    const asphalt = this._noiseTex("#4a4e56");
    asphalt.wrapS = asphalt.wrapT = THREE.RepeatWrapping;
    asphalt.repeat.set(30, 60);
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(80, 140),
      new THREE.MeshStandardMaterial({ map: asphalt, color: 0x5a5e66, roughness: 0.95 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, -0.02, 30);
    ground.receiveShadow = true;
    ground.name = "GROUND";
    g.add(ground);

    this._laneGroup = new THREE.Group();
    const dashMat = new THREE.MeshBasicMaterial({ color: 0xf0f0e8 });
    for (let i = 0; i < 40; i++) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 1.8), dashMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(0, -0.01, i * 3.5);
      dash.userData.baseZ = dash.position.z;
      this._laneGroup.add(dash);
    }
    g.add(this._laneGroup);

    const curb = new THREE.MeshBasicMaterial({ color: 0xe8e4d8 });
    [-3.4, 3.4].forEach((x) => {
      const e = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 120), curb);
      e.rotation.x = -Math.PI / 2;
      e.position.set(x, -0.005, 40);
      g.add(e);
    });

    const bMat = new THREE.MeshStandardMaterial({ color: 0x9aa7b5, roughness: 0.85 });
    for (let i = 0; i < 8; i++) {
      const h = 5 + (i % 3) * 3;
      const b = new THREE.Mesh(new THREE.BoxGeometry(7, h, 5), bMat);
      b.position.set(-16 - (i % 2) * 3, h / 2, 15 + i * 10);
      g.add(b);
      const b2 = b.clone();
      b2.position.x = 16 + (i % 2) * 2;
      g.add(b2);
    }

    // Exam course markers (Phase 3)
    this.checkpoints = [];
    const cpMat = new THREE.MeshStandardMaterial({ color: 0x3eb575, emissive: 0x14532d, emissiveIntensity: 0.4 });
    const course = [
      { id: "start", z: 8, label: "起点" },
      { id: "change_lane", z: 35, label: "变道" },
      { id: "turn", z: 70, label: "转弯" },
      { id: "pull_over", z: 105, label: "靠边" },
      { id: "finish", z: 130, label: "终点" },
    ];
    course.forEach((c) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.05, 1.2), cpMat);
      m.position.set(0, 0.01, c.z);
      m.userData.checkpoint = c;
      g.add(m);
      this.checkpoints.push({ ...c, mesh: m, passed: false });
    });

    this.world = g;
    this.scene.add(g);
  }

  _gradientTex(stops) {
    const c = document.createElement("canvas");
    c.width = 4;
    c.height = 256;
    const ctx = c.getContext("2d");
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    stops.forEach((col, i) => g.addColorStop(i / (stops.length - 1), col));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 4, 256);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  _noiseTex(base) {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext("2d");
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 800; i++) {
      const v = 55 + Math.random() * 40;
      ctx.fillStyle = `rgb(${v},${v},${v + 3})`;
      ctx.fillRect(Math.random() * 128, Math.random() * 128, 1.5, 1.5);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  scrollRoad(speedMps, dt) {
    if (!this._laneGroup) return;
    this._roadScroll += (speedMps || 0) * dt * 3.2;
    this._laneGroup.children.forEach((dash) => {
      dash.position.z = (dash.userData.baseZ || 0) - (this._roadScroll % 3.5);
    });
    // Move world relative to cabin for exam progress feel
    if (this.world) {
      this.world.position.z = -((this._roadScroll * 0.35) % 200);
    }
  }

  /** Approximate distance along exam course (meters-ish). */
  getProgressZ() {
    return this._roadScroll * 0.35;
  }

  getCheckpoints() {
    return this.checkpoints || [];
  }

  resize() {
    const w = this.host.clientWidth || window.innerWidth;
    const h = this.host.clientHeight || window.innerHeight;
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  /**
   * Build procedural cabin matching 2017 manual Jetta C1 layout.
   * Named nodes for ControlRig anchors.
   */
  async loadModel(_url, onProgress) {
    onProgress?.(10, 0);
    const root = new THREE.Group();
    root.name = "C1_ProceduralCabin";

    const plastic = new THREE.MeshStandardMaterial({ color: 0x2a3038, roughness: 0.72, metalness: 0.18 });
    const trim = new THREE.MeshStandardMaterial({ color: 0xc0c4ca, roughness: 0.35, metalness: 0.85 });
    const leather = new THREE.MeshStandardMaterial({ color: 0x1c1f24, roughness: 0.78, metalness: 0.08 });
    const carpet = new THREE.MeshStandardMaterial({ color: 0x3a4048, roughness: 0.95, metalness: 0 });

    // Dash body
    const dash = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.35, 0.55), plastic);
    dash.position.set(0, 0.55, 0.55);
    dash.castShadow = true;
    dash.name = "Int#Material_Atlas";
    root.add(dash);

    // Windshield glass plane
    const glass = new THREE.Mesh(
      new THREE.PlaneGeometry(1.4, 0.7),
      new THREE.MeshPhysicalMaterial({
        color: 0x88aacc,
        transparent: true,
        opacity: 0.12,
        roughness: 0.05,
        metalness: 0,
        side: THREE.DoubleSide,
      })
    );
    glass.position.set(0, 0.95, 0.95);
    glass.rotation.x = -0.25;
    glass.name = "Int_Window_Windshield#Windows";
    root.add(glass);

    // LHD: driver / cluster on vehicle -X (left). +X = vehicle right.
    const cluster = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.08), plastic);
    cluster.position.set(-0.18, 0.68, 0.42);
    cluster.name = "Int#IP_Screen_Welcome";
    root.add(cluster);

    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.32, 0.18),
      new THREE.MeshBasicMaterial({ color: 0x0b1220 })
    );
    screen.position.set(0.05, 0.62, 0.28);
    screen.name = "Int#IP_Screen";
    root.add(screen);

    // Steering wheel — torus in XY faces +Z (driver looks toward +Z)
    const steer = new THREE.Group();
    steer.name = "INT_STEERING_WHEEL";
    steer.position.set(-0.22, 0.58, 0.28);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.018, 12, 36), leather);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.03, 16), trim);
    hub.rotation.x = Math.PI / 2;
    steer.add(rim);
    steer.add(hub);
    for (const a of [-0.9, 0.9, Math.PI]) {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.02, 0.012), plastic);
      sp.position.set(Math.sin(a) * 0.07, Math.cos(a) * 0.07, 0);
      sp.rotation.z = -a;
      steer.add(sp);
    }
    root.add(steer);

    const floor = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.04, 0.9), carpet);
    floor.position.set(-0.15, 0.02, 0.15);
    floor.name = "Int#Carpet_Legroom";
    floor.receiveShadow = true;
    root.add(floor);

    const pedalAnchor = new THREE.Group();
    pedalAnchor.name = "Int#Pedal";
    pedalAnchor.position.set(-0.18, 0.12, 0.55);
    const stockPedal = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.02), plastic);
    stockPedal.name = "Int#Pedal_Pedals_0";
    pedalAnchor.add(stockPedal);
    root.add(pedalAnchor);

    const mkCtrl = (name, pos) => {
      const g = new THREE.Group();
      g.name = name;
      g.position.copy(pos);
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.04), plastic);
      m.name = `${name}_Mesh`;
      g.add(m);
      root.add(g);
      return g;
    };
    mkCtrl("CTRL_FootBrake", new THREE.Vector3(-0.22, 0.12, 0.55));
    // Screen-right of LHD wheel when camera looks +Z (world -X)
    mkCtrl("CTRL_HandBrake", new THREE.Vector3(-0.55, 0.38, 0.08));
    mkCtrl("CTRL_LightSwitch", new THREE.Vector3(0.2, 0.48, 0.4));
    mkCtrl("CTRL_TurnSignal", new THREE.Vector3(0.05, 0.55, 0.25));

    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.35, 0.5), new THREE.MeshStandardMaterial({ color: 0x4a5560, roughness: 0.9 }));
    seat.position.set(-0.2, 0.2, -0.25);
    seat.name = "Int_Seats_SCS#Main_Body_2";
    root.add(seat);

    // Center tunnel / console (to the right of LHD driver)
    const consoleBox = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.7), plastic);
    consoleBox.position.set(0.08, 0.18, 0.05);
    root.add(consoleBox);

    this.root = root;
    this.scene.add(root);
    onProgress?.(100, 1);

    this.placeDriverEyeCamera(root);
    this.footLight.position.set(-0.2, 0.35, 0.35);
    this.dashLight.position.set(-0.1, 0.7, 0.35);
    if (this.cabinFill) this.cabinFill.position.set(-0.1, 0.9, 0.1);

    return {
      url: "procedural://c1-cabin",
      meshCount: this._countVisibleMeshes(root),
      camera: this.camera.position.toArray(),
      target: this.controls.target.toArray(),
      procedural: true,
    };
  }

  placeDriverEyeCamera(model) {
    const steer = model.getObjectByName("INT_STEERING_WHEEL");
    const sp = new THREE.Vector3();
    if (steer) steer.getWorldPosition(sp);
    else sp.set(-0.22, 0.58, 0.28);

    // Pull back; bias look toward console (screen-right ≈ world -X when looking +Z)
    const eye = sp.clone().add(new THREE.Vector3(-0.02, 0.12, -0.58));
    const target = sp.clone().add(new THREE.Vector3(-0.12, -0.08, 0.5));
    this.camera.position.copy(eye);
    this.camera.lookAt(target);
    this.camera.fov = 68;
    this.camera.updateProjectionMatrix();
    this.controls.target.copy(target);
    this.controls.minDistance = 0.08;
    this.controls.maxDistance = 2.5;
    this.controls.update();
    this._driverEye = eye.clone();
    this._driverTarget = target.clone();
  }

  _countVisibleMeshes(model) {
    let n = 0;
    model.traverse((o) => {
      if (o.isMesh && o.visible) n += 1;
    });
    return n;
  }

  resetView() {
    if (this._driverEye && this._driverTarget) {
      this.camera.position.copy(this._driverEye);
      this.controls.target.copy(this._driverTarget);
      this.controls.update();
    } else if (this.root) this.placeDriverEyeCamera(this.root);
  }

  render() {
    if (this._disposed) return;
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this._disposed = true;
    window.removeEventListener("resize", this._onResize);
    this.controls.dispose();
    this.renderer.dispose();
    this.renderer.domElement.parentNode?.removeChild(this.renderer.domElement);
  }
}
