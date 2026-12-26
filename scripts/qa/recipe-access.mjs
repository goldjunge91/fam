// Nur der ausdrücklich freigegebene Testhaushalt mit fest zugeordnetem Testmitglied.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { downloadHouseholdImage } from '../../src/features/recipes/data/download-household-image.ts';

const folder = '.tmp/household-qa/';
const recovery = `${folder}rejoin.json`;
function fixture({ buyer, member }) {
  const file = `${folder}fixture.json`;
  assert.equal(statSync(file).mode & 0o077, 0);
  const qa = JSON.parse(readFileSync(file, 'utf8'));
  assert(qa.actor === buyer.id && qa.uid === member.id && qa.uid !== qa.actor);
  for (const id of [qa.recipe, qa.hid, qa.step, qa.image]) assert.match(id, /^[a-f0-9-]{36}$/);
  return qa;
}
const read = async (q) => {
  const result = await q;
  if (result.error) throw new Error('Testkonto abgleichen');
  return result.data;
};

async function blocked(client, qa) {
  return (
    (
      await read(
        client
          .from('household_member_blocks')
          .select('user_id')
          .eq('household_id', qa.hid)
          .eq('user_id', qa.uid),
      )
    ).length === 1
  );
}

export async function recover(accounts) {
  const qa = fixture(accounts);
  const {
    buyer: { client: admin },
    member: { client: guest },
  } = accounts;
  const state = JSON.parse(readFileSync(recovery, 'utf8'));
  assert(state.uid === qa.uid && state.hid === qa.hid);
  if (!state.id) {
    // Abbruch vor dem Speichern der Einladung. Die Sperre kann noch nicht erfolgt sein.
    assert.equal(await blocked(admin, qa), false);
    const membership = await read(
      admin
        .from('household_members')
        .select('role')
        .eq('household_id', qa.hid)
        .eq('user_id', qa.uid)
        .single(),
    );
    assert.equal(membership.role, 'member');
    unlinkSync(recovery);
    return;
  }
  if (await blocked(admin, qa)) {
    await read(admin.rpc('unblock_household_member', { hid: qa.hid, blocked_uid: qa.uid }));
  }
  const role = () =>
    read(
      guest
        .from('household_members')
        .select('role')
        .eq('household_id', qa.hid)
        .eq('user_id', qa.uid)
        .maybeSingle(),
    );
  if (!(await role())) {
    if (Date.parse(state.expires_at) <= Date.now()) {
      Object.assign(state, await invite(admin, qa));
      writeFileSync(recovery, JSON.stringify(state), { mode: 0o600 });
    }
    assert.equal(await read(guest.rpc('redeem_invite', { invite_code: state.code })), qa.hid);
  }
  assert.equal((await role())?.role, 'member');
  assert.equal(await blocked(admin, qa), false);
  const invitation = await read(
    admin
      .from('household_invites')
      .select('uses')
      .eq('id', state.id)
      .eq('household_id', qa.hid)
      .single(),
  );
  if (!invitation.uses)
    await read(
      admin
        .from('household_invites')
        .update({ revoked_at: new Date().toISOString() })
        .eq('household_id', qa.hid)
        .eq('id', state.id),
    );
  unlinkSync(recovery);
}

const invite = (admin, qa) =>
  read(
    admin
      .from('household_invites')
      .insert({
        household_id: qa.hid,
        created_by: qa.actor,
        max_uses: 1,
        expires_at: new Date(Date.now() + 900000).toISOString(),
      })
      .select('id,code,expires_at')
      .single(),
  );

export async function verifyImages(accounts, home, observe = false) {
  const qa = fixture(accounts);
  assert.equal(qa.hid, home);
  const {
    buyer: { client: admin },
    member: { client: guest },
  } = accounts;
  const recipe = await read(
    admin
      .from('recipes')
      .select('cover_image_path')
      .eq('id', qa.recipe)
      .eq('household_id', home)
      .eq('title', 'QA Sperrprobe 2612')
      .eq('created_by', qa.actor)
      .is('deleted_at', null)
      .single(),
  );
  const step = await read(
    admin
      .from('recipe_step_images')
      .select('storage_path')
      .eq('recipe_id', qa.recipe)
      .eq('step_id', qa.step)
      .eq('id', qa.image)
      .eq('household_id', home)
      .single(),
  );
  assert.equal(recipe.cover_image_path, `${home}/${qa.recipe}.png`);
  assert.equal(step.storage_path, `${home}/${qa.step}/${qa.image}.png`);
  const files = [
    ['recipe-covers', recipe.cover_image_path],
    ['recipe-step-images', step.storage_path],
  ];
  const checkImages = async (allowed) => {
    for (const [bucket, path] of files) {
      const file = await downloadHouseholdImage(guest, bucket, path, AbortSignal.timeout(10000));
      if (allowed) assert.equal(file?.size, statSync('assets/images/favicon.png').size);
      else assert.equal(file, null);
    }
    return new Date().toISOString();
  };
  const before = await checkImages(true);
  assert.equal(await blocked(admin, qa), false);
  // Exklusive Reservierung vor jeder Änderung. Keine zweite Sperre nach einem Abbruch.
  writeFileSync(recovery, JSON.stringify({ uid: qa.uid, hid: home }), { flag: 'wx', mode: 0o600 });
  let code;
  try {
    const invitation = await invite(admin, qa);
    writeFileSync(recovery, JSON.stringify({ uid: qa.uid, hid: home, ...invitation }), {
      mode: 0o600,
    });
    code = invitation.code;
  } catch (e) {
    unlinkSync(recovery);
    throw e;
  }
  let denied;
  try {
    await read(admin.rpc('block_household_member', { hid: home, blocked_uid: qa.uid }));
    assert(await blocked(admin, qa));
    denied = await checkImages(false);
    const attempt = await guest.rpc('redeem_invite', { invite_code: code });
    assert(attempt.error?.message.includes('gesperrt'));
    if (observe) {
      execFileSync('python3', ['scripts/qa/simulator.py', 'observe'], {
        stdio: 'pipe',
        timeout: 45000,
      });
    }
  } finally {
    await recover(accounts);
  }
  return { before, denied, restored: await checkImages(true), invitationBlocked: true };
}
