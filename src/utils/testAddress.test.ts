import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TEST_ADDRESS_MAX_BATCH,
  TEST_ADDRESS_NOTICE,
  TEST_COUNTRIES,
  TEST_EMAIL_DOMAINS,
  TEST_LOCALITIES,
  TEST_STREET_WORDS,
  findLocality,
  formatAddressLine,
  generateTestAddresses,
  isBlockedLandmark,
  parseTestAddressSearch,
  phoneMatchesLocality,
  postalMatchesLocality,
  testAddressBatchToCsv,
  testAddressBatchToJson,
  type TestAddress,
  type TestCountry,
} from './testAddress.ts';

const FORMAT: Record<TestCountry, RegExp> = {
  US: /^\d{5}$/,
  UK: /^[A-Z]{1,2}\d[A-Z\d]? \d[A-Z]{2}$/,
  CA: /^[ABCEGHJ-NPRSTV-Z]\d[ABCEGHJ-NPRSTV-Z] \d[ABCEGHJ-NPRSTV-Z]\d$/,
  AU: /^\d{4}$/,
};

test('the same seed, country, and settings replay the same rows', () => {
  const options = {
    country: 'AU' as const,
    seed: 'replay-au',
    count: 7,
    includeName: true,
    includePhone: true,
    includeEmail: true,
    includeCompany: true,
  };
  const first = generateTestAddresses(options);
  const second = generateTestAddresses(options);
  assert.deepEqual(second, first);
  assert.equal(first.seed, 'replay-au');

  const other = generateTestAddresses({ ...options, seed: 'replay-au-other' });
  assert.notDeepEqual(other.addresses, first.addresses);

  const longer = generateTestAddresses({ ...options, count: 9 });
  assert.deepEqual(longer.addresses.slice(0, 7), first.addresses);
});

test('optional fields stay off unless requested, and extras do not move the address', () => {
  const parsed = parseTestAddressSearch('');
  assert.equal(parsed.country, 'US');
  assert.equal(parsed.count, 1);
  assert.equal(parsed.includeName, false);
  assert.equal(parsed.includePhone, false);
  assert.equal(parsed.includeEmail, false);
  assert.equal(parsed.includeCompany, false);
  assert.equal(parseTestAddressSearch('?country=de&name=0&phone=yes').country, 'US');
  assert.equal(parseTestAddressSearch('?country=uk').country, 'UK');

  const plain = generateTestAddresses({ country: 'US', seed: 'defaults', count: 3 });
  assert.equal(plain.addresses.length, 3);
  for (const row of plain.addresses) {
    assert.equal(row.name, undefined);
    assert.equal(row.phone, undefined);
    assert.equal(row.email, undefined);
    assert.equal(row.company, undefined);
    assert.equal(typeof row.unit, 'string');
  }

  const json = testAddressBatchToJson(plain);
  assert.equal(json.includes('"name"'), false);
  assert.equal(json.includes('"phone"'), false);
  assert.equal(json.includes('"email"'), false);
  assert.equal(json.includes('"company"'), false);
  assert.equal(json.includes('"ssn"'), false);
  assert.equal(json.includes('"passport"'), false);
  assert.equal(json.includes('"vin"'), false);

  const csv = testAddressBatchToCsv(plain);
  assert.ok(csv.startsWith(`# ${TEST_ADDRESS_NOTICE}`));
  assert.match(csv.split('\n')[1] ?? '', /^Street,Unit,City,Region,Postal code,Country$/);
  assert.equal(csv.includes('Email'), false);
  assert.equal(csv.includes('Phone'), false);

  const withExtras = generateTestAddresses({
    country: 'US',
    seed: 'defaults',
    count: 3,
    includeName: true,
    includePhone: true,
    includeEmail: true,
    includeCompany: true,
  });
  assert.deepEqual(
    withExtras.addresses.map((row) => row.line),
    plain.addresses.map((row) => row.line),
  );
  assert.ok(withExtras.addresses.every((row) => row.name && row.phone && row.email && row.company));
});

test('postal codes match the city, and phones and emails stay on reserved ranges', () => {
  for (const country of TEST_COUNTRIES) {
    const batch = generateTestAddresses({
      country,
      seed: `format-${country}`,
      count: 20,
      includePhone: true,
      includeEmail: true,
    });
    assert.equal(batch.country, country);
    for (const row of batch.addresses) {
      const locality = findLocality(country, row.city);
      assert.ok(locality, row.city);
      assert.equal(row.region, locality.region);
      assert.equal(row.country, locality.countryName);
      assert.match(row.postalCode, FORMAT[country]);
      assert.equal(postalMatchesLocality(locality, row.postalCode), true, `${row.city} ${row.postalCode}`);
      assert.equal(phoneMatchesLocality(locality, row.phone ?? ''), true, row.phone);
      assert.match(row.email ?? '', /^[a-z0-9.]+@(example\.com|example\.net|example\.org|example\.test)$/);
      assert.ok(TEST_EMAIL_DOMAINS.some((domain) => row.email?.endsWith(`@${domain}`)));
      assert.equal(/@(gmail|outlook|yahoo|icloud)\./i.test(row.email ?? ''), false);

      const house = Number(row.street.split(' ')[0]);
      const word = row.street.split(' ')[1];
      assert.equal(Number.isInteger(house), true);
      assert.ok(house >= 12 && house <= 987);
      assert.ok((TEST_STREET_WORDS as readonly string[]).includes(word ?? ''));
      assert.equal(row.line, formatAddressLine(row));
    }
  }

  const us = generateTestAddresses({ country: 'US', seed: 'phones-us', count: 20, includePhone: true });
  for (const row of us.addresses) {
    assert.match(row.phone ?? '', /^\(\d{3}\) 555-01\d{2}$/);
  }

  const ukRows: TestAddress[] = [];
  for (let n = 0; n < 40; n++) {
    ukRows.push(
      ...generateTestAddresses({ country: 'UK', seed: `uk-city-${n}`, count: 20, includePhone: true }).addresses,
    );
  }
  const london = ukRows.filter((row) => row.city === 'London');
  const manchester = ukRows.filter((row) => row.city === 'Manchester');
  assert.ok(london.length > 0);
  assert.ok(manchester.length > 0);
  for (const row of london) {
    assert.match(row.postalCode, /^E1 \d[ABDEFGHJLNPQRSTUWXYZ]{2}$/);
    assert.match(row.phone ?? '', /^020 7946 0\d{3}$/);
  }
  for (const row of manchester) {
    assert.match(row.postalCode, /^M1 \d[ABDEFGHJLNPQRSTUWXYZ]{2}$/);
    assert.match(row.phone ?? '', /^0161 496 0\d{3}$/);
  }
});

test('a sample does not emit known landmark addresses', () => {
  const blobs: string[] = [];
  for (const country of TEST_COUNTRIES) {
    for (let n = 0; n < 30; n++) {
      const batch = generateTestAddresses({
        country,
        seed: `sample-${country}-${n}`,
        count: 20,
        includeName: true,
        includeCompany: true,
      });
      for (const row of batch.addresses) {
        blobs.push(`${row.street} ${row.unit} ${row.line} ${row.name ?? ''} ${row.company ?? ''}`);
      }
    }
  }
  assert.ok(blobs.length >= 2000);
  for (const blob of blobs) {
    assert.equal(isBlockedLandmark(blob), false, blob);
  }
  const joined = blobs.join('\n').toLowerCase();
  for (const phrase of [
    '1600 pennsylvania',
    'pennsylvania avenue',
    '10 downing',
    'downing street',
    '221b baker',
    '221 baker',
    '24 sussex',
    'buckingham palace',
    'white house',
    '11 wall street',
    '1 infinite loop',
  ]) {
    assert.equal(joined.includes(phrase), false, phrase);
  }
});

test('batch size stays inside 1 to 20 and exports keep the notice', () => {
  assert.equal(generateTestAddresses({ country: 'CA', seed: 'clamp-low', count: 0 }).addresses.length, 1);
  assert.equal(generateTestAddresses({ country: 'CA', seed: 'clamp-high', count: 500 }).addresses.length, TEST_ADDRESS_MAX_BATCH);
  assert.equal(parseTestAddressSearch('?count=99').count, 20);

  const batch = generateTestAddresses({
    country: 'AU',
    seed: 'export',
    count: 2,
    includeEmail: true,
  });
  const parsed = JSON.parse(testAddressBatchToJson(batch)) as { notice: string; addresses: { email: string }[] };
  assert.equal(parsed.notice, TEST_ADDRESS_NOTICE);
  assert.equal(parsed.addresses.length, 2);
  assert.match(parsed.addresses[0].email, /@example\.(com|net|org|test)$/);
  assert.ok(testAddressBatchToCsv(batch).includes(TEST_ADDRESS_NOTICE));
});

test('the locality table pairs every city with its own region and postal rule', () => {
  const seen = new Set<string>();
  for (const locality of TEST_LOCALITIES) {
    const key = `${locality.country}:${locality.city}`;
    assert.equal(seen.has(key), false, key);
    seen.add(key);
    assert.equal(locality.countryName.length > 0, true);
    assert.equal(locality.region.length > 0, true);
    if (locality.country === 'US' || locality.country === 'AU') {
      assert.ok((locality.postalCodes ?? []).length > 0);
      for (const code of locality.postalCodes ?? []) assert.match(code, FORMAT[locality.country]);
    } else {
      assert.ok(locality.postalPrefix);
    }
    if (locality.country === 'US' || locality.country === 'CA') assert.match(locality.areaCode ?? '', /^\d{3}$/);
    if (locality.country === 'UK') assert.ok(locality.phonePrefix);
    if (locality.country === 'AU') assert.match(locality.auArea ?? '', /^0[2378]$/);
  }
  assert.equal(TEST_LOCALITIES.some((locality) => locality.city === 'Washington'), false);
});
