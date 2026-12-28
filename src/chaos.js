// 纯函数非线性动力学与混沌核心（零依赖）：双摆 RK4、洛伦兹吸引子 RK4、Logistic 分岔与李雅普诺夫指数

const G = 9.81;

/** 双摆（等质量 m=1，等摆长 l=1）角加速度 */
function dpDeriv(s) {
  const [t1, w1, t2, w2] = s;
  const d = t1 - t2;
  const sinD = Math.sin(d);
  const cosD = Math.cos(d);
  const denom = 2 - cosD * cosD;

  const dw1 =
    (-G * (2 * Math.sin(t1) - Math.sin(t2) * cosD) -
      sinD * (w2 * w2 + w1 * w1 * cosD)) /
    denom;
  const dw2 =
    (sinD * (2 * w1 * w1 + 2 * G * Math.cos(t1) + w2 * w2 * cosD)) / denom;

  return [w1, dw1, w2, dw2];
}

export function stepDoublePendulum(state, dt = 0.015) {
  const k1 = dpDeriv(state);
  const s2 = state.map((v, i) => v + 0.5 * dt * k1[i]);
  const k2 = dpDeriv(s2);
  const s3 = state.map((v, i) => v + 0.5 * dt * k2[i]);
  const k3 = dpDeriv(s3);
  const s4 = state.map((v, i) => v + dt * k3[i]);
  const k4 = dpDeriv(s4);
  return state.map((v, i) => v + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
}

export function doublePendulumEnergy(state) {
  const [t1, w1, t2, w2] = state;
  const ke = w1 * w1 + 0.5 * w2 * w2 + w1 * w2 * Math.cos(t1 - t2);
  const pe = -G * (2 * Math.cos(t1) + Math.cos(t2));
  return ke + pe;
}

export function doublePendulumPos(state) {
  const [t1, , t2] = state;
  const x1 = Math.sin(t1);
  const y1 = Math.cos(t1);
  const x2 = x1 + Math.sin(t2);
  const y2 = y1 + Math.cos(t2);
  return { x1, y1, x2, y2 };
}

/** 洛伦兹系统 RK4 */
function lorenzDeriv(s, sigma = 10, rho = 28, beta = 8 / 3) {
  const [x, y, z] = s;
  return [sigma * (y - x), x * (rho - z) - y, x * y - beta * z];
}

export function stepLorenz(state, dt = 0.008, sigma = 10, rho = 28, beta = 8 / 3) {
  const k1 = lorenzDeriv(state, sigma, rho, beta);
  const s2 = state.map((v, i) => v + 0.5 * dt * k1[i]);
  const k2 = lorenzDeriv(s2, sigma, rho, beta);
  const s3 = state.map((v, i) => v + 0.5 * dt * k2[i]);
  const k3 = lorenzDeriv(s3, sigma, rho, beta);
  const s4 = state.map((v, i) => v + dt * k3[i]);
  const k4 = lorenzDeriv(s4, sigma, rho, beta);
  return state.map((v, i) => v + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
}

/** Logistic 映射 x_{n+1} = r x_n (1 - x_n) 的李雅普诺夫指数 λ */
export function logisticLyapunov(r, burnIn = 300, steps = 500) {
  let x = 0.314159;
  for (let i = 0; i < burnIn; i += 1) {
    x = r * x * (1 - x);
  }
  let sum = 0;
  for (let i = 0; i < steps; i += 1) {
    const deriv = Math.abs(r * (1 - 2 * x));
    sum += Math.log(Math.max(1e-12, deriv));
    x = r * x * (1 - x);
  }
  return sum / steps;
}
