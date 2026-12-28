import test from "node:test";
import assert from "node:assert/strict";
import {
  doublePendulumEnergy,
  logisticLyapunov,
  stepDoublePendulum,
  stepLorenz,
} from "../src/chaos.js";

test("双摆 RK4 积分保持机械能高度守恒", () => {
  let s = [1.8, 0, 2.1, 0];
  const e0 = doublePendulumEnergy(s);
  for (let i = 0; i < 600; i += 1) {
    s = stepDoublePendulum(s, 0.01);
  }
  const e1 = doublePendulumEnergy(s);
  assert.ok(Math.abs(e1 - e0) / Math.abs(e0) < 1e-4, `energy drift: e0=${e0}, e1=${e1}`);
});

test("双摆对 1e-4 初值微扰展示混沌指数发散（蝴蝶效应）", () => {
  let a = [2.2, 0, 2.4, 0];
  let b = [2.2 + 1e-4, 0, 2.4, 0];
  for (let i = 0; i < 800; i += 1) {
    a = stepDoublePendulum(a, 0.015);
    b = stepDoublePendulum(b, 0.015);
  }
  const sep = Math.hypot(a[0] - b[0], a[2] - b[2]);
  assert.ok(sep > 0.3, `expected chaotic divergence, got sep=${sep}`);
});

test("洛伦兹吸引子轨线保持有界且 Logistic 映射在 r=3.9 为混沌（λ>0）", () => {
  let s = [1, 1, 1];
  for (let i = 0; i < 1500; i += 1) {
    s = stepLorenz(s, 0.008);
  }
  assert.ok(s.every((v) => Number.isFinite(v) && Math.abs(v) < 80));

  const lamStable = logisticLyapunov(2.8);
  const lamChaos = logisticLyapunov(3.9);
  assert.ok(lamStable < 0, `expected negative Lyapunov at r=2.8, got ${lamStable}`);
  assert.ok(lamChaos > 0.35, `expected positive Lyapunov at r=3.9, got ${lamChaos}`);
});
