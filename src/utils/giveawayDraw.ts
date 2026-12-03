/**
 * Verifiable giveaway draw.
 *
 * Lock freezes a canonical UTF-8 JSON payload and its SHA-256 digest.
 * Draw then takes a Web Crypto seed and shuffles an expanded ticket pool
 * with the same FNV-1a + Mulberry32 + Fisher-Yates path as the other tools.
 * Nothing in this module writes the entry list to a URL, to storage, or to a network request.
 */

import { generateSeedCode, shuffleList } from './randomEngine.ts';

export const GIVEAWAY_VERSION = 'giveaway-draw-v1';
export const GIVEAWAY_ALGORITHM = 'fnv1a-mulberry32-fisher-yates';
export const GIVEAWAY_PATH = '/generators/giveaway-draw';
export const GIVEAWAY_MAX_ENTRIES = 10_000;
export const GIVEAWAY_SLOW_HINT_ENTRIES = 2_000;
/** Browser guard so an expanded Fisher-Yates pool cannot freeze the tab. */
export const GIVEAWAY_MAX_TICKETS = 100_000;

export const GIVEAWAY_TIME_NOTE =
  'Local device time. Not a trusted or notarized timestamp.';

export const GIVEAWAY_BRUTE_FORCE_NOTE =
  'Mulberry32 here has a 32-bit state, so there are 4294967296 possible streams, and a short seed can be brute-forced. Replay proves that this seed and this locked list produce these results. If the organizer did not publish the digest before the draw, a seed cannot be proven un-tried.';

export interface GiveawaySettings {
  dedupe: boolean;
  weighted: boolean;
  winnerCount: number;
  runnerUpCount: number;
}

export interface GiveawayEntry {
  name: string;
  weight: number;
}

export interface CanonicalGiveawayPayload {
  version: typeof GIVEAWAY_VERSION;
  algorithm: typeof GIVEAWAY_ALGORITHM;
  dedupe: boolean;
  weighted: boolean;
  winnerCount: number;
  runnerUpCount: number;
  entries: GiveawayEntry[];
}

export interface LockedGiveaway {
  payload: CanonicalGiveawayPayload;
  canonicalJson: string;
  digest: string;
  poolSize: number;
  rawEntryCount: number;
  slowHint: boolean;
}

export interface GiveawayDrawResult {
  winners: string[];
  runnersUp: string[];
  seed: string;
  localDeviceTime: string;
  timeNote: string;
}

export type GiveawayPhase = 'editing' | 'locked' | 'drawn';

export interface GiveawaySession {
  phase: GiveawayPhase;
  inputText: string;
  settings: GiveawaySettings;
  locked: LockedGiveaway | null;
  result: GiveawayDrawResult | null;
  unlockWarning: string | null;
}

export interface GiveawayProof {
  version: string;
  algorithm: string;
  digest: string;
  dedupe: boolean;
  weighted: boolean;
  winnerCount: number;
  runnerUpCount: number;
  seed: string;
  winners: string[];
  runnersUp: string[];
  localDeviceTime?: string;
  timeNote?: string;
  entries?: GiveawayEntry[];
}

export interface GiveawayMutation {
  ok: boolean;
  error: string | null;
  session: GiveawaySession;
}

export type ReplayFailure =
  | 'digest-mismatch'
  | 'seed-result-mismatch'
  | 'settings-mismatch'
  | 'missing-list';

export interface ReplayOutcome {
  ok: boolean;
  failure: ReplayFailure | null;
  message: string;
  winners: string[];
  runnersUp: string[];
  digest: string | null;
}

export const DEFAULT_GIVEAWAY_SETTINGS: GiveawaySettings = {
  dedupe: true,
  weighted: false,
  winnerCount: 1,
  runnerUpCount: 1,
};

const UNLOCK_WARNING =
  'Unlocking clears the winners and voids the current proof. Lock the list again before the next draw.';

export function createGiveawaySession(
  inputText = '',
  settings: Partial<GiveawaySettings> = {},
): GiveawaySession {
  return {
    phase: 'editing',
    inputText,
    settings: { ...DEFAULT_GIVEAWAY_SETTINGS, ...settings },
    locked: null,
    result: null,
    unlockWarning: null,
  };
}

export function canonicalGiveawayJson(payload: CanonicalGiveawayPayload): string {
  const entries = payload.entries
    .map((entry) => `{"name":${JSON.stringify(entry.name)},"weight":${entry.weight}}`)
    .join(',');
  return (
    `{"version":${JSON.stringify(payload.version)},` +
    `"algorithm":${JSON.stringify(payload.algorithm)},` +
    `"dedupe":${payload.dedupe},` +
    `"weighted":${payload.weighted},` +
    `"winnerCount":${payload.winnerCount},` +
    `"runnerUpCount":${payload.runnerUpCount},` +
    `"entries":[${entries}]}`
  );
}

export async function sha256Hex(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(text);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function digestCanonicalJson(canonicalJson: string): Promise<string> {
  return sha256Hex(canonicalJson);
}

function fail(message: string): { ok: false; error: string } {
  return { ok: false, error: message };
}

function parseCount(value: number, label: string, min: number): { ok: true; value: number } | { ok: false; error: string } {
  if (!Number.isInteger(value) || value < min) {
    return fail(`${label} must be a whole number of at least ${min}.`);
  }
  return { ok: true, value };
}

function parseWeightCell(raw: string, name: string): { ok: true; weight: number } | { ok: false; error: string } {
  const trimmed = raw.trim();
  if (trimmed === '') return { ok: true, weight: 1 };
  if (!/^[1-9]\d*$/.test(trimmed)) {
    return fail(`Invalid weight for "${name}": "${trimmed}". Weights must be positive integers.`);
  }
  const weight = Number(trimmed);
  if (!Number.isSafeInteger(weight) || weight < 1) {
    return fail(`Invalid weight for "${name}": "${trimmed}". Weights must be positive integers.`);
  }
  return { ok: true, weight };
}

/** RFC 4180-style records. Quotes may contain commas and line breaks. */
export function parseCsvRecords(text: string): string[][] {
  const records: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (inQuotes) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += char;
      }
      continue;
    }
    if (char === '"') {
      inQuotes = true;
      continue;
    }
    if (char === ',') {
      row.push(field);
      field = '';
      continue;
    }
    if (char === '\n' || char === '\r') {
      if (char === '\r' && text[i + 1] === '\n') i += 1;
      row.push(field);
      field = '';
      records.push(row);
      row = [];
      continue;
    }
    field += char;
  }

  if (inQuotes) {
    row.push(field);
    records.push(row);
    return records;
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    records.push(row);
  }
  return records;
}

function isHeader(cells: string[]): boolean {
  const labels = cells.map((cell) => cell.trim().toLowerCase());
  if (labels.length === 1 && labels[0] === 'name') return true;
  if (labels.length === 2 && labels[0] === 'name' && labels[1] === 'weight') return true;
  return false;
}

function isBlankRecord(cells: string[]): boolean {
  return cells.every((cell) => cell.trim() === '');
}

interface ParsedRows {
  ok: true;
  rows: { name: string; weight: number }[];
  sawWeightColumn: boolean;
}

function parseRows(text: string): ParsedRows | { ok: false; error: string } {
  const withoutBom = text.replace(/^\uFEFF/, '');
  const records = parseCsvRecords(withoutBom).filter((record) => !isBlankRecord(record));
  if (records.length === 0) {
    return fail('Enter at least one name. Blank lines are ignored.');
  }

  let data = records;
  if (isHeader(records[0])) {
    data = records.slice(1);
  }
  if (data.length === 0) {
    return fail('Enter at least one name. Blank lines are ignored.');
  }

  const rows: { name: string; weight: number }[] = [];
  let sawWeightColumn = false;
  for (const record of data) {
    if (record.length > 2) {
      return fail('Each row must be a name, or a name and a weight. Extra columns are not accepted.');
    }
    const name = record[0]?.trim() ?? '';
    if (name === '') continue;
    let weight = 1;
    if (record.length === 2) {
      sawWeightColumn = true;
      const parsed = parseWeightCell(record[1] ?? '', name);
      if (!parsed.ok) return parsed;
      weight = parsed.weight;
    }
    rows.push({ name, weight });
  }

  if (rows.length === 0) {
    return fail('Enter at least one name. Blank lines are ignored.');
  }
  return { ok: true, rows, sawWeightColumn };
}

export interface PreparedGiveaway {
  payload: CanonicalGiveawayPayload;
  poolSize: number;
  rawEntryCount: number;
  slowHint: boolean;
  sawWeightColumn: boolean;
}

export function prepareGiveaway(
  text: string,
  settings: GiveawaySettings,
): { ok: true; prepared: PreparedGiveaway } | { ok: false; error: string } {
  const winners = parseCount(settings.winnerCount, 'Winner count', 1);
  if (!winners.ok) return winners;
  const runners = parseCount(settings.runnerUpCount, 'Runner-up count', 0);
  if (!runners.ok) return runners;

  const parsed = parseRows(text);
  if (!parsed.ok) return parsed;

  if (parsed.rows.length > GIVEAWAY_MAX_ENTRIES) {
    return fail(
      `This draw accepts at most ${GIVEAWAY_MAX_ENTRIES} entries. This list has ${parsed.rows.length} valid entries.`,
    );
  }

  let entries: GiveawayEntry[] = parsed.rows.map((row) => ({
    name: row.name,
    weight: settings.weighted ? row.weight : 1,
  }));

  if (settings.dedupe) {
    const order: string[] = [];
    const merged = new Map<string, GiveawayEntry>();
    for (const entry of entries) {
      const key = entry.name.toLowerCase();
      const existing = merged.get(key);
      if (!existing) {
        merged.set(key, { name: entry.name, weight: entry.weight });
        order.push(key);
      } else if (settings.weighted) {
        existing.weight += entry.weight;
      }
    }
    entries = order.map((key) => merged.get(key)!);
  }

  const poolSize = new Set(entries.map((entry) => entry.name)).size;
  const combined = winners.value + runners.value;
  if (combined > poolSize) {
    return fail(
      `Winners and runners-up together (${combined}) cannot exceed the pool of ${poolSize} distinct names.`,
    );
  }

  let tickets = 0;
  for (const entry of entries) {
    if (!Number.isSafeInteger(entry.weight) || entry.weight < 1) {
      return fail(`Invalid weight for "${entry.name}". Weights must be positive integers.`);
    }
    if (tickets > GIVEAWAY_MAX_TICKETS - entry.weight) {
      return fail(
        `The expanded ticket pool would exceed the limit of ${GIVEAWAY_MAX_TICKETS} tickets. Lower a weight or shorten the list.`,
      );
    }
    tickets += entry.weight;
  }

  const payload: CanonicalGiveawayPayload = {
    version: GIVEAWAY_VERSION,
    algorithm: GIVEAWAY_ALGORITHM,
    dedupe: settings.dedupe,
    weighted: settings.weighted,
    winnerCount: winners.value,
    runnerUpCount: runners.value,
    entries,
  };

  return {
    ok: true,
    prepared: {
      payload,
      poolSize,
      rawEntryCount: parsed.rows.length,
      slowHint: parsed.rows.length > GIVEAWAY_SLOW_HINT_ENTRIES,
      sawWeightColumn: parsed.sawWeightColumn,
    },
  };
}

export function drawNames(
  payload: CanonicalGiveawayPayload,
  seed: string,
): { winners: string[]; runnersUp: string[] } {
  const tickets: string[] = [];
  for (const entry of payload.entries) {
    for (let i = 0; i < entry.weight; i++) tickets.push(entry.name);
  }
  const shuffled = shuffleList(tickets, {
    removeDuplicates: false,
    trimEmpty: false,
    seed,
  });
  const ordered: string[] = [];
  const seen = new Set<string>();
  for (const name of shuffled.items) {
    if (seen.has(name)) continue;
    seen.add(name);
    ordered.push(name);
  }
  const winners = ordered.slice(0, payload.winnerCount);
  const runnersUp = ordered.slice(payload.winnerCount, payload.winnerCount + payload.runnerUpCount);
  return { winners, runnersUp };
}

export function formatLocalDeviceTime(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  const year = date.getFullYear();
  const month = pad(date.getMonth() + 1);
  const day = pad(date.getDate());
  const hours = pad(date.getHours());
  const minutes = pad(date.getMinutes());
  const seconds = pad(date.getSeconds());
  const offsetMinutes = -date.getTimezoneOffset();
  const sign = offsetMinutes >= 0 ? '+' : '-';
  const absolute = Math.abs(offsetMinutes);
  const offsetHours = pad(Math.floor(absolute / 60));
  const offsetRemainder = pad(absolute % 60);
  return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}${sign}${offsetHours}:${offsetRemainder}`;
}

function frozen(session: GiveawaySession): boolean {
  return session.phase !== 'editing';
}

export function editGiveawayInput(session: GiveawaySession, inputText: string): GiveawayMutation {
  if (frozen(session)) {
    return {
      ok: false,
      error: 'The list is locked. Unlock voids the current proof before you can edit it.',
      session,
    };
  }
  return {
    ok: true,
    error: null,
    session: { ...session, inputText, unlockWarning: null },
  };
}

export function editGiveawaySettings(
  session: GiveawaySession,
  settings: Partial<GiveawaySettings>,
): GiveawayMutation {
  if (frozen(session)) {
    return {
      ok: false,
      error: 'The settings are locked. Unlock voids the current proof before you can change them.',
      session,
    };
  }
  return {
    ok: true,
    error: null,
    session: {
      ...session,
      settings: { ...session.settings, ...settings },
      unlockWarning: null,
    },
  };
}

export async function lockGiveaway(session: GiveawaySession): Promise<GiveawayMutation> {
  if (frozen(session)) {
    return {
      ok: false,
      error: 'The list is already locked. Unlock voids the current proof before you can lock it again.',
      session,
    };
  }
  const prepared = prepareGiveaway(session.inputText, session.settings);
  if (!prepared.ok) {
    return { ok: false, error: prepared.error, session: { ...session, locked: null, result: null } };
  }
  const canonicalJson = canonicalGiveawayJson(prepared.prepared.payload);
  const digest = await digestCanonicalJson(canonicalJson);
  return {
    ok: true,
    error: null,
    session: {
      ...session,
      phase: 'locked',
      locked: {
        payload: prepared.prepared.payload,
        canonicalJson,
        digest,
        poolSize: prepared.prepared.poolSize,
        rawEntryCount: prepared.prepared.rawEntryCount,
        slowHint: prepared.prepared.slowHint,
      },
      result: null,
      unlockWarning: null,
    },
  };
}

export function drawGiveaway(
  session: GiveawaySession,
  options: { seed?: string; now?: Date } = {},
): GiveawayMutation {
  if (session.phase === 'drawn') {
    return {
      ok: false,
      error: 'This list is already drawn. Unlock voids the current proof before a new draw.',
      session,
    };
  }
  if (session.phase !== 'locked' || !session.locked) {
    return {
      ok: false,
      error: 'Lock the list before drawing. Draw stays off until the digest is frozen.',
      session,
    };
  }
  const seed = options.seed?.trim() || generateSeedCode();
  if (!seed) {
    return {
      ok: false,
      error: 'Lock the list before drawing. Draw stays off until the digest is frozen.',
      session,
    };
  }
  const drawn = drawNames(session.locked.payload, seed);
  if (
    drawn.winners.length !== session.locked.payload.winnerCount ||
    drawn.runnersUp.length !== session.locked.payload.runnerUpCount
  ) {
    return {
      ok: false,
      error: 'Winners and runners-up together cannot exceed the pool of distinct names.',
      session,
    };
  }
  return {
    ok: true,
    error: null,
    session: {
      ...session,
      phase: 'drawn',
      result: {
        winners: drawn.winners,
        runnersUp: drawn.runnersUp,
        seed,
        localDeviceTime: formatLocalDeviceTime(options.now ?? new Date()),
        timeNote: GIVEAWAY_TIME_NOTE,
      },
    },
  };
}

export function unlockGiveaway(session: GiveawaySession): GiveawayMutation {
  if (!frozen(session) && !session.result && !session.locked) {
    return { ok: true, error: null, session: { ...session, unlockWarning: null } };
  }
  return {
    ok: true,
    error: null,
    session: {
      ...session,
      phase: 'editing',
      locked: null,
      result: null,
      unlockWarning: UNLOCK_WARNING,
    },
  };
}

export function settingsEqual(left: GiveawaySettings, right: GiveawaySettings): boolean {
  return (
    left.dedupe === right.dedupe &&
    left.weighted === right.weighted &&
    left.winnerCount === right.winnerCount &&
    left.runnerUpCount === right.runnerUpCount
  );
}

export function buildGiveawayProof(session: GiveawaySession, includeEntries: boolean): GiveawayProof | null {
  if (session.phase !== 'drawn' || !session.locked || !session.result) return null;
  const proof: GiveawayProof = {
    version: GIVEAWAY_VERSION,
    algorithm: GIVEAWAY_ALGORITHM,
    digest: session.locked.digest,
    dedupe: session.locked.payload.dedupe,
    weighted: session.locked.payload.weighted,
    winnerCount: session.locked.payload.winnerCount,
    runnerUpCount: session.locked.payload.runnerUpCount,
    seed: session.result.seed,
    winners: session.result.winners,
    runnersUp: session.result.runnersUp,
    localDeviceTime: session.result.localDeviceTime,
    timeNote: session.result.timeNote,
  };
  if (includeEntries) proof.entries = session.locked.payload.entries;
  return proof;
}

export function serializeGiveawayProof(proof: GiveawayProof): string {
  return JSON.stringify(proof);
}

function appendNames(params: URLSearchParams, key: string, names: string[]): void {
  for (const name of names) params.append(key, name);
}

/** Query string for a proof link. The entry list is never included. */
export function buildGiveawayProofQuery(proof: GiveawayProof): string {
  const params = new URLSearchParams();
  params.set('proof', '1');
  params.set('v', proof.version);
  params.set('digest', proof.digest);
  params.set('dedupe', proof.dedupe ? '1' : '0');
  params.set('weighted', proof.weighted ? '1' : '0');
  params.set('winners', String(proof.winnerCount));
  params.set('runners', String(proof.runnerUpCount));
  params.set('seed', proof.seed);
  appendNames(params, 'win', proof.winners);
  appendNames(params, 'ru', proof.runnersUp);
  return params.toString();
}

export function buildGiveawayProofUrl(proof: GiveawayProof): string {
  const query = buildGiveawayProofQuery(proof);
  if (typeof window === 'undefined') return `${GIVEAWAY_PATH}?${query}`;
  const url = new URL(window.location.href);
  url.pathname = GIVEAWAY_PATH;
  url.search = `?${query}`;
  url.hash = '';
  return url.toString();
}

function flag(value: string | null, label: string): { ok: true; value: boolean } | { ok: false; error: string } {
  if (value === '1') return { ok: true, value: true };
  if (value === '0') return { ok: true, value: false };
  return fail(`Settings mismatch. The proof link is missing a valid ${label} flag.`);
}

function integerParam(value: string | null, label: string, min: number): { ok: true; value: number } | { ok: false; error: string } {
  if (value === null || !/^\d+$/.test(value)) {
    return fail(`Settings mismatch. The proof link has an invalid ${label}.`);
  }
  return parseCount(Number(value), label, min);
}

export function parseGiveawayProofQuery(search: string): { ok: true; proof: GiveawayProof } | { ok: false; error: string } {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  if (params.get('proof') !== '1' && !params.has('digest')) {
    return fail('This link does not include a giveaway proof.');
  }
  const version = params.get('v') ?? '';
  const digest = (params.get('digest') ?? '').trim().toLowerCase();
  const dedupe = flag(params.get('dedupe'), 'dedupe');
  if (!dedupe.ok) return dedupe;
  const weighted = flag(params.get('weighted'), 'weighted');
  if (!weighted.ok) return weighted;
  const winnerCount = integerParam(params.get('winners'), 'Winner count', 1);
  if (!winnerCount.ok) return winnerCount;
  const runnerUpCount = integerParam(params.get('runners'), 'Runner-up count', 0);
  if (!runnerUpCount.ok) return runnerUpCount;
  const seed = params.get('seed') ?? '';
  const winners = params.getAll('win');
  const runnersUp = params.getAll('ru');
  if (!/^[0-9a-f]{64}$/.test(digest)) {
    return fail('Digest mismatch. The proof link does not contain a SHA-256 digest.');
  }
  if (!seed.trim()) {
    return fail('Settings mismatch. The proof link does not contain a seed.');
  }
  if (version !== GIVEAWAY_VERSION) {
    return fail(`Settings mismatch. This page verifies ${GIVEAWAY_VERSION} proofs only.`);
  }
  if (winners.length !== winnerCount.value || runnersUp.length !== runnerUpCount.value) {
    return fail('Settings mismatch. The drawn names do not match the winner and runner-up counts.');
  }
  return {
    ok: true,
    proof: {
      version,
      algorithm: GIVEAWAY_ALGORITHM,
      digest,
      dedupe: dedupe.value,
      weighted: weighted.value,
      winnerCount: winnerCount.value,
      runnerUpCount: runnerUpCount.value,
      seed: seed.trim(),
      winners,
      runnersUp,
    },
  };
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function isEntryArray(value: unknown): value is GiveawayEntry[] {
  if (!Array.isArray(value)) return false;
  return value.every(
    (item) =>
      !!item &&
      typeof item === 'object' &&
      typeof (item as GiveawayEntry).name === 'string' &&
      Number.isInteger((item as GiveawayEntry).weight),
  );
}

export function parseGiveawayProofJson(text: string): { ok: true; proof: GiveawayProof } | { ok: false; error: string } {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return fail('That text is not proof JSON.');
  }
  if (!value || typeof value !== 'object') return fail('That text is not proof JSON.');
  const record = value as Record<string, unknown>;
  const version = record.version;
  const algorithm = record.algorithm;
  const digest = typeof record.digest === 'string' ? record.digest.trim().toLowerCase() : '';
  const seed = record.seed;
  if (version !== GIVEAWAY_VERSION || algorithm !== GIVEAWAY_ALGORITHM) {
    return fail(`Settings mismatch. This page verifies ${GIVEAWAY_VERSION} proofs only.`);
  }
  if (typeof record.dedupe !== 'boolean' || typeof record.weighted !== 'boolean') {
    return fail('Settings mismatch. Dedupe and weighted must be booleans in the proof.');
  }
  if (!Number.isInteger(record.winnerCount) || !Number.isInteger(record.runnerUpCount)) {
    return fail('Settings mismatch. Winner count and runner-up count must be whole numbers.');
  }
  if (!isStringArray(record.winners) || !isStringArray(record.runnersUp) || typeof seed !== 'string' || !seed.trim()) {
    return fail('Settings mismatch. The proof is missing the seed or the drawn names.');
  }
  if (!/^[0-9a-f]{64}$/.test(digest)) {
    return fail('Digest mismatch. The proof does not contain a SHA-256 digest.');
  }
  const winnerCount = record.winnerCount as number;
  const runnerUpCount = record.runnerUpCount as number;
  if (winnerCount < 1 || runnerUpCount < 0) {
    return fail('Settings mismatch. Winner count must be at least 1, and runner-up count cannot be negative.');
  }
  if (record.winners.length !== winnerCount || record.runnersUp.length !== runnerUpCount) {
    return fail('Settings mismatch. The drawn names do not match the winner and runner-up counts.');
  }
  const proof: GiveawayProof = {
    version,
    algorithm,
    digest,
    dedupe: record.dedupe,
    weighted: record.weighted,
    winnerCount,
    runnerUpCount,
    seed: seed.trim(),
    winners: record.winners,
    runnersUp: record.runnersUp,
  };
  if (typeof record.localDeviceTime === 'string') proof.localDeviceTime = record.localDeviceTime;
  if (typeof record.timeNote === 'string') proof.timeNote = record.timeNote;
  if (record.entries !== undefined) {
    if (!isEntryArray(record.entries)) {
      return fail('Settings mismatch. The optional entry list in this file is not in the expected shape.');
    }
    proof.entries = record.entries;
  }
  return { ok: true, proof };
}

function sameNames(left: string[], right: string[]): boolean {
  if (left.length !== right.length) return false;
  return left.every((name, index) => name === right[index]);
}

export async function replayGiveaway(
  listText: string,
  proof: GiveawayProof,
  formSettings?: GiveawaySettings,
): Promise<ReplayOutcome> {
  const proofSettings: GiveawaySettings = {
    dedupe: proof.dedupe,
    weighted: proof.weighted,
    winnerCount: proof.winnerCount,
    runnerUpCount: proof.runnerUpCount,
  };
  if (formSettings && !settingsEqual(formSettings, proofSettings)) {
    return {
      ok: false,
      failure: 'settings-mismatch',
      message:
        'Settings mismatch. The form settings differ from the proof. Restore the proof counts, dedupe, and weights, then verify again.',
      winners: [],
      runnersUp: [],
      digest: null,
    };
  }
  if (proof.version !== GIVEAWAY_VERSION || proof.algorithm !== GIVEAWAY_ALGORITHM) {
    return {
      ok: false,
      failure: 'settings-mismatch',
      message: `Settings mismatch. This page verifies ${GIVEAWAY_VERSION} proofs only.`,
      winners: [],
      runnersUp: [],
      digest: null,
    };
  }
  if (proof.winners.length !== proof.winnerCount || proof.runnersUp.length !== proof.runnerUpCount) {
    return {
      ok: false,
      failure: 'settings-mismatch',
      message: 'Settings mismatch. The drawn names do not match the winner and runner-up counts.',
      winners: [],
      runnersUp: [],
      digest: null,
    };
  }

  const supplied = listText.trim().length > 0;
  let payload: CanonicalGiveawayPayload;
  if (supplied) {
    const prepared = prepareGiveaway(listText, proofSettings);
    if (!prepared.ok) {
      return {
        ok: false,
        failure: 'digest-mismatch',
        message: `Digest mismatch. The list could not be locked the same way: ${prepared.error}`,
        winners: [],
        runnersUp: [],
        digest: null,
      };
    }
    payload = prepared.prepared.payload;
  } else if (proof.entries && proof.entries.length > 0) {
    payload = {
      version: GIVEAWAY_VERSION,
      algorithm: GIVEAWAY_ALGORITHM,
      dedupe: proof.dedupe,
      weighted: proof.weighted,
      winnerCount: proof.winnerCount,
      runnerUpCount: proof.runnerUpCount,
      entries: proof.entries,
    };
  } else {
    return {
      ok: false,
      failure: 'missing-list',
      message: 'Paste the same list to verify this proof. The proof omits the full list by default.',
      winners: [],
      runnersUp: [],
      digest: null,
    };
  }

  const digest = await digestCanonicalJson(canonicalGiveawayJson(payload));
  if (digest !== proof.digest) {
    return {
      ok: false,
      failure: 'digest-mismatch',
      message:
        'Digest mismatch. This list and these settings do not hash to the locked digest. A changed name, weight, duplicate rule, or count will do that.',
      winners: [],
      runnersUp: [],
      digest,
    };
  }

  const drawn = drawNames(payload, proof.seed);
  if (!sameNames(drawn.winners, proof.winners) || !sameNames(drawn.runnersUp, proof.runnersUp)) {
    return {
      ok: false,
      failure: 'seed-result-mismatch',
      message:
        'Seed vs result mismatch. This seed and this locked list produce different winners or runners-up than the proof claims.',
      winners: drawn.winners,
      runnersUp: drawn.runnersUp,
      digest,
    };
  }

  return {
    ok: true,
    failure: null,
    message:
      'Replay matches. This seed and this locked list produce these winners and runners-up. That does not prove the digest was published before the draw.',
    winners: drawn.winners,
    runnersUp: drawn.runnersUp,
    digest,
  };
}

/** Used by the UI to explain a count before lock, without freezing anything. */
export function previewGiveaway(
  text: string,
  settings: GiveawaySettings,
): { ok: true; prepared: PreparedGiveaway } | { ok: false; error: string } {
  return prepareGiveaway(text, settings);
}
