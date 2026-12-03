import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import {
  bytesToHex, hexToBytes, bigToBytes, bytesToBig,
  base58checkEncode, base58checkDecode, segwitAddress,
} from '../src/encode.js';

test('hex and BigInt round trips', () => {
  for (let i = 0; i < 50; i++) {
    const b = randomBytes(32);
    assert.equal(bytesToHex(hexToBytes(bytesToHex(b))), bytesToHex(b));
    assert.equal(bytesToHex(bigToBytes(bytesToBig(b))), bytesToHex(b));
  }
  assert.throws(() => hexToBytes('abc'), TypeError);
  assert.throws(() => hexToBytes('zz'), TypeError);
  assert.throws(() => bigToBytes(2n ** 256n), RangeError);
});

test('Base58Check round trip keeps leading zero bytes', () => {
  for (const zeros of [0, 1, 3]) {
    const payload = new Uint8Array([...new Array(zeros).fill(0), ...randomBytes(21)]);
    const s = base58checkEncode(payload);
    assert.equal(s.slice(0, zeros), '1'.repeat(zeros));
    assert.deepEqual(base58checkDecode(s), payload);
  }
});

test('Base58Check rejects a corrupted checksum', () => {
  const good = '1BgGZ9tcN4rm9KBzDn7KprQz87SZ26SAMH';
  assert.throws(() => base58checkDecode(good.slice(0, -1) + 'J'), /checksum/);
  assert.throws(() => base58checkDecode('0OIl'), /invalid Base58/);
});

test('bech32 (v0) vectors from BIP173', () => {
  const p2wpkh = hexToBytes('751e76e8199196d454941c45d1b3a323f1433bd6');
  assert.equal(segwitAddress('bc', 0, p2wpkh), 'bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4');
  const p2wsh = hexToBytes('1863143c14c5166804bd19203356da136c985678cd4d27a1b8c6329604903262');
  assert.equal(segwitAddress('bc', 0, p2wsh), 'bc1qrp33g0q5c5txsp9arysrx4k6zdkfs4nce4xj0gdcccefvpysxf3qccfmv3');
  assert.equal(segwitAddress('tb', 0, p2wsh), 'tb1qrp33g0q5c5txsp9arysrx4k6zdkfs4nce4xj0gdcccefvpysxf3q0sl5k7');
});

test('bech32m (v1+) vectors from BIP350', () => {
  const prog40 = hexToBytes('751e76e8199196d454941c45d1b3a323f1433bd6'.repeat(2));
  assert.equal(segwitAddress('bc', 1, prog40), 'bc1pw508d6qejxtdg4y5r3zarvary0c5xw7kw508d6qejxtdg4y5r3zarvary0c5xw7kt5nd6y');
  const prog32 = hexToBytes('79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798');
  assert.equal(segwitAddress('bc', 1, prog32), 'bc1p0xlxvlhemja6c4dqv22uapctqupfhlxm9h8z3k2e72q4k9hcz7vqzk5jj0');
});

test('segwitAddress validates its inputs', () => {
  assert.throws(() => segwitAddress('bc', 17, new Uint8Array(20)), RangeError);
  assert.throws(() => segwitAddress('bc', 0, new Uint8Array(41)), RangeError);
});
