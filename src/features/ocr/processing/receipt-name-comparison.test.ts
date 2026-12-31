import { parseGermanReceipt } from './domain/parser';
import { normalizeInput } from './domain/parser/input';
import type { ReceiptOcrLine } from './native';
import {
  compareReceiptNames,
  receiptColumnPlan,
  receiptNameTargets,
} from './receipt-name-comparison';

function reading(text: string, x: number[], y = 0.1): ReceiptOcrLine {
  return {
    text,
    confidence: 0.98,
    boundingBox: { x: 0.12, y, width: 0.43, height: 0.02 },
    elements: text
      .split(' ')
      .map((word, i) => ({ text: word, boundingBox: { x: x[i], y, width: 0.09, height: 0.02 } })),
  };
}
const whole = reading('Bio Linsen', [0.12, 0.46]);
const richer = reading('Bio rote Linsen', [0.12, 0.27, 0.46]);
const price = {
  text: '1,69',
  confidence: 0.95,
  boundingBox: { x: 0.78, y: 0.1, width: 0.1, height: 0.02 },
};
const lines = [whole, price];
const layout = normalizeInput(lines);
const items = parseGermanReceipt(lines).items;
function compare(sections: ReceiptOcrLine[], source = whole) {
  return compareReceiptNames(items, layout, [{ whole: [source], sections }]);
}
describe('receipt name evidence', () => {
  it('distinguishes overlapping slanted rows by the closest printed words and refuses ties', () => {
    const source = reading('Bio Saft', [0.12, 0.25], 0.2);
    const extended = reading('Bio Saft I', [0.12, 0.25, 0.37], 0.2);
    if (extended.elements) extended.elements[2].boundingBox.width = 0.01;
    const rows = [0.178, 0.199].map((y, index) => ({
      ...layout[0],
      index,
      priceFragment: { box: price.boundingBox, text: price.text },
      boundingBox: { x: 0.12, y, width: 0.76, height: 0.044 },
    }));
    const batch = ['Bio Mehl', source.text].map((name, sourceLineIndex) => ({
      ...items[0],
      name,
      sourceLineIndex,
    }));
    const choose = (y: number) =>
      compareReceiptNames(batch, rows, [
        {
          whole: [reading('Bio Mehl', [0.12, 0.25], y), source],
          sections: [source],
          column: { wide: [extended], wideContrast: [extended] },
        },
      ]).items[1].name;
    expect(choose(0.184)).toBe(extended.text);
    expect(choose(0.2)).toBe(source.text);
  });
  it('recovers only corroborated suffixes inside the name column', () => {
    const source = reading('Bio Saft', [0.12, 0.25]);
    const item = { ...items[0], name: source.text, needsReview: false };
    const row = { ...layout[0], priceFragment: { box: price.boundingBox, text: price.text } };
    const page = { whole: [source], sections: [source] };
    const choose = (a: string, b = a, x = 0.37) => {
      const read = (suffix: string) => reading(`Bio Saft ${suffix}`, [0.12, 0.25, x]);
      return compareReceiptNames(
        [item],
        [row],
        [{ ...page, column: { wide: [read(a)], wideContrast: [read(b)] } }],
      ).items[0];
    };
    expect(receiptColumnPlan([item], [row], page, 0).passes.has('wide')).toBe(true);
    expect(choose('0,7l')).toEqual({ ...item, name: 'Bio Saft 0,7l', needsReview: true });
    expect(choose('I').name).toBe('Bio Saft I');
    expect(choose('A').name).toBe(source.text);
    expect(choose('2,99').name).toBe(source.text);
    expect(choose('0,7l', '0,3l')).toEqual({ ...item, needsReview: true });
    expect(choose('0,7l', '0,3l', 0.71)).toEqual(item);
  });

  it('uses the entire package reading and preserves conflicting digits or labels', () => {
    const read = (name: string) => reading(name, [0.12, 0.27, 0.4]);
    const source = read('Bio SaFT 250nl');
    const choose = (a: string, b: string) =>
      compareReceiptNames([{ ...items[0], name: source.text }], layout, [
        {
          whole: [source],
          sections: [source],
          column: { wide: [read(a)], wideContrast: [read(b)] },
        },
      ]).items[0].name;
    expect(choose('Bio Saft 250n1', 'Bio Saft 250ml')).toBe('Bio Saft 250ml');
    expect(choose('Bio Saft 250ml', 'Bio Saft 250ml')).toBe('Bio Saft 250ml');
    expect(choose('Bio Saft 2500l', 'Bio Saft 250ml')).toBe(source.text);
    expect(choose('Bio Saft 250n1', 'Bio Saft 350ml')).toBe(source.text);
    expect(choose('Bio SaFT 250n1', 'Bio Saft 250ml')).toBe(source.text);
    expect(choose('Bio Saft 250cl', 'Bio Saft 250ml')).toBe(source.text);
  });

  it('requires a corroborated, measured gap before selecting a separated abbreviation', () => {
    const source = reading('Bio.Reis.', [0.12]);
    if (source.elements) source.elements[0].boundingBox.width = 0.21;
    const choose = (x: number, large: ReceiptOcrLine[]) =>
      compareReceiptNames([{ ...items[0], name: source.text }], layout, [
        {
          whole: [source],
          sections: [source],
          column: { wide: [reading('Bio .Reis.', [0.12, x])], large },
        },
      ]).items[0].name;
    const witness = reading('Bio .Reis', [0.12, 0.234]);
    expect(choose(0.234, [witness])).toBe('Bio .Reis.');
    expect(choose(0.234, [])).toBe(source.text);
    expect(choose(0.212, [witness])).toBe(source.text);
  });
  it('uses the complete observed abbreviation only when punctuation fits the gap', () => {
    const source = reading('Bio. Reis', [0.12, 0.214]);
    const joined = reading('Bio.Reis', [0.12]);
    if (joined.elements) joined.elements[0].boundingBox.width = 0.184;
    const input = [{ ...items[0], name: source.text, needsReview: false }];
    const choose = (line: ReceiptOcrLine, large: ReceiptOcrLine[]) =>
      compareReceiptNames(input, layout, [{ whole: [line], sections: [line], column: { large } }])
        .items[0];
    expect(choose(source, [joined])).toEqual({ ...input[0], name: joined.text, needsReview: true });
    expect(choose(source, [])).toEqual({ ...input[0], needsReview: true });
    expect(choose(source, [joined, joined]).name).toBe(source.text);
    expect(choose(source, [{ ...joined, text: 'Bio.Reize' }]).name).toBe(source.text);
    expect(choose(reading(source.text, [0.12, 0.245]), [joined]).name).toBe(source.text);
  });

  it('marks a disputed split in a column without inventing spaces', () => {
    const source = reading('Bio.Reis', [0.12]);
    if (source.elements) source.elements[0].boundingBox.width = 0.21;
    const input = [{ ...items[0], name: source.text, needsReview: false }];
    const page = { whole: [source], sections: [source] };
    expect(receiptColumnPlan(input, layout, page, 0).passes.has('large')).toBe(true);
    const result = compareReceiptNames(input, layout, [
      { ...page, column: { large: [reading('Bio. Reis', [0.12, 0.24])] } },
    ]);
    expect(result.items[0]).toEqual({ ...input[0], needsReview: true });
    const dotted = reading('Bio.Reis.', [0.12]);
    if (dotted.elements) dotted.elements[0].boundingBox.width = 0.21;
    expect(
      compareReceiptNames([{ ...input[0], name: dotted.text }], layout, [
        {
          whole: [dotted],
          sections: [dotted],
          column: { large: [reading('Bio .Reis', [0.12, 0.24])] },
        },
      ]).items[0],
    ).toEqual({ ...input[0], name: dotted.text, needsReview: true });
  });

  it('respects a separate dotted abbreviation unless its boxes overlap', () => {
    const joined = reading('Bio.Reis', [0.12]);
    if (joined.elements) joined.elements[0].boundingBox.width = 0.18;
    const choose = (x: number) => {
      const source = reading('Bio .Reis', [0.12, x]);
      return compareReceiptNames([{ ...items[0], name: source.text }], layout, [
        {
          whole: [source],
          sections: [joined],
          retry: [source],
          retryRows: new Set([0]),
          column: { small: [joined] },
        },
      ]).items[0].name;
    };
    expect(choose(0.214)).toBe('Bio .Reis');
    expect(choose(0.207)).toBe('Bio.Reis');
  });

  it('accepts a printed accent only with a second aligned witness and an exact whole word', () => {
    const source = reading('GEMUSE', [0.12]);
    const correct = reading('GEMÜSE', [0.12]);
    const select = (large: ReceiptOcrLine, small = correct) =>
      compareReceiptNames([{ ...items[0], name: source.text }], layout, [
        {
          whole: [source],
          sections: [source],
          column: { large: [large], small: [small] },
        },
      ]).items[0].name;
    expect(select(reading('GEIMÜSE', [0.12]))).toBe(correct.text);
    expect(select(reading('GEMÜSE', [0.12]))).toBe(correct.text);
    expect(select(reading('GEMÜSESAFT', [0.12]))).toBe(source.text);
    expect(select(source)).toBe(source.text);
    expect(select(reading('GEMÜSE', [0.12], 0.3))).toBe(source.text);
    expect(select(reading('GEIMÜSE', [0.12]), reading('GEIMÜSE', [0.12]))).toBe(source.text);
  });
  it('preserves the original spaces and punctuation inside the printed name', () => {
    const name = 'Bio  Linsen, rot';
    const printed = { ...reading('Bio Linsen, rot', [0.12, 0.26, 0.46]), text: name };
    const input = [printed, price];
    const parsed = parseGermanReceipt(input).items;
    expect(parsed[0].name).toBe(name);
    expect(parseGermanReceipt(`${name} 1,69`).items[0].name).toBe(name);
    const result = compareReceiptNames(parsed, normalizeInput(input), [
      { whole: [printed], sections: [printed] },
    ]);
    expect(result.alternatives).toEqual([[name]]);
  });

  it.each([
    ['Bio Tom.', 'Bio Tom', true],
    ['Milch 1l', 'Milch 11', true],
    ['Milch 2L', 'Milch 21', true],
    ['Milch 2L', 'Milch 11', false],
    ['Milch 1l', 'Milch 1', false],
    ['Bio Mais.', 'Bio Mais,', true],
  ])('checks repeated readings of %s against %s', (after, before, accept) => {
    const source = reading(before, [0.12, 0.31]);
    const candidate = reading(after, [0.12, 0.31]);
    const input = [{ ...items[0], name: before }];
    const choose = (retry: ReceiptOcrLine[]) =>
      compareReceiptNames(input, layout, [
        { whole: [source], sections: [candidate], retry, retryRows: new Set([0]) },
      ]).items[0];
    expect(choose([]).name).toBe(before);
    expect(choose([source]).name).toBe(before);
    expect(choose([candidate]).name).toBe(accept ? after : before);
    expect(choose([candidate]).lineTotalCents).toBe(input[0].lineTotalCents);
  });
  it('skips an isolated scan after three identical readings of a printed size', () => {
    const source = reading('Milch 1l', [0.12, 0.31]);
    const input = [{ ...items[0], name: source.text }];
    const page = { whole: [source], sections: [source], retry: [source], retryRows: new Set([0]) };
    expect(receiptNameTargets(input, layout, page, 0)).toEqual([]);
    expect(receiptNameTargets(input, layout, { ...page, retry: [] }, 0)).toHaveLength(1);
  });
  it('only accepts an observed word in a real gap and preserves the price path', () => {
    const result = compare([richer]);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      name: 'Bio Linsen',
      needsReview: false,
      lineTotalCents: { value: 169 },
    });
    expect(result.items).toEqual([{ ...items[0], name: richer.text, needsReview: true }]);
    expect(result.stats).toEqual({
      wholeWords: 2,
      sectionWords: 3,
      paired: 1,
      conflicts: 0,
      replaced: 1,
    });
  });
  it('keeps missing evidence and other pages out of the comparison', () => {
    expect(compare([{ ...richer, elements: undefined }]).items).toEqual(items);
    expect(compare([richer], { ...whole, elements: undefined }).items).toEqual(items);
    expect(
      compareReceiptNames(
        items,
        layout.map((row) => ({ ...row, pageIndex: 1 })),
        [{ whole: [whole], sections: [richer] }],
      ).items,
    ).toEqual(items);
    expect(compare([whole, whole]).items).toEqual(items);
  });
  it('flags conflicting letters, overlapping words, competing candidates and numbers', () => {
    for (const variants of [
      [reading('Bio Limsen', [0.12, 0.46])],
      [reading('Bio rote Linsen', [0.12, 0.16, 0.46])],
      [richer, whole],
      [reading('Bio 200g Linsen', [0.12, 0.27, 0.46])],
    ]) {
      expect(compare(variants).items).toEqual([{ ...items[0], needsReview: true }]);
    }
  });
  it('does not use a word shared by two overlapping rows', () => {
    const [item] = items;
    const adjacent = { ...layout[0], index: 1 };
    const result = compareReceiptNames(
      [item, { ...item, sourceLineIndex: 1 }],
      [layout[0], adjacent],
      [{ whole: [whole], sections: [richer] }],
    );
    expect(result.items.map((row) => [row.name, row.needsReview])).toEqual([
      [item.name, true],
      [item.name, true],
    ]);
    expect(result.stats.replaced).toBe(0);
  });

  it('distinguishes overlapping row envelopes by the nearest vertical centre', () => {
    const source = reading('Rapsö1', [0.12], 0.109);
    const clear = reading('Rapsöl', [0.12], 0.109);
    const item = { ...items[0], name: source.text };
    const box = { ...whole.boundingBox, height: 0.03 };
    const choose = (y: number) =>
      compareReceiptNames(
        [item, { ...items[0], sourceLineIndex: 1 }],
        [
          { ...layout[0], boundingBox: box },
          { ...layout[0], index: 1, boundingBox: { ...box, y } },
        ],
        [{ whole: [source], sections: [clear], retryRows: new Set([0]), retry: [clear] }],
      ).items[0];
    expect(choose(0.118).name).toBe(clear.text);
    expect(choose(0.105).name).toBe(source.text);
  });

  it('joins tight fragments only with a spatially supported reading', () => {
    const source = reading('Butter milch', [0.12, 0.22]);
    const combined = reading('Buttermilch', [0.12]);
    combined.elements?.forEach((word) => {
      word.boundingBox.width = 0.19;
    });
    const item = { ...items[0], name: source.text, needsReview: true };
    const select = (line: ReceiptOcrLine) =>
      compareReceiptNames([item], layout, [{ whole: [line], sections: [combined] }]).items[0];
    expect(select(source)).toEqual({ ...item, name: 'Buttermilch' });
    expect(select(reading('Butter milch', [0.12, 0.26]))).toEqual(item);
  });

  it('never invents a joined name when all readings and only a price warning support the split', () => {
    const source = reading('Quark mager', [0.12, 0.211]);
    const item = {
      ...items[0],
      name: source.text,
      needsReview: true,
      lineTotalCents: { ...items[0].lineTotalCents, needsReview: true },
    };
    const result = compareReceiptNames([item], layout, [{ whole: [source], sections: [source] }]);
    expect(result.items).toEqual([item]);
  });

  it('checks all alternatives before joining words and scopes the extra pass to requested rows', () => {
    const source = reading('Butter milch', [0.12, 0.22]);
    const merged = reading('Buttermilch', [0.12]);
    if (merged.elements) merged.elements[0].boundingBox.width = 0.19;
    const item = { ...items[0], name: source.text };
    const select = (sections: ReceiptOcrLine[], retry: ReceiptOcrLine[], retryRows: number[]) =>
      compareReceiptNames([item], layout, [
        { whole: [source], sections, retry, retryRows: new Set(retryRows) },
      ]).items[0];
    const other = reading('Butter mild', [0.12, 0.22]);
    expect(select([merged], [other], [0])).toEqual({ ...item, needsReview: true });
    expect(select([other], [merged], [0])).toEqual({ ...item, needsReview: true });
    expect(select([source], [merged], [1])).toEqual(item);
  });

  it('separates a letter from a digit only with an aligned alternative', () => {
    const damaged = reading('Rapsö1', [0.12]);
    const clear = reading('Rapsöl', [0.12]);
    const item = { ...items[0], name: damaged.text, needsReview: true };
    const select = (retry: ReceiptOcrLine[]) =>
      compareReceiptNames([item], layout, [
        { whole: [damaged], sections: [clear], retry, retryRows: new Set([0]) },
      ]).items[0];
    expect(select([clear])).toEqual({ ...item, name: clear.text });
    expect(select([])).toEqual(item);
    expect(select([reading('Rapsöl', [0.12], 0.25)])).toEqual(item);
  });

  it('never builds a brand from other items without an aligned reading on this row', () => {
    const source = reading('K8K Milch', [0.12, 0.28]);
    const item = { ...items[0], name: source.text, needsReview: true };
    const peers = ['K&K Quark', 'K&K Butter'].map((name, index) => ({
      ...item,
      name,
      sourceLineIndex: index + 1,
    }));
    const select = (pageIndex: number) =>
      compareReceiptNames(
        [item, ...peers],
        [
          layout[0],
          { ...layout[0], index: 1, boundingBox: undefined },
          { ...layout[0], index: 2, pageIndex, boundingBox: undefined },
        ],
        [{ whole: [source], sections: [] }],
      ).items[0];
    expect(select(0)).toEqual(item);
    expect(select(1)).toEqual(item);
  });

  it('keeps a tax letter and separate numbers in the price column out of the name', () => {
    const source = reading('Käse', [0.12]);
    const item = { ...items[0], name: source.text, needsReview: true };
    const priceFragment = { box: { ...price.boundingBox, x: 0.72, width: 0.18 }, text: 'A1,69' };
    const row = { ...layout[0], text: 'Käse A1,69', priceFragment };
    const alt = reading('Käse A 1,69', [0.12, 0.73, 0.82]);
    alt.boundingBox.width = 0.8;
    expect(
      compareReceiptNames([item], [row], [{ whole: [source], sections: [alt] }]).items,
    ).toEqual([item]);
    const second = { ...row, text: 'Käse 0,71 1,69' };
    const unit = reading('Käse 0,7l', [0.12, 0.73]);
    unit.boundingBox.width = 0.8;
    expect(
      compareReceiptNames([item], [second], [{ whole: [source], sections: [unit] }]).items,
    ).toEqual([item]);
  });

  it('does not request another name reading merely because the price is uncertain', () => {
    const page = { whole: [whole], sections: [whole] };
    expect(receiptNameTargets([{ ...items[0], needsReview: true }], layout, page, 0)).toEqual([]);
    expect(receiptNameTargets(items, layout, { ...page, sections: [richer] }, 0)).toHaveLength(1);
    expect(receiptNameTargets(items, layout, { ...page, sections: [] }, 1)).toEqual([]);
  });

  it('leaves the source in place when only a retry contradicts an agreeing section', () => {
    const source = reading('Butter milch', [0.12, 0.22]);
    const combined = reading('Buttermilch', [0.12]);
    if (combined.elements) combined.elements[0].boundingBox.width = 0.19;
    const item = { ...items[0], name: source.text };
    const chosen = compareReceiptNames([item], layout, [
      { whole: [source], sections: [source], retry: [combined], retryRows: new Set([0]) },
    ]);
    expect(chosen.items[0]).toEqual({ ...item, needsReview: true });
  });

  it('uses the single observed join across a narrow gap even if the source recurs', () => {
    const source = reading('Kokos milch', [0.12, 0.213]);
    const merged = reading('Kokosmilch', [0.12]);
    if (merged.elements) merged.elements[0].boundingBox.width = 0.183;
    const item = { ...items[0], name: source.text };
    const choose = (sections: ReceiptOcrLine[], retry: ReceiptOcrLine[]) =>
      compareReceiptNames([item], layout, [
        { whole: [source], sections, retry, retryRows: new Set([0]) },
      ]).items[0];
    expect(choose([merged], [source]).name).toBe(merged.text);
    expect(choose([source], [merged]).name).toBe(merged.text);
    expect(choose([source], [source]).name).toBe(source.text);
    expect(choose([merged], [reading('Kokos mild', [0.12, 0.213])]).name).toBe(source.text);
  });

  it('uses the local word spacing only when the isolated reading confirms a join', () => {
    const choose = (start: number, isolated: boolean) => {
      const source = reading('Bio Butter milch', [0.12, start, start + 0.1]);
      const combined = reading('Bio Buttermilch', [0.12, start]);
      if (combined.elements) combined.elements[1].boundingBox.width = 0.19;
      const item = { ...items[0], name: source.text };
      return compareReceiptNames([item], layout, [
        {
          whole: [source],
          sections: [source],
          retry: [source],
          retryRows: new Set([0]),
          detail: [isolated ? combined : source],
          detailRows: new Set([0]),
        },
      ]).items[0].name;
    };
    expect(choose(0.236, true)).toBe('Bio Buttermilch');
    expect(choose(0.236, false)).toBe('Bio Butter milch');
    expect(choose(0.228, true)).toBe('Bio Butter milch');
    expect(choose(0.32, true)).toBe('Bio Butter milch');
  });

  it('requires an observed whole word and rejects conflicting changes in the second scale', () => {
    const source = reading('Rapsö1', [0.12]);
    const clear = reading('Rapsöl', [0.12]);
    const item = { ...items[0], name: source.text };
    const choose = (line: ReceiptOcrLine) =>
      compareReceiptNames([item], layout, [
        {
          whole: [source],
          sections: [clear],
          retry: [source],
          retryRows: new Set([0]),
          detail: [line],
          detailRows: new Set([0]),
        },
      ]).items[0];
    expect(choose(clear).name).toBe(clear.text);
    expect(choose(reading('Rapsöl', [0.12], 0.2)).name).toBe(source.text);
    expect(choose(reading('Rapsölm', [0.12])).name).toBe(source.text);
  });

  it('joins a dotted abbreviation only with two aligned readings and a narrow gap', () => {
    const source = reading('B.Mandel mus', [0.12, 0.214]);
    const combined = reading('B.Mandelmus', [0.12]);
    if (combined.elements) combined.elements[0].boundingBox.width = 0.184;
    const select = (line: ReceiptOcrLine, retry: ReceiptOcrLine[]) =>
      compareReceiptNames([{ ...items[0], name: line.text }], layout, [
        { whole: [line], sections: [combined], retry, retryRows: new Set([0]) },
      ]).items[0];
    expect(select(source, [combined])).toEqual({
      ...items[0],
      name: combined.text,
      needsReview: true,
    });
    expect(select(source, []).name).toBe(source.text);
    expect(select(reading(source.text, [0.12, 0.225]), [combined]).name).toBe(source.text);
  });

  it('uses a package size only when independent readings agree on the digits and unit', () => {
    const source = reading('Mehl hell. Ikg', [0.12, 0.26, 0.36]);
    const split = reading('Mehl hell. 1kg', [0.12, 0.26, 0.36]);
    const joined = reading('Mehl hell.1kg', [0.12, 0.26]);
    if (joined.elements) joined.elements[1].boundingBox.width = 0.19;
    const select = (retry: ReceiptOcrLine[], original = source) =>
      compareReceiptNames([{ ...items[0], name: original.text }], layout, [
        { whole: [original], sections: [split], retry, retryRows: new Set([0]) },
      ]).items[0];
    expect(select([joined])).toEqual({ ...items[0], name: joined.text, needsReview: true });
    expect(select([]).name).toBe(source.text);
    expect(select([reading('Mehl hell. 2kg', [0.12, 0.26, 0.36])]).name).toBe(source.text);
    expect(select([split], reading('Mehl hell. 2kg', [0.12, 0.26, 0.36])).name).toBe(
      'Mehl hell. 2kg',
    );
    expect(select([split], reading('Mehl hell. Iml', [0.12, 0.26, 0.36])).name).toBe(
      'Mehl hell. Iml',
    );
    expect(select([split], reading('Mehl hell. Ikg', [0.12, 0.29, 0.48])).name).toBe(source.text);
  });

  it('checks a case conflict with a detail pass and requires a second vote for a letter', () => {
    const source = reading('Bio Bohhen', [0.12, 0.31]);
    const noisy = reading('Bio BohhEn', [0.12, 0.31]);
    const clear = reading('Bio Bohnen', [0.12, 0.31]);
    const page = { whole: [source], sections: [noisy], retry: [clear], retryRows: new Set([0]) };
    const input = [{ ...items[0], name: source.text }];
    expect(receiptNameTargets(input, layout, page, 0)).toHaveLength(1);
    const select = (detail: ReceiptOcrLine[]) =>
      compareReceiptNames(input, layout, [{ ...page, detail, detailRows: new Set([0]) }]).items[0];
    expect(select([clear])).toEqual({ ...items[0], name: clear.text, needsReview: true });
    expect(select([]).name).toBe(source.text);
    expect(select([reading('Bio Bohnen', [0.12, 0.31], 0.4)]).name).toBe(source.text);
    expect(select([reading('Bio Bohnen', [0.12, 0.31]), clear]).name).toBe(source.text);
    expect(select([reading('Bio Bohlen', [0.12, 0.31])]).name).toBe(source.text);
  });

  it('uses the print pitch of this page to flag implausible widths without rewriting the text', () => {
    const names = [
      'Birnen',
      'Maisbrot',
      'Mandeln',
      'Weizen',
      'Kürbis',
      'Gemüse',
      'Oliven',
      'Nudeln',
      'Äpfel.',
      'Karotten',
      'Tomaten',
      'Linsen',
    ];
    const whole = names.map((name, i) => {
      const line = reading(name, [0.12], 0.1 + i * 0.05);
      if (line.elements)
        line.elements[0].boundingBox.width =
          (name.length + (i === 6 ? -1.2 : i === 7 ? 2 : i === 8 ? -1.2 : 0)) * 0.02;
      return line;
    });
    const batch = names.map((name, i) => ({ ...items[0], sourceLineIndex: i, name }));
    const rows = whole.map((line, i) => ({
      ...layout[0],
      index: i,
      boundingBox: line.boundingBox,
    }));
    const page = { whole, sections: whole };
    const plan = receiptColumnPlan(batch, rows, page, 0);
    expect([...plan.unusual]).toEqual([6, 7]);
    expect(plan.passes.size).toBe(0);
    const result = compareReceiptNames(batch, rows, [{ ...page, unusualWidths: plan.unusual }]);
    expect(result.items).toEqual(
      batch.map((item, i) => ({ ...item, needsReview: i === 6 || i === 7 })),
    );
    expect(receiptColumnPlan(batch.slice(5), rows, page, 0).unusual.size).toBe(0);
    expect(receiptColumnPlan(batch, rows, page, 1).words).toEqual([]);
  });

  it('keeps ambiguous adjacent unit strokes reviewable on the same page only', () => {
    const batch = ['Saft 0,331', 'Milch 11'].map((name, i) => ({
      ...items[0],
      name,
      sourceLineIndex: i,
    }));
    const page = { whole: [], sections: [] };
    const read = (pageIndex: number) =>
      compareReceiptNames(
        batch,
        [
          { ...layout[0], pageIndex: 0 },
          { ...layout[0], index: 1, pageIndex },
        ],
        [page, page],
      ).items[1];
    expect(read(0)).toEqual({ ...batch[1], needsReview: true });
    expect(read(1)).toEqual(batch[1]);
  });

  it('checks neighbouring strokes after rejoining an observed decimal size', () => {
    const source = reading('Saft 0, 331', [0.12, 0.26, 0.3]);
    const joined = reading('Saft 0,331', [0.12, 0.29]);
    const batch = [
      { ...items[0], name: source.text },
      { ...items[0], name: 'Milch 11', sourceLineIndex: 1 },
    ];
    const rows = [
      layout[0],
      { ...layout[0], index: 1, boundingBox: { ...whole.boundingBox, y: 0.19 } },
    ];
    const page = { whole: [source], sections: [joined], retry: [joined], retryRows: new Set([0]) };
    const result = compareReceiptNames(batch, rows, [page]).items;
    expect(result[0].name).toBe(joined.text);
    expect(result[1]).toEqual({ ...batch[1], needsReview: true });
  });

  it('flags a disputed numeric suffix only with aligned evidence and keeps the original digits', () => {
    const source = reading('Milch 11', [0.12, 0.31]);
    const input = [{ ...items[0], name: source.text }];
    const page = { whole: [source], sections: [source] };
    expect([...receiptColumnPlan(input, layout, page, 0).passes]).toEqual(['small']);
    const choose = (small: ReceiptOcrLine[]) =>
      compareReceiptNames(input, layout, [{ ...page, column: { small } }]).items[0];
    const uncertain = reading('Milch 1l', [0.12, 0.31]);
    expect(choose([uncertain])).toEqual({ ...input[0], needsReview: true });
    for (const lines of [
      [source],
      [],
      [uncertain, uncertain],
      [reading('Milch 1l', [0.12, 0.31], 0.3)],
      [reading('Reis 1l', [0.12, 0.31])],
      [reading('Milch 12', [0.12, 0.31])],
    ])
      expect(choose(lines)).toEqual(input[0]);
  });

  it('uses two aligned column passes for a letter confused with a final stroke', () => {
    const source = reading('Olivenö1', [0.12]);
    const good = reading('Olivenöl', [0.12]);
    const page = {
      whole: [source],
      sections: [reading('Oliveno1', [0.12])],
      retry: [source],
      retryRows: new Set([0]),
    };
    const input = [{ ...items[0], name: source.text }];
    expect([...receiptColumnPlan(input, layout, page, 0).passes]).toEqual(['large', 'contrast']);
    const choose = (large: ReceiptOcrLine[], contrast: ReceiptOcrLine[]) =>
      compareReceiptNames(input, layout, [{ ...page, column: { large, contrast } }]).items[0];
    expect(choose([good], [good])).toEqual({ ...input[0], name: good.text, needsReview: true });
    expect(choose([good], []).name).toBe(source.text);
    expect(choose([good], [good, good]).name).toBe(source.text);
    const wrong = reading('Olivenö2', [0.12]);
    expect(choose([wrong], [wrong]).name).toBe(source.text);
  });

  it('resolves conflicting letters only with repeated whole spellings on the same row', () => {
    const source = reading('Bio Bohhen', [0.12, 0.31]);
    const good = reading('Bio Bohnen', [0.12, 0.31]);
    const page = {
      whole: [source],
      sections: [reading('Bio Bobhen', [0.12, 0.31])],
      retry: [good],
      retryRows: new Set([0]),
    };
    const input = [{ ...items[0], name: source.text }];
    const choose = (
      large: ReceiptOcrLine[],
      small: ReceiptOcrLine[] = [],
      contrast: ReceiptOcrLine[] = [],
    ) =>
      compareReceiptNames(input, layout, [{ ...page, column: { large, small, contrast } }])
        .items[0];
    expect(choose([good])).toEqual({ ...input[0], name: good.text, needsReview: true });
    expect(choose([reading('Bio Bohnen', [0.12, 0.31], 0.5)]).name).toBe(source.text);
    expect(choose([good], page.sections, page.sections).name).toBe(source.text);
    const changed = reading('Bio Bananen', [0.12, 0.31]);
    expect(choose([changed], [changed]).name).toBe(source.text);
  });

  it('keeps duplicate names and prices anchored to separate rows', () => {
    const second = reading(whole.text, [0.12, 0.46], 0.15);
    const repeated = [
      ...lines,
      second,
      { ...price, boundingBox: { ...price.boundingBox, y: 0.15 } },
    ];
    const draft = parseGermanReceipt(repeated);
    const result = compareReceiptNames(draft.items, normalizeInput(repeated), [
      { whole: [whole, second], sections: [richer, second] },
    ]);
    expect(result.items.map((item) => item.name)).toEqual([richer.text, whole.text]);
    expect(result.items[1]).toEqual(draft.items[1]);
  });
});
