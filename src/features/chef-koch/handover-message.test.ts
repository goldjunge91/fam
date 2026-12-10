import { buildHandoverMessage } from './handover-message';

describe('buildHandoverMessage', () => {
  const copy = {
    question: 'Was kann ich aus diesen Vorräten kochen?',
    items: (names: readonly string[]) => names.join(', '),
  };

  it('keeps only selected ingredient names in the user-visible message', () => {
    expect(
      buildHandoverMessage([{ name: 'Tomate' }, { name: 'Spinat' }, { name: 'Reis' }], copy),
    ).toBe('Was kann ich aus diesen Vorräten kochen?\nTomate, Spinat, Reis');
  });

  it('keeps the continue acknowledgement short', () => {
    expect(
      buildHandoverMessage(
        [{ name: 'Tomate' }],
        copy,
        'Ich möchte trotz des Hinweises damit kochen.',
      ),
    ).toBe(
      'Was kann ich aus diesen Vorräten kochen?\n' +
        'Tomate\n' +
        'Ich möchte trotz des Hinweises damit kochen.',
    );
  });
});
