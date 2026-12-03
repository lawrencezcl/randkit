import { useEffect, useState } from 'react';
import { Check, Copy, Download, Link2, RefreshCw } from 'lucide-react';
import { copyToClipboard, downloadTextFile } from '../../utils/exportHelpers';
import {
  TEST_ADDRESS_NOTICE,
  TEST_ADDRESS_PATH,
  TEST_COUNTRIES,
  TEST_COUNTRY_LABELS,
  buildTestAddressSearch,
  generateTestAddresses,
  parseTestAddressSearch,
  regionLabel,
  testAddressBatchToCsv,
  testAddressBatchToJson,
  type ParsedTestAddressQuery,
  type TestCountry,
} from '../../utils/testAddress';
import { generateSeedCode } from '../../utils/randomEngine';

interface TestAddressToolProps {
  search: string;
}

function sameOptions(left: ParsedTestAddressQuery, right: ParsedTestAddressQuery): boolean {
  return (
    left.country === right.country &&
    left.seed === right.seed &&
    left.count === right.count &&
    left.includeName === right.includeName &&
    left.includePhone === right.includePhone &&
    left.includeEmail === right.includeEmail &&
    left.includeCompany === right.includeCompany
  );
}

export function TestAddressTool({ search }: TestAddressToolProps) {
  const [options, setOptions] = useState<ParsedTestAddressQuery>(() => {
    const parsed = parseTestAddressSearch(search);
    return { ...parsed, seed: parsed.seed || generateSeedCode() };
  });
  const [seedDraft, setSeedDraft] = useState(options.seed);
  const [copied, setCopied] = useState<string | null>(null);

  const batch = generateTestAddresses(options);

  useEffect(() => {
    const parsed = parseTestAddressSearch(search);
    if (!parsed.seed) return;
    setOptions((current) => (sameOptions(current, parsed) ? current : parsed));
  }, [search]);

  useEffect(() => {
    setSeedDraft(options.seed);
  }, [options.seed]);

  useEffect(() => {
    const next = `${TEST_ADDRESS_PATH}?${buildTestAddressSearch(options)}`;
    const current = `${window.location.pathname}${window.location.search}`;
    if (current !== next) window.history.replaceState({}, '', next);
  }, [options]);

  const flash = (key: string) => {
    setCopied(key);
    window.setTimeout(() => setCopied((current) => (current === key ? null : current)), 1700);
  };

  const update = (patch: Partial<ParsedTestAddressQuery>) => {
    setOptions((current) => ({ ...current, ...patch }));
  };

  const copyText = async (key: string, value: string) => {
    if (await copyToClipboard(value)) flash(key);
  };

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 sm:p-6 space-y-5">
      <p role="note" className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950 leading-relaxed">
        {TEST_ADDRESS_NOTICE}
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <label htmlFor="test-address-country" className="block text-xs font-medium text-gray-600 mb-1">
            Country
          </label>
          <select
            id="test-address-country"
            value={options.country}
            onChange={(event) => update({ country: event.target.value as TestCountry })}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900"
          >
            {TEST_COUNTRIES.map((country) => (
              <option key={country} value={country}>
                {TEST_COUNTRY_LABELS[country]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="test-address-count" className="block text-xs font-medium text-gray-600 mb-1">
            Batch size (1–20)
          </label>
          <input
            id="test-address-count"
            type="number"
            min={1}
            max={20}
            value={options.count}
            onChange={(event) => {
              const value = Number(event.target.value);
              if (!Number.isFinite(value)) return;
              update({ count: Math.min(20, Math.max(1, Math.floor(value))) });
            }}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900"
          />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="test-address-seed" className="block text-xs font-medium text-gray-600 mb-1">
            Seed
          </label>
          <input
            id="test-address-seed"
            value={seedDraft}
            onChange={(event) => {
              const next = event.target.value;
              setSeedDraft(next);
              const trimmed = next.trim();
              if (trimmed) update({ seed: trimmed });
            }}
            onBlur={() => {
              if (!seedDraft.trim()) setSeedDraft(options.seed);
            }}
            spellCheck={false}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-mono text-gray-900"
          />
        </div>
      </div>

      <p className="text-xs text-gray-500 leading-relaxed">
        US, UK, CA, and AU are on this page. A city, state, or postcode does not get its own URL.
      </p>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => update({ seed: generateSeedCode() })}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800"
        >
          <RefreshCw className="w-4 h-4" />
          New address
        </button>
        <button
          type="button"
          onClick={() => copyText('link', `${window.location.origin}${TEST_ADDRESS_PATH}?${buildTestAddressSearch(options)}`)}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50"
        >
          {copied === 'link' ? <Check className="w-4 h-4 text-emerald-700" /> : <Link2 className="w-4 h-4" />}
          {copied === 'link' ? 'Link copied' : 'Copy seed link'}
        </button>
        <button
          type="button"
          onClick={() => copyText('json', testAddressBatchToJson(batch))}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50"
        >
          {copied === 'json' ? <Check className="w-4 h-4 text-emerald-700" /> : <Copy className="w-4 h-4" />}
          {copied === 'json' ? 'JSON copied' : 'Copy JSON'}
        </button>
        <button
          type="button"
          onClick={() =>
            downloadTextFile('randomkit-test-addresses.csv', testAddressBatchToCsv(batch), 'text/csv;charset=utf-8')
          }
          className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50"
        >
          <Download className="w-4 h-4" />
          Download CSV
        </button>
      </div>

      <details className="rounded-lg border border-gray-200 bg-[#FAFAFA] px-4 py-3">
        <summary className="cursor-pointer text-sm font-medium text-gray-900">Optional fields</summary>
        <p className="mt-2 text-xs text-gray-600 leading-relaxed">
          Off unless you turn them on. A name and a company are fictional. A phone is a reserved fiction number. An email uses example.com, example.net, example.org, or example.test and does not receive mail.
        </p>
        <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-gray-800">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={options.includeName}
              onChange={(event) => update({ includeName: event.target.checked })}
              className="h-4 w-4 rounded text-blue-700"
            />
            Fictional name
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={options.includePhone}
              onChange={(event) => update({ includePhone: event.target.checked })}
              className="h-4 w-4 rounded text-blue-700"
            />
            Reserved phone
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={options.includeEmail}
              onChange={(event) => update({ includeEmail: event.target.checked })}
              className="h-4 w-4 rounded text-blue-700"
            />
            example.com email
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={options.includeCompany}
              onChange={(event) => update({ includeCompany: event.target.checked })}
              className="h-4 w-4 rounded text-blue-700"
            />
            Fictional company
          </label>
        </div>
      </details>

      <div className="space-y-4">
        {batch.addresses.map((address, index) => (
          <article key={`${address.line}-${index}`} className="rounded-lg border border-gray-200 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-gray-900">
                {batch.addresses.length > 1 ? `Address ${index + 1}` : 'Address'}
              </h2>
              <button
                type="button"
                onClick={() => copyText(`line-${index}`, address.line)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50"
              >
                {copied === `line-${index}` ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                {copied === `line-${index}` ? 'Copied' : 'Copy one line'}
              </button>
            </div>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-sm">
              <div>
                <dt className="text-xs font-medium text-gray-500">Street</dt>
                <dd className="text-gray-900">{address.street}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-gray-500">Unit</dt>
                <dd className="text-gray-900">{address.unit || '—'}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-gray-500">City</dt>
                <dd className="text-gray-900">{address.city}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-gray-500">{regionLabel(address.countryCode)}</dt>
                <dd className="text-gray-900">{address.region}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-gray-500">Postal code</dt>
                <dd className="font-mono text-gray-900">{address.postalCode}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-gray-500">Country</dt>
                <dd className="text-gray-900">{address.country}</dd>
              </div>
              {address.name && (
                <div>
                  <dt className="text-xs font-medium text-gray-500">Name</dt>
                  <dd className="text-gray-900">{address.name}</dd>
                  <dd className="text-xs text-gray-500">Fictional name. Not a real person.</dd>
                </div>
              )}
              {address.phone && (
                <div>
                  <dt className="text-xs font-medium text-gray-500">Phone</dt>
                  <dd className="font-mono text-gray-900">{address.phone}</dd>
                  <dd className="text-xs text-gray-500">Reserved fiction number, not a working line.</dd>
                </div>
              )}
              {address.email && (
                <div>
                  <dt className="text-xs font-medium text-gray-500">Email</dt>
                  <dd className="font-mono text-gray-900 break-all">{address.email}</dd>
                  <dd className="text-xs text-gray-500">Reserved domain. This mailbox does not receive mail.</dd>
                </div>
              )}
              {address.company && (
                <div>
                  <dt className="text-xs font-medium text-gray-500">Company</dt>
                  <dd className="text-gray-900">{address.company}</dd>
                  <dd className="text-xs text-gray-500">Fictional company name.</dd>
                </div>
              )}
            </dl>
            <p className="text-sm text-gray-800">
              <span className="text-xs font-medium text-gray-500 block">One line</span>
              {address.line}
            </p>
          </article>
        ))}
      </div>

      <div>
        <h2 className="text-sm font-semibold text-gray-900 mb-2">JSON</h2>
        <pre className="overflow-auto max-h-80 rounded-lg bg-gray-950 text-gray-100 text-xs leading-relaxed p-4">{testAddressBatchToJson(batch)}</pre>
      </div>
    </div>
  );
}
