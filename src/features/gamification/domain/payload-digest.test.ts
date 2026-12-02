import {
  cloneJsonObject,
  cloneJsonPayload,
  createPayloadDigest,
  isPayloadDigest,
  PayloadValidationError,
} from './payload-digest';

describe('payload digest', () => {
  it('clones and freezes supported JSON values', () => {
    const source = { nested: [1, null, { ok: true }] };
    const cloned = cloneJsonObject(source);

    expect(cloned).toEqual({ nested: [1, null, { ok: true }] });
    expect(Object.isFrozen(cloned)).toBe(true);
    expect(Object.isFrozen(cloned.nested)).toBe(true);
    expect(cloneJsonPayload(null)).toBeNull();
    expect(cloneJsonPayload(false)).toBe(false);
  });

  it('rejects unsupported values, cycles, non-JSON objects and non-object roots', () => {
    expect(() => cloneJsonPayload(Number.NaN)).toThrow(PayloadValidationError);
    expect(() => cloneJsonPayload(undefined)).toThrow('nicht unterstützten Wert');
    expect(() => cloneJsonPayload(new Date())).toThrow('nicht unterstütztes Objekt');
    const circular: { child?: unknown } = {};
    circular.child = circular;
    expect(() => cloneJsonPayload(circular)).toThrow('zyklische Referenz');
    expect(() => cloneJsonObject([])).toThrow('muss ein JSON-Objekt sein');
  });

  it('canonicalizes object key order and validates digest strings', () => {
    const digest = createPayloadDigest({ z: 1, a: ['stable'] });

    expect(digest).toBe(createPayloadDigest({ a: ['stable'], z: 1 }));
    expect(isPayloadDigest(digest)).toBe(true);
    expect(isPayloadDigest('sha256:ABC')).toBe(false);
    expect(isPayloadDigest(null)).toBe(false);
  });
});
