import { createPayloadDigest } from '@/features/gamification/domain/payload-digest';

/** Derselbe Haushalt und Gruppenschlüssel ergeben auf jedem Gerät dieselbe UUIDv8. */
export function restockId(
  ...key: ['restock', string, string, number] | ['restock-feedback', string, string]
) {
  const hash = createPayloadDigest(key).slice('sha256:'.length);
  return [
    hash.slice(0, 8),
    hash.slice(8, 12),
    `8${hash.slice(13, 16)}`,
    `8${hash.slice(17, 20)}`,
    hash.slice(20, 32),
  ].join('-');
}
