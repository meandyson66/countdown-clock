# P2-0 技术路线切换报告（只读分析）

**批次**：P2-0  
**日期**：2026-11-29（Asia/Shanghai）  
**分支快照**：`cursor/jetta-p1-1a-cabin-skeleton-1d2d` @ `9c27f48`  
**审核前提**：P1-1A 综合视觉验收**不通过**；停止 P1-1B；视觉路线改为 **2D 实车照片写实**。  
**本批次约束**：只读分析 + 规划；**未改业务代码**；**未删旧文件**；**未进 P2-1**；**未建/更新 PR**。

---

## 1. 当前仓库实际状态

### 1.1 工程形态

| 项 | 现状 |
|----|------|
| 应用根目录 | `jetta-c1-sim/`（HTML + ESM + Three.js） |
| 入口 | `index.html` → `js/main.js` |
| 运行时舱体 | `CockpitScene` **程序化低模**（非照片、非 GLB） |
| 原始 GLB | **仓库内不存在**；仅 `public/models/c1/README.txt` 预留工作副本路径 |
| 交互 | `ControlRig` 生成可见 `PROXY_*` + `INT_STEERING_WHEEL`，`PointerRouter` 射线拾取 |
| 状态/动力学/考试 | `VehicleState` + `ControlBus` + `DynamicsEngine` + `ExamEngine` |
| 主参考冻结 | `docs/p1-0a/MAIN_REFERENCE.md`（矩形出风口白名单） |
| P1-1A 成果 | `js/scene/CockpitScene.js` + `references/p1-1a-shots/*` + `P1-1A_COMPLETION_REPORT.md` |

### 1.2 与最终目标的差距（审核共识）

- 程序化 3D 无法达到「2017 捷达实车照片写实」科目三训练器目标。  
- 继续精修 P1-1B 投入产出比低 → **冻结 3D 视觉主路径**，改 2D 照片层叠。  
- 逻辑层（状态/动力学/考试）仍有复用价值，不可因视觉失败而整仓推倒。

### 1.3 冻结的项目核心要求（重申）

- 车型：2017 款大众捷达**手动挡**；排量/配置**未确认，禁止假定**。  
- 视角：纯第一人称驾驶舱。  
- 风格：实车照片写实。  
- 考试：中国大陆 C1 科目三。  
- 方向盘多功能键：**仅外观**，不做交互。  
- 必须：灯光、转向灯、离合/刹/油、手刹、换挡及仪表联动。  
- 禁止：侧栏按钮冒充实车控件；纯动画冒充动力学；科三无关功能。

---

## 2. 3D 版本保护方案

**原则**：归档可回放，禁止删除，2D 并行新增。

| 措施 | 说明 |
|------|------|
| A. Git 标签/分支冻结 | 在进入 P2-1 前打只读标签，例如 `archive/p1-1a-3d-cabin` 指向当前提交；保留 `cursor/jetta-p1-1a-cabin-skeleton-1d2d` |
| B. 代码目录保留 | **不得删除** `js/scene/CockpitScene.js`、`js/bind/ControlRig.js`、`js/input/PointerRouter.js`、`public/vendor/three/**`、`public/models/c1/**` |
| C. 验收资料保留 | **不得删除** `references/p1-1a-shots/`、`P1-1A_COMPLETION_REPORT.md`、P1-0a 全套 docs、`PHOTO_PART_MAP.md`、`MODEL_PHOTO_DIFF.md` |
| D. GLB 纪律延续 | 原始 `vw_cockpit*.glb` 若日后入库仍只读；工作副本路径预留不变 |
| E. 运行时开关（P2-1+ 落地） | 建议 `config/cabin_mode.json`：`"mode": "photo2d" \| "legacy3d"`；`main.js` 按模式挂载 `PhotoCabinView` 或 `CockpitScene`，默认识别为 2D |
| F. 文档声明 | `DEVELOPMENT_CONSTRAINTS.md` / README 增加「3D 为归档路径；主路径为 2D 照片舱」——**待审核通过后的文档批次再改** |

**禁止**：为腾挪空间删除 3D / PROXY / 历史截图；禁止用「清理」覆盖 P1 证据链。

---

## 3. 可复用模块清单及代码依据

> 判断标准：依赖面、语义完整度、与 Three.js 耦合度。  
> **不得**仅因 `selftest` PASS 断言「已满足科三/实车」。

### 3.1 总表

| 模块 | 路径 | 与 Three.js | 复用结论 | 依据 / 缺口 |
|------|------|-------------|----------|-------------|
| **ControlBus** | `js/state/ControlBus.js` | **无耦合** | **直接复用** | 纯 pub/sub；`on/emit/selfTest` 仅测订阅 |
| **VehicleState** | `js/state/VehicleState.js` | **无耦合** | **复用 + 需适配扩展** | 已有踏板/手刹/转向/挡/灯/转向灯 + `applySim`；运行时 `lights` 仅 `off\|park\|low`，**拒绝 `auto`**（见 `selfTest` `reject_unverified_auto_lights`）；缺 `fogFront/fogRear/highBeam/rUnlockPressed`（契约在 `VEHICLE_STATE_SCHEMA.md`，代码未落地） |
| **DynamicsEngine** | `js/dynamics/DynamicsEngine.js` | **无耦合** | **直接复用（逻辑）** | 固定步长扭矩/半联动/熄火；只读 `VehicleState`、写 `applySim`；**MASS=1320 等参数属假定，排量未确认前不得当实车标定** |
| **selfTestDynamics** | `js/dynamics/selfTestDynamics.js` | **无耦合** | **直接复用** | 头测动力学；随字段扩展需补用例 |
| **ExamEngine** | `js/exam/ExamEngine.js` | **弱耦合** | **复用 + 适配** | 核心只依赖 `bus/vehicle/rules/getCheckpoints/progressZ`；但 `start/update` 直接改 `cp.mesh.material`（Three mesh）——2D 需改为抽象 `onCheckpointVisual` 或无 mesh 时跳过 |
| **exam_rules.json** | `config/exam_rules.json` | 无 | **复用骨架 + 扩展** | 五项检查点骨架 ≠ 完整科三；灯光规则仍写「仅 off/park/low」 |
| **control_map.json** | `config/control_map.json` | 语义绑 3D mesh 名 | **契约复用；配置需改编** | logical id / semantics 可迁到 2D；`mesh: PROXY_*` 改为 hotspot/sprite id；草案 `config/drafts/control_map.p1-0a.draft.json` 含 auto/fog 等未接线 |
| **ControlRig** | `js/bind/ControlRig.js` | **强耦合** | **不可直接复用；抽逻辑** | `import * as THREE`；建 Mesh/Group；射线 `userData`；姿态同步绕轴旋转。2D 需新 `HotspotRig`/`SpriteControlRig`，可复用：**档位闸门坐标、灯光档序列、拖拽→`vehicle.set` 映射、松手回弹策略** |
| **PointerRouter** | `js/input/PointerRouter.js` | **强耦合** | **不可直接复用** | `Raycaster` + OrbitControls；2D 改为 DOM/Canvas hit-test |
| **CockpitScene** | `js/scene/CockpitScene.js` | **强耦合** | **归档保留，不作为主路径** | 程序化舱 + 道路 scroll + FP 眼位；道路进度可抽「考试进度源」接口 |
| **InstrumentCluster** | `js/ui/InstrumentCluster.js` | **强耦合** | **绘制逻辑可迁** | Canvas 画表；绑定 Three 材质。2D 可保留 canvas，贴到仪表 ROI |
| **CabinSignals** | `js/ui/CabinSignals.js` | **强耦合** | **概念复用** | 外灯小球示意；2D 改为挡风层/HUD 指示或车外层叠加 |
| **Hud** | `js/ui/Hud.js` | DOM | **直接复用（调试）** | 侧栏遥测可保留；**不得**作为正式控件替代 |
| **main.js** | `js/main.js` | 组装 Three 世界 | **需重写组装层** | 硬编码 `CockpitScene`/`ControlRig`/`PointerRouter`/`scrollRoad` |
| **selftest.mjs** | `scripts/selftest.mjs` | **无 WebGL** | **直接复用 + 扩展** | 只测 Bus/State/Dynamics/Exam；**不测**视觉、拾取、照片对齐、灯光 Auto/雾灯/远光 |

### 3.2 耦合分层（建议）

```
[可原样保留]     ControlBus, VehicleState(基线), DynamicsEngine, selfTestDynamics, Hud(调试)
[薄适配]         ExamEngine（去 mesh 依赖）, exam_rules, control_map 语义
[必须重做]       表现层：PhotoCabinView、HotspotRig、2D Pointer、道路窗、仪表贴图层
[归档只读]       CockpitScene, ControlRig(3D), PointerRouter(3D), CabinSignals(3D), p1-1a-shots
```

### 3.3 selftest PASS 的边界（强制说明）

`scripts/selftest.mjs` PASS **仅证明**：事件总线、有限状态字段、简化动力学、五项检查点扣分边沿逻辑在 Node 头测下自洽。  
**不证明**：实车外观、第一人称可点性、灯光/雾灯/远光完整语义、完整科三科目、质量标定、照片主参考一致性。

---

## 4. 现有照片资产清单

### 4.1 白名单（`docs/p1-0a/MAIN_REFERENCE.md`）

| 文件 | 尺寸（jpg） | 内容摘要 | 2D 用途建议 |
|------|-------------|----------|-------------|
| `references/cockpit.jpg` | 980×735 | 驾驶员宽视角全舱；矩形出风口；**无多功能键方向盘** | 候选全舱构图参考；分辨率偏低作底图需放大 |
| `references/steering-wheel.jpg` | 1280×853 | 正对方向盘+双表+左灯光；**有多功能键**；挡风可抠 | **最强 FP 底图候选**（需确认车规/市场） |
| `references/dashboard.jpg` | 1501×1000 | 偏中央后视全舱；手刹/挡/座椅关系 | **布局/通道参考**，不宜作驾驶 FP 底图 |
| `references/handbrake.jpg` | 1501×1000 | 与 dashboard **同帧** | 手刹相对位置参考；非独立特写 |
| `references/light-switch.jpg` | 500×375 | 灯光旋钮特写 | 局部外观 / 旋钮精灵源 |
| `references/gear-shift.jpg` | 870×621 | H 型 5MT+R 球头 | 局部外观 / 挡把精灵源 |
| `references/pedals.jpg` | 1024×683 | 三踏板+死踏板 | 局部外观；脚窝命中区参考 |
| `references/turn-signal-stalk.jpg` | 938×704 | 左拨杆特写 | 局部外观 / 拨杆精灵源 |

高分辨率 PNG 备份：`references/photos/*.png`（同源放大版）。

### 4.2 明确排除

| 文件 | 原因 |
|------|------|
| `references/photos/cockpit-alt-circular-vents.png` | 圆形出风口，与主内饰不一致；**禁止作主参考/底图** |
| `exterior.jpg` | **不存在**（`EXTERIOR_PENDING.md`） |

### 4.3 可作为 2D 驾驶舱底图 vs 仅局部参考

| 角色 | 照片 | 条件 |
|------|------|------|
| **潜在主底图（FP）** | `steering-wheel.jpg`（优先）或 `cockpit.jpg` | 须人工确认**同一辆/同一配置**；挡风区域可蒙版；方向盘可抠图分层 |
| **仅局部/布局** | `dashboard.jpg` / `handbrake.jpg` | 通道、手刹、座椅相对关系 |
| **仅控件外观** | light-switch / gear-shift / pedals / turn-signal-stalk | 做精灵、状态帧、热区形状；**不能单独当全舱底图** |
| **禁止底图** | cockpit-alt-circular-vents | 配置冲突 |

### 4.4 车型特征：已确认 vs 待验证

**已较稳（矩形出风口主参考集内）**

- 左舵；手动 5+R；机械手刹在挡把驾驶员侧。  
- 双圆仪表 + 中央单色屏；银色饰条；矩形出风口。  
- 灯光旋钮在方向盘左侧；左拨杆上下转向。  
- 三踏板左→右：离合 / 刹 / 油。

**待验证 / 冲突（禁止擅自定案）**

| 项 | 现象 | 风险 |
|----|------|------|
| 方向盘是否带多功能键 | `cockpit.jpg` 无 MF 键；`steering-wheel.jpg` / `dashboard.jpg` **有** MF 键 | **不同配置或不同车混用** |
| 仪表单位 | `steering-wheel.jpg` 外圈偏 **mph**、外温 °F 描述；`cockpit.jpg` 描述偏 **km/h** | 可能非中国大陆规或后期改装表；**科三必须 km/h 语义** |
| 灯光 Auto 档 | `light-switch.jpg` / steering 图可见 Auto；运行时 VehicleState **拒绝 auto** | 功能与照片未对齐 |
| 雾灯拉出 / 远光推拨 | 照片支持；代码未实现 | 状态字段待扩 |
| R 下压解锁手感 | 档位图支持；实操手感未上车确认 | |
| 排量、年款细标、主机是否原厂导航 | 未提供铭牌/合格证 | **禁止假定** |
| 车外/考场 | 无 exterior | 道路层需自建或另采 |

**结论**：现有照片**不能未经确认直接定为最终唯一主底图**；P2-1 必须先做「同一实车、同一配置」冻结拍摄或书面确认混用边界。

---

## 5. 缺失照片及补拍要求

| 优先级 | 需求 | 用途 | 拍摄要求 |
|--------|------|------|----------|
| P0 | **驾驶员固定眼位主底图**（与最终实车一致） | 驾驶舱背景层 | 方向盘回正；曝光均匀；挡风可抠；分辨率 ≥1920 宽；标注车架/配置 |
| P0 | **无方向盘 / 或可抠干净的仪表台版**（同机位） | 底图与方向盘层分离 | 同三脚架机位；或提供抠图遮罩 |
| P0 | **挡风蒙版**（透明 PNG） | 车外道路显示层 | 与主底图像素对齐 |
| P1 | 方向盘透明抠图（回正） | 旋转层 | 带 Alpha；轮心十字标记 |
| P1 | 灯光旋钮各档静帧或转盘贴图 | 交互层 | 0 / Auto / 示廓 / 近光；拉出 0/1/2 |
| P1 | 拨杆：中位 / 上 / 下 / 前推 / 后扳 | 拨杆层 | 同视角 |
| P1 | 踏板：三踏 0%–100% 若干帧或单帧+程序位移 | 踏板层 | 保持左右序 |
| P1 | 手刹放松/拉起；挡把 N 与各档位 | 通道层 | 尽量同机位 |
| P1 | 仪表指针可叠加的干净表盘（或同意程序针） | 仪表层 | 大陆 **km/h** |
| P2 | 夜视/灯光点亮态（示廓/近光/转向闪） | 信号反馈 | 可选 |
| P2 | 车外考场/道路素材 | 道路层 | 非必须实车外观；需合法可商用或自绘 |

补拍纪律：同一 VIN/配置；禁止再引入圆形出风口车；补拍后更新 `MAIN_REFERENCE.md` 并重审。

---

## 6. 2D 技术选型及理由

### 6.1 推荐栈

| 层 | 选型 | 理由 |
|----|------|------|
| 应用壳 | 现有静态 ESM + `index.html` | 已有仓库结构；自测脚本可继续无浏览器跑逻辑 |
| 舱体表现 | **DOM/CSS 绝对定位层叠 + 1～2 个 Canvas** | 照片底图/精灵用 `<img>`/`div`；道路与仪表针用 canvas；无需引入重型游戏引擎 |
| 可选加速 | PixiJS **仅当**层数/滤镜性能不足再引入 | 避免过早框架化；科三交互以热区+状态为主 |
| 状态/动力学/考试 | **继续** ControlBus / VehicleState / DynamicsEngine / ExamEngine | 满足「统一车辆状态联动」「禁止动画冒充动力学」 |
| 输入 | 自定义 `Pointer2D`（hit rect / polygon） | 替代 Raycaster；左键拖控件，右键/热键切换观察角 |
| 配置 | 改编 `control_map` → hotspot 多边形 + sprite 状态表 | 延续 BindingContract 的 logical id |

### 6.2 明确不选

- 继续主路径精修 Three 程序化舱 / 未确认 GLB。  
- 全屏单张照片 + 侧栏按钮「假交互」。  
- CSS 关键动画驱动车速/RPM（必须走 DynamicsEngine）。  
- 未经确认的 AI 生成「假捷达」作为最终主底图。

---

## 7. 建议目录结构（新增，不删旧）

```
jetta-c1-sim/
  js/
    state/           # 保留
    dynamics/        # 保留
    exam/            # 保留（去 mesh 硬依赖）
    scene/           # 3D 归档保留
    bind/            # ControlRig 归档；新增 photo/
    photo/           # 【新】2D 舱
      PhotoCabinView.js      # 层叠容器、观察角
      RoadLayer.js           # 挡风内道路
      WheelLayer.js          # 方向盘旋转
      ClusterLayer.js        # 仪表动态
      HotspotRig.js          # 热区→VehicleState
      LookPresetController.js
    main.js                  # 模式开关组装
  assets/
    cabin2d/                 # 【新】审核通过后的冻结素材
      base/                  # 底图 + 蒙版
      wheel/
      stalks/
      lights/
      pedals/
      tunnel/
      meta/manifest.json     # 热区坐标、锚点
  config/
    cabin_mode.json          # photo2d | legacy3d
    control_map.json         # 演进为 2D hotspot（或 control_map.photo2d.json）
  references/                # 参考与报告（只增不删）
  public/models/c1/          # GLB 纪律保留
```

---

## 8. 2D 架构分层设计

所有控件 **只写 VehicleState**；各层只读 `snapshot()` / 订阅 `control:changed`。

| 层级 | 职责 | 输入 | 输出/表现 |
|------|------|------|-----------|
| 1. 驾驶舱照片背景层 | 静态实车 FP 底图 | 冻结底图 | 全屏舱 |
| 2. 车外道路显示层 | 挡风蒙版内滚动/投影道路与考场进度 | `engine.speedMps`、yaw、检查点 | Canvas/精灵；**进度接口**供 Exam |
| 3. 方向盘独立旋转层 | 透明轮 PNG，绕轮心旋转 | `steering` | 外观；MF 键不响应 |
| 4. 仪表动态显示层 | 针/数显/指示灯 | rpm/speed/gear/lights/turn/… | Canvas 叠加在表盘 ROI |
| 5. 灯光旋钮交互层 | 热区拖转/档位吸附 | → `lights`（目标含 auto）；拉出 → fog* | 旋钮精灵帧 |
| 6. 转向灯拨杆交互层 | 上下 → turn；前后 → highBeam/flash | → 状态/事件 | 拨杆帧 |
| 7. 踏板连续行程层 | 纵向拖 0..1，可持续按住 | clutch/brake/throttle | 位移/帧；松手策略可配置 |
| 8. 手刹与换挡层 | 拉起锁定；H 闸门；R 需可见下压 | handbrake/gear/rUnlock | 杆位精灵 |
| 9. 第一人称观察切换层 | 有限预设：正视 / 略左 / 略右 / 略俯视脚窝 | UI 右键或热区 | 切换底图裁切或图层显隐；**非自由 3D 轨道** |
| 10. 状态与考试适配层 | ExamEngine + rules；检查点视觉回调 | VehicleState + 道路进度 | HUD/扣分；不写动力学 |

**联动**：DynamicsEngine 每帧 `update` → `applySim` → 仪表/道路/HUD 刷新；熄火等事件进 Exam。

---

## 9. 分阶段开发计划（建议）

| 阶段 | 目标 | 主要产出 | 不做 |
|------|------|----------|------|
| **P2-0**（本批） | 路线与资产审核 | 本报告 | 改业务代码 |
| **P2-1** | 照片冻结 + 素材规范 | 更新 MAIN_REFERENCE；底图/蒙版/清单；cabin_mode 设计 | 不定最终 AI 假图 |
| **P2-2** | 2D 壳 + 道路窗 + 静态 FP | PhotoCabinView 可启动；legacy3d 开关 | 全控件 |
| **P2-3** | 热区接入 VehicleState | 踏板/手刹/挡/转向可拖并联动动力学 | 侧栏代替控件 |
| **P2-4** | 灯光/拨杆/仪表写实层 | 旋钮档、转向灯、表针与指示 | 无关娱乐功能 |
| **P2-5** | 考试进度接道路层 | Exam 无 Three mesh 依赖；规则扩展评审 | 伪完整科三夸大宣传 |
| **P2-6** | 打磨与验收 | 对照验收表；补拍闭环 | 删 3D 归档 |

---

## 10. 各阶段验收标准（草案）

### P2-0

- [x] 只读报告含保护方案、复用审计、照片审计、2D 架构、计划与风险  
- [x] 未改业务代码、未删旧文件、未开 P2-1、未建 PR  

### P2-1 进入后出门

- 主底图与配置书面冻结；冲突照片标「禁用/仅参考」  
- 补拍清单签字；目录 `assets/cabin2d` 规范就绪  

### P2-2

- 默认启动为照片 FP；挡风可见道路层运动随 `speedMps`  
- `legacy3d` 仍可切换且不破坏归档  

### P2-3

- 默认视角下离合/刹/油/手刹/挡/方向盘可拖；状态进 VehicleState；车速/RPM **仅**动力学写出  
- 无侧栏按钮完成上述操作  

### P2-4

- 灯光档位与照片一致（含已确认的 Auto）；转向灯闪烁；仪表可读  

### P2-5

- 检查点考试在 2D 道路进度下可跑；selftest 扩展仍 PASS  

---

## 11. 风险及待确认事项

1. **照片配置混用**（MF 方向盘有/无；mph vs km/h）→ 必须人工确认唯一实车。  
2. **无 exterior / 考场资产** → 道路层需自制，避免假称「实车外景」。  
3. **VehicleState 落后于 P1-0a 契约** → 2D 交互做深前需扩字段批次。  
4. **ExamEngine 绑 Three mesh** → 不改编会在 2D 下报错或无反馈。  
5. **Dynamics 质量/扭矩参数未按实车标定** → 教学手感需后续实测调参。  
6. **底图版权与拍摄授权** → 入库前确认可项目使用。  
7. **观察角**：2D 只能预设，无法真 3D 环视 → 需在验收标准写明「有限观察」。  
8. **排量/配置未确认** → 禁止在文案或 HUD 写死 1.6L 等。  

---

## 12. P2-1 进入条件

须**全部**满足并经人工审核勾选：

1. 本 P2-0 报告审核通过。  
2. 确认 3D 保护方案（标签/保留路径/模式开关）无异议。  
3. 指定**唯一**主底图来源车（或明确「允许的参考子集」书面列表）。  
4. 给出补拍计划时间与责任人，或书面接受「用现有 steering-wheel/cockpit 做临时底图」的风险。  
5. 同意：P2-1 仍以文档/素材规范为主，**不**擅自生成最终替代实车的假舱图作为冻结主参考。  
6. 明确是否同步开启 VehicleState 字段扩展（auto/fog/highBeam/rUnlock）子任务边界。

---

## 13. 停止点

**P2-0 完成。立即停止。**

- 未修改业务代码  
- 未删除旧版文件  
- 未进入 P2-1  
- 未生成最终驾驶舱替代素材  
- 未创建或更新 PR  

等待人工审核通过后再开始下一阶段。
