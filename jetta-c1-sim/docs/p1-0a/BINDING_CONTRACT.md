# P1-0a · BindingContract（逻辑 ID ↔ Mesh ↔ 输入 ↔ 同步）

**状态**：已冻结  
**目的**：控件逻辑与 3D 网格解耦；未来替换 GLB 只改 `meshCandidates`，不改 `VehicleState` / Dynamics / Exam。

## 1. 总规则

1. **logical id 永久稳定**（下表第一列）。  
2. 每个 **interactive** 控件必须：可见 Mesh + 可拾取（可另加更大 hit，禁止只有隐形盒）。  
3. 鼠标输入 → 只 `VehicleState.set` / 约定事件；网格姿态 ← 只读 `snapshot()` 同步。  
4. `source`：`procedural` | `reference_mesh`（PROXY）| `glb`；运行时按 `meshCandidates` 依次解析。  
5. 原始 GLB 只读；工作副本路径预留 `public/models/c1/vw_cockpit_c1_work.glb`。

## 2. 控件对照总表

| logical id | 状态字段 | 默认 Mesh 名（PROXY/程序化） | kind | 鼠标操作（目标） | 状态→姿态同步 |
|------------|----------|------------------------------|------|------------------|---------------|
| `clutch` | `clutch` 0..1 | `PROXY_clutch`（枢轴 `PROXY_clutch_PIVOT`） | pedal | 纵向拖连续改行程；可持续按住拖动 | 悬挂臂绕枢轴旋转 ∝ clutch |
| `brake` | `brake` 0..1 | `PROXY_brake` | pedal | 同上 | 同上 |
| `throttle` | `throttle` 0..1 | `PROXY_throttle` | pedal | 同上 | 风琴/长垫绕枢轴 ∝ throttle |
| `handbrake` | `handbrake` 0..1 | `PROXY_handbrake` | handbrake | 纵向拖；过阈值锁定 | 拉杆角 ∝ handbrake；解锁钮可随解锁反馈 |
| `steering` | `steering` -1..1 | `INT_STEERING_WHEEL` | steering | 左右拖；**松手持态** | 轮子绕轴向旋转 ∝ steering |
| `gear` | `gear` + `rUnlockPressed` | `PROXY_gear` / `PROXY_gear_knob` | gear | 平面拖入 H 槽；进 R 前须**可见下压** | 球头 XY→闸门槽；下压时 Z/下沉可见 |
| `lights` | `lights` | `PROXY_lights` | lights | 切向拖/点击切档；旋钮在方向盘**左侧** | 旋钮角对齐 off/auto/park/low |
| `fog` | `fogFront`/`fogRear` | 同 `PROXY_lights`（拉出轴）或 `PROXY_lights_pull` | fogPull | 旋钮向驾驶员拉出 0/1/2 档 | 旋钮轴向拉出位移 ∝ fogPullLevel |
| `turnSignal` | `turnSignal` | `PROXY_turnSignal` | turnSignal | 上下拨；轻点回中 | 拨杆上下角 |
| `highBeam` | `highBeam` | 同左拨杆 | stalkZ | 拨杆前推/拉回 | 拨杆前后位移 |
| `flash` | 事件或短脉冲 | 同左拨杆 | stalkFlash | 拨杆向后短扳 | 短时后扳动画 |
| `deadpedal` | （无） | `PROXY_deadpedal` | decor | 不可操作 | — |

说明：`fog` / `highBeam` / `flash` 可与灯光旋钮、左拨杆共用 mesh，但 **logical id 与状态字段分离**。

## 3. 锚点（舱体 / 未来 GLB）

| 锚点名 | 用途 | 照片约束 |
|--------|------|----------|
| `INT_STEERING_WHEEL` | 方向盘 | 对准轮心；FP 可见双表 |
| `Int#Pedal` / `CTRL_FootBrake` | 踏板区参考 | 可被 PROXY 相对方向盘重布 |
| `CTRL_HandBrake` | 手刹参考 | 靠驾驶员侧 |
| `CTRL_LightSwitch` | 灯光旋钮 | **必须在方向盘左侧**（不得偏副驾） |
| `CTRL_TurnSignal` | 左拨杆 | 转向柱左侧 |
| `Int#IP_Screen_Welcome` | 仪表簇载体 | 双圆表区域 |

## 4. 拾取与同步伪流程

```
PointerDown on pickable
  → resolve logical id (userData.controlId / control_map)
  → beginDrag(kind)
PointerMove
  → map dx,dy(,dz) → VehicleState.set({...})  // 连续、可持按
PointerUp
  → kind 收尾（踏板回弹或持态；手刹锁阈；拨杆轻点回中；灯光吸附档）
每帧 / control:changed
  → ControlRig.syncFromState(snapshot)  // 仅改 mesh 姿态
```

## 5. 第一人称可操作性（验收硬条件）

- 默认驾驶员眼位下，下表控件必须可看见且射线可击中：  
  `clutch, brake, throttle, handbrake, gear, steering, lights, turnSignal`  
- 不允许要求切换到上帝视角才能完成 P1 操作验收。

## 6. 未来 GLB 替换（不推翻逻辑）

1. 原件只读 → 复制 `vw_cockpit_c1_work.glb`。  
2. 在 `control_map` 的 `meshCandidates` 填入 GLB 节点名（可多候选）。  
3. Binder：候选命中则藏/卸对应 PROXY；未命中保留 PROXY。  
4. `VehicleState` 字段与 Exam/Dynamics **零改名**。
