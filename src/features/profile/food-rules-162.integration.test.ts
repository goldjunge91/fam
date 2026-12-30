import { assertLocalSupabase, setupTwoDevices } from '../../../test/setup-two-devices';

test('Build 162 speichert das Profil nach Einwilligung und respektiert einen späteren Widerruf', async () => {
  assertLocalSupabase();
  const { deviceA, deviceB, teardown } = await setupTwoDevices('rules162');
  try {
    const {
      data: { user },
    } = await deviceA.client.auth.getUser();
    if (!user) throw new Error('Lokales Testkonto fehlt');
    const current = deviceA.client.from('profile_food_rules');
    const legacy = deviceB.client.from('profile_food_rules');
    // Build 162 (cb0a6ee1) sendet bei jeder Profiländerung alle fünf Listen.
    const payload = {
      user_id: user.id,
      allergy_codes: ['milk'],
      custom_allergies: [],
      intolerance_codes: ['lactose'],
      custom_intolerances: [],
      disliked_foods: ['Pilze'],
    };
    const { data: original } = await current
      .insert({ ...payload, health_consent_version: 1 })
      .select('health_decided_at, health_decided_by')
      .single()
      .throwOnError();

    await legacy
      .upsert({ ...payload, disliked_foods: ['Erbsen'] }, { onConflict: 'user_id' })
      .throwOnError();
    const { data } = await current.select('*').single().throwOnError();
    expect(data).toMatchObject({
      ...payload,
      ...original,
      disliked_foods: ['Erbsen'],
      health_consent_version: 1,
    });

    await current
      .update({ allergy_codes: [], intolerance_codes: [], health_consent_version: null })
      .eq('user_id', user.id)
      .throwOnError();
    const { error } = await legacy.upsert(payload, { onConflict: 'user_id' });
    expect(error?.code).toBe('23514');
    const after = await current.select('*').single().throwOnError();
    expect(after.data).toMatchObject({
      allergy_codes: [],
      intolerance_codes: [],
      health_consent_version: null,
      disliked_foods: ['Erbsen'],
    });
  } finally {
    await teardown();
  }
}, 30000);
