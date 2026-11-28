# 捷达 C1 模拟 — 开发纪律

1. 不修改其它无关项目（本仓库根目录其它应用保持只读）。
2. 不覆盖原始模型；工作副本路径：`public/models/c1/`（预留）。原件只读。
3. 每个小阶段完成后必须运行测试（自检面板 + 动力学自检）。
4. 不允许用静态按钮冒充真实 3D 交互（工具栏仅调试/考试入口）。
5. 不允许用动画冒充车辆动力学（速度/RPM/熄火仅由 `DynamicsEngine` 写出）。
6. 车型与操作以实车照片核验为准；主参考见 `docs/p1-0a/MAIN_REFERENCE.md`（矩形出风口；排除圆形出风口图）。
7. 不得为赶进度牺牲驾驶舱视觉还原度。
8. 五项检查点骨架 **≠** 完整科目三考试。

## 状态语义

### 运行时（当前代码，尚未扩字段）

| 字段 | 语义 |
|------|------|
| clutch/brake/throttle | 0=松开，1=踩到底 |
| handbrake | 0=释放，1=拉起锁定 |
| gear | 仅 R/N/1–5 |
| lights | 代码仍为 off/park/low（扩展待后续批次） |
| turnSignal | off/left/right |

### 目标契约（P1-0a 已冻结，见 `docs/p1-0a/VEHICLE_STATE_SCHEMA.md`）

| 字段 | 语义 |
|------|------|
| clutch/brake/throttle | 0..1；可持续拖动；持态能力预留 P2 |
| handbrake | 0..1；锁阈建议 ≥0.72 |
| steering | -1..1；**松手持态**（默认不回正） |
| gear | R/N/1–5 |
| rUnlockPressed | 进 R 前置；须有**可见下压** |
| lights | off \| auto \| park \| low |
| fogFront / fogRear | **独立布尔**；仅 park/low 下允许亮 |
| turnSignal | off \| left \| right |
| highBeam | 拨杆推 = 常亮 |
| flash | 事件 `lighting:flash` 或短脉冲 |

全项目单一 `VehicleState`；变更经 `ControlBus`。  
Binding：`docs/p1-0a/BINDING_CONTRACT.md`；配置草案：`config/drafts/control_map.p1-0a.draft.json`（运行时仍读 `config/control_map.json`）。
