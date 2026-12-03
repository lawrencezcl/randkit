/**
 * Pure cryptographic and deterministic seeded randomization utilities.
 * Compatible with both browser (window.crypto) and Node.js (globalThis.crypto).
 */

export type RngFn = () => number;

export function hashSeed(seed: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export function createRng(seed?: string): RngFn {
  const cleanSeed = seed?.trim();
  if (cleanSeed && cleanSeed.length > 0) {
    let state = hashSeed(cleanSeed) || 1;
    return () => {
      state = (state + 0x6d2b79f5) | 0;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  return () => {
    const arr = new Uint32Array(1);
    globalThis.crypto.getRandomValues(arr);
    return arr[0] / 4294967296;
  };
}

export function randomInt(min: number, max: number, rng?: RngFn, seed?: string): number {
  const lo = Math.ceil(Math.min(min, max));
  const hi = Math.floor(Math.max(min, max));
  const span = hi - lo + 1;
  if (span <= 1) return lo;

  if (!rng && !seed?.trim()) {
    const limit = Math.floor(4294967296 / span) * span;
    const arr = new Uint32Array(1);
    let value = 0;
    do {
      globalThis.crypto.getRandomValues(arr);
      value = arr[0];
    } while (value >= limit);
    return lo + (value % span);
  }

  const generator = rng ?? createRng(seed);
  return lo + Math.floor(generator() * span);
}

export function generateSeedCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const arr = new Uint32Array(8);
  globalThis.crypto.getRandomValues(arr);
  let out = '';
  for (let i = 0; i < arr.length; i++) {
    out += alphabet[arr[i] % alphabet.length];
  }
  return out;
}

export interface ShuffleOptions {
  removeDuplicates?: boolean;
  trimEmpty?: boolean;
  limit?: number;
  seed?: string;
}

export interface ShuffleResult {
  items: string[];
  originalCount: number;
  uniqueCount: number;
  seedUsed: string;
}

export function shuffleList(rawItems: string[], options: ShuffleOptions = {}): ShuffleResult {
  const { removeDuplicates = false, trimEmpty = true, limit, seed } = options;

  let cleaned = rawItems.map((item) => item.trim());
  if (trimEmpty) {
    cleaned = cleaned.filter((item) => item.length > 0);
  }
  const originalCount = cleaned.length;

  if (removeDuplicates) {
    const seen = new Set<string>();
    cleaned = cleaned.filter((item) => {
      const key = item.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }
  const uniqueCount = cleaned.length;

  const activeSeed = seed?.trim() || generateSeedCode();
  const rng = createRng(activeSeed);
  const copy = [...cleaned];

  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }

  const finalLimit = limit && limit > 0 ? Math.min(limit, copy.length) : copy.length;
  return {
    items: copy.slice(0, finalLimit),
    originalCount,
    uniqueCount,
    seedUsed: activeSeed,
  };
}

export function sampleDataset<T>(
  dataset: T[],
  quantity: number,
  allowDuplicates = false,
  seed?: string,
): { items: T[]; seedUsed: string } {
  if (dataset.length === 0) return { items: [], seedUsed: seed?.trim() || generateSeedCode() };
  const activeSeed = seed?.trim() || generateSeedCode();
  const rng = createRng(activeSeed);
  const safeQty = Math.max(1, Math.min(60, Math.floor(quantity)));

  if (allowDuplicates) {
    const out: T[] = [];
    for (let i = 0; i < safeQty; i++) {
      out.push(dataset[Math.floor(rng() * dataset.length)]);
    }
    return { items: out, seedUsed: activeSeed };
  }

  const copy = [...dataset];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return { items: copy.slice(0, Math.min(safeQty, copy.length)), seedUsed: activeSeed };
}

export interface TeamOptions {
  mode: 'teams' | 'size';
  count: number;
  assignLeaders?: boolean;
  seed?: string;
}

export interface GeneratedTeam {
  name: string;
  members: string[];
  leader: string | null;
}

export interface TeamSplitResult {
  teams: GeneratedTeam[];
  seedUsed: string;
  totalMembers: number;
}

export function splitIntoTeams(rawItems: string[], options: TeamOptions): TeamSplitResult {
  const shuffled = shuffleList(rawItems, {
    removeDuplicates: true,
    trimEmpty: true,
    seed: options.seed,
  });

  const members = shuffled.items;
  if (members.length === 0) {
    return { teams: [], seedUsed: shuffled.seedUsed, totalMembers: 0 };
  }

  const safeCount = Math.max(1, Math.floor(options.count));
  const numTeams =
    options.mode === 'teams'
      ? Math.min(safeCount, members.length)
      : Math.max(1, Math.ceil(members.length / safeCount));

  const buckets: string[][] = Array.from({ length: numTeams }, () => []);
  members.forEach((member, idx) => {
    buckets[idx % numTeams].push(member);
  });

  const teams: GeneratedTeam[] = buckets.map((group, idx) => ({
    name: `Team ${idx + 1}`,
    members: group,
    leader: options.assignLeaders && group.length > 0 ? group[0] : null,
  }));

  return {
    teams,
    seedUsed: shuffled.seedUsed,
    totalMembers: members.length,
  };
}

export interface PairResult {
  pairs: string[][];
  byeMember: string | null;
  seedUsed: string;
}

export function generatePairs(
  rawItems: string[],
  oddHandling: 'group-of-three' | 'bye' = 'group-of-three',
  seed?: string,
): PairResult {
  const shuffled = shuffleList(rawItems, {
    removeDuplicates: true,
    trimEmpty: true,
    seed,
  });

  const items = shuffled.items;
  const pairs: string[][] = [];
  let byeMember: string | null = null;

  for (let i = 0; i < items.length; i += 2) {
    if (i + 1 < items.length) {
      pairs.push([items[i], items[i + 1]]);
    } else if (oddHandling === 'group-of-three' && pairs.length > 0) {
      pairs[pairs.length - 1].push(items[i]);
    } else {
      byeMember = items[i];
    }
  }

  return {
    pairs,
    byeMember,
    seedUsed: shuffled.seedUsed,
  };
}

export interface SecretSantaAssignment {
  giver: string;
  receiver: string;
}

export interface SecretSantaResult {
  assignments: SecretSantaAssignment[];
  seedUsed: string;
}

/**
 * Generates a Secret Santa derangement using a single shuffled Hamiltonian cycle,
 * guaranteeing nobody draws themselves and every participant gives & receives once.
 */
export function generateSecretSanta(rawParticipants: string[], seed?: string): SecretSantaResult {
  const shuffled = shuffleList(rawParticipants, {
    removeDuplicates: true,
    trimEmpty: true,
    seed,
  });

  const list = shuffled.items;
  if (list.length < 2) {
    throw new Error('Secret Santa requires at least 2 unique participants.');
  }

  const assignments: SecretSantaAssignment[] = list.map((giver, idx) => ({
    giver,
    receiver: list[(idx + 1) % list.length],
  }));

  // Sort display by alphabetical giver name so order doesn't leak the cycle
  assignments.sort((a, b) => a.giver.localeCompare(b.giver));

  return {
    assignments,
    seedUsed: shuffled.seedUsed,
  };
}

export interface DraftRound {
  round: number;
  picks: { overallPick: number; slotInRound: number; participant: string }[];
}

export interface DraftOrderResult {
  order: string[];
  rounds: DraftRound[];
  seedUsed: string;
}

export function generateDraftOrder(
  rawParticipants: string[],
  roundsCount = 3,
  snake = true,
  seed?: string,
): DraftOrderResult {
  const shuffled = shuffleList(rawParticipants, {
    removeDuplicates: true,
    trimEmpty: true,
    seed,
  });

  const order = shuffled.items;
  const safeRounds = Math.max(1, Math.min(20, Math.floor(roundsCount)));
  const rounds: DraftRound[] = [];
  let overall = 1;

  for (let r = 1; r <= safeRounds; r++) {
    const isReversed = snake && r % 2 === 0;
    const roundOrder = isReversed ? [...order].reverse() : order;
    const picks = roundOrder.map((participant, idx) => ({
      overallPick: overall++,
      slotInRound: idx + 1,
      participant,
    }));
    rounds.push({ round: r, picks });
  }

  return {
    order,
    rounds,
    seedUsed: shuffled.seedUsed,
  };
}

export interface NumberGenOptions {
  min: number;
  max: number;
  count: number;
  unique: boolean;
  sort: 'none' | 'asc' | 'desc';
  seed?: string;
}

export interface NumberGenResult {
  numbers: number[];
  sum: number;
  average: number;
  minGenerated: number;
  maxGenerated: number;
  seedUsed: string;
}

export function generateNumbers(options: NumberGenOptions): NumberGenResult {
  const lo = Math.floor(Math.min(options.min, options.max));
  const hi = Math.floor(Math.max(options.min, options.max));
  const span = hi - lo + 1;
  const count = Math.max(1, Math.min(1000, Math.floor(options.count)));

  if (options.unique && count > span) {
    throw new Error(
      `Cannot generate ${count} unique integers within range ${lo}–${hi} (only ${span} distinct integers exist).`,
    );
  }

  const activeSeed = options.seed?.trim() || generateSeedCode();
  const rng = createRng(activeSeed);
  const numbers: number[] = [];

  if (options.unique) {
    if (span <= 10000) {
      const pool: number[] = [];
      for (let v = lo; v <= hi; v++) pool.push(v);
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      numbers.push(...pool.slice(0, count));
    } else {
      const used = new Set<number>();
      while (numbers.length < count) {
        const candidate = randomInt(lo, hi, rng);
        if (!used.has(candidate)) {
          used.add(candidate);
          numbers.push(candidate);
        }
      }
    }
  } else {
    for (let i = 0; i < count; i++) {
      numbers.push(randomInt(lo, hi, rng));
    }
  }

  if (options.sort === 'asc') {
    numbers.sort((a, b) => a - b);
  } else if (options.sort === 'desc') {
    numbers.sort((a, b) => b - a);
  }

  const sum = numbers.reduce((acc, n) => acc + n, 0);
  const average = Number((sum / numbers.length).toFixed(2));
  const minGenerated = Math.min(...numbers);
  const maxGenerated = Math.max(...numbers);

  return {
    numbers,
    sum,
    average,
    minGenerated,
    maxGenerated,
    seedUsed: activeSeed,
  };
}

export interface DiceRollResult {
  rolls: number[];
  sides: number;
  modifier: number;
  subtotal: number;
  total: number;
  isCriticalMax: boolean;
  isCriticalMin: boolean;
}

export function rollDicePool(
  count: number,
  sides: number,
  modifier = 0,
  seed?: string,
): DiceRollResult {
  const safeCount = Math.max(1, Math.min(50, Math.floor(count)));
  const safeSides = Math.max(2, Math.min(1000, Math.floor(sides)));
  const rng = seed?.trim() ? createRng(seed) : undefined;
  const rolls: number[] = [];

  for (let i = 0; i < safeCount; i++) {
    rolls.push(randomInt(1, safeSides, rng));
  }

  const subtotal = rolls.reduce((acc, r) => acc + r, 0);
  const total = subtotal + modifier;
  return {
    rolls,
    sides: safeSides,
    modifier,
    subtotal,
    total,
    isCriticalMax: safeCount === 1 && rolls[0] === safeSides,
    isCriticalMin: safeCount === 1 && rolls[0] === 1,
  };
}

// Balanced 5×5 letter dice, including a Qu face. Not a claim of affiliation with a board-game publisher.
const LETTER_DICE_5X5 = [
  'AAAFRS', 'AAEEEE', 'AAFIRS', 'ADENNN', 'AEEEEM',
  'AEEGMU', 'AEGMNN', 'AFIRSY', 'BJKQXZ', 'CCNSTW',
  'CEIILT', 'CEILPT', 'CEIPST', 'DDLNOR', 'DHHLOR',
  'DHHNOT', 'DHLNOR', 'EIIITT', 'EMOTTT', 'ENSSSU',
  'FIPRSY', 'GORRVW', 'HIPRRY', 'NOOTUW', 'OOOTTU',
];

export function generateBoggleBoard(seed?: string): { cells: string[]; seedUsed: string } {
  const activeSeed = seed?.trim() || generateSeedCode();
  const rng = createRng(activeSeed);
  const diceOrder = [...LETTER_DICE_5X5];

  for (let i = diceOrder.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [diceOrder[i], diceOrder[j]] = [diceOrder[j], diceOrder[i]];
  }

  const cells = diceOrder.map((die) => {
    const ch = die[Math.floor(rng() * die.length)];
    return ch === 'Q' ? 'Qu' : ch;
  });

  return { cells, seedUsed: activeSeed };
}

export interface PasswordOptions {
  length: number;
  upper: boolean;
  lower: boolean;
  numbers: boolean;
  symbols: boolean;
  excludeAmbiguous: boolean;
}

export interface PasswordResult {
  value: string;
  entropyBits: number;
  strengthLabel: 'Weak' | 'Fair' | 'Strong' | 'Very Strong';
}

export function calculateEntropyBits(length: number, poolSize: number): number {
  if (length <= 0 || poolSize <= 1) return 0;
  return Math.round(length * Math.log2(poolSize) * 10) / 10;
}

export function generatePassword(options: PasswordOptions): PasswordResult {
  const length = Math.max(4, Math.min(128, Math.floor(options.length)));
  const ambiguous = new Set(['0', 'O', 'o', '1', 'l', 'I']);

  const filterSet = (chars: string) =>
    options.excludeAmbiguous
      ? chars
          .split('')
          .filter((c) => !ambiguous.has(c))
          .join('')
      : chars;

  const sets: string[] = [];
  if (options.upper) sets.push(filterSet('ABCDEFGHIJKLMNOPQRSTUVWXYZ'));
  if (options.lower) sets.push(filterSet('abcdefghijklmnopqrstuvwxyz'));
  if (options.numbers) sets.push(filterSet('0123456789'));
  if (options.symbols) sets.push('!@#$%^&*()-_=+[]{};:,.?');

  const activeSets = sets.filter((s) => s.length > 0);
  if (activeSets.length === 0) {
    throw new Error('Select at least one character set to generate a password.');
  }

  const fullPool = activeSets.join('');
  const chars: string[] = [];

  for (const s of activeSets) {
    if (chars.length < length) {
      chars.push(s[randomInt(0, s.length - 1)]);
    }
  }
  while (chars.length < length) {
    chars.push(fullPool[randomInt(0, fullPool.length - 1)]);
  }

  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(0, i);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }

  const entropyBits = calculateEntropyBits(length, fullPool.length);
  let strengthLabel: PasswordResult['strengthLabel'] = 'Weak';
  if (entropyBits >= 90) strengthLabel = 'Very Strong';
  else if (entropyBits >= 64) strengthLabel = 'Strong';
  else if (entropyBits >= 40) strengthLabel = 'Fair';

  return {
    value: chars.join(''),
    entropyBits,
    strengthLabel,
  };
}

export interface GeneratedColor {
  hex: string;
  r: number;
  g: number;
  b: number;
  h: number;
  s: number;
  l: number;
  contrastWhite: number;
  contrastBlack: number;
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const sNorm = s / 100;
  const lNorm = l / 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = sNorm * Math.min(lNorm, 1 - lNorm);
  const f = (n: number) =>
    lNorm - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [Math.round(255 * f(0)), Math.round(255 * f(8)), Math.round(255 * f(4))];
}

function rgbToHex(r: number, g: number, b: number): string {
  return (
    '#' +
    [r, g, b].map((v) => v.toString(16).padStart(2, '0').toUpperCase()).join('')
  );
}

function relativeLuminance(r: number, g: number, b: number): number {
  const toLinear = (c: number) => {
    const sRGB = c / 255;
    return sRGB <= 0.03928 ? sRGB / 12.92 : Math.pow((sRGB + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function getContrastRatio(hex1: string, hex2: string): number {
  const parse = (hex: string): [number, number, number] => {
    const clean = hex.replace('#', '');
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  };
  const lum1 = relativeLuminance(...parse(hex1));
  const lum2 = relativeLuminance(...parse(hex2));
  const lighter = Math.max(lum1, lum2);
  const darker = Math.min(lum1, lum2);
  return Math.round(((lighter + 0.05) / (darker + 0.05)) * 100) / 100;
}

export function generateColorPalette(
  count = 5,
  harmony: 'random' | 'analogous' | 'complementary' | 'monochromatic' = 'random',
): GeneratedColor[] {
  const safeCount = Math.max(1, Math.min(12, Math.floor(count)));
  const baseHue = randomInt(0, 359);
  const baseSat = randomInt(52, 82);
  const colors: GeneratedColor[] = [];

  for (let i = 0; i < safeCount; i++) {
    let h = randomInt(0, 359);
    let s = randomInt(40, 88);
    let l = randomInt(24, 76);

    if (harmony === 'analogous') {
      h = (baseHue + i * 26) % 360;
      s = Math.min(90, Math.max(40, baseSat + randomInt(-8, 8)));
      l = randomInt(32, 72);
    } else if (harmony === 'complementary') {
      h = i % 2 === 0 ? baseHue : (baseHue + 180) % 360;
      s = Math.min(90, Math.max(45, baseSat + randomInt(-10, 10)));
      l = 28 + ((i * 14) % 48);
    } else if (harmony === 'monochromatic') {
      h = baseHue;
      s = Math.min(90, Math.max(35, baseSat + randomInt(-12, 12)));
      l = Math.round(18 + (i / Math.max(1, safeCount - 1)) * 64);
    }

    const [r, g, b] = hslToRgb(h, s, l);
    const hex = rgbToHex(r, g, b);
    colors.push({
      hex,
      r,
      g,
      b,
      h,
      s,
      l,
      contrastWhite: getContrastRatio(hex, '#FFFFFF'),
      contrastBlack: getContrastRatio(hex, '#000000'),
    });
  }

  return colors;
}

export interface RandomDateOptions {
  startDate: string;
  endDate: string;
  count: number;
  weekdaysOnly: boolean;
  seed?: string;
}

export function generateRandomDates(options: RandomDateOptions): string[] {
  const startMs = Date.parse(options.startDate);
  const endMs = Date.parse(options.endDate);
  if (Number.isNaN(startMs) || Number.isNaN(endMs)) {
    throw new Error('Please enter valid start and end dates.');
  }

  const lo = Math.min(startMs, endMs);
  const hi = Math.max(startMs, endMs);
  const dayMs = 86400000;
  const totalDays = Math.floor((hi - lo) / dayMs) + 1;
  const safeCount = Math.max(1, Math.min(100, Math.floor(options.count)));
  const rng = createRng(options.seed?.trim() || generateSeedCode());
  const results: string[] = [];

  let attempts = 0;
  const maxAttempts = safeCount * 30;
  while (results.length < safeCount && attempts < maxAttempts) {
    attempts++;
    const offsetDays = Math.floor(rng() * totalDays);
    const candidate = new Date(lo + offsetDays * dayMs);
    const day = candidate.getUTCDay();
    if (options.weekdaysOnly && (day === 0 || day === 6)) {
      continue;
    }
    results.push(candidate.toISOString().slice(0, 10));
  }

  if (results.length === 0) {
    throw new Error('No dates matched your weekday filter inside the selected range.');
  }

  return results;
}

/**
 * Computes Luhn check digit and validates Luhn-10 numbers for payment sandbox testing.
 */
export function isValidLuhn(cardNumber: string): boolean {
  const digits = cardNumber.replace(/\D/g, '');
  if (digits.length < 12) return false;
  let sum = 0;
  let doubleNext = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = Number(digits[i]);
    if (doubleNext) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    doubleNext = !doubleNext;
  }
  return sum % 10 === 0;
}

export interface TestCardEntry {
  network: 'Visa' | 'Mastercard' | 'American Express';
  number: string;
  expiry: string;
  cvv: string;
}

export function generateTestCreditCards(
  count = 6,
  networkFilter: 'all' | 'Visa' | 'Mastercard' | 'American Express' = 'all',
  seed?: string,
): TestCardEntry[] {
  const rng = createRng(seed?.trim() || generateSeedCode());
  const networks: TestCardEntry['network'][] =
    networkFilter === 'all' ? ['Visa', 'Mastercard', 'American Express'] : [networkFilter];

  const out: TestCardEntry[] = [];
  for (let i = 0; i < Math.max(1, Math.min(30, count)); i++) {
    const net = networks[Math.floor(rng() * networks.length)];
    let prefix = '4';
    let targetLen = 16;
    if (net === 'Mastercard') {
      prefix = String(51 + Math.floor(rng() * 5));
      targetLen = 16;
    } else if (net === 'American Express') {
      prefix = rng() < 0.5 ? '34' : '37';
      targetLen = 15;
    }

    const digits = prefix.split('').map(Number);
    while (digits.length < targetLen - 1) {
      digits.push(Math.floor(rng() * 10));
    }

    // Compute Luhn check digit
    let sum = 0;
    let doublePos = true;
    for (let j = digits.length - 1; j >= 0; j--) {
      let d = digits[j];
      if (doublePos) {
        d *= 2;
        if (d > 9) d -= 9;
      }
      sum += d;
      doublePos = !doublePos;
    }
    const checkDigit = (10 - (sum % 10)) % 10;
    digits.push(checkDigit);

    const raw = digits.join('');
    const formatted =
      net === 'American Express'
        ? `${raw.slice(0, 4)} ${raw.slice(4, 10)} ${raw.slice(10)}`
        : `${raw.slice(0, 4)} ${raw.slice(4, 8)} ${raw.slice(8, 12)} ${raw.slice(12)}`;

    const month = String(1 + Math.floor(rng() * 12)).padStart(2, '0');
    const year = String(27 + Math.floor(rng() * 5));
    const cvvLen = net === 'American Express' ? 4 : 3;
    const cvv = Array.from({ length: cvvLen }, () => Math.floor(rng() * 10)).join('');

    out.push({ network: net, number: formatted, expiry: `${month}/${year}`, cvv });
  }
  return out;
}

export function generateIpAddresses(
  count = 10,
  version: 'ipv4' | 'ipv6' = 'ipv4',
  privateOnly = false,
  seed?: string,
): string[] {
  const rng = createRng(seed?.trim() || generateSeedCode());
  const safeCount = Math.max(1, Math.min(50, count));
  const results: string[] = [];

  for (let i = 0; i < safeCount; i++) {
    if (version === 'ipv6') {
      const blocks = Array.from({ length: 8 }, () =>
        Math.floor(rng() * 65536)
          .toString(16)
          .padStart(4, '0'),
      );
      results.push(blocks.join(':'));
    } else if (privateOnly) {
      const rangePick = Math.floor(rng() * 3);
      if (rangePick === 0) {
        results.push(`10.${Math.floor(rng() * 256)}.${Math.floor(rng() * 256)}.${1 + Math.floor(rng() * 254)}`);
      } else if (rangePick === 1) {
        results.push(`172.${16 + Math.floor(rng() * 16)}.${Math.floor(rng() * 256)}.${1 + Math.floor(rng() * 254)}`);
      } else {
        results.push(`192.168.${Math.floor(rng() * 256)}.${1 + Math.floor(rng() * 254)}`);
      }
    } else {
      const first = [11, 24, 45, 52, 64, 72, 88, 96, 104, 138, 151, 172, 185, 198, 203][
        Math.floor(rng() * 15)
      ];
      results.push(
        `${first}.${Math.floor(rng() * 256)}.${Math.floor(rng() * 256)}.${1 + Math.floor(rng() * 254)}`,
      );
    }
  }
  return results;
}

export function generateMacAddresses(count = 10, uppercase = true, separator: ':' | '-' = ':', seed?: string): string[] {
  const rng = createRng(seed?.trim() || generateSeedCode());
  const safeCount = Math.max(1, Math.min(50, count));
  const out: string[] = [];
  for (let i = 0; i < safeCount; i++) {
    const octets = Array.from({ length: 6 }, (_, idx) => {
      let byte = Math.floor(rng() * 256);
      if (idx === 0) {
        // Locally administered unicast bit pattern (x2, x6, xA, xE)
        byte = (byte & 0xfc) | 0x02;
      }
      const hex = byte.toString(16).padStart(2, '0');
      return uppercase ? hex.toUpperCase() : hex;
    });
    out.push(octets.join(separator));
  }
  return out;
}

export function generateSyntheticEmails(
  firstNames: string[],
  lastNames: string[],
  count = 10,
  domainMode: 'example.com' | 'mixed' = 'example.com',
  seed?: string,
): string[] {
  const rng = createRng(seed?.trim() || generateSeedCode());
  const domains =
    domainMode === 'example.com'
      ? ['example.com', 'example.org', 'example.net']
      : ['mailtest.dev', 'qa-sandbox.io', 'demo-corp.org', 'example.com'];
  const out: string[] = [];
  const seen = new Set<string>();
  let guard = 0;
  while (out.length < count && guard < count * 20) {
    guard++;
    const fn = firstNames[Math.floor(rng() * firstNames.length)].toLowerCase().replace(/[^a-z]/g, '');
    const ln = lastNames[Math.floor(rng() * lastNames.length)].toLowerCase().replace(/[^a-z]/g, '');
    const num = Math.floor(rng() * 90) + 10;
    const dom = domains[Math.floor(rng() * domains.length)];
    const email = `${fn}.${ln}${num}@${dom}`;
    if (!seen.has(email)) {
      seen.add(email);
      out.push(email);
    }
  }
  return out;
}

export interface SyntheticAddress {
  street: string;
  city: string;
  region: string;
  postalCode: string;
  country: string;
}

export function generateSyntheticAddresses(
  cities: { city: string; region: string; postalPrefix: string; country: string }[],
  count = 6,
  seed?: string,
): SyntheticAddress[] {
  const rng = createRng(seed?.trim() || generateSeedCode());
  const streets = [
    'Maple', 'Oak', 'Cedar', 'Pine', 'Elm', 'Birch', 'Willow', 'Sunset',
    'Highland', 'River', 'Meadow', 'Lakeview', 'Washington', 'Lincoln', 'Park',
  ];
  const suffixes = ['St', 'Ave', 'Blvd', 'Ln', 'Rd', 'Dr', 'Way', 'Ct'];
  const out: SyntheticAddress[] = [];
  for (let i = 0; i < Math.max(1, Math.min(30, count)); i++) {
    const loc = cities[Math.floor(rng() * cities.length)];
    const num = 100 + Math.floor(rng() * 9800);
    const st = streets[Math.floor(rng() * streets.length)];
    const suf = suffixes[Math.floor(rng() * suffixes.length)];
    const postalCode =
      loc.country === 'Canada'
        ? `${loc.postalPrefix}${Math.floor(rng() * 9)} ${Math.floor(rng() * 9)}${'ABCEGHJKLMNPRSTVWXYZ'[Math.floor(rng() * 20)]}${Math.floor(rng() * 9)}`
        : `${loc.postalPrefix}${String(Math.floor(rng() * 900) + 100)}`;

    out.push({
      street: `${num} ${st} ${suf}`,
      city: loc.city,
      region: loc.region,
      postalCode,
      country: loc.country,
    });
  }
  return out;
}
