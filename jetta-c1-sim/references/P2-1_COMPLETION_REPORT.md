# P2-1 阶段完成报告 · 实车照片审核与素材准备

**批次**：P2-1  
**日期**：2026-11-29（Asia/Shanghai）  
**分支**：`cursor/jetta-p2-1-photo-assets-1d2d`  
**前提**：P2-0 有条件通过；停止 P1-1B / 3D 精修；**暂不进入 P2-2**  
**本批约束**：仅新增审核文档、素材规划、静态预览；**未改业务代码 / 3D 舱 / 动力学 / 考试**；**未冻结主底图**；**未建 PR**

---

## 1. 交付物索引

| # | 成果 | 路径 |
|---|------|------|
| 1 | 本完成报告 | `references/P2-1_COMPLETION_REPORT.md` |
| 2 | 照片总览图 | `references/p2-1/overview/photo_overview.jpg`（及 `.png`） |
| 3 | 逐张审核清单 | `references/p2-1/audit/PHOTO_AUDIT_CHECKLIST.md` |
| 4 | 元数据 | `references/p2-1/audit/photo_meta.json` |
| 5 | FP 主底图候选 | `references/p2-1/candidates/fp_base_candidate_steering-wheel.jpg`（水印：未冻结） |
| 6 | 次候选（无 MF，冲突） | `references/p2-1/candidates/fp_base_candidate_cockpit_secondary.jpg` |
| 7 | 带控件标注预览 | `references/p2-1/annotations/steering-wheel_annotated.jpg` |
| 8 | ROI/锚点 JSON | `references/p2-1/annotations/steering-wheel_roi.json` |
| 9 | 观察角静态裁切 | `references/p2-1/annotations/preset_look_*.jpg` |
| 10 | 2D 分层设计 | `references/p2-1/LAYER_DESIGN.md` |
| 11 | 补拍清单 | `references/p2-1/RESHOOT_LIST.md` |
| 12 | 配置确认清单 | `references/p2-1/CONFIG_CONFIRMATION.md` |
| 13 | 供审核纯文本 | `references/P2-1_完成报告_供审核.txt` |

---

## 2. 审核摘要（目视实检）

### 2.1 推荐主参考（候选，未冻结）

- **`steering-wheel.jpg`**：第一人称、矩形出风口、**多功能方向盘**（符合已确认外观）、挡风可开窗、灯光含 Auto 观感。  
- **硬问题**：车速外圈偏 **mph**、屏显 **°F** → **不得自行认定为中国大陆版**；仅可作候选/临时开发底图（需你勾选）。

### 2.2 局部参考

- `dashboard.jpg` / `handbrake.jpg`（**同文件**）：通道、手刹相对位置  
- `light-switch.jpg`：旋钮档位图标（含 Auto/雾灯）  
- `gear-shift.jpg`：5MT+R 球头（HVAC 是否同车 **待确认**）  
- `pedals.jpg`：踏板左右序与外形（**Team-BHP 水印**，来源待确认）  
- `turn-signal-stalk.jpg`：拨杆远近光/转向语义  
- `cockpit.jpg`：全舱构图/矩形出风口；**无 MF 方向盘** → 不可作方向盘主造型

### 2.3 配置待确认

MF 有/无混用；mph vs km/h；°F vs °C；Auto/雾灯是否标配；空调面板是否混车；踏板图市场来源；排量未确认。

### 2.4 禁止使用

- `photos/cockpit-alt-circular-vents.png`（圆形出风口）  
- AI 虚构捷达内饰作最终主参考  
- 低清放大冒充高清冻结素材  

---

## 3. 2D 分层方案要点

DOM/CSS + Canvas；道路蒙版 → 舱底图 → 仪表 Canvas → 方向盘旋转层（MF 不交互）→ 拨杆/灯光/通道/踏板 → 热区。  
有限观察：正/左/右/下。规范见 `LAYER_DESIGN.md`。

---

## 4. 交互规范（只固化文字，未写代码）

- 无侧栏假控件；踏板连续行程；离合半联动语义保留（动力学不改）；手刹可锁可释；灯光以实车确认为准；有限预设观察；不扭曲比例。

---

## 5. P2-2 进入条件

须全部满足：

1. 本 P2-1 报告审核通过。  
2. `CONFIG_CONFIRMATION.md` 关键项已勾选（至少 F1 或 F2）。  
3. 若选临时底图：书面接受 mph/°F 候选图风险。  
4. 若拒临时底图：P0 补拍 R01–R04 到位并重审。  
5. 确认仍不删 3D/历史报告；P2-2 只加 2D 壳、不改 Dynamics/Exam/VehicleState 字段（除非另批批准）。  
6. **明确批准进入 P2-2** 的指令。

---

## 6. 停止点

**P2-1 完成，立即停止。**  
未改业务代码；未改 3D；未改动力学/考试；未冻结主底图；未进 P2-2；未建/更新 PR。  
等待人工审核。
