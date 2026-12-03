/**
 * Fictional form-test addresses.
 * Streets and house numbers are invented. City, region, and postal codes
 * come from a table in this file so those fields agree. Nothing here is a
 * household record or a delivery point.
 */
import { createRng, generateSeedCode, type RngFn } from './randomEngine.ts';
import { toCsv } from './exportHelpers.ts';

export const TEST_ADDRESS_PATH = '/generators/test-address';

export const TEST_ADDRESS_NOTICE =
  'Fictional synthetic test data. Not a real residence. Not for mail, billing, KYC, or creating accounts on third-party services.';

export const TEST_ADDRESS_MAX_BATCH = 20;

export const TEST_COUNTRIES = ['US', 'UK', 'CA', 'AU'] as const;

export type TestCountry = (typeof TEST_COUNTRIES)[number];

export const TEST_COUNTRY_LABELS: Record<TestCountry, string> = {
  US: 'United States',
  UK: 'United Kingdom',
  CA: 'Canada',
  AU: 'Australia',
};

/** Invented street words. Not taken from a map of real homes. */
export const TEST_STREET_WORDS = [
  'Quill', 'Lantern', 'Cobalt', 'Fennel', 'Nimbus', 'Pebble', 'Thistle',
  'Marigold', 'Cinder', 'Bramble', 'Locket', 'Osprey', 'Hickory', 'Grotto',
  'Canopy', 'Saffron', 'Pelican', 'Juniper', 'Mosaic', 'Drift',
  'Cairn', 'Linden', 'Pippin', 'Sorrel', 'Wicket', 'Yarrow', 'Fallow',
  'Hearth', 'Kindling', 'Bramley',
] as const;

const STREET_SUFFIX: Record<TestCountry, readonly string[]> = {
  US: ['St', 'Ave', 'Blvd', 'Ln', 'Rd', 'Dr'],
  UK: ['Street', 'Road', 'Lane', 'Close', 'Way'],
  CA: ['St', 'Ave', 'Blvd', 'Cres', 'Rd', 'Dr'],
  AU: ['Street', 'Road', 'Avenue', 'Crescent', 'Parade'],
};

const UNIT_LABEL: Record<TestCountry, string> = {
  US: 'Apt',
  UK: 'Flat',
  CA: 'Unit',
  AU: 'Unit',
};

const COMPANY_SUFFIX: Record<TestCountry, string> = {
  US: 'Inc',
  UK: 'Ltd',
  CA: 'Ltd',
  AU: 'Pty Ltd',
};

const GIVEN_NAMES = [
  'Avery', 'Blake', 'Casey', 'Drew', 'Ellis', 'Finley', 'Gray', 'Harper',
  'Indigo', 'Jules', 'Kai', 'Logan', 'Marlow', 'Nico', 'Parker', 'Quinn',
  'Reese', 'Rowan', 'Sage', 'Taylor',
] as const;

const SURNAMES = [
  'Birch', 'Calder', 'Dunn', 'Ellison', 'Frost', 'Hale', 'Iver', 'Keene',
  'Lang', 'Moss', 'North', 'Pell', 'Reed', 'Shaw', 'Vale', 'West', 'Ash',
  'Briar', 'Colm', 'Dale',
] as const;

/** RFC 2606 reserved domains, plus the reserved .test TLD. */
export const TEST_EMAIL_DOMAINS = ['example.com', 'example.net', 'example.org', 'example.test'] as const;

const CA_LETTERS = 'ABCEGHJKLMNPRSTVWXYZ';
const UK_INWARD_LETTERS = 'ABDEFGHJLNPQRSTUWXYZ';

const BLOCKED_LANDMARKS: readonly RegExp[] = [
  /pennsylvania/i,
  /downing/i,
  /baker street/i,
  /sussex drive/i,
  /buckingham/i,
  /white house/i,
  /wall street/i,
  /infinite loop/i,
  /observatory circle/i,
  /amphitheatre/i,
  /apple park/i,
  /kirribilli/i,
  /\bthe lodge\b/i,
];

export interface TestLocality {
  country: TestCountry;
  countryName: string;
  city: string;
  region: string;
  /** Explicit postal codes for the US and Australia. */
  postalCodes?: readonly string[];
  /** UK outward code or Canadian forward sortation area. */
  postalPrefix?: string;
  /** NANP area code for the US and Canada. */
  areaCode?: string;
  /**
   * Fixed UK drama-number prefix. Three digits are appended.
   * Ranges follow Ofcom's published drama numbers.
   */
  phonePrefix?: string;
  /** Australian area code. The line uses the ACMA fiction block 5550 xxxx. */
  auArea?: string;
}

export const TEST_LOCALITIES: readonly TestLocality[] = [
  { country: 'US', countryName: 'United States', city: 'Austin', region: 'TX', postalCodes: ['78701', '78702', '78703', '78704', '78705'], areaCode: '512' },
  { country: 'US', countryName: 'United States', city: 'Seattle', region: 'WA', postalCodes: ['98101', '98102', '98103', '98104', '98105'], areaCode: '206' },
  { country: 'US', countryName: 'United States', city: 'Denver', region: 'CO', postalCodes: ['80202', '80203', '80204', '80205', '80206'], areaCode: '303' },
  { country: 'US', countryName: 'United States', city: 'Chicago', region: 'IL', postalCodes: ['60601', '60602', '60603', '60604', '60605'], areaCode: '312' },
  { country: 'US', countryName: 'United States', city: 'Boston', region: 'MA', postalCodes: ['02108', '02109', '02110', '02111', '02113'], areaCode: '617' },
  { country: 'US', countryName: 'United States', city: 'Portland', region: 'OR', postalCodes: ['97201', '97202', '97203', '97204', '97205'], areaCode: '503' },
  { country: 'US', countryName: 'United States', city: 'Atlanta', region: 'GA', postalCodes: ['30303', '30305', '30306', '30307', '30308', '30309'], areaCode: '404' },
  { country: 'US', countryName: 'United States', city: 'San Diego', region: 'CA', postalCodes: ['92101', '92102', '92103', '92104'], areaCode: '619' },
  { country: 'US', countryName: 'United States', city: 'Phoenix', region: 'AZ', postalCodes: ['85003', '85004', '85006', '85007', '85008'], areaCode: '602' },
  { country: 'US', countryName: 'United States', city: 'Minneapolis', region: 'MN', postalCodes: ['55401', '55402', '55403', '55404', '55405'], areaCode: '612' },
  { country: 'US', countryName: 'United States', city: 'Nashville', region: 'TN', postalCodes: ['37201', '37203', '37204', '37205', '37206'], areaCode: '615' },
  { country: 'US', countryName: 'United States', city: 'Columbus', region: 'OH', postalCodes: ['43201', '43202', '43203', '43206', '43215'], areaCode: '614' },

  { country: 'UK', countryName: 'United Kingdom', city: 'Manchester', region: 'Greater Manchester', postalPrefix: 'M1', phonePrefix: '0161 496 0' },
  { country: 'UK', countryName: 'United Kingdom', city: 'Bristol', region: 'Bristol', postalPrefix: 'BS1', phonePrefix: '0117 496 0' },
  { country: 'UK', countryName: 'United Kingdom', city: 'Leeds', region: 'West Yorkshire', postalPrefix: 'LS1', phonePrefix: '0113 496 0' },
  { country: 'UK', countryName: 'United Kingdom', city: 'Edinburgh', region: 'Scotland', postalPrefix: 'EH1', phonePrefix: '0131 496 0' },
  { country: 'UK', countryName: 'United Kingdom', city: 'Cardiff', region: 'Wales', postalPrefix: 'CF10', phonePrefix: '029 2018 0' },
  { country: 'UK', countryName: 'United Kingdom', city: 'Birmingham', region: 'West Midlands', postalPrefix: 'B1', phonePrefix: '0121 496 0' },
  { country: 'UK', countryName: 'United Kingdom', city: 'Liverpool', region: 'Merseyside', postalPrefix: 'L1', phonePrefix: '0151 496 0' },
  { country: 'UK', countryName: 'United Kingdom', city: 'Glasgow', region: 'Scotland', postalPrefix: 'G1', phonePrefix: '0141 496 0' },
  { country: 'UK', countryName: 'United Kingdom', city: 'Belfast', region: 'Northern Ireland', postalPrefix: 'BT1', phonePrefix: '028 9649 6' },
  { country: 'UK', countryName: 'United Kingdom', city: 'Newcastle upon Tyne', region: 'Tyne and Wear', postalPrefix: 'NE1', phonePrefix: '0191 498 0' },
  { country: 'UK', countryName: 'United Kingdom', city: 'London', region: 'Greater London', postalPrefix: 'E1', phonePrefix: '020 7946 0' },

  { country: 'CA', countryName: 'Canada', city: 'Toronto', region: 'ON', postalPrefix: 'M5H', areaCode: '416' },
  { country: 'CA', countryName: 'Canada', city: 'Vancouver', region: 'BC', postalPrefix: 'V6B', areaCode: '604' },
  { country: 'CA', countryName: 'Canada', city: 'Montreal', region: 'QC', postalPrefix: 'H2Y', areaCode: '514' },
  { country: 'CA', countryName: 'Canada', city: 'Calgary', region: 'AB', postalPrefix: 'T2P', areaCode: '403' },
  { country: 'CA', countryName: 'Canada', city: 'Ottawa', region: 'ON', postalPrefix: 'K1P', areaCode: '613' },
  { country: 'CA', countryName: 'Canada', city: 'Winnipeg', region: 'MB', postalPrefix: 'R3C', areaCode: '204' },
  { country: 'CA', countryName: 'Canada', city: 'Halifax', region: 'NS', postalPrefix: 'B3J', areaCode: '902' },
  { country: 'CA', countryName: 'Canada', city: 'Edmonton', region: 'AB', postalPrefix: 'T5J', areaCode: '780' },
  { country: 'CA', countryName: 'Canada', city: 'Quebec City', region: 'QC', postalPrefix: 'G1R', areaCode: '418' },
  { country: 'CA', countryName: 'Canada', city: 'Victoria', region: 'BC', postalPrefix: 'V8W', areaCode: '250' },

  { country: 'AU', countryName: 'Australia', city: 'Sydney', region: 'NSW', postalCodes: ['2000'], auArea: '02' },
  { country: 'AU', countryName: 'Australia', city: 'Melbourne', region: 'VIC', postalCodes: ['3000'], auArea: '03' },
  { country: 'AU', countryName: 'Australia', city: 'Brisbane', region: 'QLD', postalCodes: ['4000'], auArea: '07' },
  { country: 'AU', countryName: 'Australia', city: 'Perth', region: 'WA', postalCodes: ['6000'], auArea: '08' },
  { country: 'AU', countryName: 'Australia', city: 'Adelaide', region: 'SA', postalCodes: ['5000'], auArea: '08' },
  { country: 'AU', countryName: 'Australia', city: 'Hobart', region: 'TAS', postalCodes: ['7000'], auArea: '03' },
  { country: 'AU', countryName: 'Australia', city: 'Darwin', region: 'NT', postalCodes: ['0800'], auArea: '08' },
  { country: 'AU', countryName: 'Australia', city: 'Canberra', region: 'ACT', postalCodes: ['2601'], auArea: '02' },
];

export interface TestAddress {
  street: string;
  unit: string;
  city: string;
  region: string;
  postalCode: string;
  country: string;
  countryCode: TestCountry;
  line: string;
  name?: string;
  phone?: string;
  email?: string;
  company?: string;
}

export interface TestAddressOptions {
  country?: TestCountry;
  seed?: string;
  count?: number;
  includeName?: boolean;
  includePhone?: boolean;
  includeEmail?: boolean;
  includeCompany?: boolean;
}

export interface TestAddressBatch {
  seed: string;
  country: TestCountry;
  notice: string;
  addresses: TestAddress[];
}

export interface ParsedTestAddressQuery {
  country: TestCountry;
  seed: string;
  count: number;
  includeName: boolean;
  includePhone: boolean;
  includeEmail: boolean;
  includeCompany: boolean;
}

function nextInt(rng: RngFn, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function pick<T>(rng: RngFn, items: readonly T[]): T {
  return items[Math.floor(rng() * items.length)];
}

function mix(seed: string, ...parts: string[]): string {
  return [seed, ...parts].map((part) => `${part.length}:${part}`).join('|');
}

function clampCount(count: number | undefined): number {
  if (!Number.isFinite(count)) return 1;
  return Math.min(TEST_ADDRESS_MAX_BATCH, Math.max(1, Math.floor(count ?? 1)));
}

export function isTestCountry(value: string): value is TestCountry {
  return (TEST_COUNTRIES as readonly string[]).includes(value);
}

export function isBlockedLandmark(value: string): boolean {
  return BLOCKED_LANDMARKS.some((pattern) => pattern.test(value));
}

export function findLocality(country: TestCountry, city: string): TestLocality | undefined {
  return TEST_LOCALITIES.find((locality) => locality.country === country && locality.city === city);
}

export function postalMatchesLocality(locality: TestLocality, postalCode: string): boolean {
  if (locality.country === 'US' || locality.country === 'AU') {
    return locality.postalCodes?.includes(postalCode) ?? false;
  }
  const prefix = `${locality.postalPrefix} `;
  if (!postalCode.startsWith(prefix)) return false;
  const rest = postalCode.slice(prefix.length);
  if (locality.country === 'UK') {
    return (
      rest.length === 3 &&
      rest[0] >= '0' &&
      rest[0] <= '9' &&
      UK_INWARD_LETTERS.includes(rest[1] ?? '') &&
      UK_INWARD_LETTERS.includes(rest[2] ?? '')
    );
  }
  return (
    rest.length === 3 &&
    rest[0] >= '0' &&
    rest[0] <= '9' &&
    CA_LETTERS.includes(rest[1] ?? '') &&
    rest[2] >= '0' &&
    rest[2] <= '9'
  );
}

export function phoneMatchesLocality(locality: TestLocality, phone: string): boolean {
  if (locality.country === 'US' || locality.country === 'CA') {
    const match = /^\((\d{3})\) 555-(\d{4})$/.exec(phone);
    if (!match || match[1] !== locality.areaCode) return false;
    const line = Number(match[2]);
    return line >= 100 && line <= 199;
  }
  if (locality.country === 'UK') {
    const prefix = locality.phonePrefix ?? '';
    if (!phone.startsWith(prefix)) return false;
    return /^\d{3}$/.test(phone.slice(prefix.length));
  }
  const match = /^\((\d{2})\) 5550 (\d{4})$/.exec(phone);
  return Boolean(match && match[1] === locality.auArea);
}

export function formatAddressLine(record: {
  street: string;
  unit: string;
  city: string;
  region: string;
  postalCode: string;
  country: string;
}): string {
  const place = record.unit ? `${record.street}, ${record.unit}` : record.street;
  if (record.country === 'Australia') {
    return `${place}, ${record.city} ${record.region} ${record.postalCode}, ${record.country}`;
  }
  if (record.country === 'United Kingdom') {
    return `${place}, ${record.city}, ${record.region}, ${record.postalCode}, ${record.country}`;
  }
  return `${place}, ${record.city}, ${record.region} ${record.postalCode}, ${record.country}`;
}

function drawStreet(rng: RngFn, country: TestCountry): string {
  for (let attempt = 0; attempt < 8; attempt++) {
    const street = `${nextInt(rng, 12, 987)} ${pick(rng, TEST_STREET_WORDS)} ${pick(rng, STREET_SUFFIX[country])}`;
    if (!isBlockedLandmark(street)) return street;
  }
  throw new Error('Could not draw a fictional street.');
}

function drawPostal(rng: RngFn, locality: TestLocality): string {
  if (locality.country === 'US' || locality.country === 'AU') {
    return pick(rng, locality.postalCodes ?? []);
  }
  if (locality.country === 'UK') {
    const inward = `${nextInt(rng, 0, 9)}${pick(rng, [...UK_INWARD_LETTERS])}${pick(rng, [...UK_INWARD_LETTERS])}`;
    return `${locality.postalPrefix} ${inward}`;
  }
  const local = `${nextInt(rng, 0, 9)}${pick(rng, [...CA_LETTERS])}${nextInt(rng, 0, 9)}`;
  return `${locality.postalPrefix} ${local}`;
}

function drawPhone(rng: RngFn, locality: TestLocality): string {
  if (locality.country === 'US' || locality.country === 'CA') {
    const line = String(100 + nextInt(rng, 0, 99)).padStart(4, '0');
    return `(${locality.areaCode}) 555-${line}`;
  }
  if (locality.country === 'UK') {
    return `${locality.phonePrefix}${String(nextInt(rng, 0, 999)).padStart(3, '0')}`;
  }
  return `(${locality.auArea}) 5550 ${String(nextInt(rng, 0, 9999)).padStart(4, '0')}`;
}

function drawEmail(rng: RngFn, name: string | undefined): string {
  const domain = pick(rng, TEST_EMAIL_DOMAINS);
  const n = nextInt(rng, 10, 99);
  const local = name
    ? name.toLowerCase().replace(/[^a-z]+/g, '.').replace(/^\.|\.$/g, '')
    : 'fixture';
  return `${local}.${n}@${domain}`;
}

function drawCompany(rng: RngFn, country: TestCountry): string {
  const first = pick(rng, TEST_STREET_WORDS);
  let second = pick(rng, TEST_STREET_WORDS);
  if (second === first) second = TEST_STREET_WORDS[(TEST_STREET_WORDS.indexOf(first) + 1) % TEST_STREET_WORDS.length];
  return `${first} ${second} Sample ${COMPANY_SUFFIX[country]}`;
}

function drawRow(
  seed: string,
  country: TestCountry,
  index: number,
  localities: readonly TestLocality[],
  options: TestAddressOptions,
): TestAddress {
  const addressRng = createRng(mix(seed, country, 'address', String(index)));
  const locality = pick(addressRng, localities);
  const street = drawStreet(addressRng, country);
  const unit = addressRng() < 0.45 ? '' : `${UNIT_LABEL[country]} ${nextInt(addressRng, 1, 24)}`;
  const postalCode = drawPostal(addressRng, locality);
  const base = {
    street,
    unit,
    city: locality.city,
    region: locality.region,
    postalCode,
    country: locality.countryName,
    countryCode: country,
  };
  const line = formatAddressLine(base);
  if (isBlockedLandmark(`${street} ${line}`)) {
    throw new Error('Blocked a landmark address.');
  }

  const extraRng = createRng(mix(seed, country, 'extra', String(index)));
  const name = `${pick(extraRng, GIVEN_NAMES)} ${pick(extraRng, SURNAMES)}`;
  const phone = drawPhone(extraRng, locality);
  const email = drawEmail(extraRng, options.includeName ? name : undefined);
  const company = drawCompany(extraRng, country);

  const record: TestAddress = { ...base, line };
  if (options.includeName) record.name = name;
  if (options.includePhone) record.phone = phone;
  if (options.includeEmail) record.email = email;
  if (options.includeCompany) record.company = company;
  return record;
}

export function generateTestAddresses(options: TestAddressOptions = {}): TestAddressBatch {
  const country = options.country && isTestCountry(options.country) ? options.country : 'US';
  const seed = options.seed?.trim() || generateSeedCode();
  const count = clampCount(options.count);
  const localities = TEST_LOCALITIES.filter((locality) => locality.country === country);
  const addresses: TestAddress[] = [];
  for (let index = 0; index < count; index++) {
    addresses.push(drawRow(seed, country, index, localities, options));
  }
  return {
    seed,
    country,
    notice: TEST_ADDRESS_NOTICE,
    addresses,
  };
}

export function parseTestAddressSearch(search: string): ParsedTestAddressQuery {
  const raw = search.startsWith('?') ? search.slice(1) : search;
  const params = new URLSearchParams(raw);
  const countryParam = (params.get('country') ?? 'US').trim().toUpperCase();
  const country: TestCountry = isTestCountry(countryParam) ? countryParam : 'US';
  const countRaw = Number(params.get('count') ?? '1');
  return {
    country,
    seed: params.get('seed')?.trim() ?? '',
    count: clampCount(Number.isFinite(countRaw) ? countRaw : 1),
    includeName: params.get('name') === '1',
    includePhone: params.get('phone') === '1',
    includeEmail: params.get('email') === '1',
    includeCompany: params.get('company') === '1',
  };
}

export function buildTestAddressSearch(options: ParsedTestAddressQuery): string {
  const params = new URLSearchParams();
  params.set('country', options.country);
  params.set('seed', options.seed);
  if (options.count > 1) params.set('count', String(options.count));
  if (options.includeName) params.set('name', '1');
  if (options.includePhone) params.set('phone', '1');
  if (options.includeEmail) params.set('email', '1');
  if (options.includeCompany) params.set('company', '1');
  return params.toString();
}

export function testAddressBatchToJson(batch: TestAddressBatch): string {
  return JSON.stringify(
    {
      notice: batch.notice,
      country: batch.country,
      seed: batch.seed,
      addresses: batch.addresses.map((address) => {
        const row: Record<string, string> = {
          street: address.street,
          unit: address.unit,
          city: address.city,
          region: address.region,
          postalCode: address.postalCode,
          country: address.country,
          line: address.line,
        };
        if (address.name) row.name = address.name;
        if (address.phone) row.phone = address.phone;
        if (address.email) row.email = address.email;
        if (address.company) row.company = address.company;
        return row;
      }),
    },
    null,
    2,
  );
}

export function testAddressBatchToCsv(batch: TestAddressBatch): string {
  const includeName = batch.addresses.some((address) => address.name);
  const includePhone = batch.addresses.some((address) => address.phone);
  const includeEmail = batch.addresses.some((address) => address.email);
  const includeCompany = batch.addresses.some((address) => address.company);
  const headers = ['Street', 'Unit', 'City', 'Region', 'Postal code', 'Country'];
  if (includeName) headers.push('Name');
  if (includePhone) headers.push('Phone');
  if (includeEmail) headers.push('Email');
  if (includeCompany) headers.push('Company');
  const rows = batch.addresses.map((address) => {
    const row = [address.street, address.unit, address.city, address.region, address.postalCode, address.country];
    if (includeName) row.push(address.name ?? '');
    if (includePhone) row.push(address.phone ?? '');
    if (includeEmail) row.push(address.email ?? '');
    if (includeCompany) row.push(address.company ?? '');
    return row;
  });
  return `# ${batch.notice}\n${toCsv(headers, rows)}`;
}

export function regionLabel(country: TestCountry): string {
  if (country === 'US' || country === 'AU') return 'State';
  if (country === 'CA') return 'Province';
  return 'Region';
}
