import { z } from 'zod';

const maxBytes = 5 * 1024 * 1024;
const description = z.string().max(2000);

function publicAddress(value: string) {
  try {
    const url = new URL(value);
    return (
      ['https:', 'http:'].includes(url.protocol) &&
      !url.username &&
      !url.password &&
      !Array.from(url.searchParams.keys()).some((key) =>
        /(?:token|secret|password|signature|credential|api[-_]?key|^key$|^sig$|^auth$)/i.test(key),
      )
    );
  } catch {
    return false;
  }
}
const link = description.refine((value) => !value || publicAddress(value)).optional();
export const photoCredits = {
  sourceUrl: link,
  sourcePageUrl: link,
  author: description.optional(),
  licenseUrl: link,
  attributionRequired: z.boolean().optional(),
  attributionText: description.optional(),
  rightsConfirmed: z.boolean().optional(),
};

export class ImageProblem extends Error {}

export function fileType(bytes: Uint8Array) {
  const starts = (signature: number[], offset = 0) =>
    signature.every((b, i) => bytes[offset + i] === b);
  if (starts([255, 216, 255])) return 'jpeg';
  if (starts([137, 80, 78, 71, 13, 10, 26, 10])) return 'png';
  if (starts([82, 73, 70, 70]) && starts([87, 69, 66, 80], 8)) return 'webp';
  return null;
}

async function limited(message: Request | Response, limit: number) {
  const size = Number(message.headers.get('Content-Length'));
  const tooLarge = () => new ImageProblem('Datei zu groß. Bilder dürfen höchstens 5 MiB haben.');
  if (size > limit) throw tooLarge();
  if (!message.body) throw new ImageProblem('Der Bildinhalt fehlt.');
  const reader = message.body.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > limit) {
      await reader.cancel();
      throw tooLarge();
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes;
}

async function download(address: string, hosts: string) {
  const allowed = new Set(
    hosts
      .toLowerCase()
      .split(',')
      .map((name) => name.trim()),
  );
  const signal = AbortSignal.timeout(15000);
  for (let hop = 0; hop <= 3; hop++) {
    if (!publicAddress(address))
      throw new ImageProblem('Ungültige Bildadresse oder geschützte Zugangsdaten.');
    const url = new URL(address);
    if (
      url.protocol !== 'https:' ||
      url.port ||
      !allowed.has(url.hostname) ||
      !/^[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(url.hostname) ||
      /\.(?:internal|localhost|local|lan|home|invalid)$/.test(url.hostname)
    )
      throw new ImageProblem('Bildadresse nicht zugelassen. Wähle die Datei lokal aus.');
    // Jede Weiterleitung erneut prüfen. Keine Header der Redaktionssitzung weitergeben.
    const response = await fetch(url, {
      method: 'GET',
      redirect: 'manual',
      credentials: 'omit',
      signal,
      headers: { Accept: 'image/jpeg, image/png, image/webp' },
    });
    const location = response.headers.get('Location');
    if ([301, 302, 303, 307, 308].includes(response.status) && location) {
      await response.body?.cancel();
      address = new URL(location, url).href;
      continue;
    }
    if (response.status !== 200) {
      await response.body?.cancel();
      throw new ImageProblem(
        'Bild nicht erreichbar. Prüfe die Adresse oder wähle die Datei lokal aus.',
      );
    }
    return response;
  }
  throw new ImageProblem('Zu viele Weiterleitungen beim Bildabruf.');
}

export async function readImportImage(request: Request, hosts: string, slot: number) {
  let input: Request | Response = request;
  if (request.headers.get('Content-Type') === 'application/json') {
    try {
      const data = JSON.parse(new TextDecoder().decode(await limited(request, 8192)));
      const address = z.string().min(1).max(2000).parse(data?.url);
      input = await download(address, hosts);
    } catch (error) {
      if (error instanceof ImageProblem) throw error;
      throw new ImageProblem('Bildabruf fehlgeschlagen. Prüfe die Adresse.');
    }
  }
  const bytes = await limited(input, maxBytes);
  const type = fileType(bytes);
  if (
    !type ||
    input.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'image/' + type
  )
    throw new ImageProblem('Das Bild muss eine JPEG-, PNG- oder WebP-Datei sein.');
  // Gleiches Bild am selben Platz bleibt bei einem erneuten Versuch dasselbe Speicherobjekt.
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  const hex = Array.from(hash.slice(0, 16), (b) => b.toString(16).padStart(2, '0')).join('');
  const key =
    hex.slice(0, 8) +
    '-' +
    hex.slice(8, 12) +
    '-' +
    hex.slice(12, 16) +
    '-' +
    slot.toString(16).padStart(4, '0') +
    '-' +
    hex.slice(16, 28) +
    '.' +
    type;
  return { bytes, key, type };
}
