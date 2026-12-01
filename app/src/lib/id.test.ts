import { describe, expect, it } from 'vitest';
import { deterministicId, UUID_PATTERN, uuidv5 } from './id';

describe('deterministicId (review finding #6)', () => {
  it('matches the well-known RFC 4122 v5 test vector (DNS namespace + "www.example.com")', () => {
    // This is the canonical cross-implementation UUIDv5 test vector (used by Python's
    // uuid.uuid5 and the npm "uuid" package's own tests) — pins our pure-JS SHA-1/UUIDv5
    // implementation against a known-correct answer, not just internal self-consistency.
    const DNS_NAMESPACE = '6ba7b810-9dad-11d1-80b4-00c04fd430c8';
    expect(uuidv5('www.example.com', DNS_NAMESPACE)).toBe('2ed6657d-e927-568b-95e1-2665a8aea6a2');
  });

  it('is deterministic: the same readable name always produces the same UUID', () => {
    expect(deterministicId('user-jonathan')).toBe(deterministicId('user-jonathan'));
    expect(deterministicId('purchase-today')).toBe(deterministicId('purchase-today'));
  });

  it('produces a different UUID for a different readable name', () => {
    expect(deterministicId('user-jonathan')).not.toBe(deterministicId('purchase-today'));
  });

  it('always produces a validly-shaped UUID', () => {
    expect(deterministicId('user-jonathan')).toMatch(UUID_PATTERN);
    expect(deterministicId('inv-spinach')).toMatch(UUID_PATTERN);
  });

  it('sets the version-5 and RFC 4122 variant bits', () => {
    const id = deterministicId('any-seed-name');
    const groups = id.split('-');
    expect(groups[2][0]).toBe('5'); // version nibble
    expect('89ab').toContain(groups[3][0]); // variant bits
  });
});
