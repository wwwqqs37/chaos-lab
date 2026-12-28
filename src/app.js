import {
  doublePendulumEnergy,
  doublePendulumPos,
  logisticLyapunov,
  stepDoublePendulum,
  stepLorenz,
} from "./chaos.js";

const canvas = document.getElementById("chaos-canvas");
const ctx = canvas.getContext("2d");
const modeHint = document.getElementById("mode-hint");
const hudLeft = document.getElementById("hud-left");
const hudRight = document.getElementById("hud-right");
const btnToggle = document.getElementById("btn-toggle");
const btnReset = document.getElementById("btn-reset");

const COLORS = ["#38bdf8", "#a78bfa", "#fb7185", "#fbbf24", "#34d399"];

let mode = "pendulum";
let running = true;

// Double pendulum swarm state
let pendulums = [];
let dpE0 = 0;
let dpTime = 0;

// Lorenz dual attractor state
let lzA = [1, 1, 1];
let lzB = [1.005, 1, 1];
let lzTrailA = [];
let lzTrailB = [];
let yaw = 0.55;
let pitch = 0.25;
let dragging = false;
let lastMouse = null;

// Cached logistic diagram
let logisticImg = null;

function resetMode() {
  if (mode === "pendulum") {
    pendulums = COLORS.map((color, idx) => ({
      color,
      state: [2.25 + idx * 0.0005, 0, 2.35, 0],
      trail: [],
    }));
    dpE0 = doublePendulumEnergy(pendulums[0].state);
    dpTime = 0;
    modeHint.innerHTML = '5 组初值仅差 <code>Δθ₁ = 0.0005 rad</code> 的双摆同台演化（观察蝴蝶效应分裂）';
  } else if (mode === "lorenz") {
    lzA = [1, 1, 1];
    lzB = [1.01, 1, 1];
    lzTrailA = [];
    lzTrailB = [];
    // 预热 600 步直接呈现经典双蝶翼
    for (let i = 0; i < 600; i += 1) {
      lzA = stepLorenz(lzA, 0.008);
      lzB = stepLorenz(lzB, 0.008);
      lzTrailA.push(lzA);
      lzTrailB.push(lzB);
    }
    modeHint.innerHTML = "拖拽画布旋转 3D 视角 · 两条轨线初值仅差 <code>Δx = 0.01</code>";
  } else {
    modeHint.innerHTML = "上方为 <code>xₙ₊₁ = r xₙ (1−xₙ)</code> 分岔图 · 下方为李雅普诺夫指数 <code>λ(r)</code>（红区为混沌 <code>λ&gt;0</code>）";
    renderLogistic();
  }
}

function drawPendulum() {
  const W = canvas.width;
  const H = canvas.height;
  ctx.fillStyle = "rgba(6, 7, 16, 0.26)";
  ctx.fillRect(0, 0, W, H);

  if (running) {
    for (let s = 0; s < 2; s += 1) {
      for (const p of pendulums) {
        p.state = stepDoublePendulum(p.state, 0.012);
        const pos = doublePendulumPos(p.state);
        p.trail.push(pos);
        if (p.trail.length > 90) p.trail.shift();
      }
      dpTime += 0.012;
    }
  }

  const cx = W * 0.5;
  const cy = H * 0.43;
  const L = 104;

  // 尾迹
  for (const p of pendulums) {
    if (p.trail.length > 1) {
      ctx.beginPath();
      for (let i = 0; i < p.trail.length; i += 1) {
        const px = cx + p.trail[i].x2 * L;
        const py = cy + p.trail[i].y2 * L;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = p.color;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  // 摆杆与摆球
  for (const p of pendulums) {
    const { x1, y1, x2, y2 } = doublePendulumPos(p.state);
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + x1 * L, cy + y1 * L);
    ctx.lineTo(cx + x2 * L, cy + y2 * L);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx + x2 * L, cy + y2 * L, 5.2, 0, Math.PI * 2);
    ctx.fillStyle = p.color;
    ctx.fill();
  }

  ctx.beginPath();
  ctx.arc(cx, cy, 4, 0, Math.PI * 2);
  ctx.fillStyle = "#ffffff";
  ctx.fill();

  const drift = Math.abs(doublePendulumEnergy(pendulums[0].state) - dpE0) / Math.max(1e-6, Math.abs(dpE0));
  const sep = Math.hypot(
    pendulums[4].state[0] - pendulums[0].state[0],
    pendulums[4].state[2] - pendulums[0].state[2]
  );
  hudLeft.textContent = `t = ${dpTime.toFixed(1)}s · ΔE/|E₀| = ${drift.toExponential(1)}`;
  hudRight.textContent = `首尾发散 |Δθ| = ${sep.toFixed(3)} rad`;
}

function project3D([x, y, z], W, H) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  const rx = x * cy - (z - 25) * sy;
  const rz0 = x * sy + (z - 25) * cy;
  const ry = y * cp - rz0 * sp;
  const rz = y * sp + rz0 * cp + 62;
  const scale = 520 / Math.max(10, rz);
  return [W * 0.5 + rx * scale, H * 0.52 - ry * scale];
}

function drawLorenz() {
  const W = canvas.width;
  const H = canvas.height;
  ctx.fillStyle = "#060710";
  ctx.fillRect(0, 0, W, H);

  if (running) {
    if (!dragging) yaw += 0.004;
    for (let i = 0; i < 3; i += 1) {
      lzA = stepLorenz(lzA, 0.008);
      lzB = stepLorenz(lzB, 0.008);
      lzTrailA.push(lzA);
      lzTrailB.push(lzB);
      if (lzTrailA.length > 1600) lzTrailA.shift();
      if (lzTrailB.length > 1600) lzTrailB.shift();
    }
  }

  for (const [trail, color] of [[lzTrailA, "#38bdf8"], [lzTrailB, "#fb7185"]]) {
    ctx.beginPath();
    for (let i = 0; i < trail.length; i += 1) {
      const [px, py] = project3D(trail[i], W, H);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.78;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.globalAlpha = 1;

    const head = trail[trail.length - 1];
    if (head) {
      const [hx, hy] = project3D(head, W, H);
      ctx.beginPath();
      ctx.arc(hx, hy, 4, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
    }
  }

  const dist = Math.hypot(lzA[0] - lzB[0], lzA[1] - lzB[1], lzA[2] - lzB[2]);
  hudLeft.textContent = `σ=10 · ρ=28 · β=8/3`;
  hudRight.textContent = `双轨距 |Δr| = ${dist.toFixed(2)}`;
}

function renderLogistic() {
  const W = canvas.width;
  const H = canvas.height;
  if (!logisticImg) {
    const off = document.createElement("canvas");
    off.width = W;
    off.height = H;
    const octx = off.getContext("2d");
    octx.fillStyle = "#060710";
    octx.fillRect(0, 0, W, H);

    const rMin = 2.5;
    const rMax = 4.0;
    const splitY = Math.floor(H * 0.66);

    // 分岔图
    octx.fillStyle = "rgba(56, 189, 248, 0.36)";
    for (let px = 0; px < W; px += 1) {
      const r = rMin + (px / (W - 1)) * (rMax - rMin);
      let x = 0.314159;
      for (let i = 0; i < 200; i += 1) x = r * x * (1 - x);
      for (let i = 0; i < 120; i += 1) {
        x = r * x * (1 - x);
        const py = splitY - x * (splitY - 24);
        octx.fillRect(px, py, 1, 1);
      }
    }

    // 分隔线与 λ=0 零线
    const lyapTop = splitY + 18;
    const lyapH = H - lyapTop - 26;
    const yZero = lyapTop + lyapH * 0.35;
    octx.strokeStyle = "rgba(148, 161, 196, 0.35)";
    octx.setLineDash([4, 4]);
    octx.beginPath();
    octx.moveTo(0, yZero);
    octx.lineTo(W, yZero);
    octx.stroke();
    octx.setLineDash([]);

    // 李雅普诺夫指数曲线
    for (let px = 0; px < W; px += 2) {
      const r = rMin + (px / (W - 1)) * (rMax - rMin);
      const lam = logisticLyapunov(r, 150, 220);
      const clamped = Math.max(-1.8, Math.min(0.9, lam));
      const py = yZero - (clamped / 1.5) * lyapH * 0.7;
      octx.fillStyle = lam > 0 ? "#fb7185" : "#34d399";
      octx.fillRect(px, Math.min(yZero, py), 2, Math.max(1.5, Math.abs(py - yZero)));
    }

    // 标尺文字
    octx.fillStyle = "#94a1c4";
    octx.font = "11px ui-monospace, monospace";
    for (const rv of [2.5, 3.0, 3.57, 3.83, 4.0]) {
      const px = ((rv - rMin) / (rMax - rMin)) * W;
      octx.fillText(`r=${rv}`, Math.min(W - 46, Math.max(4, px - 14)), H - 8);
    }
    octx.fillStyle = "#fb7185";
    octx.fillText("λ(r) > 0 混沌区", 12, lyapTop + 12);
    logisticImg = off;
  }
  ctx.drawImage(logisticImg, 0, 0);
  hudLeft.textContent = "Feigenbaum 混沌阈值 r∞ ≈ 3.5699";
  hudRight.textContent = "r = 3.83 处可见周期 3 窗口";
}

document.querySelectorAll("[data-mode]").forEach((btn) => {
  btn.addEventListener("click", () => {
    mode = btn.dataset.mode;
    document.querySelectorAll("[data-mode]").forEach((b) => b.classList.toggle("is-active", b === btn));
    ctx.fillStyle = "#060710";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    resetMode();
  });
});

btnToggle.addEventListener("click", () => {
  running = !running;
  btnToggle.textContent = running ? "暂停" : "继续";
});

btnReset.addEventListener("click", () => {
  ctx.fillStyle = "#060710";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  resetMode();
});

canvas.addEventListener("pointerdown", (ev) => {
  if (mode !== "lorenz") return;
  dragging = true;
  lastMouse = { x: ev.clientX, y: ev.clientY };
  canvas.setPointerCapture(ev.pointerId);
});
canvas.addEventListener("pointermove", (ev) => {
  if (!dragging || mode !== "lorenz" || !lastMouse) return;
  yaw += (ev.clientX - lastMouse.x) * 0.008;
  pitch = Math.max(-1.2, Math.min(1.2, pitch + (ev.clientY - lastMouse.y) * 0.008));
  lastMouse = { x: ev.clientX, y: ev.clientY };
});
canvas.addEventListener("pointerup", () => { dragging = false; });
canvas.addEventListener("pointercancel", () => { dragging = false; });

function loop() {
  if (mode === "pendulum") drawPendulum();
  else if (mode === "lorenz") drawLorenz();
  requestAnimationFrame(loop);
}

resetMode();
requestAnimationFrame(loop);
