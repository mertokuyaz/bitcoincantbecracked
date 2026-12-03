/**
 * secp256k1 elliptic curve arithmetic with native BigInt.
 *
 * Curve: y² = x³ + 7 over the prime field F_p.
 * Affine points are [x, y] arrays; the point at infinity is `null`.
 * Jacobian points are [X, Y, Z] with x = X/Z², y = Y/Z³; Z = 0 is infinity.
 *
 * EDUCATIONAL CODE: nothing here is constant-time. Do not use it to handle
 * keys that protect real money.
 */

/** Field prime p = 2^256 - 2^32 - 977 */
export const P = 2n ** 256n - 2n ** 32n - 977n;
/** Group order n (number of points on the curve) */
export const N = 0xFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFEBAAEDCE6AF48A03BBFD25E8CD0364141n;
/** Generator point G */
export const G = Object.freeze([
  0x79BE667EF9DCBBAC55A06295CE870B07029BFCDB2DCE28D959F2815B16F81798n,
  0x483ADA7726A3C4655DA4FBFC0E1108A8FD17B448A68554199C47D08FFB10D4B8n,
]);

/** a mod m, always in [0, m) */
export function mod(a, m = P) {
  const r = a % m;
  return r < 0n ? r + m : r;
}

/** Modular inverse via the extended Euclidean algorithm. */
export function invert(a, m = P) {
  let r0 = mod(a, m), r1 = m, s0 = 1n, s1 = 0n;
  if (r0 === 0n) throw new RangeError('0 has no inverse');
  while (r1 !== 0n) {
    const q = r0 / r1;
    [r0, r1] = [r1, r0 - q * r1];
    [s0, s1] = [s1, s0 - q * s1];
  }
  return mod(s0, m);
}

/** b^e mod m by square-and-multiply. */
export function powMod(b, e, m = P) {
  let r = 1n;
  b = mod(b, m);
  while (e > 0n) {
    if (e & 1n) r = (r * b) % m;
    b = (b * b) % m;
    e >>= 1n;
  }
  return r;
}

export function isOnCurve(pt) {
  if (pt === null) return true;
  const [x, y] = pt;
  return mod(y * y - x * x * x - 7n) === 0n;
}

export const INFINITY_J = Object.freeze([0n, 1n, 0n]);

/** Jacobian doubling (a = 0). */
export function jdbl(J) {
  const [X, Y, Z] = J;
  if (Z === 0n || Y === 0n) return INFINITY_J;
  const YY = mod(Y * Y);
  const S = mod(4n * X * YY);
  const M = mod(3n * X * X);
  const X3 = mod(M * M - 2n * S);
  return [X3, mod(M * (S - X3) - 8n * YY * YY), mod(2n * Y * Z)];
}

/** Mixed addition: Jacobian J + affine A. */
export function jaddAffine(J, A) {
  if (A === null) return J;
  const [X1, Y1, Z1] = J;
  const [x2, y2] = A;
  if (Z1 === 0n) return [x2, y2, 1n];
  const Z1Z1 = mod(Z1 * Z1);
  const U2 = mod(x2 * Z1Z1);
  const S2 = mod(y2 * Z1 * Z1Z1);
  const H = mod(U2 - X1);
  const r = mod(S2 - Y1);
  if (H === 0n) return r === 0n ? jdbl(J) : INFINITY_J;
  const HH = mod(H * H);
  const HHH = mod(H * HH);
  const V = mod(X1 * HH);
  const X3 = mod(r * r - HHH - 2n * V);
  return [X3, mod(r * (V - X3) - Y1 * HHH), mod(Z1 * H)];
}

/** Jacobian -> affine (null for infinity). */
export function toAffine(J) {
  if (J[2] === 0n) return null;
  const zi = invert(J[2]);
  const z2 = mod(zi * zi);
  return [mod(J[0] * z2), mod(J[1] * z2 * zi)];
}

/**
 * Convert many Jacobian points with ONE modular inversion
 * (Montgomery's batch-inversion trick). Infinity entries become null.
 */
export function batchToAffine(Js) {
  const n = Js.length;
  const prefix = new Array(n);
  let acc = 1n;
  for (let i = 0; i < n; i++) {
    prefix[i] = acc;
    if (Js[i][2] !== 0n) acc = mod(acc * Js[i][2]);
  }
  let inv = invert(acc);
  const out = new Array(n);
  for (let i = n - 1; i >= 0; i--) {
    const [X, Y, Z] = Js[i];
    if (Z === 0n) { out[i] = null; continue; }
    const zi = mod(inv * prefix[i]);
    inv = mod(inv * Z);
    const z2 = mod(zi * zi);
    out[i] = [mod(X * z2), mod(Y * z2 * zi)];
  }
  return out;
}

/** Affine point addition. */
export function pointAdd(A, B) {
  if (A === null) return B;
  if (B === null) return A;
  return toAffine(jaddAffine([A[0], A[1], 1n], B));
}

export function negate(pt) {
  return pt === null ? null : [pt[0], mod(-pt[1])];
}

/**
 * Scalar multiplication k·Q (default Q = G), left-to-right double-and-add.
 * Roughly 256 doublings and ~128 additions for a random 256-bit k.
 */
export function mul(k, Q = G) {
  k = mod(BigInt(k), N);
  if (k === 0n || Q === null) return null;
  let R = INFINITY_J;
  for (let i = BigInt(k.toString(2).length - 1); i >= 0n; i--) {
    R = jdbl(R);
    if ((k >> i) & 1n) R = jaddAffine(R, Q);
  }
  return toAffine(R);
}

/** Recover the point with even y for a given x (BIP340 lift_x). */
export function liftX(x) {
  if (x <= 0n || x >= P) throw new RangeError('x out of range');
  const c = mod(x * x * x + 7n);
  const y = powMod(c, (P + 1n) / 4n); // works because p ≡ 3 (mod 4)
  if (mod(y * y) !== c) throw new RangeError('x is not on the curve');
  return [x, (y & 1n) === 0n ? y : P - y];
}

export function pointsEqual(A, B) {
  if (A === null || B === null) return A === B;
  return A[0] === B[0] && A[1] === B[1];
}
