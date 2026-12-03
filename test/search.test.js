import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mul } from '../src/secp256k1.js';
import { bruteForce, bsgs, makeSearch, benchmark } from '../src/search.js';

const finish = (gen) => { let last; for (const ev of gen) last = ev; return last; };

test('brute force recovers a small key', () => {
  const r = finish(bruteForce(mul(4321n), 2 ** 13));
  assert.equal(r.found, true);
  assert.equal(r.k, 4321n);
  assert.equal(r.steps, 4321);
});

test('brute force reports failure when the key is out of range', () => {
  const r = finish(bruteForce(mul(5000n), 4096));
  assert.equal(r.found, false);
});

test('baby-step giant-step recovers keys, including edge cases', () => {
  const cases = [
    [16, 1n], [16, 255n], [16, 256n], [16, 512n], [16, 65535n],
    [20, 777777n], [24, 2n ** 24n - 1n], [32, 3_000_000_001n],
  ];
  for (const [bits, d] of cases) {
    const r = finish(bsgs(mul(d), bits));
    assert.equal(r.found, true, `bits ${bits}, d ${d}`);
    assert.equal(r.k, d, `bits ${bits}, d ${d}`);
    assert.ok(r.steps <= 2 * 2 ** Math.ceil(bits / 2) + 1, 'needs at most ~2·√(2^bits) steps');
  }
});

test('makeSearch builds both searches from a worker message', () => {
  const [x, y] = mul(1000n);
  for (const method of ['brute', 'bsgs']) {
    const r = finish(makeSearch({ method, bits: 10, tx: x.toString(16), ty: y.toString(16) }));
    assert.equal(r.k, 1000n);
  }
});

test('progress events are emitted and monotonic', () => {
  let prev = 0;
  let count = 0;
  for (const ev of bsgs(mul(2n ** 24n - 3n), 24)) { // m = 4096 → several chunks
    if (ev.found !== undefined) break;
    assert.ok(ev.steps >= prev);
    prev = ev.steps;
    count++;
  }
  assert.ok(count > 1);
});

test('benchmark returns a positive rate', () => {
  assert.ok(benchmark(30) > 0);
});
