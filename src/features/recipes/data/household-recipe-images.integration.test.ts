import { assertLocalSupabase, setupTwoDevices } from '../../../../test/setup-two-devices';

it('erlaubt Mitgliedern Rezeptbilder und verweigert weitere Uploads direkt nach der Sperre', async () => {
  assertLocalSupabase();
  const { householdId, deviceA, deviceB, teardown } = await setupTwoDevices(
    'recipe-images',
    'member',
  );
  const files = [
    { bucket: 'recipe-covers', path: `${householdId}/recipe.jpg` },
    { bucket: 'recipe-step-images', path: `${householdId}/step/image.jpg` },
  ];
  const options = { contentType: 'image/jpeg', upsert: true };
  const initial = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
  const replacement = new Uint8Array([0xff, 0xd8, 0xff, 0xfe, 0, 2, 0xff, 0xd9]);

  try {
    for (const { bucket, path } of files) {
      const storage = deviceB.client.storage.from(bucket);
      expect((await storage.upload(path, initial, options)).error).toBeNull();
      expect((await storage.upload(path, replacement, options)).error).toBeNull();
      const { data, error } = await deviceA.client.storage.from(bucket).download(path);
      expect(error).toBeNull();
      expect(data?.size).toBe(replacement.length);
    }

    const { data } = await deviceB.client.auth.getUser();
    if (!data.user) throw new Error('Das Testkonto fehlt.');
    await deviceA.client
      .rpc('block_household_member', {
        hid: householdId,
        blocked_uid: data.user.id,
      })
      .throwOnError();

    for (const { bucket, path } of files) {
      const storage = deviceB.client.storage.from(bucket);
      expect((await storage.upload(path, initial, options)).error).not.toBeNull();
      expect((await storage.upload(`${path}.new.jpg`, initial, options)).error).not.toBeNull();
      expect((await storage.download(path)).error).not.toBeNull();
    }
  } finally {
    try {
      for (const { bucket, path } of files) {
        await deviceA.client.storage.from(bucket).remove([path, `${path}.new.jpg`]);
      }
    } finally {
      await teardown();
    }
  }
});
