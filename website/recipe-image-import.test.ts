import { ImageProblem, readImportImage } from './recipe-image-import';

const api = 'https://scrappy.example.org/api/admin/recipes';
const hosts = 'images.example.org,cdn.example.org';
const remote = (url: string) =>
  new Request(api, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer session' },
    body: JSON.stringify({ url }),
  });
const jpeg = new Uint8Array([255, 216, 255, 219, 0, 2, 255, 217]);
const headers = { 'Content-Type': 'image/jpeg' };
afterEach(() => jest.restoreAllMocks());

it('prüft jeden Zielwechsel und sendet keine Redaktionsdaten', async () => {
  const send = jest
    .spyOn(global, 'fetch')
    .mockResolvedValueOnce(Response.redirect('https://cdn.example.org/essen.jpg', 302))
    .mockResolvedValueOnce(new Response(jpeg, { headers }));
  const image = await readImportImage(remote('https://images.example.org/reis.jpg'), hosts, 0);
  expect(image.type).toBe('jpeg');
  expect(send).toHaveBeenCalledTimes(2);
  for (const [, init] of send.mock.calls) {
    expect(init).toMatchObject({ redirect: 'manual', credentials: 'omit' });
    expect(Object.keys(init?.headers ?? {})).toEqual(['Accept']);
  }
  const local = (slot: number) =>
    readImportImage(new Request(api, { method: 'POST', headers, body: jpeg }), hosts, slot);
  expect((await local(0)).key).toBe(image.key);
  expect((await local(1)).key).not.toBe(image.key);
});
it.each([
  'http://images.example.org/reis',
  'https://127.0.0.1/bild',
  'https://[::1]/bild',
  'https://images.example.org:8080/bild',
  'https://images.example.org.test/bild',
  'https://user:pass@images.example.org/bild',
  'https://images.example.org/bild?token=privat',
])('sperrt unzulässige Adressen vor dem Abruf (%s)', async (url) => {
  const send = jest.spyOn(global, 'fetch');
  await expect(readImportImage(remote(url), hosts, 0)).rejects.toThrow(ImageProblem);
  expect(send).not.toHaveBeenCalled();
});
it('beendet einen unzulässigen Zielwechsel vor dem zweiten Abruf', async () => {
  const send = jest
    .spyOn(global, 'fetch')
    .mockResolvedValueOnce(Response.redirect('https://127.0.0.1/intern', 307));
  await expect(
    readImportImage(remote('https://images.example.org/reis.jpg'), hosts, 0),
  ).rejects.toThrow('nicht zugelassen');
  expect(send).toHaveBeenCalledTimes(1);
});
it('begrenzt auch Daten ohne Größenangabe und vergleicht Typ und Inhalt', async () => {
  const send = jest
    .spyOn(global, 'fetch')
    .mockResolvedValueOnce(new Response(new Uint8Array(5242881), { headers }))
    .mockResolvedValueOnce(new Response(jpeg, { headers: { 'Content-Type': 'image/png' } }))
    .mockResolvedValueOnce(new Response('kein Bild', { headers }));
  const load = () => readImportImage(remote('https://images.example.org/reis.jpg'), hosts, 0);
  await expect(load()).rejects.toThrow('zu groß');
  await expect(load()).rejects.toThrow('JPEG');
  await expect(load()).rejects.toThrow('JPEG');
  expect(send).toHaveBeenCalledTimes(3);
});
