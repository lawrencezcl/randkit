import test from 'node:test';
import assert from 'node:assert/strict';
import {
  shuffleList,
  splitIntoTeams,
  generatePairs,
  generateSecretSanta,
  generateDraftOrder,
  generateNumbers,
  rollDicePool,
  generateBoggleBoard,
  generatePassword,
  calculateEntropyBits,
  getContrastRatio,
  generateRandomDates,
  isValidLuhn,
  generateTestCreditCards,
  generateIpAddresses,
  generateMacAddresses,
  generateSyntheticEmails,
  generateSyntheticAddresses,
  sampleDataset,
} from './randomEngine';
import { NOUNS_LIST, US_CA_CITIES } from '../data/datasets';
import { getSeoForRoute, buildSitemapXml, buildLlmsTxt, GENERATORS } from '../data/seoCatalog';
import { buildRobotsTxt, injectSeoIntoHtml } from './seoHtml';

test('shuffleList preserves elements, trims empty lines, and reproduces identically with seed', () => {
  const input = ['Alpha', '  Beta  ', '', 'Gamma', 'Delta', 'Beta'];
  const r1 = shuffleList(input, { removeDuplicates: true, trimEmpty: true, seed: 'TESTSEED1' });
  const r2 = shuffleList(input, { removeDuplicates: true, trimEmpty: true, seed: 'TESTSEED1' });

  assert.deepEqual(r1.items, r2.items);
  assert.equal(r1.originalCount, 5);
  assert.equal(r1.uniqueCount, 4);
  assert.deepEqual([...r1.items].sort(), ['Alpha', 'Beta', 'Delta', 'Gamma']);
});

test('sampleDataset returns unique items by default and respects quantity', () => {
  const res = sampleDataset(NOUNS_LIST, 12, false, 'NOUN12');
  assert.equal(res.items.length, 12);
  assert.equal(new Set(res.items.map((x) => x.label)).size, 12);
});

test('splitIntoTeams balances members evenly across requested teams', () => {
  const names = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
  const res = splitIntoTeams(names, { mode: 'teams', count: 3, assignLeaders: true, seed: 'TEAM7' });
  assert.equal(res.teams.length, 3);
  assert.equal(res.totalMembers, 7);
  const sizes = res.teams.map((t) => t.members.length).sort();
  assert.deepEqual(sizes, [2, 2, 3]);
  for (const team of res.teams) {
    assert.equal(team.leader, team.members[0]);
  }
});

test('generatePairs handles odd participants with group-of-three or bye', () => {
  const names = ['P1', 'P2', 'P3', 'P4', 'P5'];
  const trio = generatePairs(names, 'group-of-three', 'PAIRSEED');
  assert.equal(trio.pairs.length, 2);
  assert.equal(trio.pairs[0].length, 2);
  assert.equal(trio.pairs[1].length, 3);
  assert.equal(trio.byeMember, null);

  const bye = generatePairs(names, 'bye', 'PAIRSEED');
  assert.equal(bye.pairs.length, 2);
  assert.ok(bye.byeMember !== null);
});

test('generateSecretSanta guarantees zero self-assignments and bijective pairings', () => {
  const people = ['Alice', 'Bob', 'Charlie', 'Diana', 'Evan', 'Fiona'];
  const res = generateSecretSanta(people, 'SANTA2026');
  assert.equal(res.assignments.length, 6);

  const givers = new Set<string>();
  const receivers = new Set<string>();
  for (const a of res.assignments) {
    assert.notEqual(a.giver, a.receiver);
    givers.add(a.giver);
    receivers.add(a.receiver);
  }
  assert.equal(givers.size, 6);
  assert.equal(receivers.size, 6);

  assert.throws(() => generateSecretSanta(['Solo']), /at least 2/);
});

test('generateDraftOrder reverses even rounds in snake mode', () => {
  const managers = ['M1', 'M2', 'M3', 'M4'];
  const draft = generateDraftOrder(managers, 2, true, 'DRAFT2026');
  assert.equal(draft.rounds.length, 2);
  assert.deepEqual(
    draft.rounds[0].picks.map((p) => p.participant),
    draft.order,
  );
  assert.deepEqual(
    draft.rounds[1].picks.map((p) => p.participant),
    [...draft.order].reverse(),
  );
  assert.equal(draft.rounds[1].picks[3].overallPick, 8);
});

test('generateNumbers respects bounds, unique constraint, sorting, and error validation', () => {
  const res = generateNumbers({
    min: 10,
    max: 20,
    count: 5,
    unique: true,
    sort: 'asc',
    seed: 'NUM10',
  });
  assert.equal(res.numbers.length, 5);
  assert.equal(new Set(res.numbers).size, 5);
  for (let i = 0; i < res.numbers.length; i++) {
    assert.ok(res.numbers[i] >= 10 && res.numbers[i] <= 20);
    if (i > 0) assert.ok(res.numbers[i] > res.numbers[i - 1]);
  }

  assert.throws(() => {
    generateNumbers({ min: 1, max: 3, count: 5, unique: true, sort: 'none' });
  }, /Cannot generate 5 unique integers/);
});

test('rollDicePool and generateBoggleBoard produce valid tabletop outputs', () => {
  const res = rollDicePool(4, 6, 3, 'DICE4D6');
  assert.equal(res.rolls.length, 4);
  assert.equal(res.total, res.subtotal + 3);

  const board = generateBoggleBoard('BOGGLE5X5');
  assert.equal(board.cells.length, 25);
  for (const cell of board.cells) {
    assert.ok(cell === 'Qu' || /^[A-Z]$/.test(cell));
  }
});

test('generatePassword enforces length, character classes, and entropy math', () => {
  const pw = generatePassword({
    length: 16,
    upper: true,
    lower: true,
    numbers: true,
    symbols: true,
    excludeAmbiguous: true,
  });
  assert.equal(pw.value.length, 16);
  assert.ok(pw.entropyBits > 90);
  assert.equal(pw.strengthLabel, 'Very Strong');
  assert.equal(calculateEntropyBits(10, 64), 60);
});

test('getContrastRatio returns exact 21 for black on white', () => {
  assert.equal(getContrastRatio('#000000', '#FFFFFF'), 21);
  assert.equal(getContrastRatio('#FFFFFF', '#FFFFFF'), 1);
});

test('generateRandomDates filters out weekends when weekdaysOnly is true', () => {
  const dates = generateRandomDates({
    startDate: '2026-06-01',
    endDate: '2026-06-30',
    count: 15,
    weekdaysOnly: true,
    seed: 'DATEJUNE',
  });
  assert.equal(dates.length, 15);
  for (const d of dates) {
    const day = new Date(d).getUTCDay();
    assert.notEqual(day, 0);
    assert.notEqual(day, 6);
  }
});

test('Dev & QA mock generators produce Luhn-valid cards, valid IPs, MACs, emails, and addresses', () => {
  const cards = generateTestCreditCards(9, 'all', 'CARDS9');
  assert.equal(cards.length, 9);
  for (const card of cards) {
    assert.equal(isValidLuhn(card.number), true, `Failed Luhn for ${card.number}`);
  }

  const ipv4s = generateIpAddresses(5, 'ipv4', true, 'IP4');
  assert.equal(ipv4s.length, 5);
  for (const ip of ipv4s) {
    assert.match(ip, /^(10\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.)/);
  }

  const macs = generateMacAddresses(4, true, ':', 'MAC4');
  assert.equal(macs.length, 4);
  for (const mac of macs) {
    assert.match(mac, /^([0-9A-F]{2}:){5}[0-9A-F]{2}$/);
  }

  const emails = generateSyntheticEmails(['Maya', 'Liam'], ['Chen', 'Patel'], 4, 'example.com', 'EMAIL4');
  assert.equal(emails.length, 4);
  for (const e of emails) {
    assert.match(e, /@example\.(com|org|net)$/);
  }

  const addrs = generateSyntheticAddresses(US_CA_CITIES, 4, 'ADDR4');
  assert.equal(addrs.length, 4);
  assert.ok(addrs[0].street.length > 4);
});

test('SEO catalog produces valid JSON-LD, sitemap, and llms.txt for all 40 generators', () => {
  assert.equal(GENERATORS.length, 40);
  const homeSeo = getSeoForRoute('/', 'https://randkit.app');
  assert.equal(homeSeo.canonicalPath, '/');
  assert.ok(Array.isArray(homeSeo.jsonLd['@graph']));

  const santaSeo = getSeoForRoute('/generators/secret-santa', 'https://randkit.app');
  assert.equal(santaSeo.canonicalPath, '/generators/secret-santa');
  assert.ok(santaSeo.title.includes('Secret Santa'));

  const sitemap = buildSitemapXml('https://randkit.app');
  assert.ok(sitemap.includes('https://randkit.app/generators/boggle-board'));
  assert.ok(sitemap.includes('https://randkit.app/generators/test-credit-cards'));
  assert.ok(sitemap.includes('https://randkit.app/seo-geo'));

  const llms = buildLlmsTxt('https://randkit.app');
  assert.ok(llms.includes('# RandKit'));
  assert.ok(llms.includes('All 40 Generators'));
});

test('SSR SEO HTML injector and robots.txt helper render route-specific canonical tags and JSON-LD', () => {
  const sampleHtml = '<head><title>X</title><meta name="description" content="Y" /><meta property="og:type" content="website" /><meta property="og:title" content="X" /><meta property="og:description" content="Y" /><meta name="twitter:title" content="X" /><meta name="twitter:description" content="Y" /><!--SSR_CANONICAL--><!--SSR_JSONLD--></head>';
  const out = injectSeoIntoHtml(sampleHtml, '/generators/pictionary-words', 'https://randkit.workers.dev');
  assert.ok(out.includes('<link rel="canonical" href="https://randkit.workers.dev/generators/pictionary-words" />'));
  assert.ok(out.includes('application/ld+json'));
  assert.ok(out.includes('Pictionary'));
  const robots = buildRobotsTxt('https://randkit.workers.dev');
  assert.ok(robots.includes('PerplexityBot'));
  assert.ok(robots.includes('Sitemap: https://randkit.workers.dev/sitemap.xml'));
});
