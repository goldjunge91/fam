import { buildHandoverMessage } from './handover-message';

describe('buildHandoverMessage', () => {
  const copy = {
    question: 'Erstelle ein Rezept aus diesen Vorräten.',
    items: (names: readonly string[]) => names.join(', '),
  };

  it('keeps only selected ingredient names in the user-visible message', () => {
    expect(
      buildHandoverMessage([{ name: 'Tomate' }, { name: 'Spinat' }, { name: 'Reis' }], copy),
    ).toBe('Erstelle ein Rezept aus diesen Vorräten.\nTomate, Spinat, Reis');
  });

  it('keeps the continue acknowledgement short', () => {
    expect(
      buildHandoverMessage(
        [{ name: 'Tomate' }],
        copy,
        'Ich möchte trotz des Hinweises damit kochen.',
      ),
    ).toBe(
      'Erstelle ein Rezept aus diesen Vorräten.\n' +
        'Tomate\n' +
        'Ich möchte trotz des Hinweises damit kochen.',
    );
  });
});
