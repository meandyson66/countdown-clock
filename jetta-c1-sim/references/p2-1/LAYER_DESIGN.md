# P2-1 · 2D 素材分层设计方案（静态规划）

**技术栈（已批准）**：DOM/CSS 层叠 + Canvas  
**本阶段**：仅规划与静态预览；**无正式交互代码**  
**候选底图**：`steering-wheel.jpg`（未冻结）

坐标系：以底图像素为原点，左上为 (0,0)，归一化坐标 ∈ [0,1]（见 `annotations/steering-wheel_roi.json`）。

---

## 1. 图层栈（自下而上）

| Z | 层 ID | 内容 | 素材形态 | 驱动 |
|---|-------|------|----------|------|
| 0 | `road` | 挡风蒙版内道路/考场 | Canvas 或 video + **mask PNG** | `engine.speedMps` / yaw（P2-2+） |
| 1 | `cabin_base` | 驾驶舱底图（可去轮/去针版本更佳） | JPG/WebP | 静态；观察角切换裁切或换图 |
| 2 | `cluster` | 表盘动态（针、数显、指示灯） | Canvas 叠加在仪表 ROI | `VehicleState.snapshot()` |
| 3 | `wheel` | 方向盘透明层 | PNG + alpha；绕锚点旋转 | `steering`；**MF 键不响应** |
| 4 | `stalk_turn` | 转向/远近光拨杆帧 | PNG 序列或单图+位移 | `turnSignal` / 未来 highBeam（字段扩展在后续批准批次） |
| 5 | `lights_knob` | 灯光旋钮帧 | PNG 序列 | `lights`（以实车确认档位为准） |
| 6 | `tunnel` | 挡把 + 手刹 | PNG 状态帧 | `gear` / `handbrake` |
| 7 | `pedals` | 三踏板 | PNG 或位移 | `clutch/brake/throttle` 连续 0..1 |
| 8 | `hotspots` | 不可见 hit 多边形 | JSON | 指针 → `VehicleState.set` |
| 9 | `hud_debug` | 既有 HUD | DOM | 调试；**不得替代控件** |

观察角：`look_front | look_left | look_right | look_down` 为**有限预设**（静态裁切示例见 `annotations/preset_*.jpg`）。不强制正面同时看见全部控件。

---

## 2. 候选图上的区域规划（对照标注图）

源图：`annotations/steering-wheel_annotated.png`

1. **挡风/道路窗** — 上部亮区，需专用 alpha 蒙版（现图为实景，P2-2 替换）。  
2. **方向盘 + 旋转中心** — 锚点约归一化 `(0.47, 0.58)`（`wheel_center`）。  
3. **仪表盘** — 双表；针心约 `tach_center (0.38,0.34)`、`speed_center (0.545,0.34)`。  
4. **灯光旋钮** — 方向盘左侧。  
5. **转向/远近光拨杆** — 轮左后。  
6. **踏板** — 正面几乎不可见 → **向下观察预设**或独立脚窝底图。  
7. **手刹** — 正面弱 → 右/下视预设。  
8. **挡把** — 画面右下缘。  
9. **左右观察** — 裁切区 9L / 9R。

---

## 3. 素材规范

### 3.1 分辨率

| 用途 | 最低 | 推荐 |
|------|------|------|
| FP 主底图 | 1280 边长 | ≥1920 宽，同机位 RAW/PNG |
| 控件精灵 | 短边 ≥256 | ≥512，带透明 |
| 禁止 | 对 980px 级 JPEG 简单放大后宣称「高清交付」 | |

当前 `steering-wheel.jpg` 1280×853：**可作开发候选**，不足最终宣称为高清冻结素材。

### 3.2 透明层与遮罩

- 方向盘、拨杆、旋钮、挡把、手刹、踏板：PNG/WebP **直通 alpha**。  
- 挡风：与底图像素对齐的 **mask**（白=可见道路，黑=遮挡）。  
- 禁止 JPG 假透明（白边抠图）。

### 3.3 坐标与锚点

- 设计坐标：底图像素；导出 `manifest.json` 含 `imageSize`、`anchors`、`hotspots[]`。  
- 旋转锚点：方向盘、旋钮、指针必须标注 pivot。  
- 热区：多边形点列（归一化），禁止仅用侧栏。

### 3.4 缩放适配

- 容器 `object-fit: contain`；热区随渲染矩形仿射变换。  
- 不因塞进全部控件而横向拉伸驾驶舱。

### 3.5 授权

- 入库素材需可项目使用；`pedals.jpg` 含第三方水印 → **不可作最终商用主素材**。  
- 禁止 AI 虚构捷达内饰作最终主参考。

---

## 4. 交互规范（本阶段只写入规范，不实现）

- 禁止侧栏按钮代替真实控件。  
- 踏板：连续行程 0..1，可按住拖动。  
- 离合：半联动语义由现有 DynamicsEngine 解释（本阶段不改动力学）。  
- 手刹：支持锁定与释放（阈值语义沿用现状态）。  
- 灯光档位：**以实车确认结果为准**（照片含 Auto，代码暂不扩字段——本阶段不改 VehicleState）。  
- 有限观察预设；不扭曲比例硬塞控件。

---

## 5. 与核心模块关系（不改代码）

- 继续复用 ControlBus / VehicleState / DynamicsEngine / ExamEngine。  
- 3D 路径完整保留。  
- P2-2 再挂载 `PhotoCabinView`（本次不写）。
