/**
 * From a private key to Bitcoin keys and addresses:
 * WIF, compressed public key, P2PKH (1… / m…), P2WPKH (bc1q…) and P2TR (bc1p…).
 */
import { N, mul, liftX, pointAdd } from './secp256k1.js';
import { hash160, taggedHash } from './hash.js';
import { bigToBytes, bytesToBig, concat, base58checkEncode, segwitAddress } from './encode.js';

export const NETWORKS = Object.freeze({
  mainnet: { name: 'mainnet', p2pkh: 0x00, wif: 0x80, hrp: 'bc' },
  testnet: { name: 'testnet', p2pkh: 0x6f, wif: 0xef, hrp: 'tb' },
});

export function assertPrivateKey(d) {
  if (typeof d !== 'bigint') throw new TypeError('private key must be a BigInt');
  if (d < 1n || d >= N) throw new RangeError('private key must satisfy 1 ≤ d < n');
}

/** 33-byte compressed public key: 02/03 (parity of y) || x. */
export const compressPoint = ([x, y]) => concat(Uint8Array.of(y & 1n ? 3 : 2), bigToBytes(x));

/** Wallet Import Format, compressed-key flavour (starts with K/L on mainnet). */
export function toWIF(d, net = NETWORKS.mainnet) {
  assertPrivateKey(d);
  return base58checkEncode(concat(Uint8Array.of(net.wif), bigToBytes(d), Uint8Array.of(1)));
}

export const p2pkh = (pubBytes, net = NETWORKS.mainnet) =>
  base58checkEncode(concat(Uint8Array.of(net.p2pkh), hash160(pubBytes)));

export const p2wpkh = (pubBytes, net = NETWORKS.mainnet) =>
  segwitAddress(net.hrp, 0, hash160(pubBytes));

/**
 * BIP341/BIP86 key-path-only Taproot output key:
 * Q = lift_x(P.x) + int(tagged_hash("TapTweak", P.x))·G
 */
export function taprootOutputKey(internalX) {
  const t = bytesToBig(taggedHash('TapTweak', bigToBytes(internalX)));
  if (t >= N) throw new RangeError('tweak out of range');
  return pointAdd(liftX(internalX), mul(t));
}

export const p2trFromInternalKey = (internalX, net = NETWORKS.mainnet) =>
  segwitAddress(net.hrp, 1, bigToBytes(taprootOutputKey(internalX)[0]));

/** Everything a wallet would show for private key d. */
export function derive(d, net = NETWORKS.mainnet) {
  assertPrivateKey(d);
  const pub = mul(d);
  const pubBytes = compressPoint(pub);
  return {
    d,
    pub,
    pubBytes,
    hash160: hash160(pubBytes),
    wif: toWIF(d, net),
    p2pkh: p2pkh(pubBytes, net),
    p2wpkh: p2wpkh(pubBytes, net),
    p2tr: p2trFromInternalKey(pub[0], net),
  };
}
