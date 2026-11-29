# P2-2 · 原有 3D 版本保护记录

**不得删除** `js/scene/`、`js/bind/`、`js/input/PointerRouter.js`、`public/vendor/three/`、`references/p1-1a-shots/`、P1-0a/P2-0/P2-1 文档。

## Git 锚点（进入 P2-2 前）

| 说明 | 值 |
|------|-----|
| P2-2 开发分支 | `cursor/jetta-p2-2-photo-prototype-1d2d` |
| 分支起点（含 P2-1） | `cursor/jetta-p2-1-photo-assets-1d2d` @ `c8fcfb0` |
| P1-1A 程序化舱提交 | `1d60c83` feat(jetta-c1-sim): P1-1A 驾驶舱比例骨架与第一人称眼位 |
| P2-0 报告 | `4c8a1f0` / `6852859` |
| 建议只读标签名 | `archive/p1-1a-3d-cabin`（指向 `1d60c83` 或 P2-1 tip，由维护者补打） |

## 运行时切换

- 默认：`config/cabin_mode.json` → `photo2d`
- 2D：`?cabin=photo2d`
- 3D 归档：`?cabin=legacy3d`（仍加载 `CockpitScene` + `ControlRig`）
