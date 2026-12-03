import { test } from 'node:test';
import assert from 'node:assert/strict';
import { N } from '../src/secp256k1.js';
import { bytesToHex, bytesToBig, base58checkDecode } from '../src/encode.js';
import { NETWORKS, derive, toWIF, p2trFromInternalKey, taprootOutputKey } from '../src/bitcoin.js';

test('private key 1: well-known mainnet values', () => {
  const r = derive(1n);
  assert.equal(bytesToHex(r.pubBytes), '0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798');
  assert.equal(bytesToHex(r.hash160), '751e76e8199196d454941c45d1b3a323f1433bd6');
  assert.equal(r.wif, 'KwDiBf89QgGbjEhKnhXJuH7LrciVrZi3qYjgd9M7rFU73sVHnoWn');
  assert.equal(r.p2pkh, '1BgGZ9tcN4rm9KBzDn7KprQz87SZ26SAMH');
  assert.equal(r.p2wpkh, 'bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4');
});

test('private key 1: testnet values', () => {
  const r = derive(1n, NETWORKS.testnet);
  assert.equal(r.wif, 'cMahea7zqjxrtgAbB7LSGbcQUr1uX1ojuat9jZodMN87JcbXMTcA');
  assert.equal(r.p2pkh, 'mrCDrCybB6J1vRfbwM5hemdJz73FwDBC8r');
  assert.equal(r.p2wpkh, 'tb1qw508d6qejxtdg4y5r3zarvary0c5xw7kxpjzsx');
});

// https://github.com/bitcoin/bips/blob/master/bip-0086.mediawiki
const BIP86 = [
  ['cc8a4bc64d897bddc5fbc2f670f7a8ba0b386779106cf1223c6fc5d7cd6fc115', 'a60869f0dbcf1dc659c9cecbaf8050135ea9e8cdc487053f1dc6880949dc684c', 'bc1p5cyxnuxmeuwuvkwfem96lqzszd02n6xdcjrs20cac6yqjjwudpxqkedrcr'],
  ['83dfe85a3151d2517290da461fe2815591ef69f2b18a2ce63f01697a8b313145', 'a82f29944d65b86ae6b5e5cc75e294ead6c59391a1edc5e016e3498c67fc7bbb', 'bc1p4qhjn9zdvkux4e44uhx8tc55attvtyu358kutcqkudyccelu0was9fqzwh'],
  ['399f1b2f4393f29a18c937859c5dd8a77350103157eb880f02e8c08214277cef', '882d74e5d0572d5a816cef0041a96b6c1de832f6f9676d9605c44d5e9a97d3dc', 'bc1p3qkhfews2uk44qtvauqyr2ttdsw7svhkl9nkm9s9c3x4ax5h60wqwruhk7'],
];

test('Taproot (P2TR) output keys and addresses from BIP86', () => {
  for (const [internal, output, address] of BIP86) {
    const x = BigInt('0x' + internal);
    assert.equal(taprootOutputKey(x)[0].toString(16).padStart(64, '0'), output);
    assert.equal(p2trFromInternalKey(x), address);
  }
});

test('BIP86 xprv -> private key -> Taproot address (full chain)', () => {
  const payload = base58checkDecode('xprvA449goEeU9okwCzzZaxiy475EQGQzBkc65su82nXEvcwzfSskb2hAt2WymrjyRL6kpbVTGL3cKtp9herYXSjjQ1j4stsXXiRF7kXkCacK3T');
  assert.equal(payload.length, 78);
  assert.equal(payload[45], 0, 'private key marker byte');
  const r = derive(bytesToBig(payload.slice(46)));
  assert.equal(bytesToHex(r.pubBytes).slice(2), BIP86[0][0]);
  assert.equal(r.p2tr, BIP86[0][2]);
});

test('WIF decodes back to the same key', () => {
  const d = 0x1234567890abcdefn ** 3n % N;
  const payload = base58checkDecode(toWIF(d));
  assert.equal(payload[0], 0x80);
  assert.equal(payload[33], 0x01);
  assert.equal(bytesToBig(payload.slice(1, 33)), d);
});

test('private keys out of range are rejected', () => {
  assert.throws(() => derive(0n), RangeError);
  assert.throws(() => derive(N), RangeError);
  assert.throws(() => derive(-5n), RangeError);
  assert.throws(() => derive(5), TypeError);
  assert.doesNotThrow(() => derive(N - 1n));
});
