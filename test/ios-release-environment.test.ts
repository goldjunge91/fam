import { describe, expect, it } from '@jest/globals';

import { checkStoreMetadata } from '../scripts/ios-release-environment';

const locale = {
  title: 'Scrappy', description: 'Beschreibung', keywords: 'Haushalt,Essen',
  supportUrl: 'https://example.com/support', privacyPolicyUrl: 'https://example.com/privacy',
};

describe('checkStoreMetadata', () => {
  it('accepts complete German and English entries without optional promotional text', () => {
    expect(checkStoreMetadata({ apple: { info: { 'de-DE': locale, 'en-US': locale } } })).toEqual([]);
  });

  it('accepts EAS keyword arrays and still rejects empty keyword arrays', () => {
    expect(checkStoreMetadata({ apple: { info: {
      'de-DE': { ...locale, keywords: ['Vorrat', 'Einkauf'] },
      'en-US': { ...locale, keywords: ['Pantry', 'Meals'] },
    } } })).toEqual([]);
    expect(checkStoreMetadata({ apple: { info: {
      'de-DE': { ...locale, keywords: [] }, 'en-US': locale,
    } } })).toContain('de-DE: Pflichtfeld keywords fehlt.');
  });

  it('reports absent required fields and rejects non-HTTPS policy links for each locale', () => {
    expect(checkStoreMetadata({ apple: { info: { 'de-DE': { ...locale, keywords: '', supportUrl: 'http://example.com' } } } })).toEqual([
      'de-DE: Pflichtfeld keywords fehlt.', 'de-DE: supportUrl muss eine gültige HTTPS-Adresse sein.', 'en-US: Store-Eintrag fehlt.',
    ]);
  });
  it('rejects unusable support links and partial keyword lists', () => {
    const de = { ...locale, supportUrl: 'https://', keywords: ['Vorrat', '  '] };
    const en = { ...locale, keywords: ['Meals', 42] };
    expect(checkStoreMetadata({ apple: { info: { 'de-DE': de, 'en-US': en } } })).toEqual([
      'de-DE: Pflichtfeld keywords fehlt.',
      'de-DE: supportUrl muss eine gültige HTTPS-Adresse sein.',
      'en-US: Pflichtfeld keywords fehlt.',
    ]);
  });

  it('counts UTF-8 bytes including keyword separators', () => {
    const de = { ...locale, keywords: ['abc', 'ü'.repeat(48)] };
    const en = { ...locale, keywords: 'abcd,' + 'ü'.repeat(48) };
    expect(checkStoreMetadata({ apple: { info: { 'de-DE': de, 'en-US': en } } })).toEqual([
      'en-US: Keywords überschreiten 100 Byte.',
    ]);
  });
});
