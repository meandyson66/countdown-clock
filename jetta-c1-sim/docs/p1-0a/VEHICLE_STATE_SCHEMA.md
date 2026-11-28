# P1-0a · VehicleState 完整字段定义（目标契约）

**状态**：文档冻结；**运行时 `js/state/VehicleState.js` 尚未实现扩展字段**（P1 后续批次落地）。  
**原则**：全项目单一状态源；控件 / HUD / 动力学 / 考试只经 `VehicleState` + `ControlBus`。

## 1. 驾驶员输入（持久）

| 字段 | 类型 | 范围 / 枚举 | 语义 |
|------|------|-------------|------|
| `clutch` | number | 0..1 | 0=完全松开，1=踩到底 |
| `brake` | number | 0..1 | 0=未踩，1=踩到底 |
| `throttle` | number | 0..1 | 0=未踩，1=踩到底 |
| `handbrake` | number | 0..1 | 0=完全释放，1=拉起锁定（建议锁阈 ≥0.72） |
| `steering` | number | -1..1 | 左负右正；**持态**（松手不强制回正，见注意事项） |
| `gear` | string | `R\|N\|1\|2\|3\|4\|5` | 当前挡；非法值拒绝 |
| `rUnlockPressed` | boolean | true/false | 倒挡下压解锁；进 R 的前置条件 |
| `lights` | string | `off\|auto\|park\|low` | 旋钮档位；顺时针 off→auto→park→low |
| `fogFront` | boolean | true/false | 前雾灯；**独立状态**（非 lights 枚举混写） |
| `fogRear` | boolean | true/false | 后雾灯；独立状态 |
| `turnSignal` | string | `off\|left\|right` | 转向灯 |
| `highBeam` | boolean | true/false | 远光常亮（拨杆推） |
| `flash` | boolean | true/false | 远光闪光脉冲占用；或由事件驱动，见下 |

### 1.1 闪光（flash）约定

推荐二选一（实现批次锁定一种）：

- **A（推荐）**：`flash` 不持久；`ControlBus` 发 `lighting:flash`，表现层计时点亮。  
- **B**：`flash=true` 持续短窗（如 0.25s），由主循环清零。

契约要求：考试/灯光逻辑能区分「闪光脉冲」与「远光常亮」。

## 2. 门禁与派生（只读逻辑）

| 派生 / 规则 | 定义 |
|-------------|------|
| 雾灯门禁 | 仅当 `lights ∈ {park, low}` 时允许 `fogFront/fogRear=true`；`lights` 变为 `off` 或 `auto` 时强制两者 false |
| `fogPullLevel`（可选派生） | 0=无雾，1=仅前雾，2=前+后（由两布尔推导，便于旋钮拉出档） |
| `parkLights` | `lights===park \|\| lights===low \|\| lights===auto`（auto 示意级可点亮示廓，实现批次再定；**不得**把 auto 映射成 park 写入 lights） |
| `lowBeam` | `lights===low` |
| `highBeamEffective` | `highBeam===true`（与近光叠加规则留给表现层） |
| `handbrakeLatched` | `handbrake >= 0.72` |
| `brakeLights` | `brake>0.05 \|\| handbrakeLatched` |
| 进 R | 仅当 `rUnlockPressed===true` 且杆位进入 R 槽时允许 `gear="R"`；否则拒绝并可选发 `gear:r_rejected` |
| 离 R | `gear` 离开 R 后可清除 `rUnlockPressed` |

## 3. 模拟器写出（非驾驶员直接写）

| 字段 | 写入方 | 说明 |
|------|--------|------|
| `engine.*` | 仅 `DynamicsEngine.applySim` | rpm/speed/running/bitePoint 等 |
| `acceleration` | 动力学或导出 | HUD 可读 |

HUD / 动画 **禁止** 写速度或 RPM。

## 4. 与当前运行时代码差距（P1-0a 记录）

当前已实现：`clutch/brake/throttle/handbrake/steering/gear/lights(off\|park\|low)/turnSignal/engine`  
目标新增：`auto` 入 lights；`fogFront`；`fogRear`；`highBeam`；`flash`（或事件）；`rUnlockPressed`  
**本批次不改 JS。**

## 5. 审核五项注意事项（写入契约）

1. **方向盘持态**：`steering` 松鼠标后保持；回正仅可选辅助，默认关闭。  
2. **踏板可持续操作**：拖拽中连续更新 0..1；P1 可松手回弹，但契约预留 **持态/锁定** 以便 P2 双输入；不得做成「只能点一下」。  
3. **雾灯独立状态**：`fogFront`/`fogRear` 独立布尔，不塞进 `lights` 字符串。  
4. **倒挡可见下压**：`rUnlockPressed` 必须驱动挡把 **可见下压动画/位移**；禁止仅改 gear 无下压表现。  
5. **第一人称可操作性**：所有必须控件在驾驶员眼位相机下可看见、可点中；不得躲到必须上帝视角才能操作的位置。
