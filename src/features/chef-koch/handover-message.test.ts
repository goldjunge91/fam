import { buildHandoverMessage } from './handover-message';

describe('buildHandoverMessage', () => {
  it('fragt nach Rezeptideen für genau einen Artikel', () => {
    expect(buildHandoverMessage(['Tomate'])).toBe('Was kann ich aus Tomate kochen?');
  });

  it('listet mehrere Artikel in der übergebenen Reihenfolge', () => {
    expect(buildHandoverMessage(['Tomate', 'Gurke', 'Milch'])).toBe(
      'Was kann ich aus Tomate, Gurke, Milch kochen?',
    );
  });
});
