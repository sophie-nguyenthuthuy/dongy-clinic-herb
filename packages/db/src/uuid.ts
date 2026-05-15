import { randomBytes } from 'node:crypto';

/**
 * RFC 9562 UUIDv7 — 48-bit Unix-ms timestamp + 74 random bits.
 * Time-ordered ids keep b-tree indexes hot on inserts.
 */
export function uuidv7(now: number = Date.now()): string {
  const rand = randomBytes(10);

  // 48-bit Unix-ms timestamp, big-endian, in bytes 0..5.
  const tsHigh16 = Math.floor(now / 0x100000000) & 0xffff;
  const tsLow32 = now >>> 0;

  const bytes = Buffer.alloc(16);
  bytes.writeUInt16BE(tsHigh16, 0);
  bytes.writeUInt32BE(tsLow32, 2);
  rand.copy(bytes, 6);

  bytes[6] = (bytes[6]! & 0x0f) | 0x70;

  bytes[8] = (bytes[8]! & 0x3f) | 0x80;

  const hex = bytes.toString('hex');
  return (
    hex.substring(0, 8) +
    '-' +
    hex.substring(8, 12) +
    '-' +
    hex.substring(12, 16) +
    '-' +
    hex.substring(16, 20) +
    '-' +
    hex.substring(20, 32)
  );
}
