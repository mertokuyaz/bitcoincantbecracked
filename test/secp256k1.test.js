import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import {
  P, N, G, mod, invert, isOnCurve, mul, pointAdd, negate, liftX,
  jaddAffine, jdbl, toAffine, batchToAffine, pointsEqual,
} from '../src/secp256k1.js';

const fixtures = JSON.parse(readFileSync(new URL('./fixtures/openssl-secp256k1.json', import.meta.url)));
const rand = () => mod(BigInt('0x' + randomBytes(32).toString('hex')), N - 1n) + 1n;

test('curve constants', () => {
  assert.ok(isOnCurve(G));
  assert.equal(P % 4n, 3n);
  assert.equal(mul(N), null, 'n·G is the point at infinity');
  assert.ok(pointsEqual(mul(N - 1n), negate(G)), '(n-1)·G = -G');
  assert.equal(mul(0n), null);
});

test('small multiples of G match published values', () => {
  assert.equal(mul(2n)[0].toString(16), 'c6047f9441ed7d6d3045406e95c07cd85c778e4b8cef3ca7abac09b95c709ee5');
  assert.equal(mul(3n)[0].toString(16), 'f9308a019258c31049344f85f89d5229b531c845836f99b08601f113bce036f9');
  assert.ok(pointsEqual(mul(2n), pointAdd(G, G)));
});

test('modular inverse', () => {
  for (let i = 0; i < 20; i++) {
    const a = rand();
    assert.equal(mod(a * invert(a)), 1n);
    assert.equal(mod(a * invert(a, N), N), 1n);
  }
  assert.throws(() => invert(0n), RangeError);
});

test('scalar multiplication agrees with OpenSSL', () => {
  for (const { d, x, y } of fixtures.keys) {
    const Q = mul(BigInt('0x' + d));
    assert.equal(Q[0].toString(16).padStart(64, '0'), x);
    assert.equal(Q[1].toString(16).padStart(64, '0'), y);
  }
});

test('(a + b)·G = a·G + b·G and a·(b·G) = (ab)·G', () => {
  for (let i = 0; i < 5; i++) {
    const a = rand(), b = rand();
    assert.ok(pointsEqual(mul(a + b), pointAdd(mul(a), mul(b))));
    assert.ok(pointsEqual(mul(a, mul(b)), mul(a * b)));
    assert.ok(isOnCurve(mul(a)));
  }
});

test('point addition edge cases', () => {
  assert.equal(pointAdd(G, negate(G)), null);
  assert.ok(pointsEqual(pointAdd(null, G), G));
  assert.ok(pointsEqual(toAffine(jdbl([G[0], G[1], 1n])), mul(2n)));
  assert.equal(toAffine(jaddAffine([G[0], G[1], 1n], negate(G))), null);
});

test('batchToAffine equals one-by-one conversion, infinity included', () => {
  const Js = [];
  let J = [G[0], G[1], 1n];
  for (let i = 0; i < 40; i++) { Js.push(J); J = jaddAffine(J, G); }
  Js.splice(7, 0, [0n, 1n, 0n]);
  const batch = batchToAffine(Js);
  Js.forEach((Jp, i) => assert.ok(pointsEqual(batch[i], toAffine(Jp)), `index ${i}`));
});

test('liftX returns the even-y point', () => {
  for (let i = 0; i < 10; i++) {
    const Q = mul(rand());
    const L = liftX(Q[0]);
    assert.equal(L[1] & 1n, 0n);
    assert.ok(pointsEqual(L, Q) || pointsEqual(L, negate(Q)));
  }
  assert.throws(() => liftX(0n), RangeError);
});
