# 模型–照片差异表 v1

对照基准：2017 手动挡捷达实车照片（`references/`，可后续入库）。  
当前运行时舱体：`CockpitScene` 程序化座舱（无 GLB 时兜底）；GLB 工作副本路径预留 `models/c1/ (under public/)vw_cockpit_c1_work.glb`。

| 部件 | 照片 | 当前实现 | 状态 |
|------|------|----------|------|
| 三踏板左右序（离合/刹/油） | 明确 | PROXY 可见挂式离合/刹 + 风琴油门 | 一致 |
| 机械手刹 | 明确 | PROXY 可见拉杆，拖到 1 锁定 | 一致 |
| H 型 5 速 | 明确 | PROXY 挡杆 + 闸门吸附 R/N/1–5 | 一致 |
| R 解锁下压 | 未核实 | **未实现** | 待核实 |
| 灯光旋钮档位 | 示廓/近光可见 | off/park/low | 最小核实集 |
| AUTO 灯光 | 未核实 | **未实现** | 待核实 |
| 雾灯拉出 | 未核实 | **未实现** | 待核实 |
| 转向拨杆上下 | 照片标明 | 上/下 → left/right | 一致 |
| 拨杆前后远近光 | 待特写核实 | **未实现第二轴** | 待核实 |
| 方向盘 | 明确 | INT_STEERING_WHEEL 可拖 | 一致 |
| 仪表簇 | 实车双表 | canvas 贴图于 Int#IP_Screen_Welcome | 近似 |
| 窗外道路/考场 | — | 程序化道路 + 检查点 | 阶段3 |

## 资产纪律

- 原始 `vw_cockpit.glb` / `vw_cockpit_interactive.glb`：**只读，不覆盖**。
- 补件均标记 `source: "reference_mesh"`（见 `config/control_map.json`）。
- 每个控件：**可见 mesh + 可拾取**，禁止纯隐形碰撞盒。
