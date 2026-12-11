import { i18n } from '@/i18n';
import { formatAmount } from './package-size';

describe('formatAmount', () => {
  it.each([
    [1, 'package', '1 Packung'],
    [2, 'packages', '2 Packungen'],
    [1, 'piece', '1 Stück'],
    [2, 'Stück', '2 Stück'],
    [1.5, 'kg', '1,5 kg'],
    [0.25, 'l', '0,25 L'],
    [2, 'portion', '2 Portionen'],
    [2, '', '2'],
    [1, 'Prise', '1 Prise'],
    [2, 'cups', '2 Tassen'],
    [1, 'tablespoon', '1 EL'],
    [0.5, 'tsp', '0,5 TL'],
    [2, 'pinches', '2 Prisen'],
  ])('formatiert %s %s als %s', (quantity, unit, expected) => {
    expect(formatAmount(quantity, unit, i18n.getFixedT('de'), 'de-DE')).toBe(expected);
  });

  it('nutzt die gewählte Sprache und deren Zahlenformat', () => {
    expect(formatAmount(1.5, 'package', i18n.getFixedT('en'), 'en-GB')).toBe('1.5 Packages');
  });
});
