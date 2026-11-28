# 大众捷达 C1 · 科目三模拟（`jetta-c1-sim`）

独立座舱工程：单一 `VehicleState` + `ControlBus`，真实动力学（阶段2），可配置科三考试（阶段3/4）。

## 运行

```bash
cd jetta-c1-sim
python3 -m http.server 8765 --bind 127.0.0.1
# 打开 http://127.0.0.1:8765/
```

自检：

```bash
node scripts/selftest.mjs
```

## 操作

- **左键**拖可见 3D 部件：三踏板 / 手刹 / H 换挡 / 灯光旋钮 / 转向拨杆 / 方向盘
- **右键**环视
- 工具栏：开始考试、重启发动机、复位视角（调试入口，不替代 3D 交互）

## 纪律摘要

见 `DEVELOPMENT_CONSTRAINTS.md`。原 GLB 只读；灯光仅核实档位 `off|park|low`；无 AUTO / 雾灯拉出 / R 解锁臆造。
