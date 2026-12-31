import receiptGold from '../../../../../testbilder/receipt-gold.json';
import { REWE_RECEIPT_LINES, REWE_RECEIPT_TEXT } from './fixtures/german-receipts';
import { parseGermanReceipt, parseReceiptLines } from './parser';

function formatEuroCents(cents: number): string {
  return `${Math.floor(cents / 100)},${String(cents % 100).padStart(2, '0')}`;
}

type GoldArticleAnchor = {
  label: string;
  quantity?: number;
  unit_price_cents?: number;
  line_total_cents: number;
  tax_code: string;
};

function goldArticleLine(anchor: GoldArticleAnchor): string {
  const quantityPrefix =
    anchor.quantity !== undefined && anchor.unit_price_cents === undefined
      ? `${anchor.quantity}X `
      : '';
  const unitPrice =
    anchor.unit_price_cents === undefined
      ? ''
      : ` ${formatEuroCents(anchor.unit_price_cents)} € x ${anchor.quantity ?? 1}`;

  return `${quantityPrefix}${anchor.label}${unitPrice} ${formatEuroCents(anchor.line_total_cents)} ${anchor.tax_code}`;
}

describe('parseGermanReceipt', () => {
  it.each([
    ['Pfand 0,25 EW 0,25 x 2 0,50 B', 0],
    ['Pfand 0,25 × 0,50 B', 0],
    ['Pfand 0,25 EW 0,25 x 3 0,50 B', null],
    ['Pfand 0,15 EW 0,25 x 2 0,50 B', null],
    ['Pfand 0,25 x 0,51 B', null],
  ])('counts the printed deposit once when the rate agrees in %s', (deposit, difference) => {
    const draft = parseGermanReceipt(
      ['LIDL', 'Apfelsaft 1,29 x 2 2,58 A', deposit, 'Zu zahlen 3,08'].join('\n'),
    );
    expect(draft.items).toMatchObject([
      { name: 'Apfelsaft', quantity: 2, unitPriceCents: { value: 129 } },
    ]);
    expect(draft.excludedLines).toContainEqual(expect.objectContaining({ reason: 'deposit' }));
    expect(draft.totalCents.differenceCents).toBe(difference);
  });

  it.each([
    ['Start: 2026-09-10T15:10:39Z', '2026-09-10'],
    ['2024-02-29T23:59:59-03:00', '2024-02-29'],
    ['2026 - 12 - 29T17:29:49', '2026-12-29'],
    ['Datum 1. 2. 26 10:30', '2026-02-01'],
    ['2025-02-29T14:00:00', null],
    ['2026-05-04Tage', null],
    ['11.02.2', null],
    ['03.04.123', null],
    ['1232026-12-14T08:30', null],
  ])('validates the printed date without time zone conversion in %s', (text, date) => {
    const draft = parseGermanReceipt(['Milch 1,29', 'Summe 1,29', text].join('\n'));
    expect(draft.purchaseDate.value).toBe(date);
    expect(draft.purchaseDate.evidence).toBe(date ? text : null);
    expect(draft.purchaseDate.needsReview).toBe(true);
  });

  it('keeps street-like abbreviations inside a priced article and skips the actual street', () => {
    const draft = parseGermanReceipt(
      'Hauptstr. 15\n24103 Kiel\nEUR\nApfelstr. Zimt 0,89 x 2 1,78 A\nPfand 0,15 EW 0,15 x 2 0,30 B\nZu zahlen 2,08\nKarte 2,08',
    );
    expect(draft.items).toMatchObject([
      { name: 'Apfelstr. Zimt', quantity: 2, lineTotalCents: { value: 178 } },
    ]);
    expect(draft.totalCents.differenceCents).toBe(0);
    expect(draft.market).toMatchObject({ value: 'LIDL', needsReview: true, confidence: null });
  });

  it('requires matching receipt layout and respects a printed merchant', () => {
    const receipt =
      'EUR\nBananen 0,49 x 2 0,98 A\nBirnen 0,50 x 3 1,50 A\nZu zahlen 2,48\nKarte 2,48';
    expect(parseGermanReceipt(receipt).market.value).toBe('LIDL');
    expect(parseGermanReceipt(`REWE\n${receipt}`).market.value).toBe('REWE');
    expect(parseGermanReceipt(receipt.replace('Karte 2,48', 'Karte 2,45')).market.value).toBeNull();
    expect(parseGermanReceipt(receipt.replace('0,49 x 2 ', '')).market.value).toBeNull();
    expect(parseGermanReceipt(receipt.replace('EUR\n', '')).market.value).toBeNull();
  });

  it.each([
    ['Birnen 1,29 € x 2 2,58 AW', 'Äpfel 0,79 € x 3 2,37 A', '4,95'],
    ['Möhren 0,69 € x 2 1,38 A', 'Brot 2,19 € x 2 4,38*B', '5,76'],
  ])('suggests a cropped store header only with supporting columns for %s', (a, b, amount) => {
    const body = ['EUR', a, b, `Summe ${amount}`];
    const parse = (lines: string[]) => parseGermanReceipt(lines.join('\n')).market;
    expect(parse(body)).toMatchObject({ value: 'EDEKA', confidence: null, needsReview: true });
    expect(parse(['REWE', ...body]).value).toBe('REWE');
    expect(parse(body.slice(1)).value).toBeNull();
    expect(parse(body.map((text) => text.replace(/AW|\*B/u, 'A'))).value).toBeNull();
    expect(parse(['EUR', a, `Summe ${amount}`]).value).toBeNull();
    expect(
      parseGermanReceipt(
        body.map((text, i) => ({ text, confidence: 0.9, pageIndex: i < 2 ? 0 : 1 })),
      ).market.value,
    ).toBeNull();
  });

  it('ignores a centered unpriced heading before the currency column', () => {
    const row = (text: string, x: number, y: number, width: number) => ({
      text,
      confidence: null,
      boundingBox: { x, y, width, height: 0.03 },
    });
    const receipt = [
      row('EDEKA', 0.3, 0.01, 0.4),
      row('Kopie', 0.41, 0.1, 0.18),
      row('EUR', 0.75, 0.15, 0.1),
      row('Zwiebeln 1,29', 0.1, 0.17, 0.8),
      row('Lauch 1,19', 0.1, 0.21, 0.8),
    ];
    expect(parseGermanReceipt(receipt).items.map((it) => it.name)).toEqual(['Zwiebeln', 'Lauch']);
    receipt[1] = row('Birnen', 0.1, 0.1, 0.2);
    expect(parseGermanReceipt(receipt).items[0].name).toBe('Birnen');
  });
  it('distinguishes printed package measures from euro amounts', () => {
    const draft = parseGermanReceipt('Apfelsaft 0,75 l 1,29\nKartoffeln 2,50 kg 3,99\nGesamt 5,28');
    expect(draft.items.map((item) => [item.name, item.lineTotalCents.value])).toEqual([
      ['Apfelsaft 0,75 l', 129],
      ['Kartoffeln 2,50 kg', 399],
    ]);
    expect(draft.totalCents.differenceCents).toBe(0);
  });
  describe('article boundaries', () => {
    const line = (text: string, x: number, y: number, width: number, pageIndex = 0) => ({
      text,
      confidence: 0.94,
      pageIndex,
      boundingBox: { x, y, width, height: 0.025 },
    });

    describe('contact blocks', () => {
      it('retains the store website after a postal row and leaves an unreadable date open', () => {
        const trace = jest.fn();
        const draft = parseGermanReceipt(
          'Frischecenter\nHauptstraße 5\n24103 Kiel\nTel. 0431\nwww.edeka.de\nHaferflocken 1,29\nSumme 1,29',
          { onArticleLines: trace },
        );
        expect(draft.market).toMatchObject({ value: 'EDEKA', sourceLineIndex: 4 });
        expect(draft.items.map((item) => item.name)).toEqual(['Haferflocken']);
        expect(trace).toHaveBeenCalledWith([expect.objectContaining({ sourceLineIndex: 5 })]);
        expect(draft.purchaseDate).toMatchObject({ value: null, needsReview: true });
        expect(draft.warnings).toEqual(['missing_date']);
      });

      it.each([
        ['L I D L', 'LIDL'],
        ['E D E K A', 'EDEKA'],
      ])(
        'reads the spaced logo %s and stops at the address even above a single item',
        (logo, market) => {
          const draft = parseGermanReceipt([
            line(logo, 0.1, 0.04, 0.42),
            line('Lebensmittelhandel', 0.1, 0.08, 0.51),
            line('Hauptstr. 7', 0.1, 0.12, 0.39),
            line('D-60311 Frankfurt am Main', 0.1, 0.16, 0.52),
            line('12345 Möhren 1,99', 0.1, 0.2, 0.76),
          ]);
          expect(draft.market).toMatchObject({ value: market, evidence: logo });
          expect(draft.items.map((item) => item.name)).toEqual(['12345 Möhren']);
        },
      );

      it('keeps unpriced articles after the address and ignores brands in the body', () => {
        const draft = parseGermanReceipt(
          'Marktplatz 4\n53111 Bonn\n12345 Birnen\nREWE Bio Milch 1,29',
        );
        expect(draft.items.map((item) => item.name)).toEqual(['12345 Birnen', 'REWE Bio Milch']);
        expect(draft.market.value).toBeNull();
      });

      it('uses the following contact line when the street is missing', () => {
        const draft = parseGermanReceipt('24103 Kiel\nTel. 0431\nwww.edeka.de\nMilch 1,29');
        expect(draft.market.value).toBe('EDEKA');
        expect(draft.items.map((item) => item.name)).toEqual(['Milch']);
      });

      it('does not discard an unpriced purchase before a website', () => {
        const draft = parseGermanReceipt('Birnen\nwww.lidl.de\nSumme 2,50');
        expect(draft.items.map((item) => item.name)).toEqual(['Birnen']);
        expect(draft.market.value).toBeNull();
      });

      it('does not turn a header alone into a shopping list', () => {
        const draft = parseGermanReceipt('Lidl\nHauptstraße 8\n01067 Dresden');
        expect(draft.items).toHaveLength(0);
        expect(draft.warnings).toContain('no_items');
      });
    });

    describe('repeated unit prices', () => {
      it('counts a split quantity row once and balances the coupon separately', () => {
        const draft = parseGermanReceipt([
          line('Linsen', 0.1, 0.2, 0.25),
          line('1,25 € x 2', 0.45, 0.2, 0.2),
          line('2,50', 0.74, 0.2, 0.1),
          line('Linsen 1,25', 0.1, 0.207, 0.44),
          line('Apfelsaft 1,40', 0.1, 0.26, 0.74),
          line('Coupon -0,20', 0.1, 0.3, 0.74),
          line('Summe 3,70', 0.1, 0.38, 0.74),
        ]);
        expect(draft.items.map((item) => item.name)).toEqual(['Linsen', 'Apfelsaft']);
        expect(draft.items[0]).toMatchObject({
          quantity: 2,
          unitPriceCents: { value: 125 },
          lineTotalCents: { value: 250 },
          needsReview: true,
          sourceLineIndex: 0,
        });
        expect(draft.excludedLines.map((line) => line.reason)).toEqual(['coupon']);
        expect(draft.totalCents.differenceCents).toBe(0);
      });

      it('uses the price column for an overlapping repeated rate with unclear coupons', () => {
        const read = (y: number, width: number) =>
          parseGermanReceipt([
            line('Linsen 1,25 € x 2', 0.1, 0.2, 0.44),
            line('2,50', 0.74, 0.2, 0.1),
            line('Linsen 1,25', 0.1, y, width),
            line('Äpfel', 0.1, 0.26, 0.26),
            line('1,40', 0.74, 0.26, 0.1),
            line('Coupon', 0.1, 0.3, 0.23),
            line('Summe 3,90', 0.1, 0.37, 0.74),
          ]);
        expect(read(0.205, 0.4).items.map((item) => item.name)).toEqual(['Linsen', 'Äpfel']);
        expect(read(0.205, 0.4).totalCents.reviewReasons).toContain('ambiguous_adjustment');
        expect(read(0.205, 0.74).items).toHaveLength(3);
        expect(read(0.24, 0.4).items).toHaveLength(3);
      });

      it('checks both the subtotal and the discounted final amount', () => {
        const draft = parseGermanReceipt(
          'Kaffee 3,99 € x 2 7,98\nKaffee 3,99\nZwischensumme 7,98\nCoupon -1,00\nSumme 6,98',
        );
        expect(draft.items).toHaveLength(1);
        expect(draft.items[0]?.lineTotalCents.value).toBe(798);
        expect(draft.totalCents).toMatchObject({ value: 698, differenceCents: 0 });
      });

      it('retains the full row when the partial observation comes first', () => {
        const draft = parseGermanReceipt('Quark 0,89\nQuark 0,89 € x 3 2,67\nSumme 2,67');
        expect(draft.items).toHaveLength(1);
        expect(draft.items[0]).toMatchObject({ name: 'Quark', quantity: 3, sourceLineIndex: 1 });
      });

      it.each([
        'Quark 0,89\nSumme 3,56',
        'Quark 0,89',
        'Quark 0,89\nCoupon\nSumme 2,67',
        'Quark 0,89\nSumme 2,68',
        'Quark 0,89\nZwischensumme 3,56\nSumme 2,67',
        'Quark 0,89\nBirnen\nSumme 2,67',
        'Joghurt 0,89\nSumme 2,67',
        'Quark 0,89\nQuark 0,89 € x 3 2,67\nSumme 5,34',
      ])('keeps distinct or ambiguous observations with %s', (suffix) => {
        const draft = parseGermanReceipt(['Quark 0,89 € x 3 2,67', suffix].join('\n'));
        expect(draft.items[1]?.lineTotalCents.value).toBe(89);
      });

      it.each([
        [0.26, 0],
        [0.224, 0],
        [0.2, 1],
      ])('respects distinct rows and pages at %s/%s', (y, page) => {
        const draft = parseGermanReceipt([
          line('Käse 1,20 € x 2 2,40', 0.1, 0.2, 0.75),
          line('Käse 1,20', 0.1, y, 0.75, page),
          line('Summe 2,40', 0.1, 0.34, 0.75, page),
        ]);
        expect(draft.items).toHaveLength(2);
        expect(draft.totalCents.differenceCents).toBe(120);
      });
    });

    it('detects an isolated heading without relying on a postal code or shop', () => {
      const draft = parseGermanReceipt([
        line('Willkommen in der Markthalle', 0.32, 0.08, 0.33),
        line('6 Bio Eier 2,49', 0.08, 0.38, 0.79),
        line('REWE Bio Milch 1,29', 0.08, 0.43, 0.78),
        line('Birnen 1,99 EUR', 0.08, 0.48, 0.8),
      ]);
      expect(draft.items.map((item) => item.name)).toEqual([
        '6 Bio Eier',
        'REWE Bio Milch',
        'Birnen',
      ]);
    });

    it('keeps prices with the nearest row after a missing amount on a translated page', () => {
      const draft = parseGermanReceipt([
        line('Haferflocken', 0.56, 0.2, 0.15),
        line('1,25', 0.79, 0.2, 0.07),
        line('Birnen', 0.56, 0.232, 0.15),
        line('Kartoffeln', 0.56, 0.264, 0.15),
        line('3,49', 0.79, 0.264, 0.07),
        line('Äpfel', 0.56, 0.296, 0.15),
        line('1,99', 0.79, 0.296, 0.07),
      ]);
      expect(draft.items.map((item) => item.lineTotalCents.value)).toEqual([125, null, 349, 199]);
      expect(draft.items[1]?.needsReview).toBe(true);
    });

    it('uses the repeated vertical offset despite a missing price and a separate unit column', () => {
      const names = ['Käse', 'Haferflocken', 'Apfelsaft', 'Oliven', 'Mandeln', 'Quark'];
      const prices = ['1,23', '2,98', null, '1,89', '3,49', '0,75'];
      const draft = parseGermanReceipt(
        names.flatMap((name, i) => {
          const y = 0.1 + i * 0.035;
          const price = prices[i];
          return [
            line(name, 0.04, y, 0.24),
            ...(i === 1 ? [line('1,49 € x 2', 0.31, y, 0.16)] : []),
            ...(price ? [line(price, 0.55, y + 0.019, 0.09)] : []),
          ];
        }),
      );
      expect(draft.items.map((item) => item.lineTotalCents.value)).toEqual([
        123,
        298,
        null,
        189,
        349,
        75,
      ]);
    });

    it('uses the dominant column when a shorter column occurs further right', () => {
      const products = ['Mehl', 'Eier', 'Käse', 'Birnen', 'Mais', 'Salz', 'Milch'];
      const rows = products.flatMap((name, i) => [
        line(name, 0.04, 0.12 + i * 0.031, 0.21),
        line(`E${i + 1},15`, 0.61, 0.14 + i * 0.029, 0.11),
      ]);
      const draft = parseGermanReceipt([
        ...rows,
        line('Summe 29,05', 0.03, 0.43, 0.65),
        line('1,12', 0.84, 0.51, 0.08),
        line('2,15', 0.84, 0.55, 0.09),
      ]);
      expect(draft.items.map((item) => item.name)).toEqual(products);
      expect(draft.items.map((item) => item.lineTotalCents.value)).toEqual([
        115, 215, 315, 415, 515, 615, 715,
      ]);
    });

    it('uses overlapping price boxes and subtotal together to identify a repeated observation', () => {
      const scan = (amount: string) =>
        parseGermanReceipt([
          line('Sellerie', 0.1, 0.2, 0.32),
          line('1,15', 0.72, 0.2, 0.12),
          line('Knollensellerie', 0.19, 0.202, 0.22),
          line('1.15', 0.72, 0.202, 0.12),
          line('Mandeln', 0.1, 0.247, 0.31),
          line('2,15', 0.72, 0.247, 0.12),
          line('Milch', 0.1, 0.282, 0.31),
          line('1,10', 0.72, 0.282, 0.12),
          line(`Zwischensumme ${amount}`, 0.1, 0.349, 0.75),
        ]);
      expect(scan('4,40').items.map((item) => item.name)).toEqual(['Sellerie', 'Mandeln', 'Milch']);
      expect(scan('4,40').items[0]?.needsReview).toBe(true);
      expect(scan('5,55').items).toHaveLength(4);
    });

    it('requires a unique nearby multiplication for detached markers and rates', () => {
      const draft = parseGermanReceipt([
        line('Mehl', 0.14, 0.2, 0.3),
        line('2,20', 0.75, 0.2, 0.1),
        line('Zwiebeln', 0.14, 0.23, 0.3),
        line('4,50 §', 0.75, 0.23, 0.1),
        line('3X', 0.06, 0.247, 0.05),
        line('€1,50', 0.55, 0.215, 0.08),
        line('Käse', 0.14, 0.26, 0.3),
        line('1,25', 0.75, 0.26, 0.1),
        line('Zucker', 0.14, 0.29, 0.3),
        line('2,50', 0.75, 0.29, 0.1),
      ]);
      expect(draft.items.map((item) => item.quantity)).toEqual([null, 3, null, null]);
      expect(draft.items[1]?.unitPriceCents?.value).toBe(150);
    });

    it('uses a visible count with damaged separators only when the arithmetic proves it', () => {
      const draft = parseGermanReceipt(
        'Reis 1,20 E X 3 3,60\nMais 0,95 S 4 3,80\nMilch 1,25 E X 3 2,50\nNüsse 1,15 2,30',
      );
      expect(draft.items.map((item) => item.quantity)).toEqual([3, 4, null, null]);
      expect(draft.items[0]?.unitPriceCents?.value).toBe(120);
      expect(draft.items.every((item) => item.needsReview)).toBe(true);
    });

    it('requires an exact multiplication for joined symbols and never changes the printed price', () => {
      const draft = parseGermanReceipt('Gurken 1,19 EX 3 3,57\nKürbis 1,25 EX 4 4,75');
      expect(draft.items.map((item) => item.quantity)).toEqual([3, null]);
      expect(draft.items.map((item) => item.lineTotalCents.value)).toEqual([357, 475]);
      expect(draft.items[0]?.needsReview).toBe(true);
    });

    it('counts printed savings once while retaining coupon evidence', () => {
      const draft = parseGermanReceipt(
        [
          'Nudeln 3,50',
          'Zwischensumme 3,50',
          'Coupon -0,20',
          'Rabatt -0,45',
          'Sie haben insgesamt 0,65 gespart',
          'Summe 2,85',
        ].map((text) => ({ text, confidence: 1 })),
      );
      expect(draft.excludedLines.map((line) => line.reason)).toEqual([
        'coupon',
        'discount',
        'discount',
      ]);
      expect(draft.totalCents.needsReview).toBe(false);
    });

    it('marks a contradictory savings summary even when it balances the receipt', () => {
      const draft = parseGermanReceipt(
        [
          'Nudeln 3,50',
          'Zwischensumme 3,50',
          'Coupon -0,20',
          'Sie haben insgesamt 0,65 gespart',
          'Summe 2,85',
        ].map((text) => ({ text, confidence: 1 })),
      );
      expect(draft.totalCents).toMatchObject({
        value: 285,
        needsReview: true,
        reviewReasons: ['conflicting_savings'],
        differenceCents: null,
      });
    });

    it('ignores a coupon heading only when a priced coupon follows on the same page', () => {
      const parse = (pageIndex: number) =>
        parseGermanReceipt(
          ['Mehl 3,00', 'Coupons:', 'Coupon -0,50', 'Summe 2,50'].map((text, index) => ({
            text,
            confidence: 1,
            pageIndex: index < 2 ? 0 : pageIndex,
          })),
        );
      expect(parse(0).totalCents).toMatchObject({
        value: 250,
        needsReview: false,
        differenceCents: 0,
      });
      expect(parse(1).totalCents).toMatchObject({
        needsReview: true,
        reviewReasons: ['ambiguous_adjustment'],
      });
      expect(
        parseGermanReceipt(
          ['Birnen 1,20', 'Coupon Äpfel', 'Gesamt 1,20'].map((text) => ({ text, confidence: 1 })),
        ).totalCents.needsReview,
      ).toBe(true);
    });

    it('keeps printed totals when returns, deposits and discounts differ by one cent', () => {
      const draft = parseGermanReceipt(
        ['Wasser 3,00', 'Pfand 0,25', 'Leergut 0,15', 'Rabatt 0,10', 'Summe 2,99'].map((text) => ({
          text,
          confidence: 1,
        })),
      );
      expect(draft.totalCents).toMatchObject({
        value: 299,
        differenceCents: 1,
        reviewReasons: ['balance_difference'],
      });
      const summary = parseGermanReceipt(
        ['Reis 2,99', 'Sie haben insgesamt 0,49 gespart', 'Summe 2,50'].map((text) => ({
          text,
          confidence: 1,
        })),
      );
      expect(summary.totalCents).toMatchObject({
        value: 250,
        needsReview: false,
        differenceCents: 0,
      });
    });

    it('links separated weight and unit price only when their product matches the printed price', () => {
      const draft = parseGermanReceipt(
        'Birnen 2,10\n0,350 kg x\n6,00 €/kg\nMilch 1,29\nGesamt 3,39',
      );
      expect(draft.items).toHaveLength(2);
      expect(draft.items[0]).toMatchObject({
        name: 'Birnen',
        quantity: 0.35,
        unit: 'kg',
        unitPriceCents: { value: 600 },
      });
      const mismatch = parseGermanReceipt('Tomaten 2,99\n0,350 kg x 6,00 €/kg\nÄpfel 1,29');
      expect(mismatch.items).toHaveLength(2);
      expect(mismatch.items[0]).toMatchObject({
        name: 'Tomaten',
        quantity: null,
        needsReview: true,
      });
    });

    it('keeps repeated actual purchases and flags a geometrically overlapping double reading', () => {
      const draft = parseGermanReceipt([
        line('Mehl 1,20', 0.1, 0.12, 0.8),
        line('Reis 2,30', 0.1, 0.17, 0.8),
        line('Reis 2,30', 0.1, 0.21, 0.8),
        line('Bio fein 1,50 2,30', 0.1, 0.22, 0.8),
        line('Äpfel 3,00', 0.1, 0.25, 0.8),
        line('Zwischensumme 8,80', 0.1, 0.35, 0.8),
      ]);
      expect(draft.items.map((item) => item.name)).toEqual(['Mehl', 'Reis', 'Reis', 'Äpfel']);
      expect(draft.items[2]?.needsReview).toBe(true);
      expect(draft.items[2]?.evidence).toContain('Bio fein');
    });

    it('keeps an equidistant price unassigned', () => {
      const draft = parseGermanReceipt([
        line('Äpfel', 0.1, 0.2, 0.24),
        line('1,25', 0.64, 0.22, 0.12),
        line('Birnen', 0.1, 0.24, 0.24),
      ]);
      expect(draft.items.map((item) => item.lineTotalCents.value)).toEqual([null, null]);
    });

    it('checks quantities and reconciles discounts and deposits exactly once', () => {
      const scan = (amount: string) =>
        parseGermanReceipt(
          [
            '2 x Birnen 1,25 2,50',
            'Pfand 0,25',
            'Coupon -0,20',
            'Rabatt 0,05',
            `Summe ${amount}`,
            'Sie haben insgesamt 0,25',
            'EC-Karte 2,50',
          ].map((text) => ({ text, confidence: 1 })),
        );
      expect(scan('2,50').totalCents.needsReview).toBe(false);
      expect(scan('2,51').totalCents).toMatchObject({ value: 251, needsReview: true });
      const conflict = parseGermanReceipt([{ text: '2 x Birnen 1,25 2,45', confidence: 1 }]);
      expect(conflict.items[0]).toMatchObject({
        needsReview: true,
        lineTotalCents: { value: 245, needsReview: true },
      });
    });

    it('handles signed adjustments and a deposit added after the subtotal', () => {
      const draft = parseGermanReceipt(
        ['Apfelsaft 1,50', 'Zwischensumme 1,50', 'Pfand 0,25', 'Rabatt 0,05-', 'Gesamt 1,70'].map(
          (text) => ({ text, confidence: 1 }),
        ),
      );
      expect(draft.totalCents).toMatchObject({ value: 170, needsReview: false });
    });

    it('preserves a product name including a city and keeps uncertain quantities for review', () => {
      const draft = parseGermanReceipt(
        ['Hamburg Kaffee 4,75', '2 x 2,35', 'Apfelsaft 1,29', 'Gesamt 6,04'].map((text) => ({
          text,
          confidence: 1,
        })),
      );
      expect(draft.items[0]).toMatchObject({
        name: 'Hamburg Kaffee',
        quantity: null,
        needsReview: true,
      });
      expect(draft.items[1]).toMatchObject({
        name: 'Apfelsaft',
        lineTotalCents: { value: 129 },
        needsReview: false,
      });
    });

    it('handles a subtotal with character errors without mistaking products for totals', () => {
      const draft = parseGermanReceipt(
        'Birnen 1,00\nZwischenmahlzeit 2,00\nZwischensumxe: 3,00\nDanke für Ihren Einkauf\nGesamt 3,00',
      );
      expect(draft.items.map((item) => item.name)).toEqual(['Birnen', 'Zwischenmahlzeit']);
    });

    it('skips an isolated postal heading above the priced column', () => {
      const draft = parseGermanReceipt([
        line('50667 Köln', 0.35, 0.23, 0.28),
        line('6 Bio Eier 2,49', 0.06, 0.41, 0.8),
        line('Birnen 1,99', 0.06, 0.46, 0.8),
      ]);
      expect(draft.items.map((item) => item.name)).toEqual(['6 Bio Eier', 'Birnen']);
    });

    it.each([
      ['12345 Birnen', 0.06, 0.23, 0],
      ['12345 Birnen', 0.35, 0.37, 0],
      ['12345 Birnen', 0.35, 0.23, 1],
      ['12345 Birnen 1,49', 0.35, 0.23, 0],
    ] as const)('preserves %s at %s/%s before page %s', (text, x, y, page) => {
      const draft = parseGermanReceipt([
        line(text, x, y, 0.28),
        line('Haferflocken 0,99', 0.06, 0.41, 0.8, page),
      ]);
      expect(draft.items[0]?.name).toBe('12345 Birnen');
    });

    it('ends the item list at a misread subtotal and keeps the discounted total', () => {
      const draft = parseGermanReceipt(
        'Birnen 1,99\nZuischensumne: 1,99\nIhre Ersparnis 0,19\nZu zahlen 1,80',
      );
      expect(draft.items.map((item) => item.name)).toEqual(['Birnen']);
      expect(draft.totalCents.value).toBe(180);
    });

    it('never transfers a price by a mask and number length alone', () => {
      const draft = parseGermanReceipt(
        'Haferflocken **a******/123\nEAN 1234567890123\n1234567 Bio fein €3,99 E1.99 A E1,99 f\nBirnen 3,99\nZuischensumne: 5,98',
      );
      expect(draft.items).toHaveLength(3);
      expect(draft.items[0]?.lineTotalCents.value).toBeNull();
      expect(draft.items[1]?.needsReview).toBe(true);
    });

    it.each([
      ['1,99 A', '1,99'],
      ['1,99 A E1,99', '2,49'],
      ['1,49 A E1,99', '1,99'],
    ])('keeps masked first name separate for %s and subtotal %s', (price, subtotal) => {
      const draft = parseGermanReceipt(
        `Haferflocken **a******/123\n1234567 Birnen ${price}\nZwischensumme: ${subtotal}`,
      );
      expect(draft.items).toHaveLength(2);
    });

    it('keeps independent products and never merges across a page boundary', () => {
      const draft = parseGermanReceipt([
        line('Haferflocken **a******/123', 0.06, 0.45, 0.6),
        line('1234567 Birnen 1,99 A', 0.06, 0.1, 0.8, 1),
        line('Bananen', 0.06, 0.2, 0.4, 1),
        line('1234567 Karotten 1,49 A', 0.06, 0.3, 0.8, 1),
      ]);
      expect(draft.items).toHaveLength(4);
    });
  });

  it('extracts market, ISO date and EUR total with source evidence and confidence', () => {
    const draft = parseGermanReceipt(REWE_RECEIPT_LINES);

    expect(draft.market).toMatchObject({
      value: 'REWE',
      sourceLineIndex: 0,
      evidence: 'REWE',
      needsReview: false,
    });
    expect(draft.purchaseDate).toMatchObject({
      value: '2026-09-21',
      sourceLineIndex: 2,
      evidence: '21.09.2026 14:32',
      needsReview: false,
    });
    expect(draft.totalCents).toMatchObject({
      value: 496,
      sourceLineIndex: 11,
      evidence: 'GESAMT 4,96',
      needsReview: true,
    });
    expect(draft.market.confidence).toBeGreaterThan(0.9);
    expect(draft.purchaseDate.confidence).toBeGreaterThan(0.9);
    expect(draft.totalCents.confidence).toBeGreaterThan(0.9);
  });

  it('joins an isolated paid-total label with the next standalone amount line', () => {
    const draft = parseGermanReceipt([
      { text: 'MARKT', confidence: 0.95 },
      { text: 'Zu zahlen', confidence: 0.92 },
      { text: '43,37 €', confidence: 0.9 },
    ]);

    expect(draft.totalCents).toMatchObject({
      value: 4337,
      sourceLineIndex: 1,
      evidence: 'Zu zahlen 43,37 €',
      confidence: 0.882,
    });
  });

  it('parses relevant items, German decimals and quantity-based observed prices', () => {
    const draft = parseGermanReceipt(REWE_RECEIPT_LINES);

    expect(draft.items).toHaveLength(3);
    expect(draft.items[0]).toMatchObject({
      name: 'Milch 1,5% 1L',
      quantity: null,
      lineTotalCents: { value: 129 },
      unitPriceCents: null,
      sourceLineIndex: 3,
    });
    expect(draft.items[1]).toMatchObject({
      name: 'Äpfel Gala',
      quantity: 2,
      lineTotalCents: { value: 298 },
      unitPriceCents: { value: 149 },
      sourceLineIndex: 4,
    });
    expect(draft.items[2]).toMatchObject({
      name: 'Joghurt Natur',
      lineTotalCents: { value: 69 },
      sourceLineIndex: 5,
    });
  });

  it('derives an integer quantity when OCR places the line total after the x marker', () => {
    const draft = parseGermanReceipt([
      { text: 'EDEKA', confidence: 0.9 },
      { text: 'Bio E.Landbr. 1,39 € x 2,78 A', confidence: 0.9 },
      { text: 'G&G Haferfloc 0,75 € x 1,50 A', confidence: 0.9 },
      { text: 'G&G Erdnuss.C 1,89 € x 2 3 ,78 A', confidence: 0.9 },
    ]);

    expect(
      draft.items.map(({ name, quantity, unitPriceCents, lineTotalCents }) => ({
        name,
        quantity,
        unitPriceCents: unitPriceCents?.value ?? null,
        lineTotalCents: lineTotalCents.value,
      })),
    ).toEqual([
      { name: 'Bio E.Landbr.', quantity: 2, unitPriceCents: 139, lineTotalCents: 278 },
      { name: 'G&G Haferfloc', quantity: 2, unitPriceCents: 75, lineTotalCents: 150 },
      { name: 'G&G Erdnuss.C', quantity: 2, unitPriceCents: 189, lineTotalCents: 378 },
    ]);
  });

  it('joins an immediately following detached quantity and unit price only when the line total matches', () => {
    const draft = parseGermanReceipt([
      { text: 'EDEKA', confidence: 0.98 },
      { text: 'Haferdrink 2,98 A', confidence: 0.95 },
      { text: '1,49 € x 2', confidence: 0.94 },
      { text: 'Joghurt 0,89 A', confidence: 0.93 },
      { text: '0,44 € x 2', confidence: 0.92 },
    ]);

    expect(draft.items).toMatchObject([
      {
        name: 'Haferdrink',
        quantity: 2,
        unit: 'Stück',
        unitPriceCents: { value: 149, sourceLineIndex: 2 },
        lineTotalCents: { value: 298 },
      },
      {
        name: 'Joghurt',
        quantity: null,
        unitPriceCents: null,
        lineTotalCents: { value: 89 },
      },
    ]);
  });

  it('accepts a leading quantity marker and rejects a detached price across pages', () => {
    const draft = parseGermanReceipt([
      { text: 'EDEKA', confidence: 0.98, pageIndex: 0 },
      { text: 'Haferdrink 2,98 A', confidence: 0.95, pageIndex: 0 },
      { text: '2 x 1,49', confidence: 0.94, pageIndex: 0 },
      { text: 'Joghurt 0,88 A', confidence: 0.93, pageIndex: 0 },
      { text: '2 x 0,44 €', confidence: 0.92, pageIndex: 1 },
    ]);

    expect(draft.items).toMatchObject([
      {
        name: 'Haferdrink',
        quantity: 2,
        unitPriceCents: { value: 149 },
        lineTotalCents: { value: 298 },
      },
      {
        name: 'Joghurt',
        quantity: null,
        unitPriceCents: null,
        lineTotalCents: { value: 88 },
      },
    ]);
  });

  it('does not join an isolated paid-total label to an amount on another page', () => {
    const draft = parseGermanReceipt([
      { text: 'EDEKA', confidence: 0.98, pageIndex: 0 },
      { text: 'Zu zahlen', confidence: 0.95, pageIndex: 0 },
      { text: '43,37 €', confidence: 0.94, pageIndex: 1 },
    ]);

    expect(draft.totalCents.value).toBeNull();
  });

  it('traces only non-excluded article-region lines with their parser source indices', () => {
    const traced: Array<{
      sourceLineIndex: number;
      pageIndex: number;
      text: string;
      boundingBox?: { x: number; y: number; width: number; height: number };
    }> = [];
    parseGermanReceipt(
      [
        { text: 'EDEKA', confidence: 0.98, pageIndex: 0 },
        { text: '21.09.2026 14:32', confidence: 0.9, pageIndex: 0 },
        {
          text: 'Haferdrink 2,98 A',
          confidence: 0.95,
          pageIndex: 1,
          boundingBox: { x: 0.1, y: 0.2, width: 0.8, height: 0.03 },
        },
        { text: 'unleserlicher Artikelrest', confidence: 0.6, pageIndex: 1 },
        { text: '1234567890123', confidence: 0.6, pageIndex: 1 },
        { text: 'Zu zahlen 2,98 €', confidence: 0.9, pageIndex: 1 },
        { text: 'Visa 2,98 €', confidence: 0.9, pageIndex: 1 },
      ],
      { onArticleLines: (articleLines) => traced.push(...articleLines) },
    );

    expect(traced).toEqual([
      {
        sourceLineIndex: 2,
        pageIndex: 1,
        text: 'Haferdrink 2,98 A',
        confidence: 0.95,
        boundingBox: { x: 0.1, y: 0.2, width: 0.8, height: 0.03 },
      },
      {
        sourceLineIndex: 3,
        pageIndex: 1,
        text: 'unleserlicher Artikelrest',
        confidence: 0.6,
      },
    ]);
  });

  it('derives a quantity when OCR inserts a separator after the x marker', () => {
    const draft = parseGermanReceipt([
      { text: 'EDEKA', confidence: 0.9 },
      { text: 'G&G Haferfloc 0,75 € x / 1,50 A', confidence: 0.9 },
    ]);

    expect(draft.items[0]).toMatchObject({
      name: 'G&G Haferfloc',
      quantity: 2,
      unitPriceCents: { value: 75 },
      lineTotalCents: { value: 150 },
    });
  });

  it('keeps the quantity when OCR loses the unit-price decimal separator', () => {
    const draft = parseGermanReceipt([
      { text: 'EDEKA', confidence: 0.9 },
      { text: 'G&G Skyr pur 1 139 € x 3 4,17', confidence: 0.9 },
    ]);

    expect(draft.items[0]).toMatchObject({
      name: 'G&G Skyr pur',
      quantity: 3,
      unitPriceCents: null,
      lineTotalCents: { value: 417 },
      needsReview: true,
    });
  });

  it('keeps a lowered line total with its quantity row instead of the next article', () => {
    const line = (text: string, x: number, y: number, width: number, height: number) => ({
      text,
      confidence: 0.9,
      boundingBox: { x, y, width, height },
    });
    const draft = parseGermanReceipt([
      line('EDEKA', 100, 20, 200, 20),
      line('Bio E.Landbr.Weiz.', 100, 100, 270, 20),
      line('1,39 A', 700, 104, 90, 9),
      line('G&G Skyr pur', 100, 130, 250, 20),
      line('1,39 € x 3', 390, 132, 200, 9),
      line('4,17 A', 700, 143, 90, 6),
      line('Bio Al.Maiswaffeln', 100, 160, 280, 20),
      line('0,99 A', 700, 166, 90, 9),
    ]);

    expect(
      draft.items.map(({ name, quantity, unitPriceCents, lineTotalCents }) => ({
        name,
        quantity,
        unitPriceCents: unitPriceCents?.value ?? null,
        lineTotalCents: lineTotalCents.value,
      })),
    ).toEqual([
      { name: 'Bio E.Landbr.Weiz.', quantity: null, unitPriceCents: null, lineTotalCents: 139 },
      { name: 'G&G Skyr pur', quantity: 3, unitPriceCents: 139, lineTotalCents: 417 },
      { name: 'Bio Al.Maiswaffeln', quantity: null, unitPriceCents: null, lineTotalCents: 99 },
    ]);
  });

  it('marks a low-confidence OCR item for review without hiding the observed value', () => {
    const draft = parseGermanReceipt(REWE_RECEIPT_LINES);
    const uncertainItem = draft.items[2];

    expect(uncertainItem.confidence).toBeLessThan(0.8);
    expect(uncertainItem.needsReview).toBe(true);
    expect(uncertainItem.lineTotalCents.value).toBe(69);
  });

  it('classifies and excludes discounts, coupons, deposits, taxes and payments', () => {
    const draft = parseGermanReceipt(REWE_RECEIPT_LINES);

    expect(draft.excludedLines).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ reason: 'deposit', evidence: 'Pfand 0,25' }),
        expect.objectContaining({ reason: 'discount', evidence: 'Rabatt -0,20' }),
        expect.objectContaining({ reason: 'coupon', evidence: 'Coupon Aktionsrabatt -1,00' }),
        expect.objectContaining({ reason: 'tax', evidence: 'MwSt 19% 0,71' }),
        expect.objectContaining({ reason: 'loyalty', evidence: 'Treuekarte Punkte 100' }),
        expect.objectContaining({ reason: 'payment', evidence: 'EC-Karte 4,96' }),
      ]),
    );
    expect(draft.items.map((item) => item.name)).not.toEqual(
      expect.arrayContaining(['Pfand', 'Rabatt', 'Coupon Aktionsrabatt', 'MwSt', 'EC-Karte']),
    );
  });

  it('excludes the Rossmann savings summary from receipt items', () => {
    const draft = parseGermanReceipt([
      { text: 'ROSSMANN', confidence: 0.99 },
      { text: 'GESAMT 4,57', confidence: 0.86 },
      { text: 'Sie haben insgesamt 6,11', confidence: 0.86 },
    ]);

    expect(draft.totalCents.value).toBe(457);
    expect(draft.items).toHaveLength(0);
    expect(draft.excludedLines).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          reason: 'discount',
          evidence: 'Sie haben insgesamt 6,11',
        }),
      ]),
    );
  });

  it('accepts newline-separated OCR text and produces the same semantic values', () => {
    const draft = parseGermanReceipt(REWE_RECEIPT_TEXT);

    expect({
      market: draft.market.value,
      purchaseDate: draft.purchaseDate.value,
      totalCents: draft.totalCents.value,
      items: draft.items.map(({ name, lineTotalCents }) => ({
        name,
        lineTotalCents: lineTotalCents.value,
      })),
    }).toEqual({
      market: 'REWE',
      purchaseDate: '2026-09-21',
      totalCents: 496,
      items: [
        { name: 'Milch 1,5% 1L', lineTotalCents: 129 },
        { name: 'Äpfel Gala', lineTotalCents: 298 },
        { name: 'Joghurt Natur', lineTotalCents: 69 },
      ],
    });
  });

  it('parses thousands-separated EUR values and reports missing required fields', () => {
    const draft = parseGermanReceipt([
      { text: 'LIDL', confidence: 0.95 },
      { text: 'Butter 1.234,56', confidence: 0.95 },
    ]);

    expect(draft.totalCents.value).toBeNull();
    expect(draft.items[0].lineTotalCents.value).toBe(123456);
    expect(draft.warnings).toEqual(expect.arrayContaining(['missing_date', 'missing_total']));
  });

  it('separates a centered banner and restores a displaced price using the detached rate', () => {
    const line = (
      index: number,
      text: string,
      x: number,
      y: number,
      width: number,
      price?: string,
    ) => ({
      index,
      text,
      confidence: null,
      boundingBox: { x, y, width, height: 0.03 },
      priceFragment: price
        ? { box: { x: 0.85, y: y - 0.01, width: 0.08, height: 0.015 }, text: price }
        : undefined,
    });
    const read = (rate: string) =>
      parseReceiptLines([
        line(0, 'ROSSMANN', 0.25, 0.04, 0.5),
        line(1, 'Herzlich willkommen', 0.3, 0.08, 0.4),
        line(2, '1234567890123 Milch', 0.12, 0.14, 0.41),
        line(3, '2345678901234 Haferflocken 1,79', 0.13, 0.17, 0.8, '1,79'),
        line(4, rate, 0.68, 0.18, 0.08),
        line(5, '2X 3456789012345 Linsen 2,58 0,95', 0.11, 0.19, 0.82, '0,95'),
        line(6, 'Summe 5,32', 0.12, 0.3, 0.81),
      ]).items;
    expect(
      read('1,29').map((it) => [
        it.name,
        it.lineTotalCents.value,
        it.quantity,
        it.unitPriceCents?.value,
      ]),
    ).toEqual([
      ['Milch', 179, null, undefined],
      ['Haferflocken', 258, 2, 129],
      ['Linsen', 95, null, undefined],
    ]);
    expect(read('1,39')[0].lineTotalCents.value).toBeNull();
  });
  it('splits a real Rossmann OCR line containing several barcode-prefixed articles', () => {
    const draft = parseGermanReceipt([
      { text: 'ROSSMANN', confidence: 0.99 },
      {
        text: 'Zwischensumme: 2X 4255719311534 MORE CHUNKY FLAVOI 4068134200129 EINKAUFSTASCHE 4068134176240 ISANA MILDE SEIFE 4068134148940 PROKUDENT PLAQUE I 4068134194732 ISANA SEIFE PEACH',
        confidence: 0.86,
      },
    ]);

    expect(
      draft.items.map(({ name, quantity, lineTotalCents }) => ({
        name,
        quantity,
        lineTotalCents: lineTotalCents.value,
      })),
    ).toEqual([
      { name: 'MORE CHUNKY FLAVOI', quantity: 2, lineTotalCents: null },
      { name: 'EINKAUFSTASCHE', quantity: null, lineTotalCents: null },
      { name: 'ISANA MILDE SEIFE', quantity: null, lineTotalCents: null },
      { name: 'PROKUDENT PLAQUE I', quantity: null, lineTotalCents: null },
      { name: 'ISANA SEIFE PEACH', quantity: null, lineTotalCents: null },
    ]);
  });

  it('parses complete Rossmann article rows with barcode, name and price', () => {
    const draft = parseGermanReceipt([
      { text: 'ROSSMANN', confidence: 0.99 },
      { text: '4068134200129 EINKAUFSTASCHE €1,99 A', confidence: 0.86 },
      { text: '2X 4255719311534 MORE CHUNKY FLAVOU €9,99 €19,98 B', confidence: 0.86 },
      { text: '4068134176240 ISANA MILDE SEIFE €0,65 A', confidence: 0.86 },
      { text: '4068134148940 PROKUDENT PLAQUE I €1,79 A', confidence: 0.86 },
      { text: '4068134194732 ISANA SEIFE PEACH €0,65 A', confidence: 0.86 },
      { text: 'Zwischensumme €25,06', confidence: 0.86 },
      { text: 'Summe €18,95', confidence: 0.86 },
    ]);

    expect(
      draft.items.map(({ name, quantity, lineTotalCents }) => ({
        name,
        quantity,
        lineTotalCents: lineTotalCents.value,
      })),
    ).toEqual([
      { name: 'EINKAUFSTASCHE', quantity: null, lineTotalCents: 199 },
      { name: 'MORE CHUNKY FLAVOU', quantity: 2, lineTotalCents: 1998 },
      { name: 'ISANA MILDE SEIFE', quantity: null, lineTotalCents: 65 },
      { name: 'PROKUDENT PLAQUE I', quantity: null, lineTotalCents: 179 },
      { name: 'ISANA SEIFE PEACH', quantity: null, lineTotalCents: 65 },
    ]);
  });

  it('strips customer and barcode prefixes from a reconstructed Rossmann article row', () => {
    const draft = parseGermanReceipt([
      { text: 'ROSSMANN', confidence: 0.9 },
      {
        text: '*********7196 4068134200129 EINKAUFSTASCHE 81,99 A',
        confidence: 0.9,
      },
      { text: 'Zwischensumme €25,06', confidence: 0.9 },
      { text: 'Summe €18,95', confidence: 0.9 },
    ]);

    expect(draft.items[0]).toMatchObject({
      name: 'EINKAUFSTASCHE',
      lineTotalCents: { value: null, needsReview: true },
    });
  });

  it('flags a conflicting printed total without inventing a replacement', () => {
    const draft = parseGermanReceipt([
      { text: 'ROSSMANN', confidence: 0.9 },
      {
        text: '2X 4255719311534 MORE CHUNKY FLAVOI €9,99 €19 3,98 B',
        confidence: 0.9,
      },
      { text: 'Zwischensumme €25,06', confidence: 0.9 },
      { text: 'Summe €18,95', confidence: 0.9 },
    ]);

    expect(draft.items[0]).toMatchObject({
      name: 'MORE CHUNKY FLAVOI',
      quantity: 2,
      unitPriceCents: { value: 999 },
      lineTotalCents: { value: 398, needsReview: true },
      needsReview: true,
    });
  });

  it('leaves a detached price list unresolved without spatial evidence', () => {
    const draft = parseGermanReceipt([
      { text: 'ROSSMANN', confidence: 0.99 },
      {
        text: '2X 4255719311534 MORE CHUNKY FLAVOI 4068134200129 EINKAUFSTASCHE 4068134176240 ISANA MILDE SEIFE 4068134148940 PROKUDENT PLAQUE I 4068134194732 ISANA SEIFE PEACH',
        confidence: 0.86,
      },
      { text: '€1,99 A €19,98 B €0,65 A €1,79 A €0,65 A', confidence: 0.86 },
    ]);

    expect(draft.items.every((item) => item.needsReview)).toBe(true);
    expect(
      draft.items.map(({ name, lineTotalCents }) => ({
        name,
        lineTotalCents: lineTotalCents.value,
      })),
    ).toEqual([
      { name: 'MORE CHUNKY FLAVOI', lineTotalCents: null },
      { name: 'EINKAUFSTASCHE', lineTotalCents: null },
      { name: 'ISANA MILDE SEIFE', lineTotalCents: null },
      { name: 'PROKUDENT PLAQUE I', lineTotalCents: null },
      { name: 'ISANA SEIFE PEACH', lineTotalCents: null },
    ]);
  });

  it('selects the paid Rossmann total instead of the last tax-table amount', () => {
    const source = receiptGold.sources.find(({ file }) => file === 'IMG_4220.png');
    if (!source) throw new Error('Gold source IMG_4220.png is missing.');

    const draft = parseGermanReceipt([
      { text: 'ROSSMANN', confidence: 0.99 },
      { text: 'Zwischensumme: €25,06', confidence: 0.86 },
      { text: 'Sie haben insgesamt €6,11 gespart!', confidence: 0.86 },
      {
        text: 'Summe €18,95 MWST Gruppe Netto MWST Brutto B 7% €13,44 €0,94 €14,38 A 19% €3,84 €0,73 €4,57',
        confidence: 0.86,
      },
    ]);

    expect(draft.totalCents).toMatchObject({
      value: source.total_cents,
      evidence: expect.stringContaining(`Summe €${formatEuroCents(source.total_cents)}`),
    });
    expect(draft.totalCents.value).not.toBe(457);
    expect(draft.totalCents.value).not.toBe(2506);
  });

  it('keeps gold EDEKA rows ordered when article prices are in detached columns', () => {
    const source = receiptGold.sources.find(({ file }) => file === 'IMG_4219_rabatt_1.29.png');
    if (!source) throw new Error('Gold source IMG_4219_rabatt_1.29.png is missing.');

    const articleEntries = source.article_anchors.flatMap((rawAnchor, index) => {
      const anchor = rawAnchor as GoldArticleAnchor;
      const y = 100 + index * 40;
      const unitPriceEntry =
        anchor.quantity === undefined || anchor.unit_price_cents === undefined
          ? []
          : [
              {
                text: `${formatEuroCents(anchor.unit_price_cents)} € x ${anchor.quantity}`,
                confidence: 0.96,
                pageIndex: 0,
                boundingBox: { x: 480, y, width: 130, height: 16 },
              },
            ];

      return [
        {
          text:
            anchor.quantity !== undefined && anchor.unit_price_cents === undefined
              ? `${anchor.quantity}X ${anchor.label}`
              : anchor.label,
          confidence: 0.96,
          pageIndex: 0,
          boundingBox: { x: 100, y, width: 300, height: 16 },
        },
        ...unitPriceEntry,
        {
          text: `${formatEuroCents(anchor.line_total_cents)} ${anchor.tax_code}`,
          confidence: 0.96,
          pageIndex: 0,
          boundingBox: { x: 700, y, width: 100, height: 16 },
        },
      ];
    });
    const excludedEntries = source.excluded_lines
      .flatMap(({ labels }) => labels ?? [])
      .map((text, index) => ({
        text,
        confidence: 0.96,
        pageIndex: 0,
        boundingBox: { x: 100, y: 520 + index * 24, width: 200, height: 16 },
      }));

    const draft = parseGermanReceipt([
      {
        pageIndex: 0,
        width: 1000,
        height: 1000,
        lines: [
          {
            text: source.merchant,
            confidence: 0.98,
            boundingBox: { x: 100, y: 20, width: 160, height: 20 },
          },
          ...articleEntries.reverse(),
          {
            text: `Zu zahlen ${formatEuroCents(source.total_cents)} EUR`,
            confidence: 0.98,
            pageIndex: 0,
            boundingBox: { x: 100, y: 440, width: 280, height: 18 },
          },
          ...excludedEntries,
        ],
      },
    ]);

    expect(draft.totalCents.value).toBe(source.total_cents);
    expect(
      draft.items.map(({ name, quantity, lineTotalCents }) => ({
        name,
        quantity,
        lineTotalCents: lineTotalCents.value,
      })),
    ).toEqual(
      source.article_anchors.map((rawAnchor) => {
        const anchor = rawAnchor as GoldArticleAnchor;
        return {
          name: anchor.label,
          quantity: anchor.quantity ?? null,
          lineTotalCents: anchor.line_total_cents,
        };
      }),
    );
    expect(draft.excludedLines).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ reason: 'coupon', evidence: 'Coupon Gratisartikel' }),
        expect.objectContaining({ reason: 'deposit', evidence: 'Pfand' }),
        expect.objectContaining({ reason: 'tax', evidence: 'MwSt' }),
        expect.objectContaining({ reason: 'payment', evidence: 'EC-Cash' }),
      ]),
    );
  });

  it('records IMG_4219 deposit and coupon amounts in the gold manifest', () => {
    const source = receiptGold.sources.find(({ file }) => file === 'IMG_4219_rabatt_1.29.png');
    if (!source) throw new Error('Gold source IMG_4219_rabatt_1.29.png is missing.');

    expect(source.excluded_lines).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ kind: 'deposit', line_total_cents: 25 }),
        expect.objectContaining({ kind: 'coupon', line_total_cents: -129 }),
      ]),
    );
  });

  it('does not borrow the next EDEKA row price when an amount was not observed', () => {
    const source = receiptGold.sources.find(({ file }) => file === 'IMG_4218.png');
    if (!source) throw new Error('Gold source IMG_4218.png is missing.');
    const missingPriceAnchor = source.article_anchors[0] as GoldArticleAnchor;
    const observedPriceAnchor = source.article_anchors[1] as GoldArticleAnchor;
    if (
      observedPriceAnchor.quantity === undefined ||
      observedPriceAnchor.unit_price_cents === undefined
    ) {
      throw new Error('Gold quantity and unit-price anchor are missing.');
    }

    const draft = parseGermanReceipt([
      {
        pageIndex: 0,
        width: 1000,
        height: 500,
        lines: [
          {
            text: source.merchant,
            confidence: 0.98,
            boundingBox: { x: 100, y: 20, width: 160, height: 20 },
          },
          {
            text: missingPriceAnchor.label,
            confidence: 0.96,
            boundingBox: { x: 100, y: 100, width: 300, height: 16 },
          },
          {
            text: observedPriceAnchor.label,
            confidence: 0.96,
            boundingBox: { x: 100, y: 150, width: 300, height: 16 },
          },
          {
            text: `${formatEuroCents(observedPriceAnchor.unit_price_cents)} € x ${observedPriceAnchor.quantity}`,
            confidence: 0.96,
            boundingBox: { x: 480, y: 150, width: 130, height: 16 },
          },
          {
            text: `${formatEuroCents(observedPriceAnchor.line_total_cents)} ${observedPriceAnchor.tax_code}`,
            confidence: 0.96,
            boundingBox: { x: 700, y: 150, width: 100, height: 16 },
          },
          {
            text: `Zu zahlen ${formatEuroCents(source.total_cents)} EUR`,
            confidence: 0.98,
            boundingBox: { x: 100, y: 220, width: 280, height: 18 },
          },
        ],
      },
    ]);

    expect(
      draft.items.map(({ name, quantity, lineTotalCents, needsReview }) => ({
        name,
        quantity,
        lineTotalCents: lineTotalCents.value,
        needsReview,
      })),
    ).toEqual([
      {
        name: missingPriceAnchor.label,
        quantity: null,
        lineTotalCents: null,
        needsReview: true,
      },
      {
        name: observedPriceAnchor.label,
        quantity: observedPriceAnchor.quantity,
        lineTotalCents: observedPriceAnchor.line_total_cents,
        needsReview: false,
      },
    ]);
  });

  it('does not keep an article amount above the observed Rossmann subtotal', () => {
    const draft = parseGermanReceipt([
      { text: 'ROSSMANN', confidence: 0.99 },
      { text: 'ISANA SEIFE PEACH €60,65 A', confidence: 0.86 },
      { text: 'Zwischensumme €25,06', confidence: 0.86 },
      { text: 'Summe €18,95', confidence: 0.86 },
    ]);

    expect(draft.items[0]).toMatchObject({
      lineTotalCents: { value: null, needsReview: true },
    });
    expect(draft.totalCents.value).toBe(1895);
  });

  it('does not strip digits from a price above the subtotal', () => {
    const draft = parseGermanReceipt([
      { text: 'ROSSMANN', confidence: 0.99 },
      { text: 'ISANA SEIFE PEACH 60,65 (', confidence: 0.86 },
      { text: 'Zwischensumme €25,06', confidence: 0.86 },
      { text: 'Summe €18,95', confidence: 0.86 },
    ]);

    expect(draft.items[0]).toMatchObject({
      name: 'ISANA SEIFE PEACH',
      lineTotalCents: { value: null, needsReview: true },
    });
  });

  it('preserves the same price irrespective of merchant', () => {
    const lines = [
      { text: 'Artikel 81,99 A', confidence: 0.96 },
      { text: 'Zwischensumme 90,00', confidence: 0.96 },
      { text: 'Zu zahlen 90,00', confidence: 0.96 },
    ];

    const rossmann = parseGermanReceipt([{ text: 'ROSSMANN', confidence: 0.96 }, ...lines]);

    expect(rossmann.items[0]?.lineTotalCents.value).toBe(8199);
    for (const market of ['EDEKA', 'REWE']) {
      const draft = parseGermanReceipt([{ text: market, confidence: 0.96 }, ...lines]);
      expect(draft.items[0]?.lineTotalCents.value).toBe(8199);
    }
  });

  it('retains evidence instead of replacing price digits from ambiguous OCR', () => {
    const draft = parseGermanReceipt([
      { text: 'ROSSMANN', confidence: 0.99 },
      { text: '4068134176240 ISANA MILDE SEIFE 60,65 ₽', confidence: 0.86 },
      { text: '4068134148940 PROKUDENT PLAQUE T 61,79', confidence: 0.86 },
      { text: '4068134194732 ISANA SEIFE PEACH C0. 1,65 A', confidence: 0.86 },
      { text: 'Zwischensumme €25,06', confidence: 0.86 },
      { text: 'Summe €18,95', confidence: 0.86 },
    ]);

    expect(
      draft.items.map(({ name, lineTotalCents }) => ({
        name,
        lineTotalCents: lineTotalCents.value,
      })),
    ).toEqual([
      { name: 'ISANA MILDE SEIFE', lineTotalCents: null },
      { name: 'PROKUDENT PLAQUE T', lineTotalCents: null },
      { name: 'ISANA SEIFE PEACH C0.', lineTotalCents: 165 },
    ]);
  });

  it('keeps the Rossmann C0 name fragment unchanged for other merchants', () => {
    const draft = parseGermanReceipt([
      { text: 'EDEKA', confidence: 0.99 },
      { text: '4068134194732 ISANA SEIFE PEACH C0. 1,65 A', confidence: 0.86 },
      { text: 'Zwischensumme €2,00', confidence: 0.86 },
      { text: 'Summe €2,00', confidence: 0.86 },
    ]);

    expect(draft.items[0]?.name).toBe('ISANA SEIFE PEACH C0.');
  });

  it('never rewrites an observed decimal based on the retailer', () => {
    const lines = [
      { text: '4068134194732 ISANA SEIFE PEACH €0 1,65 A', confidence: 0.86 },
      { text: 'Zwischensumme €25,06', confidence: 0.86 },
      { text: 'Summe €18,95', confidence: 0.86 },
    ];

    const rossmann = parseGermanReceipt([{ text: 'ROSSMANN', confidence: 0.99 }, ...lines]);

    expect(rossmann.items[0]?.lineTotalCents.value).toBe(165);
    for (const market of ['EDEKA', 'REWE']) {
      const draft = parseGermanReceipt([{ text: market, confidence: 0.99 }, ...lines]);
      expect(draft.items[0]?.lineTotalCents.value).toBe(165);
    }
  });

  it('filters Rossmann tax and footer fragments from the article list', () => {
    const draft = parseGermanReceipt([
      { text: 'ROSSMANN', confidence: 0.99 },
      { text: 'EINKAUFSTASCHE', confidence: 0.86 },
      { text: 'MORE CHUNKY FLAVOU', confidence: 0.86 },
      { text: 'ISANA MILDE SEIFE', confidence: 0.86 },
      { text: 'PROKUDENT PLAQUE I', confidence: 0.86 },
      { text: 'ISANA SEIFE PEACH', confidence: 0.86 },
      { text: 'A €1,99', confidence: 0.86 },
      { text: 'B €19,98', confidence: 0.86 },
      { text: 'A €0,65', confidence: 0.86 },
      { text: 'A €1,79', confidence: 0.86 },
      { text: 'A €0,65', confidence: 0.86 },
      { text: 'B 7% €13,44 €0,94 €14,38', confidence: 0.86 },
      { text: 'A 19% €3,84 €0,73 €4,57', confidence: 0.86 },
      { text: 'Öffnungszeiten', confidence: 0.86 },
      { text: 'UMTAUSCH NUR MIT KASSENBON', confidence: 0.86 },
      { text: 'Rückzahlung NUR auf verwendetes Kartenkonto', confidence: 0.86 },
    ]);

    expect(draft.items.map(({ name }) => name)).toEqual([
      'EINKAUFSTASCHE',
      'MORE CHUNKY FLAVOU',
      'ISANA MILDE SEIFE',
      'PROKUDENT PLAQUE I',
      'ISANA SEIFE PEACH',
    ]);
  });

  it('does not treat EDEKA header/count lines or the tax-table NETTO label as receipt data', () => {
    const draft = parseGermanReceipt([
      { text: 'Frischecenter Meyer', confidence: 0.9 },
      { text: 'Duplikat', confidence: 0.9 },
      { text: 'EUR', confidence: 0.9 },
      { text: 'G&G Kaisergemüse 2,39 A', confidence: 0.9 },
      { text: 'Posten: 16', confidence: 0.9 },
      { text: 'SUMME €39,14', confidence: 0.9 },
      { text: 'EC-Cash 39,14', confidence: 0.9 },
      { text: 'MwSt NETTO MwSt UMSATZ', confidence: 0.9 },
      { text: 'NETTO', confidence: 0.9 },
    ]);

    expect(draft.market.value).toBeNull();
    expect(
      draft.items.map(({ name, lineTotalCents }) => ({
        name,
        lineTotalCents: lineTotalCents.value,
      })),
    ).toEqual([{ name: 'G&G Kaisergemüse', lineTotalCents: 239 }]);
  });

  it('recognizes a duplicated leading E in the native EDEKA merchant line', () => {
    const draft = parseGermanReceipt([
      { text: 'EEDEKA', confidence: 0.9 },
      { text: 'B.Heilbr.Huste. Tee 2,99 A', confidence: 0.9 },
      { text: 'SUMME €43,37', confidence: 0.9 },
    ]);

    expect(draft.market.value).toBe('EDEKA');
  });

  it('is deterministic for identical OCR input', () => {
    expect(parseGermanReceipt(REWE_RECEIPT_LINES)).toEqual(parseGermanReceipt(REWE_RECEIPT_LINES));
  });

  it.each(receiptGold.sources)(
    'keeps the manifest merchant, paid total and article anchors for $file',
    (source) => {
      // The manifest declares a visible coupon line for this receipt, but the
      // synthetic input has neither a subtotal nor that coupon line. Without
      // them the paid total is the only upper bound and the article anchors
      // legitimately exceed it, so the coupon line has to be part of the input
      // for the article amounts to stay unfiltered.
      const hasVisibleCoupon = source.excluded_lines.some(
        ({ kind, visible }) => kind === 'coupon' && visible,
      );
      const lines = [
        { text: source.merchant, confidence: 0.98 },
        ...(source.purchase_date === null
          ? []
          : [{ text: `Kaufdatum ${source.purchase_date} 14:22`, confidence: 0.96 }]),
        ...source.article_anchors.map((anchor) => ({
          text: goldArticleLine(anchor),
          confidence: 0.96,
        })),
        ...(hasVisibleCoupon ? [{ text: 'Coupon COUPONAKTION -6,11', confidence: 0.96 }] : []),
        { text: `Zu zahlen ${formatEuroCents(source.total_cents)} EUR`, confidence: 0.98 },
      ];

      const draft = parseGermanReceipt(lines);

      expect(draft.market.value).toBe(source.merchant);
      expect(draft.totalCents.value).toBe(source.total_cents);
      expect(
        draft.items.map(({ name, quantity, lineTotalCents }) => ({
          name,
          quantity,
          lineTotalCents: lineTotalCents.value,
        })),
      ).toEqual(
        source.article_anchors.map((anchor) => ({
          name: anchor.label,
          quantity: anchor.quantity ?? null,
          lineTotalCents: anchor.line_total_cents,
        })),
      );

      if (source.purchase_date !== null) {
        expect(draft.purchaseDate.value).toBe(source.purchase_date);
      }
    },
  );

  it('does not turn manifest-declared non-item labels into items', () => {
    const source = receiptGold.sources.find(({ file }) => file === 'IMG_4219_rabatt_1.29.png');
    if (!source) throw new Error('Gold source IMG_4219_rabatt_1.29.png is missing.');

    const excludedLabels = source.excluded_lines.flatMap(({ labels }) => labels ?? []);
    const draft = parseGermanReceipt(excludedLabels.map((text) => ({ text, confidence: 0.99 })));

    expect(draft.items).toHaveLength(0);
    expect(draft.excludedLines.length).toBeGreaterThan(0);
  });

  it('keeps a missing native confidence visible instead of inventing certainty', () => {
    const source = receiptGold.sources[0];
    const draft = parseGermanReceipt([
      { text: source.merchant, confidence: null },
      { text: `Zu zahlen ${formatEuroCents(source.total_cents)}`, confidence: null },
      {
        text: `${source.article_anchors[0].label} ${formatEuroCents(source.article_anchors[0].line_total_cents)}`,
        confidence: null,
      },
    ]);

    expect(draft.market).toMatchObject({ value: source.merchant, needsReview: true });
    expect(draft.market.confidence).toBeNull();
    expect(draft.totalCents).toMatchObject({ value: source.total_cents, needsReview: true });
    expect(draft.totalCents.confidence).toBeNull();
    expect(draft.items[0]).toMatchObject({
      lineTotalCents: {
        value: source.article_anchors[0].line_total_cents,
        confidence: null,
        needsReview: true,
      },
      confidence: null,
      needsReview: true,
    });
  });

  it('strips a barcode prefix while preserving the manifest article', () => {
    const source = receiptGold.sources.find(({ file }) => file === 'IMG_4220.png');
    if (!source) throw new Error('Gold source IMG_4220.png is missing.');
    const anchor = source.article_anchors[0];

    const draft = parseGermanReceipt([
      {
        text: `1234567890123 ${anchor.label} ${formatEuroCents(anchor.line_total_cents)} ${anchor.tax_code}`,
        confidence: 0.97,
      },
    ]);

    expect(draft.items[0]).toMatchObject({
      name: anchor.label,
      lineTotalCents: { value: anchor.line_total_cents },
    });
  });

  it('keeps an x-quantity and observed unit price when no line total was observed', () => {
    const anchor = receiptGold.sources[0].article_anchors[1] as GoldArticleAnchor;
    if (anchor.quantity === undefined || anchor.unit_price_cents === undefined) {
      throw new Error('Gold quantity anchor is missing.');
    }

    const draft = parseGermanReceipt([
      {
        text: `${anchor.label} ${formatEuroCents(anchor.unit_price_cents)} € x ${anchor.quantity}`,
        confidence: 0.96,
      },
    ]);

    expect(draft.items[0]).toMatchObject({
      name: anchor.label,
      quantity: anchor.quantity,
      unitPriceCents: { value: anchor.unit_price_cents },
      lineTotalCents: { value: null, needsReview: true },
      needsReview: true,
    });
  });

  it('keeps a truncated price out of the article name without guessing the amount', () => {
    const draft = parseGermanReceipt([
      { text: 'EDEKA', confidence: 0.96 },
      { text: 'G&G Skyr pur ,39 € x 3 4,1', confidence: 0.7 },
      { text: 'Bio Al.Maiswaffeln 0,99 A', confidence: 0.96 },
    ]);

    expect(draft.items[0]).toMatchObject({
      name: 'G&G Skyr pur',
      quantity: 3,
      unitPriceCents: null,
      lineTotalCents: { value: null, needsReview: true },
      needsReview: true,
    });
    expect(draft.items[1]).toMatchObject({
      name: 'Bio Al.Maiswaffeln',
      lineTotalCents: { value: 99 },
    });
  });

  it('keeps the observed Skyr quantity when the native OCR splits its price and total', () => {
    const line = (text: string, x: number, y: number, width: number, height: number) => ({
      text,
      confidence: 1,
      boundingBox: { x, y, width, height },
    });
    const draft = parseGermanReceipt([
      line('Bio E.Landbr.Weiz.', 0.149225, 0.521645, 0.257752, 0.023413),
      line('4, 1', 0.605892, 0.537121, 0.058142, 0.037761),
      line('G&G Skyr pur', 0.149011, 0.544119, 0.174847, 0.025133),
      line(',39 € x', 0.375969, 0.54632, 0.131783, 0.022078),
      line('3', 0.523256, 0.546512, 0.015504, 0.017442),
      line('0,99', 0.612403, 0.569767, 0.05814, 0.020349),
      line('B10 Al.MalswaTTeIn', 0.147287, 0.571221, 0.25969, 0.017524),
    ]);

    expect(draft.items[1]).toMatchObject({
      name: 'G&G Skyr pur',
      quantity: 3,
      unitPriceCents: null,
      lineTotalCents: { value: null, needsReview: true },
      needsReview: true,
    });
    expect(draft.items[2]).toMatchObject({
      name: 'B10 Al.MalswaTTeIn',
      lineTotalCents: { value: 99 },
    });
  });

  it('uses an observed total after a truncated unit price without including fragments in the name', () => {
    const draft = parseGermanReceipt([{ text: 'G&G Skyr pur ,39 € x 3 4,17 A', confidence: 0.9 }]);

    expect(draft.items[0]).toMatchObject({
      name: 'G&G Skyr pur',
      quantity: 3,
      unitPriceCents: null,
      lineTotalCents: { value: 417 },
    });
  });

  it('normalizes the manifest date through the German short-date form', () => {
    const source = receiptGold.sources.find(({ file }) => file === 'IMG_4220.png');
    if (!source || source.purchase_date === null) {
      throw new Error('Gold source IMG_4220.png has no purchase date.');
    }

    const [year, month, day] = source.purchase_date.split('-');
    const draft = parseGermanReceipt([
      { text: source.merchant, confidence: 0.98 },
      { text: `${day}.${month}.${year.slice(2)} 18:30`, confidence: 0.96 },
      { text: `Total ${formatEuroCents(source.total_cents)}`, confidence: 0.98 },
    ]);

    expect(draft.purchaseDate.value).toBe(source.purchase_date);
    expect(draft.totalCents.value).toBe(source.total_cents);
  });

  it('keeps a recognized manifest article when its price is missing', () => {
    const anchor = receiptGold.sources[0].article_anchors[0];
    const draft = parseGermanReceipt([{ text: anchor.label, confidence: 0.93 }]);

    expect(draft.items[0]).toMatchObject({
      name: anchor.label,
      lineTotalCents: { value: null, needsReview: true },
      unitPriceCents: null,
      needsReview: true,
    });
  });

  describe('upper amount bound without a subtotal', () => {
    it('drops an article amount above the paid total and marks it for review', () => {
      const draft = parseGermanReceipt([
        { text: 'EDEKA', confidence: 0.96 },
        { text: 'G&G Skyr pur 41,70', confidence: 0.94 },
        { text: 'Milch 1,5% 1L 1,29', confidence: 0.96 },
        { text: 'Zu zahlen 5,56', confidence: 0.98 },
      ]);

      expect(draft.items.map(({ name }) => name)).toEqual(['G&G Skyr pur', 'Milch 1,5% 1L']);
      expect(draft.items[0]).toMatchObject({
        lineTotalCents: { value: null, needsReview: true },
        needsReview: true,
      });
      expect(draft.items[1]).toMatchObject({
        lineTotalCents: { value: 129, needsReview: false },
        needsReview: false,
      });
    });

    it('drops an observed unit price above the paid total', () => {
      const draft = parseGermanReceipt([
        { text: 'EDEKA', confidence: 0.96 },
        { text: 'Tawa Red 27,80 € x 2', confidence: 0.94 },
        { text: 'Zu zahlen 5,56', confidence: 0.98 },
      ]);

      expect(draft.items[0]).toMatchObject({
        unitPriceCents: { value: null, needsReview: true },
        needsReview: true,
      });
    });

    it('keeps article amounts at or below the paid total', () => {
      const draft = parseGermanReceipt([
        { text: 'EDEKA', confidence: 0.96 },
        { text: 'Milch 1,5% 1L 5,56', confidence: 0.96 },
        { text: 'Zu zahlen 5,56', confidence: 0.98 },
      ]);

      expect(draft.items[0]).toMatchObject({
        lineTotalCents: { value: 556, needsReview: false },
        needsReview: false,
      });
    });

    it('retains both prices for review when a coupon lowers the total and the quantity is missing', () => {
      const draft = parseGermanReceipt([
        { text: 'ROSSMANN', confidence: 0.96 },
        { text: 'MORE CHUNKY FLAVOU €9,99 €19,98 B', confidence: 0.94 },
        { text: 'Coupon COUPONAKTION -6,11', confidence: 0.94 },
        { text: 'Zu zahlen 18,95', confidence: 0.98 },
      ]);

      expect(draft.items[0]).toMatchObject({
        name: 'MORE CHUNKY FLAVOU',
        quantity: null,
        lineTotalCents: { value: 1998, needsReview: true },
        needsReview: true,
      });
    });

    it('keeps article amounts above the paid total when a discount line lowers it', () => {
      const draft = parseGermanReceipt([
        { text: 'REWE', confidence: 0.96 },
        { text: 'Tawa Red 27,80', confidence: 0.94 },
        { text: 'Rabatt -8,85', confidence: 0.94 },
        { text: 'Zu zahlen 18,95', confidence: 0.98 },
      ]);

      expect(draft.items[0]).toMatchObject({
        name: 'Tawa Red',
        lineTotalCents: { value: 2780, needsReview: false },
        needsReview: false,
      });
    });

    it('keeps article amounts above the paid total when a negative deposit lowers it', () => {
      const draft = parseGermanReceipt([
        { text: 'EDEKA', confidence: 0.96 },
        { text: 'Kaffee 8,99', confidence: 0.94 },
        { text: 'Leergut -3,00', confidence: 0.94 },
        { text: 'SUMME 5,99', confidence: 0.98 },
      ]);

      expect(draft.items).toHaveLength(1);
      expect(draft.items[0]).toMatchObject({
        name: 'Kaffee',
        lineTotalCents: { value: 899, needsReview: false },
        needsReview: false,
      });
      expect(draft.excludedLines).toContainEqual(
        expect.objectContaining({ reason: 'deposit', evidence: 'Leergut -3,00' }),
      );
    });

    it('prefers the subtotal over the paid total when both are readable', () => {
      const draft = parseGermanReceipt([
        { text: 'EDEKA', confidence: 0.96 },
        { text: 'G&G Skyr pur 4,17', confidence: 0.94 },
        { text: 'Milch 1,5% 1L 1,29', confidence: 0.96 },
        { text: 'Zwischensumme 5,46', confidence: 0.96 },
        { text: 'Zu zahlen 5,56', confidence: 0.98 },
      ]);

      expect(draft.items[0]).toMatchObject({
        lineTotalCents: { value: 417, needsReview: false },
        needsReview: false,
      });
      expect(draft.items[1]).toMatchObject({
        lineTotalCents: { value: 129, needsReview: false },
        needsReview: false,
      });
    });
  });
});

describe('physical receipt columns', () => {
  function block(text: string, x: number, y: number, width: number, height = 0.02) {
    return { text, confidence: 0.99, boundingBox: { x, y, width, height } };
  }
  it.each([
    ['ALDI', 0.012],
    ['Kaufland', -0.012],
  ] as const)(
    'aligns a tilted price column at %s without filling a missing price',
    (market, offset) => {
      const draft = parseGermanReceipt(
        [
          block(market, 0.15, 0.02, 0.2),
          block('Milch', 0.1, 0.1, 0.2),
          block('1,19', 0.7, 0.1 + offset, 0.1),
          block('Möhren', 0.1, 0.15, 0.2),
          block('Äpfel', 0.1, 0.2, 0.2),
          block('2,49', 0.7, 0.2 + offset, 0.1),
          block('Joghurt', 0.1, 0.25, 0.2),
          block('0,79', 0.7, 0.25 + offset, 0.1),
        ].reverse(),
      );
      expect(draft.items.map((item) => [item.name, item.lineTotalCents.value])).toEqual([
        ['Milch', 119],
        ['Möhren', null],
        ['Äpfel', 249],
        ['Joghurt', 79],
      ]);
    },
  );

  it('keeps a second printed line separate from the next article and balances an uncertain total', () => {
    const draft = parseGermanReceipt(
      [
        block('Kauf land', 0.15, 0.02, 0.2),
        block('Milch', 0.13, 0.1, 0.2),
        block('2 * 1,09', 0.14, 0.125, 0.19),
        block('2,18 B', 0.7, 0.13, 0.1),
        block('Joghurt', 0.13, 0.15, 0.25),
        block('1,59 B', 0.7, 0.155, 0.1),
        block('S', 0.1, 0.18, 0.11, 0.04),
        block('3,77', 0.67, 0.18, 0.14, 0.04),
        block('Kartenzahlung', 0.14, 0.225, 0.25),
      ].reverse(),
    );
    expect(draft.items.map((item) => [item.name, item.lineTotalCents.value])).toEqual([
      ['Milch', 218],
      ['Joghurt', 159],
    ]);
    expect(draft.totalCents).toMatchObject({ value: 377, differenceCents: 0, needsReview: true });
  });
  it('never drops a large final product price when the footer hypothesis fails', () => {
    const draft = parseGermanReceipt([
      block('Kaufland', 0.15, 0.02, 0.2),
      block('Milch', 0.13, 0.1, 0.2),
      block('2,18 B', 0.7, 0.1, 0.1),
      block('Joghurt', 0.13, 0.15, 0.25),
      block('1,59 B', 0.7, 0.15, 0.1),
      block('Käse', 0.1, 0.18, 0.11, 0.04),
      block('4,99', 0.67, 0.18, 0.14, 0.04),
      block('Kartenzahlung', 0.14, 0.225, 0.25),
    ]);
    expect(draft.items.map((item) => item.name)).toEqual(['Milch', 'Joghurt', 'Käse']);
    expect(draft.totalCents.value).toBeNull();
  });
  it('requires a balanced total to keep a calculated amount with a damaged separator', () => {
    const parse = (total: string) =>
      parseGermanReceipt(`Kaufland\nBirnen\n3 * 1,20 8 60 B\nSumme ${total}`);
    expect(parse('3,60').items[0].lineTotalCents).toMatchObject({ value: 360, needsReview: true });
    expect(parse('8,60').items[0].lineTotalCents.value).toBeNull();
  });
  it('keeps a quantity row above an ALDI item, despite a tight gap to the preceding item', () => {
    const draft = parseGermanReceipt([
      block('A L D I', 0.28, 0.02, 0.15),
      block('Haferdrink', 0.1, 0.2, 0.25),
      block('1,99 € 1', 0.7, 0.205, 0.17),
      block('3 x 0,49 €', 0.21, 0.222, 0.18),
      block('Brötchen', 0.1, 0.247, 0.25),
      block('1,47 € 2', 0.7, 0.25, 0.17),
      block('Zu zahlen 3,46', 0.1, 0.28, 0.7),
    ]);
    expect(draft.items.map((item) => [item.name, item.quantity])).toEqual([
      ['Haferdrink', null],
      ['Brötchen', 3],
    ]);
    expect(draft.totalCents.differenceCents).toBe(0);
  });
});

describe('receipt rows with separate quantity and price columns', () => {
  it('joins a Kaufland price line to the name above and keeps inline multipliers', () => {
    const draft = parseGermanReceipt(
      [
        'Kauf land',
        'Preis EUR',
        'Bio Milch 3 * 1,09 3,27 B',
        'Käse 1kg',
        '2 * 2,35 4,70 B',
        'K Card Rabatt -0,70',
        'Äpfel 1,00 B',
        'Summe 8,27',
      ].join('\n'),
    );
    expect(draft.market.value).toBe('KAUFLAND');
    expect(
      draft.items.map((item) => [
        item.name,
        item.quantity,
        item.unitPriceCents?.value,
        item.lineTotalCents.value,
      ]),
    ).toEqual([
      ['Bio Milch', 3, 109, 327],
      ['Käse 1kg', 2, 235, 470],
      ['Äpfel', null, undefined, 100],
    ]);
    expect(draft.items[1].sourceLineIndex).toBe(3);
    expect(draft.items[1].lineTotalCents.sourceLineIndex).toBe(4);
    expect(draft.totalCents.differenceCents).toBe(0);
  });

  it('does not split a single price into a multiplier and a rate', () => {
    const draft = parseGermanReceipt('Kaufland\nOlivenöl\n20,69 1,38 B');
    expect(draft.items.some((item) => item.quantity === 2)).toBe(false);
  });

  it('binds ALDI rates only to the following product, even across equal totals', () => {
    const draft = parseGermanReceipt(
      [
        'A L DI',
        'Milch 1,80 € 1',
        '3 x 0,60 €',
        'Saft 1,80 € 2',
        '3 x 0,25 €',
        'PFANDWERT 0,25 0,75 € 2',
        'Positionsrabatt 10% -0,18 €',
        '2X1,30 €',
        'Müsli 2,60 € 1',
        'ZU ZAHLEN 6,77 €',
      ].join('\n'),
    );
    expect(draft.market.value).toBe('ALDI');
    expect(
      draft.items.map((item) => [item.name, item.quantity, item.unitPriceCents?.value]),
    ).toEqual([
      ['Milch', null, undefined],
      ['Saft', 3, 60],
      ['Müsli', 2, 130],
    ]);
    expect(draft.excludedLines.map((line) => line.reason)).toEqual(['deposit', 'discount']);
    expect(draft.totalCents.differenceCents).toBe(0);
  });

  it('does not assign a rate across a discount, a page break or a conflicting price', () => {
    const draft = parseGermanReceipt(
      [
        'ALDI NORD',
        '2 x 0,90 €',
        'Rabatt -0,10',
        'Reis 1,80',
        '2 x 0,90 €',
        'Birnen 1,81',
        '2 x 0,90 €',
        'Mehl 1,80',
      ].map((text, index) => ({ text, pageIndex: index === 7 ? 1 : 0, confidence: 1 })),
    );
    expect(draft.items.map((i) => i.quantity)).toEqual([null, null, null]);
    expect(draft.items[1].needsReview).toBe(true);
    expect(draft.items[1].lineTotalCents.value).toBe(181);
  });

  it('keeps printed amounts on disagreement, missing multipliers and broken rates', () => {
    const draft = parseGermanReceipt(
      'Kaufland\nHaferflocken\n4 * 0,55 2,21 B\nMilch\n2 1,20 2,40 B\nQuark 2 *1 2,48 B',
    );
    expect(
      draft.items.map((i) => [
        i.name,
        i.quantity,
        i.unitPriceCents?.value,
        i.lineTotalCents.value,
        i.needsReview,
      ]),
    ).toEqual([
      ['Haferflocken', 4, 55, 221, true],
      ['Milch', 2, 120, 240, true],
      ['Quark', 2, undefined, 248, true],
    ]);
  });
});
