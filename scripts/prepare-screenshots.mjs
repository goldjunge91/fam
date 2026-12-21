import { basename, join } from 'node:path';
import sharp from 'sharp';

const [destination, ...files] = process.argv.slice(2);
for (const file of files) {
  const image = sharp(file);
  const { format, width, height, hasAlpha } = await image.metadata();
  if (format !== 'png' || width !== 1320 || height !== 2868) {
    throw new Error(
      `${basename(file)} hat ${width} × ${height} Pixel. Erforderlich ist ein PNG mit 1320 × 2868 Pixeln im Hochformat.`,
    );
  }
  // Der Simulator liefert auch für vollständig deckende Bilder einen Alphakanal.
  if (hasAlpha && !(await image.stats()).isOpaque) {
    throw new Error(`${basename(file)} enthält transparente Pixel.`);
  }
  await image
    .removeAlpha()
    .png()
    .toFile(join(destination, basename(file)));
}
