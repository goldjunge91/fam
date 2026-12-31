import { parseGermanReceipt } from './domain/parser';
import { normalizeInput } from './domain/parser/input';
import type { ReceiptOcrLine } from './native';
import {
  applyNameReadings,
  type ColumnReadings,
  locateReceiptNames,
} from './receipt-name-consensus';

const box = { x: 0.12, y: 0.1, width: 0.43, height: 0.02 };
const reading = (text: string, y = 0.1): ReceiptOcrLine => ({
  text,
  confidence: null,
  boundingBox: { ...box, y },
});
const scan = (...labels: string[]) => labels.map((text) => [reading(text)]);
const sample = [reading('Bio Linsen 1,69')];
const original = parseGermanReceipt(sample);
const layout = normalizeInput(sample);
function check(
  name: string,
  options: Partial<ColumnReadings>,
  line = name + ' 1,69',
  raw = name,
  duplicate?: string,
) {
  const item = { ...original.items[0], sourceLineIndex: 0, name, needsReview: true };
  const draft = {
    ...original,
    items: [item, ...(duplicate ? [{ ...item, name: duplicate }] : [])],
  };
  const source = { ...original, items: [{ ...item, name: raw }, ...draft.items.slice(1)] };
  const result = applyNameReadings(
    draft,
    source,
    [{ ...layout[0], text: line }],
    [box],
    { whole: [], sections: [] },
    { ml: [], flat: [], enhanced: [], literal: [], corrected: [], ...options },
  );
  const changed = result.items[0];
  expect(changed).toEqual({ ...item, name: changed.name });
  return changed.name;
}
describe('supplementary receipt name readings', () => {
  it('requires an unambiguous original word span', () => {
    const text = 'Bio Linsen';
    const line = {
      ...reading(text),
      elements: [
        { text: 'Bio', boundingBox: box },
        { text: 'Linsen', boundingBox: box },
      ],
    };
    const page = { whole: [line], sections: [] };
    expect(locateReceiptNames(original, layout, page)[0]).toMatchObject({ x: box.x, y: box.y });
    expect(locateReceiptNames(original, layout, { ...page, whole: [line, line] })).toEqual([
      undefined,
    ]);
  });
  it('requires a majority and a literal reading, excluding adjacent rows and codes', () => {
    const label = 'BIO LINSEN';
    const votes = scan('42 ' + label, label, label, label);
    expect(check('BIO LINSFN', { literal: votes })).toBe(label);
    expect(check('BIO LINSFN', { corrected: votes })).toBe('BIO LINSFN');
    expect(check('BIO LINSFN', { literal: [...votes.slice(1), [reading(label, 0.14)]] })).toBe(
      'BIO LINSFN',
    );
    expect(
      check('BIO LINSFN', {
        literal: [...votes, ...scan('BIO LINSFN', 'BIO LINSFN', 'BIO LINSFN', 'BIO LINSFN')],
      }),
    ).toBe('BIO LINSFN');
    expect(check('MÜSLI', { literal: scan('MUSLI', 'MUSLI', 'MUSLI', 'MUSLI') })).toBe('MÜSLI');
  });
  it('uses a visible final word without changing the prefix or borrowing another quantity', () => {
    const options = { sizes: new Map([[box, ['Bio. Saft 1l']]]) };
    expect(check('Bio.Saft 11', options)).toBe('Bio.Saft 1l');
    expect(check('Bio.Saft 21', options)).toBe('Bio.Saft 21');
    expect(check('Bio.Saft 11', {})).toBe('Bio.Saft 11');
    expect(check('Bio.Milch 11', options)).toBe('Bio.Milch 11');
  });
  it('distinguishes narrow letters using independent scales', () => {
    expect(check('Blrne', { flat: scan('Birne', 'Birne') })).toBe('Birne');
    expect(check('Blrne', { flat: scan('Birne') })).toBe('Blrne');
  });
  it('requires a visible unit on the same row and keeps the separate price', () => {
    expect(check('Saft', { ml: scan('Saft 0,51', 'Saft 0,5l') }, 'Saft 0,51 1,69 A')).toBe(
      'Saft 0,5l',
    );
    expect(check('Saft', { ml: scan('Saft 0,51', 'Saft 0,5l') }, 'Saft 0,51 A')).toBe('Saft');
    expect(check('Saft 0,331', { enhanced: scan('Saft 0,331', 'Saft 0,33l') })).toBe('Saft 0,33l');
    expect(check('Saft 0,331', { enhanced: scan('Saft 0,331') })).toBe('Saft 0,331');
  });
  it('requires a matching reading on the damaged line even for repeated items', () => {
    expect(check('Mano', { enhanced: scan('Mango') }, 'Ma go 1,69', 'Ma go', 'Mango')).toBe('Mano');
    expect(check('Mago', { enhanced: scan('Mango') }, 'Ma go 1,69', 'Ma go', 'Mango')).toBe(
      'Mango',
    );
    expect(check('Mago', {}, 'Ma go 1,69', 'Ma go', 'Mango')).toBe('Mago');
  });
  it('separates a letter attached to the amount only with multiple readings', () => {
    const options = { literal: scan('Bio Reis', 'Bio Reis') };
    expect(
      check('Bio Reis E', { literal: scan('20 Bio Reis €1,69', 'Bio Reis') }, 'Bio Reis E1,6'),
    ).toBe('Bio Reis');
    expect(check('Bio Reis E', options, 'Bio Reis E1,69')).toBe('Bio Reis');
    expect(check('Bio Reis E', options, 'Bio Reis E 1,69')).toBe('Bio Reis E');
  });
});
