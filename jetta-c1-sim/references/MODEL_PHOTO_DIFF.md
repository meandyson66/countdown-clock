# 模型–照片差异表 v2.1

对照基准：P1-0a 主参考白名单（`docs/p1-0a/MAIN_REFERENCE.md`）。  
**矩形出风口为唯一主参考**；`photos/cockpit-alt-circular-vents.png` **排除**。  
当前运行时舱体：`CockpitScene` **程序化座舱**（仓库内无 GLB）；交互补件：`PROXY_*`。  
工作副本预留：`public/models/c1/vw_cockpit_c1_work.glb`。原始 `vw_cockpit*.glb`：**只读，禁止覆盖**。

完整对应清单见 `PHOTO_PART_MAP.md`。Binding：`docs/p1-0a/BINDING_CONTRACT.md`。

| 部件 | 照片结论 | 当前实现 | 状态 |
|------|----------|----------|------|
| 三踏板左右序（离合/刹/油） | `pedals.jpg` 明确 L→R | PROXY 挂式离合/刹 + 油门 | **一致** |
| 踏板外形/纹理 | 离合刹菱格/横条；油门细长横棱 | 近似金属垫 + 条纹 | **近似**（待按特写精修） |
| 机械手刹 | `dashboard.jpg` 拉杆+解锁钮，靠驾驶员侧 | PROXY 拉杆，拖至锁定 | **近似**（缺独立解锁钮交互） |
| H 型 5 速 + R | `gear-shift.jpg` R 在左上 | PROXY 闸门吸附 R/N/1–5 | **近似** |
| R 解锁下压 | 大众常见 + 档位图支持 | **未实现** | **待修正** |
| 灯光旋钮档位 | `light-switch.jpg`：**0 / Auto / 示廓 / 近光** | 仅 off/park/low，拒绝 auto | **不一致**（照片已核实 Auto） |
| 雾灯拉出 | 同图：前雾/后雾，拉旋钮 | **未实现** | **待修正** |
| 转向拨杆上下 | `turn-signal-stalk.jpg` 上右下左 | PROXY 上下 → left/right | **一致** |
| 拨杆前后远近光 | 同图：推远光、扳闪光 | **未实现第二轴** | **待修正**（照片已核实） |
| 灯光旋钮位置 | 方向盘**左侧**仪表台 | 程序化 CTRL 锚易偏右；PROXY 相对方向盘生成 | **待校** |
| 方向盘 | 三辐 + VW 标 + 多功能键 | 简化 torus 三辐，可拖 | **近似** |
| 仪表簇 | 双表 + 中央液晶 | canvas 贴在方块上 | **近似** |
| 中控/空调/主机 | cockpit/dashboard 清晰 | 程序化方块 | **不一致** |
| 舱体整体 | 矩形出风口主参考 | 程序化盒子 | **不一致**（待 GLB） |
| 圆形出风口图 | `cockpit-alt-circular-vents.png` | — | **不采用为主参考** |
| 车身外饰 | exterior 未提供 | — | **缺失** |
| 窗外道路/考场 | — | 程序化道路 + 检查点 | 考试骨架 |

## 资产纪律

- 原始 `vw_cockpit.glb` / `vw_cockpit_interactive.glb`：**只读，不覆盖**。
- 一切修改只在工作副本或 `PROXY_*` 上进行。
- 补件标记 `source: "reference_mesh"`（见 `config/control_map.json`）。
- 每个控件：**可见 mesh + 可拾取**，禁止纯隐形碰撞盒。
- **视觉还原 ≠ 功能实现**：有照片不代表已绑定 GLB；有 PROXY 不代表操作已完全符合实车。
