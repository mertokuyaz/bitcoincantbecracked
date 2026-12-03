/**
 * Byte helpers, Base58Check and bech32 / bech32m (BIP173, BIP350).
 */
import { sha256d } from './hash.js';

export const bytesToHex = (b) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');

export function hexToBytes(hex) {
  if (hex.length % 2 || /[^0-9a-f]/i.test(hex)) throw new TypeError('invalid hex');
  return Uint8Array.from(hex.match(/../g) ?? [], (h) => parseInt(h, 16));
}

export function bigToBytes(n, len = 32) {
  const out = new Uint8Array(len);
  for (let i = len - 1; i >= 0; i--) { out[i] = Number(n & 0xFFn); n >>= 8n; }
  if (n !== 0n) throw new RangeError('number does not fit');
  return out;
}

export const bytesToBig = (b) => (b.length ? BigInt('0x' + bytesToHex(b)) : 0n);

export function concat(...parts) {
  const out = new Uint8Array(parts.reduce((s, p) => s + p.length, 0));
  let i = 0;
  for (const p of parts) { out.set(p, i); i += p.length; }
  return out;
}

/* ---------- Base58Check ---------- */
const B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';

export function base58checkEncode(payload) {
  const data = concat(payload, sha256d(payload).slice(0, 4));
  let x = bytesToBig(data);
  let s = '';
  while (x > 0n) { s = B58[Number(x % 58n)] + s; x /= 58n; }
  for (const byte of data) { if (byte !== 0) break; s = '1' + s; }
  return s;
}

export function base58checkDecode(str) {
  let x = 0n;
  for (const ch of str) {
    const v = B58.indexOf(ch);
    if (v < 0) throw new TypeError(`invalid Base58 character: ${ch}`);
    x = x * 58n + BigInt(v);
  }
  let zeros = 0;
  while (str[zeros] === '1') zeros++;
  let hex = x.toString(16);
  if (hex.length % 2) hex = '0' + hex;
  const data = concat(new Uint8Array(zeros), x === 0n ? new Uint8Array(0) : hexToBytes(hex));
  const payload = data.slice(0, -4);
  const sum = sha256d(payload).slice(0, 4);
  if (sum.some((b, i) => b !== data[data.length - 4 + i])) throw new Error('bad checksum');
  return payload;
}

/* ---------- bech32 / bech32m ---------- */
const CHARSET = 'qpzry9x8gf2tvdw0s3jn54khce6mua7l';
const BECH32_CONST = 1;
const BECH32M_CONST = 0x2bc830a3;

function polymod(values) {
  const GEN = [0x3b6a57b2, 0x26508e6d, 0x1ea119fa, 0x3d4233dd, 0x2a1462b3];
  let chk = 1;
  for (const v of values) {
    const top = chk >>> 25;
    chk = ((chk & 0x1ffffff) << 5) ^ v;
    for (let i = 0; i < 5; i++) if ((top >>> i) & 1) chk ^= GEN[i];
  }
  return chk >>> 0;
}

const hrpExpand = (hrp) => [...hrp].map((c) => c.charCodeAt(0) >> 5)
  .concat([0], [...hrp].map((c) => c.charCodeAt(0) & 31));

function convertBits(data, from, to) {
  let acc = 0, bits = 0;
  const out = [];
  const maxv = (1 << to) - 1;
  for (const v of data) {
    acc = (acc << from) | v;
    bits += from;
    while (bits >= to) { bits -= to; out.push((acc >> bits) & maxv); }
  }
  if (bits) out.push((acc << (to - bits)) & maxv);
  return out;
}

/** Segwit address: v0 uses bech32, v1+ (Taproot) uses bech32m. */
export function segwitAddress(hrp, version, program) {
  if (version < 0 || version > 16) throw new RangeError('bad witness version');
  if (program.length < 2 || program.length > 40) throw new RangeError('bad program length');
  const data = [version, ...convertBits(program, 8, 5)];
  const c = version === 0 ? BECH32_CONST : BECH32M_CONST;
  const pm = polymod(hrpExpand(hrp).concat(data, [0, 0, 0, 0, 0, 0])) ^ c;
  for (let i = 0; i < 6; i++) data.push((pm >>> (5 * (5 - i))) & 31);
  return hrp + '1' + data.map((v) => CHARSET[v]).join('');
}
