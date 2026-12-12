import { limitAssistantHistory, limitAssistantHistoryText } from './assistant-history';

describe('assistant history limits', () => {
  it('keeps messages up to and including 4000 characters unchanged', () => {
    const text = 'x'.repeat(4_000);

    expect(limitAssistantHistoryText(text)).toBe(text);
  });

  it('keeps recipe titles and measured ingredients in the send copy', () => {
    const ingredients = Array.from(
      { length: 60 },
      (_, index) =>
        `• ${index + 1} g Zutat ${index + 1} mit frischen Kräutern (Einkauf nötig: 1 g; im Vorrat: 0 g)`,
    );
    const text = [
      'Rezeptentwurf: Linsensuppe',
      'Noch nicht gespeichert',
      'Zutaten',
      ...ingredients,
      'Zubereitung',
      ...Array.from({ length: 50 }, (_, index) => `${index + 1}. `.padEnd(120, 'kochen')),
    ].join('\n');
    const history = [{ role: 'assistant' as const, text }];

    const sentHistory = limitAssistantHistory(history);

    expect(sentHistory[0]?.text.length).toBeLessThanOrEqual(4_000);
    expect(sentHistory[0]?.text).toContain('Rezeptentwurf: Linsensuppe');
    expect(sentHistory[0]?.text).toContain('• 1 g Zutat 1');
    expect(sentHistory[0]?.text).toContain('• 60 g Zutat 60');
    expect(sentHistory[0]?.text).not.toContain('Einkauf nötig:');
    expect(text.length).toBeGreaterThan(4_000);
    expect(ingredients.join('\n').length).toBeGreaterThan(4_000);
    expect(
      ingredients.map((line) => line.replace(/\s+\([^)]*\)$/, '')).join('\n').length,
    ).toBeLessThan(4_000);
    expect(history[0]?.text).toBe(text);
  });

  it('keeps both ends of a long single-line message', () => {
    const text = `Titel ${'x'.repeat(5_000)} letzte Frage?`;

    const limited = limitAssistantHistoryText(text);

    expect(limited.length).toBeLessThanOrEqual(4_000);
    expect(limited).toMatch(/^Titel /);
    expect(limited).toMatch(/letzte Frage\?$/);
  });

  it('keeps emoji intact when a cut would split their UTF-16 pair', () => {
    const start = 'a'.repeat(1_997);
    const end = 'b'.repeat(1_997);
    const text = `${start}🍚${'x'.repeat(2_000)}🍚${end}`;
    expect(limitAssistantHistoryText(text)).toBe(`${start}\n…\n${end}`);
  });
});
