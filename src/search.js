/**
 * Two ways to recover d from Q = d·G when d is known to be small.
 *
 *  - bruteForce: try d = 1, 2, 3, ...                 ~ 2^bits steps
 *  - bsgs:       baby-step giant-step (Shanks, 1971)  ~ 2·2^(bits/2) steps
 *
 * BSGS shows why a 256-bit key gives "only" 128-bit security: generic
 * square-root attacks (BSGS, Pollard rho) need about √n steps, and for
 * secp256k1 √n ≈ 2^128. That is still far out of reach.
 *
 * Both are generators that yield progress events, so the same code drives
 * the Web Worker, the main-thread fallback and the tests.
 * Progress: { steps, total, phase }   Final: { found: true|false, k, steps }
 */
import { G, mod, mul, jaddAffine, batchToAffine, pointsEqual } from './secp256k1.js';

const YIELD_EVERY = 4096;

/** Does Jacobian J represent affine point T? (no inversion needed) */
function jEquals(J, T) {
  const z2 = mod(J[2] * J[2]);
  return J[0] === mod(T[0] * z2) && J[1] === mod(T[1] * z2 * J[2]);
}

export function* bruteForce(target, limit) {
  let J = [G[0], G[1], 1n];
  for (let k = 1; k <= limit; k++) {
    if (jEquals(J, target)) { yield { found: true, k: BigInt(k), steps: k }; return; }
    J = jaddAffine(J, G);
    if (k % YIELD_EVERY === 0) yield { steps: k, total: limit, phase: 'brute' };
  }
  yield { found: false, steps: limit };
}

export function* bsgs(target, bits, chunk = 1024) {
  const m = 2 ** Math.ceil(bits / 2);
  const total = 2 * m;
  const keyOf = (x) => Number(x & 0xFFFFFFFFFFFFn); // low 48 bits as a Map key
  const table = new Map();
  let steps = 0;

  // Baby steps: remember x(j·G) for j = 1..m.
  let J = [G[0], G[1], 1n];
  let buf = [];
  for (let j = 1; j <= m; j++) {
    buf.push(J);
    if (buf.length === chunk || j === m) {
      const pts = batchToAffine(buf);
      const first = j - buf.length + 1;
      pts.forEach((pt, i) => { if (pt && !table.has(keyOf(pt[0]))) table.set(keyOf(pt[0]), first + i); });
      steps += buf.length;
      buf = [];
      yield { steps, total, phase: 'baby' };
    }
    J = jaddAffine(J, G);
  }

  // Giant steps: S_i = Q − i·m·G. If x(S_i) = x(j·G) then d = i·m ± j.
  const mG = mul(BigInt(m));
  const back = [mG[0], mod(-mG[1])];
  let S = [target[0], target[1], 1n];
  const verify = (k) => k > 0n && pointsEqual(mul(k), target);
  for (let i0 = 0; i0 <= m; i0 += chunk) {
    const block = [];
    for (let i = i0; i < Math.min(i0 + chunk, m + 1); i++) { block.push(S); S = jaddAffine(S, back); }
    const pts = batchToAffine(block);
    for (let n = 0; n < pts.length; n++) {
      const base = BigInt(i0 + n) * BigInt(m);
      const pt = pts[n];
      const cands = pt === null ? [base] : (table.has(keyOf(pt[0])) ? [base + BigInt(table.get(keyOf(pt[0]))), base - BigInt(table.get(keyOf(pt[0])))] : []);
      for (const k of cands) {
        if (verify(k)) { yield { found: true, k, steps: steps + n + 1 }; return; }
      }
    }
    steps += block.length;
    yield { steps, total, phase: 'giant' };
  }
  yield { found: false, steps };
}

/** Build a search from a plain message (what the worker receives). */
export function makeSearch({ method, bits, tx, ty }) {
  const target = [BigInt('0x' + tx), BigInt('0x' + ty)];
  return method === 'bsgs' ? bsgs(target, bits) : bruteForce(target, 2 ** bits);
}

/** Brute-force steps per second on this machine (add G + compare). */
export function benchmark(ms = 120) {
  const target = mul(0xC0FFEEn * 0x1000000n + 12345n);
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  let J = [G[0], G[1], 1n];
  let k = 0;
  const t0 = now();
  while (now() - t0 < ms) {
    for (let i = 0; i < 256; i++) { if (jEquals(J, target)) break; J = jaddAffine(J, G); k++; }
  }
  return k / ((now() - t0) / 1000);
}
