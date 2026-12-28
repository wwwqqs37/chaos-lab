# chaos-lab

零依赖、基于 RK4 四阶龙格–库塔积分器的 **混沌动力学与非线性系统实验室**。

在线体验：**https://wwwqqs37.github.io/chaos-lab/**

## 3 个实验模式

- **01 · 双摆微扰群（蝴蝶效应）**：5 组初值仅差 `Δθ₁ = 0.0005 rad` 的双摆同台演化，实时监控机械能漂移 `ΔE/|E₀|` 与角距发散 `|Δθ|`。
- **02 · 洛伦兹 3D 吸引子**：支持拖拽旋转 3D 视角，观察初值差 `Δx = 0.01` 的双蝶翼轨线分离。
- **03 · Logistic 分岔图与李雅普诺夫指数**：上方绘制 `xₙ₊₁ = r xₙ (1−xₙ)` 分岔图，下方实时对应 `λ(r)`（标出 `r∞ ≈ 3.5699` 与周期 3 窗口）。

## 验证与 CI

- `test/chaos.test.js`：`node --test` 验证双摆 RK4 能量守恒、微扰指数发散、洛伦兹有界性与 `λ(2.8) < 0` / `λ(3.9) > 0`。
- `.github/workflows/ci.yml`：`ubuntu-latest` / `windows-latest` / `macos-15-intel` × Node 20/22。

## License

MIT
