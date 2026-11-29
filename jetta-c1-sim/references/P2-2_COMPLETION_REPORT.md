# P2-2 完成报告 · 2D 驾驶舱视觉原型

**批次**：P2-2  
**日期**：2026-11-29（Asia/Shanghai）  
**分支**：`cursor/jetta-p2-2-photo-prototype-1d2d`  
**临时底图**：`steering-wheel.jpg`（F1，**未冻结**）  
**约束**：未改 DynamicsEngine / VehicleState 字段 / ExamEngine / 3D 舱实现；未建 PR；未进 P2-3

---

## 1. 修改及新增文件清单

### 新增

| 路径 | 说明 |
|------|------|
| `config/cabin_mode.json` | `photo2d` / `legacy3d` 默认与说明 |
| `js/photo/PhotoCabinView.js` | 2D 舱总成 |
| `js/photo/RoadLayer.js` | 道路 Canvas（只读 speedMps） |
| `js/photo/CabinBaseLayer.js` | 去轮+挡风透明底图 |
| `js/photo/ClusterLayer.js` | 仪表预留层 |
| `js/photo/WheelLayer.js` | 方向盘透明旋转层 |
| `js/photo/ControlLayer.js` | 控件预留标注 |
| `js/photo/HotspotLayer.js` | 热区调试层 |
| `js/photo/LookPresetController.js` | 观察预设（缺素材不冒充） |
| `assets/cabin2d/temp/*` | 蒙版/轮/底图/manifest |
| `assets/cabin2d/meta/manifest.json` | 锚点与热区 |
| `docs/P2-2_ARCHIVE_3D.md` | 3D 保护与 Git 锚点 |
| `references/p2-2-shots/*` | 运行截图与缺陷清单 |
| `references/P2-2_COMPLETION_REPORT.md` | 本报告 |

### 调整（入口最小范围）

| 路径 | 说明 |
|------|------|
| `js/main.js` | 按 cabin 模式组装 2D 或归档 3D |
| `index.html` | 模式/调试/观察/方向盘测试按钮 |
| `css/cockpit.css` | photo2d 布局与正式画面隐藏大调试板 |

### 未修改（强制）

`js/dynamics/DynamicsEngine.js`、`js/state/VehicleState.js`、`js/exam/ExamEngine.js`、`js/scene/CockpitScene.js`、`js/bind/ControlRig.js`、Binding 契约文档内容。

---

## 2. 运行方式

- 默认 2D：`/` 或 `?cabin=photo2d`
- 归档 3D：`?cabin=legacy3d`
- 正式画面默认隐藏 selftest / 侧栏遥测；「显示调试」打开热区与 Cluster 预留框

---

## 3. 验收对照

| # | 标准 | 结果 |
|---|------|------|
| 1 | 浏览器启动 2D 舱 | **通过** |
| 2 | 默认驾驶员 FP | **通过** |
| 3 | 照片比例不拉伸 | **通过**（stage 锁定 1280:853） |
| 4 | 道路在挡风后 | **通过**（仍有蒙版精度缺陷 D5） |
| 5 | 方向盘无双轮/明显重影 | **基本通过**（去轮 inpaint + 独立层；仍有 D3/D4 瑕疵） |
| 6 | 缩放坐标一致 | **通过**（等比 contain） |
| 7 | 不出现 3D 方块舱（默认） | **通过** |
| 8 | 临时素材标注 | **通过**（顶栏横幅） |
| 9 | 3D 入口仍可运行 | **通过**（截图 `legacy3d-still-runs.jpg`） |
| 10 | selftest 回归 | **通过**（见下） |

---

## 4. selftest 实际输出

```json
{
  "pass": true,
  "bus": true,
  "state": true,
  "dynamics": true,
  "exam": true,
  "examResults": [
    { "name": "exam_start_checkpoint_ok", "pass": true },
    { "name": "exam_stale_turn_does_not_arm", "pass": true },
    { "name": "exam_fresh_turn_edge_passes_change_lane", "pass": true },
    { "name": "exam_turn_not_carried_across_checkpoints", "pass": true }
  ],
  "bootHandbrake": true
}
```

---

## 5. 截图与预览（`references/p2-2-shots/`）

- `run-1920x1080.jpg` / `run-1280x720.jpg` — 真实运行
- `cabin-front.jpg` — 正面
- `wheel-rotate-test.jpg` — 方向盘视觉旋转测试
- `windshield_mask.png` — 挡风遮罩
- `wheel_layer_preview.png` — 方向盘独立层预览
- `MATERIAL_DEFECTS.md` — 素材缺陷

---

## 6. P2-3 进入条件

1. 本 P2-2 视觉原型验收通过。  
2. 接受或要求修复 D3–D5（抠图/蒙版）的书面意见。  
3. 明确批准开始**控件热区 → VehicleState**（仍不擅自扩字段，除非另批）。  
4. 继续禁止侧栏假控件；完整考试流程另批。  
5. 主底图仍未冻结，除非另发冻结指令。

---

## 7. 停止点

**P2-2 完成，立即停止。** 未进 P2-3；未开发完整车辆交互；未确认车辆配置；未冻结临时底图；未创建/更新 PR。
