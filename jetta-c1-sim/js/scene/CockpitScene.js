/**
 * CockpitScene — procedural 2017 Jetta C1 cabin skeleton (P1-1A).
 * Rectangular-vent main reference only. Original GLBs never written.
 *
 * Coord: LHD driver on -X; camera looks +Z; +Y up.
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
    this.scene.background = new THREE.Color(0x7a92a8);
    this.scene.fog = new THREE.Fog(0x8fa6b8, 14, 60);

    this.camera = new THREE.PerspectiveCamera(62, 1, 0.02, 200);
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    host.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = false;
    this.controls.rotateSpeed = 0.45;
    this.controls.mouseButtons = {
      LEFT: null,
      MIDDLE: THREE.MOUSE.DOLLY,
      RIGHT: THREE.MOUSE.ROTATE,
    };
    // FP look-around: eye fixed; OrbitControls only steers look direction.
    // Do NOT set min/maxAzimuthAngle here — cabin forward is +Z, so the
    // camera sits near azimuth ≈ ±π relative to the look target. Clamping
    // to ±0.85 would flip the view to look out the rear of the cabin.
    this.controls.minPolarAngle = 0.15;
    this.controls.maxPolarAngle = Math.PI - 0.15;
    this.controls.enableZoom = false;
    this._lookDist = 1.35;
    this._fpLook = true;
    // Seated yaw/pitch limits relative to cabin +Z forward (radians)
    this._lookYawMin = -0.9;
    this._lookYawMax = 0.9;
    this._lookPitchMin = -0.4;
    this._lookPitchMax = 0.28;

    this.scene.add(new THREE.AmbientLight(0xdde4ee, 0.55));
    this.scene.add(new THREE.HemisphereLight(0xc9d7ea, 0x2a2622, 0.85));
    this.sun = new THREE.DirectionalLight(0xfff1dd, 1.35);
    this.sun.position.set(4, 10, 6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    this.scene.add(this.sun);
    this.footLight = new THREE.PointLight(0xffeedd, 1.6, 2.8, 1.8);
    this.scene.add(this.footLight);
    this.dashLight = new THREE.PointLight(0xc8d6ff, 0.85, 3.2, 1.6);
    this.scene.add(this.dashLight);
    this.cabinFill = new THREE.PointLight(0xffe6d4, 0.7, 3.8, 1.5);
    this.scene.add(this.cabinFill);

    this._buildWorld();
    this._onResize = () => this.resize();
    window.addEventListener("resize", this._onResize);
    this.resize();
  }

  _mats() {
    return {
      plastic: new THREE.MeshStandardMaterial({ color: 0x2c323a, roughness: 0.78, metalness: 0.12 }),
      plasticDark: new THREE.MeshStandardMaterial({ color: 0x1a1e24, roughness: 0.82, metalness: 0.08 }),
      plasticSoft: new THREE.MeshStandardMaterial({ color: 0x3a414c, roughness: 0.88, metalness: 0.06 }),
      trim: new THREE.MeshStandardMaterial({ color: 0xc5c9ce, roughness: 0.32, metalness: 0.88 }),
      piano: new THREE.MeshStandardMaterial({ color: 0x0c0c0e, roughness: 0.25, metalness: 0.35 }),
      leather: new THREE.MeshStandardMaterial({ color: 0x1b1f24, roughness: 0.8, metalness: 0.05 }),
      fabric: new THREE.MeshStandardMaterial({ color: 0x4a5560, roughness: 0.92, metalness: 0.02 }),
      fabricLight: new THREE.MeshStandardMaterial({ color: 0x6a7580, roughness: 0.94, metalness: 0 }),
      carpet: new THREE.MeshStandardMaterial({ color: 0x2a2e34, roughness: 0.97, metalness: 0 }),
      glass: new THREE.MeshPhysicalMaterial({
        color: 0x88aacc,
        transparent: true,
        opacity: 0.14,
        roughness: 0.05,
        metalness: 0,
        side: THREE.DoubleSide,
      }),
      hazard: new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.45, metalness: 0.2, emissive: 0x3f0a0a, emissiveIntensity: 0.25 }),
      screen: new THREE.MeshStandardMaterial({ color: 0x0a121c, roughness: 0.35, metalness: 0.4 }),
      dialFace: new THREE.MeshStandardMaterial({ color: 0x0b1018, roughness: 0.55, metalness: 0.15 }),
    };
  }

  _buildWorld() {
    const g = new THREE.Group();
    g.name = "C1_World";

    const skyTex = this._gradientTex(["#5f7f9a", "#9bb0c4", "#d5d8de", "#b4b0a6"]);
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

    const bMat = new THREE.MeshStandardMaterial({ color: 0x8e9aab, roughness: 0.88 });
    for (let i = 0; i < 8; i++) {
      const h = 5 + (i % 3) * 3;
      const b = new THREE.Mesh(new THREE.BoxGeometry(7, h, 5), bMat);
      b.position.set(-16 - (i % 2) * 3, h / 2, 15 + i * 10);
      g.add(b);
      const b2 = b.clone();
      b2.position.x = 16 + (i % 2) * 2;
      g.add(b2);
    }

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
    if (this.world) {
      this.world.position.z = -((this._roadScroll * 0.35) % 200);
    }
  }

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
   * P1-1A: proportion skeleton — layout / vents / trim / tunnel / door / seats / FP eye.
   * Keeps ControlRig anchor names. Does not implement new control logic.
   */
  async loadModel(_url, onProgress) {
    onProgress?.(8, 0);
    const M = this._mats();
    const root = new THREE.Group();
    root.name = "C1_ProceduralCabin";

    root.add(this._buildCabinShell(M));
    onProgress?.(25, 0.25);
    root.add(this._buildDash(M));
    onProgress?.(45, 0.45);
    root.add(this._buildCenterStack(M));
    onProgress?.(60, 0.6);
    root.add(this._buildTunnel(M));
    onProgress?.(72, 0.72);
    root.add(this._buildDoorDriver(M));
    root.add(this._buildSeats(M));
    onProgress?.(85, 0.85);
    root.add(this._buildSteeringAssembly(M));
    root.add(this._buildAnchorPlaceholders(M));
    onProgress?.(95, 0.95);

    this.root = root;
    this.scene.add(root);

    this.placeDriverEyeCamera(root);
    this.footLight.position.set(-0.28, 0.32, 0.28);
    this.dashLight.position.set(-0.22, 0.78, 0.32);
    if (this.cabinFill) this.cabinFill.position.set(-0.05, 0.95, 0.05);

    onProgress?.(100, 1);
    return {
      url: "procedural://c1-cabin-p1-1a",
      meshCount: this._countVisibleMeshes(root),
      camera: this.camera.position.toArray(),
      target: this.controls.target.toArray(),
      procedural: true,
      skeleton: "p1-1a",
    };
  }

  /** Floor, footwell, A-pillars, windshield — spatial shell */
  _buildCabinShell(M) {
    const g = new THREE.Group();
    g.name = "CabinShell";

    const floor = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.04, 1.35), M.carpet);
    floor.position.set(-0.05, 0.02, 0.05);
    floor.receiveShadow = true;
    floor.name = "Int#Carpet_Legroom";
    g.add(floor);

    // Driver footwell recess cue
    const well = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 0.55), M.plasticDark);
    well.position.set(-0.32, 0.06, 0.42);
    well.name = "Footwell_Driver";
    g.add(well);

    const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 0.72), M.glass);
    glass.position.set(0.02, 1.08, 0.92);
    glass.rotation.x = -0.32;
    glass.name = "Int_Window_Windshield#Windows";
    g.add(glass);

    // A-pillars (inboard faces)
    const pillarGeo = new THREE.BoxGeometry(0.08, 0.85, 0.18);
    const pL = new THREE.Mesh(pillarGeo, M.plasticSoft);
    pL.position.set(-0.78, 0.95, 0.72);
    pL.rotation.y = 0.35;
    pL.rotation.z = 0.08;
    pL.name = "APillar_L";
    g.add(pL);
    const pR = new THREE.Mesh(pillarGeo, M.plasticSoft);
    pR.position.set(0.72, 0.95, 0.72);
    pR.rotation.y = -0.35;
    pR.rotation.z = -0.08;
    pR.name = "APillar_R";
    g.add(pR);

    // Roof strip (subtle)
    const headliner = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.03, 0.9), M.fabricLight);
    headliner.position.set(0, 1.35, 0.15);
    headliner.name = "Headliner";
    g.add(headliner);

    return g;
  }

  /** Driver dash contour + cluster brow + left vent + silver trim */
  _buildDash(M) {
    const g = new THREE.Group();
    g.name = "DashAssembly";

    // Main dash body — keep bottom high enough for a clear FP sightline
    const dashMain = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.22, 0.42), M.plastic);
    dashMain.position.set(0.0, 0.68, 0.55);
    dashMain.castShadow = true;
    dashMain.receiveShadow = true;
    dashMain.name = "Int#Material_Atlas";
    g.add(dashMain);

    // Upper dash shelf / cowl (toward windshield)
    const cowl = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.09, 0.26), M.plasticSoft);
    cowl.position.set(0.0, 0.86, 0.62);
    cowl.rotation.x = -0.22;
    cowl.name = "Dash_Cowl";
    g.add(cowl);

    // Instrument brow over dual gauges
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.1, 0.22), M.plasticDark);
    brow.position.set(-0.3, 0.78, 0.38);
    brow.rotation.x = -0.35;
    brow.name = "Cluster_Brow";
    g.add(brow);

    // Dual circular gauge housings (visual skeleton; canvas still on Welcome host)
    const cluster = new THREE.Group();
    cluster.name = "Int#IP_Screen_Welcome";
    cluster.position.set(-0.3, 0.7, 0.4);

    const bezelMat = M.trim;
    [-0.13, 0.13].forEach((x, i) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.012, 10, 28), bezelMat);
      ring.position.set(x, 0, 0.01);
      ring.name = i === 0 ? "Gauge_Tach_Bezel" : "Gauge_Speed_Bezel";
      cluster.add(ring);
      const face = new THREE.Mesh(new THREE.CircleGeometry(0.088, 28), M.dialFace);
      face.position.set(x, 0, 0.005);
      cluster.add(face);
    });
    // Canvas host plane covering both dials for InstrumentCluster
    const canvasHost = new THREE.Mesh(
      new THREE.PlaneGeometry(0.44, 0.2),
      new THREE.MeshBasicMaterial({ color: 0x0a1018 })
    );
    canvasHost.position.set(0, 0, 0.02);
    canvasHost.name = "Int#IP_Screen_Welcome";
    // Rename group to avoid duplicate name conflict — InstrumentCluster finds first match
    cluster.name = "Cluster_Group";
    // Put name on the mesh so InstrumentCluster can replace material
    g.add(cluster);
    // Re-parent: actually InstrumentCluster uses getObjectByName first match.
    // Use a single mesh named Int#IP_Screen_Welcome as primary.
    canvasHost.name = "Int#IP_Screen_Welcome";
    cluster.add(canvasHost);

    // Silver trim strip across dash (photo: brushed metal band) — emphasized for FP readability
    const trimStrip = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.028, 0.055), M.trim);
    trimStrip.position.set(0.02, 0.6, 0.34);
    trimStrip.name = "Dash_SilverTrim";
    g.add(trimStrip);

    // Left rectangular vent (driver side, above light-switch zone)
    g.add(this._rectVent(-0.62, 0.76, 0.4, 0.2, 0.09, M, "Vent_Driver_Rect"));

    // Far-right rectangular vent (passenger)
    g.add(this._rectVent(0.62, 0.76, 0.4, 0.2, 0.09, M, "Vent_Passenger_Rect"));

    // Glove box plane
    const glove = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.22, 0.08), M.plasticSoft);
    glove.position.set(0.42, 0.48, 0.28);
    glove.name = "GloveBox";
    g.add(glove);

    return g;
  }

  /** Center stack: dual rect vents + hazard + head unit + climate knobs */
  _buildCenterStack(M) {
    const g = new THREE.Group();
    g.name = "CenterStack";
    g.position.set(0.08, 0.55, 0.34);

    const stackBody = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.55, 0.14), M.plasticDark);
    stackBody.position.set(0, -0.05, 0);
    stackBody.name = "CenterStack_Body";
    g.add(stackBody);

    // Upper twin rectangular vents (must read as rectangles, not circles)
    g.add(this._rectVent(-0.1, 0.22, 0.06, 0.14, 0.075, M, "Vent_Center_L"));
    g.add(this._rectVent(0.1, 0.22, 0.06, 0.14, 0.075, M, "Vent_Center_R"));

    const hazard = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.035), M.hazard);
    hazard.position.set(0, 0.22, 0.09);
    hazard.name = "BTN_Hazard";
    g.add(hazard);

    // Head unit
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.14, 0.05), M.piano);
    head.position.set(0, 0.02, 0.06);
    head.name = "Int#IP_Screen";
    g.add(head);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.09), M.screen);
    screen.position.set(0, 0.02, 0.09);
    screen.name = "HeadUnit_Screen";
    g.add(screen);

    // Climate: three rotary knobs (decor) — cylinders, not vent lookalikes
    [-0.1, 0, 0.1].forEach((x, i) => {
      const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.028, 16), M.plasticSoft);
      knob.rotation.x = Math.PI / 2;
      knob.position.set(x, -0.16, 0.08);
      knob.name = `Climate_Knob_${i}`;
      g.add(knob);
    });

    return g;
  }

  /** Center tunnel + gear/handbrake spatial placeholders (non-interactive decor) */
  _buildTunnel(M) {
    const g = new THREE.Group();
    g.name = "CenterTunnel";

    const tunnel = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.95), M.plastic);
    tunnel.position.set(0.05, 0.16, 0.05);
    tunnel.castShadow = true;
    tunnel.name = "Tunnel_Body";
    g.add(tunnel);

    // Gear area pedestal
    const pedestal = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.04, 0.28), M.trim);
    pedestal.position.set(0.05, 0.28, 0.08);
    pedestal.name = "Gear_Pedestal";
    g.add(pedestal);

    // Static gear knob silhouette (decor; ControlRig PROXY may overlay)
    const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.08, 12), M.leather);
    boot.position.set(0.05, 0.34, 0.08);
    boot.name = "Decor_GearBoot";
    g.add(boot);
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.12, 10), M.plasticDark);
    stick.position.set(0.05, 0.44, 0.08);
    stick.name = "Decor_GearStick";
    g.add(stick);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 12), M.piano);
    knob.position.set(0.05, 0.52, 0.08);
    knob.name = "Decor_GearKnob";
    g.add(knob);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.008, 16), M.trim);
    cap.position.set(0.05, 0.555, 0.08);
    g.add(cap);

    // Handbrake silhouette — driver side of tunnel (-X of gear)
    const hbBase = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, 0.12), M.plasticDark);
    hbBase.position.set(-0.12, 0.28, -0.05);
    g.add(hbBase);
    const hb = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.04, 0.22), M.plasticSoft);
    hb.position.set(-0.12, 0.36, -0.12);
    hb.rotation.x = -0.55;
    hb.name = "Decor_Handbrake";
    g.add(hb);
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.02, 10), M.trim);
    btn.rotation.x = Math.PI / 2;
    btn.position.set(-0.12, 0.42, -0.2);
    g.add(btn);

    // Cup holders cue
    const cups = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, 0.16), M.plasticDark);
    cups.position.set(0.05, 0.27, -0.28);
    cups.name = "CupHolders";
    g.add(cups);

    return g;
  }

  _buildDoorDriver(M) {
    const g = new THREE.Group();
    g.name = "Door_Driver";

    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.7, 1.05), M.plasticSoft);
    panel.position.set(-0.82, 0.55, 0.05);
    panel.rotation.y = 0.04;
    panel.castShadow = true;
    panel.name = "DoorPanel_L";
    g.add(panel);

    const armrest = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.35), M.fabric);
    armrest.position.set(-0.74, 0.42, 0.05);
    armrest.name = "Door_Armrest_L";
    g.add(armrest);

    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.08, 0.14), M.trim);
    handle.position.set(-0.76, 0.62, 0.15);
    handle.name = "Door_Handle_L";
    g.add(handle);

    const winSw = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, 0.12), M.piano);
    winSw.position.set(-0.72, 0.45, -0.05);
    winSw.name = "Door_WindowSwitches";
    g.add(winSw);

    return g;
  }

  _buildSeats(M) {
    const g = new THREE.Group();
    g.name = "Seats";

    const mkSeat = (x, name) => {
      const seat = new THREE.Group();
      seat.name = name;
      const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.48), M.fabric);
      cushion.position.set(0, 0.22, -0.22);
      cushion.castShadow = true;
      seat.add(cushion);
      const insert = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.02, 0.4), M.fabricLight);
      insert.position.set(0, 0.275, -0.22);
      seat.add(insert);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.55, 0.1), M.fabric);
      back.position.set(0, 0.52, -0.48);
      back.rotation.x = -0.12;
      back.castShadow = true;
      seat.add(back);
      const bolsterL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.35, 0.35), M.fabric);
      bolsterL.position.set(-0.2, 0.4, -0.35);
      seat.add(bolsterL);
      const bolsterR = bolsterL.clone();
      bolsterR.position.x = 0.2;
      seat.add(bolsterR);
      seat.position.x = x;
      return seat;
    };

    const driver = mkSeat(-0.28, "Int_Seats_SCS#Main_Body_2");
    g.add(driver);
    const pass = mkSeat(0.38, "Seat_Passenger");
    g.add(pass);

    return g;
  }

  /** Visual steering + column; keeps INT_STEERING_WHEEL for existing rig */
  _buildSteeringAssembly(M) {
    const g = new THREE.Group();
    g.name = "SteeringAssembly";

    const column = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.28, 12), M.plasticDark);
    column.rotation.x = Math.PI / 2.4;
    column.position.set(-0.3, 0.58, 0.28);
    column.name = "Steering_Column";
    g.add(column);

    const steer = new THREE.Group();
    steer.name = "INT_STEERING_WHEEL";
    steer.position.set(-0.3, 0.64, 0.22);

    // Slightly lighter rim so FP view can read the wheel against dark dash
    const rimMat = new THREE.MeshStandardMaterial({ color: 0x2a3038, roughness: 0.7, metalness: 0.08 });
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.02, 12, 40), rimMat);
    rim.castShadow = true;
    steer.add(rim);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.056, 0.034, 20), M.piano);
    hub.rotation.x = Math.PI / 2;
    steer.add(hub);
    const logo = new THREE.Mesh(new THREE.CircleGeometry(0.03, 20), M.trim);
    logo.position.set(0, 0, 0.02);
    steer.add(logo);

    // Three spokes
    [
      { a: -1.05, w: 0.11 },
      { a: 1.05, w: 0.11 },
      { a: Math.PI, w: 0.09 },
    ].forEach((s, i) => {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(s.w, 0.022, 0.014), i === 2 ? M.piano : M.plasticDark);
      sp.position.set(Math.sin(s.a) * 0.075, Math.cos(s.a) * 0.075, 0);
      sp.rotation.z = -s.a;
      steer.add(sp);
    });
    g.add(steer);

    // Ignition barrel cue (right of column)
    const ign = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.04, 12), M.trim);
    ign.rotation.z = Math.PI / 2;
    ign.position.set(-0.18, 0.58, 0.3);
    ign.name = "Ignition_Barrel";
    g.add(ign);

    return g;
  }

  /** Named anchors for existing ControlRig (positions corrected vs photos) */
  _buildAnchorPlaceholders(M) {
    const g = new THREE.Group();
    g.name = "ControlAnchors";

    const mk = (name, pos, size = 0.03) => {
      const a = new THREE.Group();
      a.name = name;
      a.position.copy(pos);
      const m = new THREE.Mesh(new THREE.BoxGeometry(size, size, size), M.plasticDark);
      m.name = `${name}_Mesh`;
      m.visible = false; // anchors only; PROXY supplies visible controls
      a.add(m);
      g.add(a);
      return a;
    };

    // Pedal zone under dash (driver)
    mk("Int#Pedal", new THREE.Vector3(-0.3, 0.14, 0.48), 0.05);
    mk("CTRL_FootBrake", new THREE.Vector3(-0.3, 0.14, 0.48));
    // Handbrake: driver side of tunnel
    mk("CTRL_HandBrake", new THREE.Vector3(-0.12, 0.36, -0.08));
    // Light switch: LEFT of wheel (door side, -X)
    mk("CTRL_LightSwitch", new THREE.Vector3(-0.58, 0.58, 0.34));
    // Turn stalk: left of column
    mk("CTRL_TurnSignal", new THREE.Vector3(-0.42, 0.66, 0.26));

    // Pedal silhouettes (decor only — ControlRig PROXY remains authoritative)
    const dead = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.02, 0.1), M.plasticSoft);
    dead.position.set(-0.48, 0.1, 0.52);
    dead.name = "Decor_DeadPedal";
    g.add(dead);
    const clutch = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.015, 0.12), M.plasticDark);
    clutch.position.set(-0.38, 0.09, 0.5);
    clutch.rotation.x = -0.35;
    clutch.name = "Decor_Pedal_Clutch";
    g.add(clutch);
    const brake = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.015, 0.13), M.plasticDark);
    brake.position.set(-0.28, 0.09, 0.5);
    brake.rotation.x = -0.35;
    brake.name = "Decor_Pedal_Brake";
    g.add(brake);
    const thr = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.012, 0.1), M.plasticSoft);
    thr.position.set(-0.18, 0.085, 0.5);
    thr.rotation.x = -0.4;
    thr.name = "Decor_Pedal_Throttle";
    g.add(thr);

    // Tiny visible light-switch cue plate (decor, not interactive this batch)
    const lightPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.012, 24), M.plasticDark);
    lightPlate.rotation.x = Math.PI / 2;
    lightPlate.position.set(-0.58, 0.58, 0.34);
    lightPlate.name = "Decor_LightSwitch_Plate";
    g.add(lightPlate);
    const lightKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.03, 12), M.piano);
    lightKnob.rotation.x = Math.PI / 2;
    lightKnob.position.set(-0.58, 0.58, 0.36);
    lightKnob.name = "Decor_LightSwitch_Knob";
    g.add(lightKnob);
    const lightChrome = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.004, 8, 16), M.trim);
    lightChrome.position.set(-0.58, 0.58, 0.375);
    g.add(lightChrome);

    // Stalk silhouette (decor)
    const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.14), M.plasticSoft);
    stalk.position.set(-0.42, 0.66, 0.18);
    stalk.rotation.y = 0.2;
    stalk.name = "Decor_TurnStalk";
    g.add(stalk);

    return g;
  }

  /** Rectangular air vent helper (never circular for main vents) */
  _rectVent(x, y, z, w, h, M, name) {
    const g = new THREE.Group();
    g.name = name;
    g.position.set(x, y, z);
    // Bright silver frame so vents read as rectangles in FP screenshots
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.028, h + 0.028, 0.03),
      new THREE.MeshStandardMaterial({ color: 0xd8dde3, roughness: 0.28, metalness: 0.92 })
    );
    g.add(frame);
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.022), M.plasticDark);
    body.position.z = 0.006;
    g.add(body);
    const slatCount = 4;
    for (let i = 0; i < slatCount; i++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(w * 0.88, 0.007, 0.012), M.plasticSoft);
      slat.position.set(0, -h * 0.35 + (i / (slatCount - 1)) * h * 0.7, 0.016);
      g.add(slat);
    }
    const slider = new THREE.Mesh(new THREE.BoxGeometry(0.014, h * 0.65, 0.014), M.trim);
    slider.position.set(0, 0, 0.02);
    g.add(slider);
    return g;
  }

  placeDriverEyeCamera(model) {
    void model;
    // Absolute seated eye (LHD): through wheel toward gauges / windshield / road
    const eye = new THREE.Vector3(-0.3, 0.95, -0.38);
    // Slight down-angle toward dash/cluster; +Z is cabin forward
    const target = new THREE.Vector3(-0.22, 0.72, 0.95);
    this._lookDist = eye.distanceTo(target);

    this.camera.near = 0.05;
    this.camera.fov = 60;
    this.camera.updateProjectionMatrix();
    this._driverEye = eye.clone();
    this._driverTarget = target.clone();
    this._applyFpPose(eye, target);
  }

  /**
   * Sync OrbitControls so the camera sits on the look-sphere at the true eye,
   * looking toward `target`. Must place camera = target + (eye-target) before
   * controls.update() so the internal spherical matches cabin +Z forward.
   */
  _applyFpPose(eye, target) {
    this.controls.minDistance = this._lookDist;
    this.controls.maxDistance = this._lookDist;
    this.controls.target.copy(target);
    this.camera.position.copy(eye);
    this.controls.update();
    this.camera.position.copy(eye);
  }

  /**
   * Each frame: keep eye locked; clamp yaw/pitch vs cabin +Z; rebuild target.
   * OrbitControls moves the camera on a sphere around `target` during RMB drag.
   * Recover look dir from (target − camera) BEFORE snapping camera back to eye.
   */
  _fpLookTick() {
    if (!this._fpLook || !this._driverEye) return;
    const eye = this._driverEye;

    // Direction the camera is currently facing (toward orbit target)
    let dir = this.controls.target.clone().sub(this.camera.position);
    if (dir.lengthSq() < 1e-8) {
      dir = this._driverTarget.clone().sub(eye);
    }
    dir.normalize();

    // Clamp yaw/pitch in cabin frame (+Z forward, +Y up)
    let yaw = Math.atan2(dir.x, dir.z);
    let pitch = Math.asin(THREE.MathUtils.clamp(dir.y, -1, 1));
    yaw = THREE.MathUtils.clamp(yaw, this._lookYawMin, this._lookYawMax);
    pitch = THREE.MathUtils.clamp(pitch, this._lookPitchMin, this._lookPitchMax);

    const cp = Math.cos(pitch);
    const look = new THREE.Vector3(Math.sin(yaw) * cp, Math.sin(pitch), Math.cos(yaw) * cp);
    this.controls.target.copy(eye).addScaledVector(look, this._lookDist);
    this.camera.position.copy(eye);
  }

  /** Programmatic look offset for screenshots / tests (yaw, pitch in radians). */
  setLookAngles(yaw, pitch) {
    if (!this._driverEye) return;
    const y = THREE.MathUtils.clamp(yaw, this._lookYawMin, this._lookYawMax);
    const p = THREE.MathUtils.clamp(pitch, this._lookPitchMin, this._lookPitchMax);
    const cp = Math.cos(p);
    const look = new THREE.Vector3(Math.sin(y) * cp, Math.sin(p), Math.cos(y) * cp);
    const target = this._driverEye.clone().addScaledVector(look, this._lookDist);
    this._applyFpPose(this._driverEye, target);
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
      this._applyFpPose(this._driverEye, this._driverTarget);
    } else if (this.root) this.placeDriverEyeCamera(this.root);
  }

  render() {
    if (this._disposed) return;
    this.controls.update();
    this._fpLookTick();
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
