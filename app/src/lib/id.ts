/**
 * Review finding #6: local seed ids like `user-jonathan` / `purchase-today` are not valid
 * UUIDs, while the Supabase schema's id/foreign-key columns are `uuid`
 * (supabase/migrations/0001_init.sql). `deterministicId()` derives a stable RFC 4122 v5
 * UUID from a fixed namespace + a readable name, so the same readable name always maps to
 * the same UUID (seed data stays reproducible and FK-correct across reset) while the
 * readable name itself stays visible in the source as this function's input — no separate
 * lookup table is needed to know what a given UUID "means". `sku_id` is deliberately left
 * alone: it is a `text` primary key in the schema (shelf_life_reference.sku_id), not `uuid`.
 *
 * Implemented as a small pure-JS SHA-1 (RFC 4122 v5 is SHA-1-based) instead of a new
 * dependency or the async Web Crypto API, because seed data is built synchronously
 * (src/data/seed/buildSeed.ts) and runs in both the browser and the Vitest/node test
 * environment. Correctness is pinned by a known UUIDv5 test vector in id.test.ts.
 */

const NAMESPACE = '6f1d6e2a-6e2e-4b7b-9f2e-2a7a6a2e5f3a';

function rotl32(x: number, n: number): number {
  return ((x << n) | (x >>> (32 - n))) >>> 0;
}

/** Pure-JS SHA-1, returning the 20-byte digest as an array of byte values (0-255). */
function sha1(bytes: number[]): number[] {
  let h0 = 0x67452301 >>> 0;
  let h1 = 0xefcdab89 >>> 0;
  let h2 = 0x98badcfe >>> 0;
  let h3 = 0x10325476 >>> 0;
  let h4 = 0xc3d2e1f0 >>> 0;

  const bitLen = bytes.length * 8;
  const msg = bytes.slice();
  msg.push(0x80);
  while (msg.length % 64 !== 56) msg.push(0);
  // 64-bit big-endian bit length. bitLen is always far below Number.MAX_SAFE_INTEGER here
  // (seed id strings are short), so plain division is exact — no BigInt needed.
  for (let i = 7; i >= 0; i--) {
    msg.push(Math.floor(bitLen / Math.pow(2, 8 * i)) & 0xff);
  }

  for (let chunkStart = 0; chunkStart < msg.length; chunkStart += 64) {
    const w = new Array<number>(80).fill(0);
    for (let i = 0; i < 16; i++) {
      const o = chunkStart + i * 4;
      w[i] = ((msg[o] << 24) | (msg[o + 1] << 16) | (msg[o + 2] << 8) | msg[o + 3]) >>> 0;
    }
    for (let i = 16; i < 80; i++) {
      w[i] = rotl32(w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16], 1);
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;

    for (let i = 0; i < 80; i++) {
      let f: number;
      let k: number;
      if (i < 20) {
        f = (b & c) | (~b & d);
        k = 0x5a827999;
      } else if (i < 40) {
        f = b ^ c ^ d;
        k = 0x6ed9eba1;
      } else if (i < 60) {
        f = (b & c) | (b & d) | (c & d);
        k = 0x8f1bbcdc;
      } else {
        f = b ^ c ^ d;
        k = 0xca62c1d6;
      }
      const temp = (rotl32(a, 5) + (f >>> 0) + e + k + w[i]) >>> 0;
      e = d;
      d = c;
      c = rotl32(b, 30);
      b = a;
      a = temp;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
  }

  const out: number[] = [];
  for (const h of [h0, h1, h2, h3, h4]) {
    out.push((h >>> 24) & 0xff, (h >>> 16) & 0xff, (h >>> 8) & 0xff, h & 0xff);
  }
  return out;
}

function uuidToBytes(uuid: string): number[] {
  const hex = uuid.replace(/-/g, '');
  const bytes: number[] = [];
  for (let i = 0; i < hex.length; i += 2) {
    bytes.push(parseInt(hex.slice(i, i + 2), 16));
  }
  return bytes;
}

function bytesToUuid(bytes: number[]): string {
  const hex = bytes.map((b) => b.toString(16).padStart(2, '0'));
  return [
    hex.slice(0, 4).join(''),
    hex.slice(4, 6).join(''),
    hex.slice(6, 8).join(''),
    hex.slice(8, 10).join(''),
    hex.slice(10, 16).join(''),
  ].join('-');
}

/** RFC 4122 §4.3 UUID v5 (namespace + name, SHA-1 based). Exported for the test vector check. */
export function uuidv5(name: string, namespace: string = NAMESPACE): string {
  const nameBytes = Array.from(new TextEncoder().encode(name));
  const digest = sha1([...uuidToBytes(namespace), ...nameBytes]);
  const uuidBytes = digest.slice(0, 16);
  uuidBytes[6] = (uuidBytes[6] & 0x0f) | 0x50; // version 5
  uuidBytes[8] = (uuidBytes[8] & 0x3f) | 0x80; // RFC 4122 variant
  return bytesToUuid(uuidBytes);
}

/** A stable, valid UUID derived from a readable seed-data name (see file doc comment). */
export function deterministicId(name: string): string {
  return uuidv5(name, NAMESPACE);
}

/** RFC 4122 UUID shape, any version/variant — used by tests to assert "is actually a UUID". */
export const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
