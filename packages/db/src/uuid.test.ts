import { describe, expect, it } from 'vitest';

import { uuidv7 } from './uuid';

describe('uuidv7', () => {
  it('matches the canonical UUID format', () => {
    const id = uuidv7();
    expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });

  it('is time-ordered when generated sequentially', () => {
    const a = uuidv7(1_700_000_000_000);
    const b = uuidv7(1_700_000_001_000);
    expect(a < b).toBe(true);
  });

  it('encodes the supplied timestamp in the first 48 bits', () => {
    const ts = 1_700_000_000_000;
    const id = uuidv7(ts);
    const tsHex = ts.toString(16).padStart(12, '0');
    const idTsHex = id.replace(/-/g, '').substring(0, 12);
    expect(idTsHex).toBe(tsHex);
  });
});
