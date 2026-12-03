import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  GIVEAWAY_ALGORITHM,
  GIVEAWAY_BRUTE_FORCE_NOTE,
  GIVEAWAY_MAX_ENTRIES,
  GIVEAWAY_PATH,
  GIVEAWAY_VERSION,
  buildGiveawayProof,
  buildGiveawayProofQuery,
  buildGiveawayProofUrl,
  canonicalGiveawayJson,
  createGiveawaySession,
  digestCanonicalJson,
  drawGiveaway,
  drawNames,
  editGiveawayInput,
  editGiveawaySettings,
  lockGiveaway,
  parseGiveawayProofJson,
  parseGiveawayProofQuery,
  prepareGiveaway,
  replayGiveaway,
  serializeGiveawayProof,
  unlockGiveaway,
  type GiveawaySettings,
} from './giveawayDraw.ts';

const FIXTURE_LIST = 'Ada\nBea\nCleo\nDiego\nElena\n';
const FIXTURE_SETTINGS: GiveawaySettings = {
  dedupe: true,
  weighted: false,
  winnerCount: 2,
  runnerUpCount: 1,
};
const FIXTURE_DIGEST = '6f18b3c42c603ff97b7389eccc98fa49f9785ed9409770dca3aab1980ea5ec07';
const FIXTURE_WINNERS = ['Diego', 'Ada'];
const FIXTURE_RUNNERS = ['Elena'];

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

function readSource(relativePath: string): string {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

test('the same canonical giveaway input has a stable SHA-256 digest', async () => {
  const prepared = prepareGiveaway(FIXTURE_LIST, FIXTURE_SETTINGS);
  assert.equal(prepared.ok, true);
  if (!prepared.ok) return;
  const json = canonicalGiveawayJson(prepared.prepared.payload);
  const first = await digestCanonicalJson(json);
  const second = await digestCanonicalJson(json);
  assert.equal(first, second);
  assert.equal(first, createHash('sha256').update(json).digest('hex'));
  assert.equal(first, FIXTURE_DIGEST);
  assert.match(json, /"version":"giveaway-draw-v1"/);
  assert.match(json, /"algorithm":"fnv1a-mulberry32-fisher-yates"/);
});

test('changing a name, a weight, dedupe, or a count changes the digest', async () => {
  const base = prepareGiveaway(FIXTURE_LIST, FIXTURE_SETTINGS);
  assert.equal(base.ok, true);
  if (!base.ok) return;
  const baseDigest = await digestCanonicalJson(canonicalGiveawayJson(base.prepared.payload));

  const renamed = prepareGiveaway('Ada\nBea\nCleo\nDiego\nEleno\n', FIXTURE_SETTINGS);
  const weighted = prepareGiveaway('Ada,2\nBea,1\nCleo,1\nDiego,1\nElena,1\n', {
    ...FIXTURE_SETTINGS,
    weighted: true,
  });
  const dedupedOff = prepareGiveaway(FIXTURE_LIST, { ...FIXTURE_SETTINGS, dedupe: false });
  const moreWinners = prepareGiveaway(FIXTURE_LIST, { ...FIXTURE_SETTINGS, winnerCount: 1, runnerUpCount: 1 });

  for (const variant of [renamed, weighted, dedupedOff, moreWinners]) {
    assert.equal(variant.ok, true);
    if (!variant.ok) return;
    const digest = await digestCanonicalJson(canonicalGiveawayJson(variant.prepared.payload));
    assert.notEqual(digest, baseDigest);
  }
});

test('a fixed list, seed, and settings always draw the same disjoint names', () => {
  const prepared = prepareGiveaway(FIXTURE_LIST, FIXTURE_SETTINGS);
  assert.equal(prepared.ok, true);
  if (!prepared.ok) return;
  const first = drawNames(prepared.prepared.payload, 'GIVEAWAY1');
  const second = drawNames(prepared.prepared.payload, 'GIVEAWAY1');
  assert.deepEqual(first, second);
  assert.deepEqual(first.winners, FIXTURE_WINNERS);
  assert.deepEqual(first.runnersUp, FIXTURE_RUNNERS);
  assert.equal(new Set([...first.winners, ...first.runnersUp]).size, 3);

  for (const seed of ['A', 'B', 'SEED99', 'g1', 'another-seed']) {
    const drawn = drawNames(prepared.prepared.payload, seed);
    assert.equal(drawn.winners.length, 2);
    assert.equal(drawn.runnersUp.length, 1);
    const all = [...drawn.winners, ...drawn.runnersUp];
    assert.equal(new Set(all).size, all.length);
    assert.ok(all.length <= prepared.prepared.poolSize);
    for (const name of all) {
      assert.ok(prepared.prepared.payload.entries.some((entry) => entry.name === name));
    }
  }
});

test('dedupe is case-insensitive, keeps the first spelling, and sums weights', () => {
  const summed = prepareGiveaway('Ada,2\nada,3\nADA,1\nBea,4\n', {
    dedupe: true,
    weighted: true,
    winnerCount: 1,
    runnerUpCount: 0,
  });
  assert.equal(summed.ok, true);
  if (!summed.ok) return;
  assert.deepEqual(summed.prepared.payload.entries, [
    { name: 'Ada', weight: 6 },
    { name: 'Bea', weight: 4 },
  ]);

  const firstOnly = prepareGiveaway('Ada\nada\nADA\n', {
    dedupe: true,
    weighted: false,
    winnerCount: 1,
    runnerUpCount: 0,
  });
  assert.equal(firstOnly.ok, true);
  if (!firstOnly.ok) return;
  assert.deepEqual(firstOnly.prepared.payload.entries, [{ name: 'Ada', weight: 1 }]);

  const tickets = prepareGiveaway('Ada\nAda\n', {
    dedupe: false,
    weighted: false,
    winnerCount: 1,
    runnerUpCount: 0,
  });
  assert.equal(tickets.ok, true);
  if (!tickets.ok) return;
  assert.equal(tickets.prepared.payload.entries.length, 2);
  assert.equal(tickets.prepared.poolSize, 1);
});

test('CSV headers are optional and invalid weights, empty lists, and oversized counts fail clearly', () => {
  const withHeader = prepareGiveaway('Name,Weight\nAda,2\nBea,3\n', {
    dedupe: false,
    weighted: true,
    winnerCount: 1,
    runnerUpCount: 1,
  });
  assert.equal(withHeader.ok, true);
  if (!withHeader.ok) return;
  assert.deepEqual(withHeader.prepared.payload.entries, [
    { name: 'Ada', weight: 2 },
    { name: 'Bea', weight: 3 },
  ]);

  const nameHeader = prepareGiveaway('name\nAda\nBea\n', {
    dedupe: true,
    weighted: false,
    winnerCount: 1,
    runnerUpCount: 0,
  });
  assert.equal(nameHeader.ok, true);
  if (!nameHeader.ok) return;
  assert.deepEqual(nameHeader.prepared.payload.entries.map((entry) => entry.name), ['Ada', 'Bea']);

  const noHeader = prepareGiveaway('Ada,2\n"Bea, Jr.",3\n', {
    dedupe: false,
    weighted: true,
    winnerCount: 1,
    runnerUpCount: 1,
  });
  assert.equal(noHeader.ok, true);
  if (!noHeader.ok) return;
  assert.deepEqual(noHeader.prepared.payload.entries, [
    { name: 'Ada', weight: 2 },
    { name: 'Bea, Jr.', weight: 3 },
  ]);

  for (const sample of ['Ada,0', 'Ada,-1', 'Ada,1.5', 'Ada,abc']) {
    const invalid = prepareGiveaway(sample, {
      dedupe: false,
      weighted: true,
      winnerCount: 1,
      runnerUpCount: 0,
    });
    assert.equal(invalid.ok, false);
    if (invalid.ok) return;
    assert.match(invalid.error, /Invalid weight/);
    assert.match(invalid.error, /positive integers/);
  }

  const empty = prepareGiveaway('\n   \n', FIXTURE_SETTINGS);
  assert.equal(empty.ok, false);
  if (!empty.ok) assert.match(empty.error, /at least one name/i);

  const oversized = prepareGiveaway('Ada\nBea\nCleo\n', {
    dedupe: true,
    weighted: false,
    winnerCount: 2,
    runnerUpCount: 2,
  });
  assert.equal(oversized.ok, false);
  if (!oversized.ok) assert.match(oversized.error, /cannot exceed the pool/);

  const tooMany = prepareGiveaway(
    Array.from({ length: GIVEAWAY_MAX_ENTRIES + 1 }, (_, index) => `Name ${index}`).join('\n'),
    { dedupe: false, weighted: false, winnerCount: 1, runnerUpCount: 0 },
  );
  assert.equal(tooMany.ok, false);
  if (!tooMany.ok) assert.match(tooMany.error, /at most 10000/);
});

test('draw is refused before lock, edits do not change a lock, and unlock clears the result', async () => {
  const session = createGiveawaySession(FIXTURE_LIST, FIXTURE_SETTINGS);
  const tooSoon = drawGiveaway(session, { seed: 'GIVEAWAY1' });
  assert.equal(tooSoon.ok, false);
  assert.match(tooSoon.error ?? '', /Lock the list before drawing/);
  assert.equal(tooSoon.session.result, null);
  assert.equal(tooSoon.session.phase, 'editing');

  const locked = await lockGiveaway(session);
  assert.equal(locked.ok, true);
  assert.equal(locked.session.phase, 'locked');
  assert.equal(locked.session.locked?.digest, FIXTURE_DIGEST);

  const edited = editGiveawayInput(locked.session, 'Ada\nBea\nZoe\n');
  assert.equal(edited.ok, false);
  assert.match(edited.error ?? '', /locked/i);
  assert.equal(edited.session.inputText, FIXTURE_LIST);
  assert.equal(edited.session.locked?.digest, FIXTURE_DIGEST);

  const retuned = editGiveawaySettings(locked.session, { winnerCount: 3 });
  assert.equal(retuned.ok, false);
  assert.equal(retuned.session.settings.winnerCount, 2);

  const drawn = drawGiveaway(locked.session, {
    seed: 'GIVEAWAY1',
    now: new Date('2026-12-03T12:00:00Z'),
  });
  assert.equal(drawn.ok, true);
  assert.deepEqual(drawn.session.result?.winners, FIXTURE_WINNERS);
  assert.deepEqual(drawn.session.result?.runnersUp, FIXTURE_RUNNERS);
  assert.match(drawn.session.result?.timeNote ?? '', /not a trusted or notarized timestamp/i);

  const redraw = drawGiveaway(drawn.session, { seed: 'OTHER' });
  assert.equal(redraw.ok, false);
  assert.equal(redraw.session.result?.seed, 'GIVEAWAY1');

  const unlocked = unlockGiveaway(drawn.session);
  assert.equal(unlocked.session.phase, 'editing');
  assert.equal(unlocked.session.locked, null);
  assert.equal(unlocked.session.result, null);
  assert.match(unlocked.session.unlockWarning ?? '', /voids the current proof/i);
});

test('the default proof link and JSON omit the full list, and replay checks digest and seed', async () => {
  const locked = await lockGiveaway(createGiveawaySession(FIXTURE_LIST, FIXTURE_SETTINGS));
  const drawn = drawGiveaway(locked.session, { seed: 'GIVEAWAY1', now: new Date('2026-12-03T12:00:00Z') });
  const proof = buildGiveawayProof(drawn.session, false);
  assert.ok(proof);
  if (!proof) return;
  assert.equal(proof.entries, undefined);
  assert.equal(proof.version, GIVEAWAY_VERSION);
  assert.equal(proof.algorithm, GIVEAWAY_ALGORITHM);

  const json = serializeGiveawayProof(proof);
  const query = buildGiveawayProofQuery(proof);
  const url = buildGiveawayProofUrl(proof);
  assert.equal(json.includes('"entries"'), false);
  assert.equal(query.includes('entries='), false);
  assert.equal(url.startsWith('/generators/giveaway-draw?'), true);
  for (const omitted of ['Bea', 'Cleo']) {
    assert.equal(json.includes(omitted), false, omitted);
    assert.equal(query.includes(omitted), false, omitted);
    assert.equal(url.includes(omitted), false, omitted);
  }
  assert.ok(query.includes('proof=1'));
  assert.ok(query.includes(`digest=${FIXTURE_DIGEST}`));
  assert.ok(query.includes('seed=GIVEAWAY1'));
  assert.ok(query.includes('win=Diego'));
  assert.ok(query.includes('ru=Elena'));

  const withList = buildGiveawayProof(drawn.session, true);
  assert.ok(withList?.entries);
  assert.equal(buildGiveawayProofQuery(withList!).includes('Bea'), false);

  const parsed = parseGiveawayProofQuery(query);
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  const replay = await replayGiveaway(FIXTURE_LIST, parsed.proof, FIXTURE_SETTINGS);
  assert.equal(replay.ok, true);
  assert.deepEqual(replay.winners, FIXTURE_WINNERS);

  const altered = await replayGiveaway('Ada\nBea\nCleo\nDiego\nEleno\n', parsed.proof, FIXTURE_SETTINGS);
  assert.equal(altered.ok, false);
  assert.equal(altered.failure, 'digest-mismatch');
  assert.match(altered.message, /Digest mismatch/);

  const tampered = { ...parsed.proof, winners: ['Ada', 'Bea'] };
  const mismatch = await replayGiveaway(FIXTURE_LIST, tampered, FIXTURE_SETTINGS);
  assert.equal(mismatch.failure, 'seed-result-mismatch');
  assert.match(mismatch.message, /Seed vs result mismatch/);

  const settings = await replayGiveaway(FIXTURE_LIST, parsed.proof, { ...FIXTURE_SETTINGS, winnerCount: 3 });
  assert.equal(settings.failure, 'settings-mismatch');
  assert.match(settings.message, /Settings mismatch/);

  const fromJson = parseGiveawayProofJson(json);
  assert.equal(fromJson.ok, true);
  if (!fromJson.ok) return;
  assert.equal(fromJson.proof.entries, undefined);
  const jsonReplay = await replayGiveaway(FIXTURE_LIST, fromJson.proof);
  assert.equal(jsonReplay.ok, true);

  const missing = await replayGiveaway('', parsed.proof);
  assert.equal(missing.failure, 'missing-list');
  assert.match(missing.message, /omits the full list/i);
});

test('giveaway source does not upload lists, store them, or name a wheel product', () => {
  const sources = [
    'src/utils/giveawayDraw.ts',
    'src/components/tools/GiveawayDrawTool.tsx',
  ]
    .map(readSource)
    .join('\n');
  assert.equal(/\bfetch\s*\(/.test(sources), false);
  assert.equal(/XMLHttpRequest|sendBeacon|localStorage|sessionStorage/.test(sources), false);
  assert.equal(/wheel of names/i.test(sources), false);
  assert.equal(/cloudflareinsights|googletagmanager|google-analytics|gtag\s*\(/i.test(sources), false);
  assert.match(sources, /GIVEAWAY_BRUTE_FORCE_NOTE|can be brute-forced/);
  assert.match(GIVEAWAY_BRUTE_FORCE_NOTE, /can be brute-forced/);
  assert.equal(GIVEAWAY_PATH, '/generators/giveaway-draw');
});
