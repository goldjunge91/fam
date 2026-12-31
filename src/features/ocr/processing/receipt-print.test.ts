import {
  joinedAbbreviation,
  planPrintedRows,
  printedRaster,
  readPrintedRows,
  readsDigitAndLetter,
} from './receipt-print';

const box = { x: 0.12, y: 0.1, width: 0.36, height: 0.04 };
const row = (name: string) => ({ name, needsReview: true });
const pitch = 0.02;
const items = ['Bio Milch', 'Bio Sahne', 'Haferbrot', 'Weizenmehl', 'Apfelsaft', 'Karotten'].map(
  row,
);
const boxes = items.map(({ name }, i) => ({
  ...box,
  y: 0.2 + i * 0.08,
  width: name.length * pitch,
}));
const panel = (name: string, width: number = name.length * pitch) =>
  planPrintedRows([row(name), ...items], [{ ...box, width }, ...boxes]);

describe('printed cells', () => {
  it('requires a stable pitch and matching text on the same row', () => {
    const p = panel('Bio D .Mehl', 0.2);
    const name = 'Bio D.Mehl';
    expect(p.pitch).toBeCloseTo(pitch);
    expect(joinedAbbreviation('Bio D .Mehl', { ...box, width: 0.2 }, p.pitch, [name, name])).toBe(
      name,
    );
    expect(
      joinedAbbreviation('Bio D .Mehl', { ...box, width: 0.22 }, p.pitch, [name, name]),
    ).toBeUndefined();
    expect(
      joinedAbbreviation('Bio D .Mehl', { ...box, width: 0.2 }, p.pitch, [name, 'Bio D .Mehl']),
    ).toBeUndefined();
    expect(
      joinedAbbreviation('Bio D .Mehl', { ...box, width: 0.2 }, undefined, [name, name]),
    ).toBeUndefined();
    expect(planPrintedRows(items, boxes.slice(0, 3)).pitch).toBeUndefined();
  });
  it('rejects invalid raster layouts', () => {
    const data = {
      width: 1,
      height: 1,
      pixelFormat: 'BGRA',
      buffer: new Uint8Array([5, 88, 44, 255]).buffer,
    };
    expect(printedRaster(data)?.pixel(0, 0)).toBe(88);
    expect(printedRaster({ ...data, width: 2 })).toBeUndefined();
    expect(printedRaster({ ...data, pixelFormat: 'RGB' })).toBeUndefined();
  });
  function stems(rising: boolean) {
    return {
      width: 180,
      height: 40,
      pixel: (x: number, y: number) => {
        const col = x % 20;
        if (x < 140 || y > 35) return 240;
        const start = x < 160 || rising ? 8 : 4;
        return (col >= 15 && col <= 17 && y >= 4) ||
          (col >= 10 && col <= 15 && y >= start && y < start + 4)
          ? 20
          : 240;
      },
    };
  }
  it('requires a flat second head and a rising first head in the actual pixels', async () => {
    expect(readsDigitAndLetter(stems(false), 20)).toBe(true);
    expect(readsDigitAndLetter(stems(true), 20)).toBe(false);
    expect(readsDigitAndLetter({ ...stems(false), pixel: () => 150 }, 20)).toBe(false);
    expect(readsDigitAndLetter(stems(false), 8)).toBe(false);
    const p = panel('Vollmilch 11');
    const image = stems(false);
    const result = await readPrintedRows(p, async () => ({
      ...image,
      width: 240,
      pixel: (x, y) => image.pixel(x - 60, y),
    }));
    expect(result.get(p.targets[0].box)).toBe('Vollmilch 1l');
    expect((await readPrintedRows(p, async () => undefined)).size).toBe(0);
  });
  it('rejects a missing character, a conflicting prefix and a single example', async () => {
    const names = ['BMilch', 'BIO.Sahne', 'BIO.Butter', ...items.map((t) => t.name)];
    const bounds = names.map((name, i) => ({
      ...box,
      y: i * 0.08,
      width: (i === 0 ? 9 : name.length) * pitch,
    }));
    const plan = planPrintedRows(names.map(row), bounds);
    const read = async (b: typeof box, blank = false) => ({
      width: Math.round(b.width / pitch) * 20,
      height: 48,
      pixel: (x: number, y: number) =>
        blank && b === bounds[0] && x >= 20 && x < 40
          ? 210
          : (x % 20 >= 4 && x % 20 < 9 && y > 7 && y < 38) ||
              (x % 20 >= 6 && x % 20 < 16 && y > 29 && y < 37)
            ? 40
            : 210,
    });
    expect((await readPrintedRows(plan, read)).get(bounds[0])).toBe('BIO.Milch');
    expect((await readPrintedRows(plan, (b) => read(b, true))).size).toBe(0);
    expect((await readPrintedRows({ ...plan, rows: plan.rows.slice(0, 2) }, read)).size).toBe(0);
    const conflict = planPrintedRows(
      names.map((s, i) => row(i === 2 ? 'BGL.Butter' : s)),
      bounds,
    );
    expect((await readPrintedRows(conflict, read)).size).toBe(0);
  });
});
