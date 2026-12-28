// Mathematically accurate complex linear algebra & quantum simulation utilities (pure TS)

export interface Complex {
  re: number;
  im: number;
}

export const C = (re: number, im = 0): Complex => ({ re, im });
export const cAdd = (a: Complex, b: Complex): Complex => ({ re: a.re + b.re, im: a.im + b.im });
export const cSub = (a: Complex, b: Complex): Complex => ({ re: a.re - b.re, im: a.im - b.im });
export const cMul = (a: Complex, b: Complex): Complex => ({
  re: a.re * b.re - a.im * b.im,
  im: a.re * b.im + a.im * b.re,
});
export const cConj = (a: Complex): Complex => ({ re: a.re, im: -a.im });
export const cAbs2 = (a: Complex): number => a.re * a.re + a.im * a.im;
export const cAbs = (a: Complex): number => Math.sqrt(cAbs2(a));

export function fmtComplex(z: Complex, decimals = 3): string {
  const re = Math.abs(z.re) < 1e-6 ? 0 : Number(z.re.toFixed(decimals));
  const im = Math.abs(z.im) < 1e-6 ? 0 : Number(z.im.toFixed(decimals));
  if (im === 0) return `${re}`;
  if (re === 0) return `${im === 1 ? '' : im === -1 ? '-' : im}i`;
  return `${re} ${im > 0 ? '+' : '−'} ${Math.abs(im) === 1 ? '' : Math.abs(im)}i`;
}

export type Mat = Complex[][];
export type Vec = Complex[];

const INV_SQRT2 = 1 / Math.sqrt(2);

export const GATES_1Q: Record<string, Mat> = {
  I: [
    [C(1), C(0)],
    [C(0), C(1)],
  ],
  X: [
    [C(0), C(1)],
    [C(1), C(0)],
  ],
  Y: [
    [C(0), C(0, -1)],
    [C(0, 1), C(0)],
  ],
  Z: [
    [C(1), C(0)],
    [C(0), C(-1)],
  ],
  H: [
    [C(INV_SQRT2), C(INV_SQRT2)],
    [C(INV_SQRT2), C(-INV_SQRT2)],
  ],
  S: [
    [C(1), C(0)],
    [C(0), C(0, 1)],
  ],
  T: [
    [C(1), C(0)],
    [C(0), C(Math.cos(Math.PI / 4), Math.sin(Math.PI / 4))],
  ],
  Tdg: [
    [C(1), C(0)],
    [C(0), C(Math.cos(-Math.PI / 4), Math.sin(-Math.PI / 4))],
  ],
};

export function matMul(A: Mat, B: Mat): Mat {
  const n = A.length;
  const kLen = B.length;
  const m = B[0].length;
  const out: Mat = Array.from({ length: n }, () => Array.from({ length: m }, () => C(0)));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) {
      let s = C(0);
      for (let k = 0; k < kLen; k++) s = cAdd(s, cMul(A[i][k], B[k][j]));
      out[i][j] = s;
    }
  }
  return out;
}

export function matVec(A: Mat, v: Vec): Vec {
  return A.map((row) => row.reduce((acc, val, j) => cAdd(acc, cMul(val, v[j])), C(0)));
}

export function matDagger(A: Mat): Mat {
  const rows = A.length;
  const cols = A[0].length;
  return Array.from({ length: cols }, (_, i) => Array.from({ length: rows }, (_, j) => cConj(A[j][i])));
}

export function isUnitary(A: Mat, tol = 1e-6): boolean {
  const P = matMul(matDagger(A), A);
  for (let i = 0; i < P.length; i++) {
    for (let j = 0; j < P[i].length; j++) {
      const target = i === j ? 1 : 0;
      if (Math.abs(P[i][j].re - target) > tol || Math.abs(P[i][j].im) > tol) return false;
    }
  }
  return true;
}

export function stateFromBloch(theta: number, phi: number): Vec {
  return [C(Math.cos(theta / 2)), C(Math.cos(phi) * Math.sin(theta / 2), Math.sin(phi) * Math.sin(theta / 2))];
}

export function blochFromState(psi: Vec): { x: number; y: number; z: number; theta: number; phi: number } {
  const [a, b] = psi;
  const ab = cMul(cConj(a), b);
  const x = 2 * ab.re;
  const y = 2 * ab.im;
  const z = cAbs2(a) - cAbs2(b);
  const clampedZ = Math.max(-1, Math.min(1, z));
  const theta = Math.acos(clampedZ);
  let phi = Math.atan2(y, x);
  if (phi < 0) phi += 2 * Math.PI;
  return { x, y, z, theta, phi };
}

export function densityFromBloch(rx: number, ry: number, rz: number): Mat {
  return [
    [C(0.5 * (1 + rz), 0), C(0.5 * rx, -0.5 * ry)],
    [C(0.5 * rx, 0.5 * ry), C(0.5 * (1 - rz), 0)],
  ];
}

export function purityFromDensity(rho: Mat): number {
  const r2 = matMul(rho, rho);
  return r2.reduce((acc, row, i) => acc + row[i].re, 0);
}

export function partialTraceB2Q(psi: Vec): Mat {
  // psi = [c00, c01, c10, c11]
  const [c00, c01, c10, c11] = psi;
  const r00 = cAbs2(c00) + cAbs2(c01);
  const r11 = cAbs2(c10) + cAbs2(c11);
  const r01 = cAdd(cMul(c00, cConj(c10)), cMul(c01, cConj(c11)));
  return [
    [C(r00, 0), r01],
    [cConj(r01), C(r11, 0)],
  ];
}

// Analytical eigenvalues of 2x2 Hermitian density matrix -> Schmidt coefficients & von Neumann entropy
export function schmidt2Q(psi: Vec): { lambdas: [number, number]; probs: [number, number]; entropy: number; concurrence: number } {
  const rhoA = partialTraceB2Q(psi);
  const tr = rhoA[0][0].re + rhoA[1][1].re;
  const det = rhoA[0][0].re * rhoA[1][1].re - cAbs2(rhoA[0][1]);
  const disc = Math.max(0, tr * tr - 4 * det);
  const p1 = Math.max(0, Math.min(1, 0.5 * (tr + Math.sqrt(disc))));
  const p2 = Math.max(0, Math.min(1, 0.5 * (tr - Math.sqrt(disc))));
  const h = (p: number) => (p > 1e-12 ? -p * Math.log2(p) : 0);
  const concurrence = Math.min(1, 2 * cAbs(cSub(cMul(psi[0], psi[3]), cMul(psi[1], psi[2]))));
  return {
    lambdas: [Math.sqrt(p1), Math.sqrt(p2)],
    probs: [p1, p2],
    entropy: h(p1) + h(p2),
    concurrence,
  };
}

// Born rule measurement sampling (1000 shots) in Z, X, or Y basis
export function sampleBornShots(psi: Vec, basis: 'Z' | 'X' | 'Y', shots = 1000): { p0: number; p1: number; c0: number; c1: number; exp: number } {
  let state = psi;
  if (basis === 'X') {
    state = matVec(GATES_1Q.H, psi);
  } else if (basis === 'Y') {
    // Rotate Y-basis into Z-basis: H * S†
    const Sdg: Mat = [
      [C(1), C(0)],
      [C(0), C(0, -1)],
    ];
    state = matVec(matMul(GATES_1Q.H, Sdg), psi);
  }
  const p0 = Math.max(0, Math.min(1, cAbs2(state[0])));
  const p1 = Math.max(0, 1 - p0);
  let c0 = 0;
  for (let i = 0; i < shots; i++) {
    if (Math.random() < p0) c0++;
  }
  const c1 = shots - c0;
  return { p0, p1, c0, c1, exp: p0 - p1 };
}

// Real statevector simulator for Deutsch-Jozsa & Bernstein-Vazirani
export function simulateOracleAlgorithm(n: number, mode: 'dj-constant' | 'dj-balanced' | 'bv', secret = '101'): { state: number[]; labels: string[]; measured: string; probZero: number } {
  const N = 1 << n;
  const amp = new Array<number>(N).fill(1 / Math.sqrt(N));
  const sInt = parseInt(secret.padStart(n, '0').slice(0, n), 2) || 0;

  // Apply phase oracle (-1)^{f(x)}
  for (let x = 0; x < N; x++) {
    let fx = 0;
    if (mode === 'dj-constant') {
      fx = 0;
    } else if (mode === 'dj-balanced') {
      // Parity of x is strictly balanced (half 0, half 1)
      fx = x.toString(2).split('1').length - 1;
      fx %= 2;
    } else {
      // Bernstein-Vazirani: f(x) = s . x mod 2
      const andVal = x & sInt;
      fx = (andVal.toString(2).split('1').length - 1) % 2;
    }
    if (fx === 1) amp[x] = -amp[x];
  }

  // Fast Walsh-Hadamard transform H^{⊗n}
  const out = [...amp];
  for (let bit = 0; bit < n; bit++) {
    const step = 1 << bit;
    for (let i = 0; i < N; i += step * 2) {
      for (let j = 0; j < step; j++) {
        const u = out[i + j];
        const v = out[i + j + step];
        out[i + j] = (u + v) * INV_SQRT2;
        out[i + j + step] = (u - v) * INV_SQRT2;
      }
    }
  }
  const probs = out.map((a) => a * a);
  const labels = Array.from({ length: N }, (_, i) => i.toString(2).padStart(n, '0'));
  let maxIdx = 0;
  for (let i = 1; i < N; i++) if (probs[i] > probs[maxIdx]) maxIdx = i;
  return { state: probs, labels, measured: labels[maxIdx], probZero: probs[0] };
}

// Real Grover statevector amplitude amplification
export function simulateGrover(n: number, targetIdx: number, iterations: number): { probs: number[]; labels: string[]; targetProb: number; optimalK: number } {
  const N = 1 << n;
  const clampedTarget = Math.max(0, Math.min(N - 1, targetIdx));
  const amp = new Array<number>(N).fill(1 / Math.sqrt(N));

  for (let k = 0; k < iterations; k++) {
    // Phase oracle marks target
    amp[clampedTarget] = -amp[clampedTarget];
    // Diffusion operator: 2*mean - amp[i]
    const mean = amp.reduce((s, x) => s + x, 0) / N;
    for (let i = 0; i < N; i++) amp[i] = 2 * mean - amp[i];
  }

  const probs = amp.map((a) => a * a);
  const labels = Array.from({ length: N }, (_, i) => i.toString(2).padStart(n, '0'));
  const optimalK = Math.floor((Math.PI / 4) * Math.sqrt(N));
  return { probs, labels, targetProb: probs[clampedTarget], optimalK };
}
