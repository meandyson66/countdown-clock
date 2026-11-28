# P1-0a · 主参考照片冻结

**状态**：已冻结（2026-11-29）  
**基准车型**：2017 款手动挡大众捷达（中国大陆 C1）  
**原则**：矩形出风口内饰为**唯一主参考**；圆形出风口照片**排除**。

## 1. 主参考白名单（唯一生效）

| 文件 | 用途 | 冻结用途 |
|------|------|----------|
| `references/cockpit.jpg` | 第一人称全舱 | 布局、眼位、中控层级、矩形出风口 |
| `references/steering-wheel.jpg` | 方向盘 + 双表 + 左灯光旋钮 | 方向盘、仪表、点火锁、旋钮位置 |
| `references/dashboard.jpg` | 后视角全舱 | 手刹相对挡把、通道、座椅门板关系 |
| `references/light-switch.jpg` | 灯光旋钮特写 | 0/Auto/示廓/近光；雾灯拉出 |
| `references/gear-shift.jpg` | 换挡杆特写 | H 型 5MT+R、球头/防尘套 |
| `references/handbrake.jpg` | 手刹（与 dashboard 同帧） | 机械手刹位置；缺独立特写不阻塞 |
| `references/pedals.jpg` | 三踏板 | 离合/刹/油左右序与外形 |
| `references/turn-signal-stalk.jpg` | 左拨杆特写 | 转向上下；远光推；闪光扳 |

路径均相对 `jetta-c1-sim/`。高分辨率原图可存于 `references/photos/`，验收以白名单文件名为准。

## 2. 明确排除

| 文件 | 原因 |
|------|------|
| `references/photos/cockpit-alt-circular-vents.png` | 圆形出风口，与主内饰不一致；**禁止**作为造型/比例/验收依据 |
| `exterior.jpg` | 未提供；不阻塞 P1 舱内 |

排除图可保留存档，但任何对照表、截图验收、PROXY 造型**不得引用**。

## 3. 使用规则

1. 造型与操作争议以白名单照片为准。  
2. 照片是视觉依据，不等于已有 GLB 或已实现功能。  
3. 原始 `vw_cockpit*.glb` 永远只读；缺失 GLB 时以照片 + 可见 PROXY 为主路径。  
4. 后续若补充照片，须修订本文件并重新走冻结评审，不得静默替换主参考。
