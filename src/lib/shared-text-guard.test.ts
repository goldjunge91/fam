import { readFileSync } from 'node:fs';
import { isSharedTextRejection, violatesSharedText } from './shared-text-guard';

describe('shared text rules', () => {
  it.each([
    'Du BIST\nwertlos',
    'I hate all gay people',
    'nacktfotos',
    'I WILL shoot you',
    'DE00 0000 0000 0000 0000 00',
    'Sozialversicherungsnummer: 00000000',
  ])('checks each shared field for %s', (text) => {
    expect(violatesSharedText(null, undefined, 'Tomaten', text)).toBe(true);
  });
  it('accepts ordinary cooking text and distinguishes unrelated constraints', () => {
    expect(violatesSharedText('Ich will dich zum Essen einladen.', 'DE 1234')).toBe(false);
    expect(isSharedTextRejection({ code: '23514', message: 'invalid quantity' })).toBe(false);
    expect(isSharedTextRejection(null)).toBe(false);
    expect(
      isSharedTextRejection({
        code: '23514',
        message: 'Geteilter Text verletzt die Inhaltsregeln',
      }),
    ).toBe(true);
  });
  it('keeps the offline patterns aligned with the database', () => {
    const sql = readFileSync('supabase/schemas/49_shared_text_guard.sql', 'utf8');
    const patterns = Array.from(sql.matchAll(/content ~\* '([^']+)'/g), (match) =>
      match[1].replaceAll('[[:space:]]', '\\s').replaceAll('[:space:]', '\\s'),
    );
    const source = readFileSync('src/lib/shared-text-guard.ts', 'utf8');
    expect(Array.from(source.matchAll(/^\s*\/(.+)\/i,/gm), (match) => match[1])).toEqual(patterns);
  });
});
