# P1-1A 完成报告 · 驾驶舱比例骨架

**批次**：P1-1A  
**分支**：`cursor/jetta-p1-1a-cabin-skeleton-1d2d`  
**主参考**：`docs/p1-0a/MAIN_REFERENCE.md`（矩形出风口白名单）  
**状态**：本批次完成，停止于审核；**未进入 P1-1B**；**未创建/更新 PR**。

## 1. 修改文件清单

| 路径 | 说明 |
|------|------|
| `jetta-c1-sim/js/scene/CockpitScene.js` | 重建程序化驾驶舱比例骨架；固定 FP 眼位；右键环视改为眼位锁定 + yaw/pitch 钳制 |
| `jetta-c1-sim/references/p1-1a-shots/*` | 本批次验收截图 |
| `jetta-c1-sim/references/P1-1A_COMPLETION_REPORT.md` | 本报告 |

**未修改**：`DynamicsEngine`、`ExamEngine`、`VehicleState`、`config/control_map.json`、P1-0a `control_map` 草案、原始 GLB、其它项目。

## 2. 本批次实现内容

模块化座舱（均在 `CockpitScene.loadModel`）：

- `CabinShell`：地板、脚窝、挡风、A 柱、顶棚
- `DashAssembly`：仪表台轮廓、双表眉、银色装饰条、左右矩形出风口
- `CenterStack`：双矩形中控出风口、双闪占位、主机、三空调旋钮 decor
- `CenterTunnel`：中央通道、挡把/手刹轮廓占位、杯托
- `Door_Driver`：驾驶员门板/扶手/内拉手
- `Seats`：驾/副驾座椅轮廓
- `SteeringAssembly`：方向盘+转向柱视觉（无新交互）
- `ControlAnchors`：保留既有 ControlRig 锚点名；灯光旋钮在方向盘左侧；踏板 decor 轮廓

第一人称：

- 固定眼位 `(-0.3, 0.95, -0.38)`，默认看向 `(-0.22, 0.72, 0.95)`（舱内 +Z）
- 右键环视保留；去掉会把视线翻转到车尾的 OrbitControls 方位角硬限制
- 以舱内 +Z 为前向，yaw ∈ [-0.9, 0.9]、pitch ∈ [-0.4, 0.28]

## 3. 验收截图

目录：`jetta-c1-sim/references/p1-1a-shots/`（同步于 `/opt/cursor/artifacts/`）

| 文件 | 内容 |
|------|------|
| `cabin-front.png` / `fp-front.png` | 驾驶员默认第一人称正面 |
| `cabin-overview.png` | 略俯视，便于看仪表台层级 |
| `fp-left.png` | 左转朝驾驶员门侧（-X） |
| `fp-right.png` | 右转朝中控/副驾（+X） |

## 4. 相对主参考仍未还原的比例/细节

1. 仪表台曲面、蒙皮缝线、软包高差仅为方块近似。  
2. 出风口叶片/镀铬边框细节不足，数量与照片一一对齐仍偏粗。  
3. 双圆仪表刻度与指针未做，仅为表圈+面板占位。  
4. 方向盘轮辐截面、多功能键、气囊标细节未做。  
5. 中控主机屏幕内容、按键排、空调旋钮刻度环未做。  
6. 挡把 H 槽、防尘套褶皱、手刹齿段未做。  
7. 门板储物格、扬声器、车窗开关阵列未细化。  
8. 座椅面料分区、头枕、滑轨未做。  
9. 材质以低模 Standard 为主，无实车贴图。  
10. PROXY 交互命中与精细造型留给后续 P1-1B/P1-2。

## 5. selftest 实际运行结果

命令：`node scripts/selftest.mjs`（cwd: `jetta-c1-sim/`）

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

本地 `python3 -m http.server 8765` 可启动并进入程序化驾驶舱。

## 6. 对照 `P1-1_VISUAL_ACCEPTANCE.md`（仅本批次相关项）

| 验收项 | 本批次结论 |
|--------|------------|
| 0 总则：第一人称 / 矩形出风口 / 非圆形参考 / 低模可接受 / 非照片冒充 3D | **满足** |
| 1.3 中控层级（出风口→双闪→主机→空调） | **基本满足**（低模可辨） |
| 1.8 门板与座椅进入 FP 边界 | **基本满足** |
| 2 矩形出风口；灯光旋钮在方向盘左侧 | **满足**（旋钮为 decor 占位） |
| 1.1–1.2 方向盘三辐 / 双表分区可辨 | **部分满足**（有骨架；细节不足） |
| 1.4–1.7 空调三旋钮 / 挡把 / 手刹 / 踏板外形 | **部分满足**（轮廓占位；非交互精修） |
| 3 FP 可点操作性 | **非本批次目标**（未接 control_map；不开发控件功能） |

**总评**：P1-1A 比例骨架与 FP 眼位目标达成；完整 P1-1 视觉出门条件需后续批次补齐控件造型与可点性。

## 7. 停止点

本批次结束。等待审核后再进入 P1-1B。
