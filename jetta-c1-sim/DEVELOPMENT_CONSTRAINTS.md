# 捷达 C1 模拟 — 开发纪律

1. 不修改其它无关项目（本仓库根目录其它应用保持只读）。
2. 不覆盖原始模型；工作副本路径：`models/c1/ (under public/)`（预留）。原件只读。
3. 每个小阶段完成后必须运行测试（自检面板 + 动力学自检）。
4. 不允许用静态按钮冒充真实 3D 交互（工具栏仅调试/考试入口）。
5. 不允许用动画冒充车辆动力学（速度/RPM/熄火仅由 `DynamicsEngine` 写出）。
6. 车型与操作以实车照片核验为准；AUTO / 雾灯拉出 / R 解锁等未核实项不上线。

## 状态语义（强制）

| 字段 | 语义 |
|------|------|
| clutch/brake/throttle | 0=松开，1=踩到底 |
| handbrake | 0=释放，1=拉起锁定 |
| gear | 仅 R/N/1–5 |
| lights | 仅已核实：off/park/low |
| turnSignal | off/left/right |

全项目单一 `VehicleState`；变更经 `ControlBus`。
