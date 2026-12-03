import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { sha256, ripemd160, hash160, taggedHash } from '../src/hash.js';
import { bytesToHex, concat } from '../src/encode.js';

const enc = (s) => new TextEncoder().encode(s);
const hex = (b) => bytesToHex(b);

test('SHA-256: FIPS 180-4 vectors', () => {
  const vectors = [
    ['', 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'],
    ['abc', 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'],
    ['abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq', '248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1'],
    ['abcdefghbcdefghicdefghijdefghijkefghijklfghijklmghijklmnhijklmnoijklmnopjklmnopqklmnopqrlmnopqrsmnopqrstnopqrstu', 'cf5b16a778af8380036ce59e7b0492370b249b11e8f07a51afac45037afee9d1'],
    ['a'.repeat(1_000_000), 'cdc76e5c9914fb9281a1c7e284d73e67f1809a48a497200e046d39ccc7112cd0'],
  ];
  for (const [msg, want] of vectors) assert.equal(hex(sha256(enc(msg))), want);
});

test('RIPEMD-160: vectors from the original paper', () => {
  const vectors = [
    ['', '9c1185a5c5e9fc54612808977ee8f548b2258d31'],
    ['a', '0bdc9d2d256b3ee9daae347be6f4dc835a467ffe'],
    ['abc', '8eb208f7e05d987a9b044a8e98c6b087f15a0bfc'],
    ['message digest', '5d0689ef49d2fae572b881b123a85ffa21595f36'],
    ['abcdefghijklmnopqrstuvwxyz', 'f71c27109c692c1b56bbdceb5b9d2865b3708dbc'],
    ['abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq', '12a053384a9c0c88e405a06c27dcf49ada62eb2b'],
    ['ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789', 'b0e20b6e3116640286ed3a87a5713079b21f5189'],
    ['1234567890'.repeat(8), '9b752e45573d4b39f4dbd3323cab82bf63326bfb'],
    ['a'.repeat(1_000_000), '52783243c1697bdbe16d37f97f68f08325dc1528'],
  ];
  for (const [msg, want] of vectors) assert.equal(hex(ripemd160(enc(msg))), want);
});

test('SHA-256 and RIPEMD-160 match node:crypto for every length 0..300', () => {
  let hasRipemd = true;
  try { createHash('ripemd160'); } catch { hasRipemd = false; }
  for (let len = 0; len <= 300; len++) {
    const m = randomBytes(len);
    assert.equal(hex(sha256(m)), createHash('sha256').update(m).digest('hex'), `sha256 len ${len}`);
    if (hasRipemd) assert.equal(hex(ripemd160(m)), createHash('ripemd160').update(m).digest('hex'), `ripemd160 len ${len}`);
  }
});

test('HASH160 of the generator point (compressed)', () => {
  const pub = Uint8Array.from(Buffer.from('0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798', 'hex'));
  assert.equal(hex(hash160(pub)), '751e76e8199196d454941c45d1b3a323f1433bd6');
});

test('BIP340 tagged hash = SHA256(SHA256(tag) || SHA256(tag) || msg)', () => {
  const msg = randomBytes(32);
  const th = sha256(enc('TapTweak'));
  assert.equal(hex(taggedHash('TapTweak', msg)), hex(sha256(concat(th, th, msg))));
});
