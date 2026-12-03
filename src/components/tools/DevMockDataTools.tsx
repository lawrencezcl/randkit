import { useEffect, useState } from 'react';
import { Check, Code2, Copy, Download, Link2, RefreshCw } from 'lucide-react';
import { FIRST_NAMES_FEMALE, FIRST_NAMES_MALE, LAST_NAMES, US_CA_CITIES } from '../../data/datasets';
import {
  generateIpAddresses,
  generateMacAddresses,
  generateSeedCode,
  generateSyntheticAddresses,
  generateSyntheticEmails,
  generateTestCreditCards,
  type SyntheticAddress,
  type TestCardEntry,
} from '../../utils/randomEngine';
import { buildSeedPermalink, copyToClipboard, downloadTextFile, toCsv } from '../../utils/exportHelpers';

interface DevMockDataToolsProps {
  slug: string;
}

const ALL_FIRST_NAMES = [...FIRST_NAMES_FEMALE, ...FIRST_NAMES_MALE];

export function DevMockDataTools({ slug }: DevMockDataToolsProps) {
  const urlSeed =
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('seed') ?? '' : '';

  const [seedUsed, setSeedUsed] = useState<string>(() => urlSeed || generateSeedCode());
  const [count, setCount] = useState<number>(slug === 'random-addresses' || slug === 'test-credit-cards' ? 6 : 10);
  const [copiedState, setCopiedState] = useState<'text' | 'json' | 'link' | null>(null);

  // Tool-specific options
  const [ipVersion, setIpVersion] = useState<'ipv4' | 'ipv6'>('ipv4');
  const [ipPrivateOnly, setIpPrivateOnly] = useState<boolean>(false);

  const [macUppercase, setMacUppercase] = useState<boolean>(true);
  const [macSeparator, setMacSeparator] = useState<':' | '-'>(':');

  const [emailDomainMode, setEmailDomainMode] = useState<'example.com' | 'mixed'>('example.com');

  const [cardNetwork, setCardNetwork] = useState<'all' | 'Visa' | 'Mastercard' | 'American Express'>('all');

  // Results state
  const [ips, setIps] = useState<string[]>(() => generateIpAddresses(10, 'ipv4', false, urlSeed || undefined));
  const [macs, setMacs] = useState<string[]>(() => generateMacAddresses(10, true, ':', urlSeed || undefined));
  const [emails, setEmails] = useState<string[]>(() =>
    generateSyntheticEmails(ALL_FIRST_NAMES, LAST_NAMES, 10, 'example.com', urlSeed || undefined),
  );
  const [addresses, setAddresses] = useState<SyntheticAddress[]>(() =>
    generateSyntheticAddresses(US_CA_CITIES, 6, urlSeed || undefined),
  );
  const [cards, setCards] = useState<TestCardEntry[]>(() =>
    generateTestCreditCards(6, 'all', urlSeed || undefined),
  );

  const runGenerator = (
    nextSlug = slug,
    nextCount = count,
    explicitSeed?: string,
    overrides?: {
      ipVer?: 'ipv4' | 'ipv6';
      ipPriv?: boolean;
      macUpper?: boolean;
      macSep?: ':' | '-';
      emailDom?: 'example.com' | 'mixed';
      cardNet?: 'all' | 'Visa' | 'Mastercard' | 'American Express';
    },
  ) => {
    const activeSeed = explicitSeed?.trim() || generateSeedCode();
    setSeedUsed(activeSeed);

    if (nextSlug === 'random-ip-addresses') {
      setIps(
        generateIpAddresses(
          nextCount,
          overrides?.ipVer ?? ipVersion,
          overrides?.ipPriv ?? ipPrivateOnly,
          activeSeed,
        ),
      );
    } else if (nextSlug === 'random-mac-addresses') {
      setMacs(
        generateMacAddresses(
          nextCount,
          overrides?.macUpper ?? macUppercase,
          overrides?.macSep ?? macSeparator,
          activeSeed,
        ),
      );
    } else if (nextSlug === 'random-emails') {
      setEmails(
        generateSyntheticEmails(
          ALL_FIRST_NAMES,
          LAST_NAMES,
          nextCount,
          overrides?.emailDom ?? emailDomainMode,
          activeSeed,
        ),
      );
    } else if (nextSlug === 'random-addresses') {
      setAddresses(generateSyntheticAddresses(US_CA_CITIES, nextCount, activeSeed));
    } else if (nextSlug === 'test-credit-cards') {
      setCards(generateTestCreditCards(nextCount, overrides?.cardNet ?? cardNetwork, activeSeed));
    }
  };

  useEffect(() => {
    const activeSeed = new URLSearchParams(window.location.search).get('seed') ?? '';
    const defaultCount = slug === 'random-addresses' || slug === 'test-credit-cards' ? 6 : 10;
    setCount(defaultCount);
    runGenerator(slug, defaultCount, activeSeed || undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  const getPlainTextPayload = (): string => {
    if (slug === 'random-ip-addresses') return ips.join('\n');
    if (slug === 'random-mac-addresses') return macs.join('\n');
    if (slug === 'random-emails') return emails.join('\n');
    if (slug === 'random-addresses') {
      return addresses
        .map((a) => `${a.street}, ${a.city}, ${a.region} ${a.postalCode}, ${a.country}`)
        .join('\n');
    }
    return cards.map((c) => `${c.network}: ${c.number} (Exp ${c.expiry}, CVV ${c.cvv})`).join('\n');
  };

  const getJsonPayload = (): string => {
    if (slug === 'random-ip-addresses') return JSON.stringify(ips, null, 2);
    if (slug === 'random-mac-addresses') return JSON.stringify(macs, null, 2);
    if (slug === 'random-emails') return JSON.stringify(emails, null, 2);
    if (slug === 'random-addresses') return JSON.stringify(addresses, null, 2);
    return JSON.stringify(cards, null, 2);
  };

  const handleCopyText = async () => {
    if (await copyToClipboard(getPlainTextPayload())) {
      setCopiedState('text');
      setTimeout(() => setCopiedState(null), 1700);
    }
  };

  const handleCopyJson = async () => {
    if (await copyToClipboard(getJsonPayload())) {
      setCopiedState('json');
      setTimeout(() => setCopiedState(null), 1700);
    }
  };

  const handleCopySeedLink = async () => {
    const url = buildSeedPermalink(`/generators/${slug}`, seedUsed);
    if (await copyToClipboard(url)) {
      setCopiedState('link');
      setTimeout(() => setCopiedState(null), 1700);
    }
  };

  const handleDownloadCsv = () => {
    if (slug === 'random-ip-addresses') {
      downloadTextFile(
        'randomkit-ip-addresses.csv',
        toCsv(['Index', 'IP Address', 'Version'], ips.map((ip, i) => [String(i + 1), ip, ipVersion.toUpperCase()])),
        'text/csv;charset=utf-8',
      );
    } else if (slug === 'random-mac-addresses') {
      downloadTextFile(
        'randomkit-mac-addresses.csv',
        toCsv(['Index', 'MAC Address'], macs.map((m, i) => [String(i + 1), m])),
        'text/csv;charset=utf-8',
      );
    } else if (slug === 'random-emails') {
      downloadTextFile(
        'randomkit-test-emails.csv',
        toCsv(['Index', 'Email'], emails.map((e, i) => [String(i + 1), e])),
        'text/csv;charset=utf-8',
      );
    } else if (slug === 'random-addresses') {
      downloadTextFile(
        'randomkit-synthetic-addresses.csv',
        toCsv(
          ['Street', 'City', 'Region', 'Postal Code', 'Country'],
          addresses.map((a) => [a.street, a.city, a.region, a.postalCode, a.country]),
        ),
        'text/csv;charset=utf-8',
      );
    } else {
      downloadTextFile(
        'randomkit-luhn-test-cards.csv',
        toCsv(
          ['Network', 'Luhn Test Number', 'Expiry', 'CVV'],
          cards.map((c) => [c.network, c.number, c.expiry, c.cvv]),
        ),
        'text/csv;charset=utf-8',
      );
    }
  };

  const maxCount = slug === 'random-addresses' || slug === 'test-credit-cards' ? 30 : 50;

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-gray-200">
        <div className="flex flex-wrap items-end gap-3">
          <button
            type="button"
            onClick={() => runGenerator(slug, count)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            <RefreshCw className="w-4 h-4" />
            Rerun
          </button>

          <div className="w-28">
            <label htmlFor="devdata-qty" className="block text-xs font-medium text-gray-600 mb-1">
              Quantity (1–{maxCount})
            </label>
            <input
              id="devdata-qty"
              type="number"
              min={1}
              max={maxCount}
              value={count}
              onChange={(e) => {
                const nextQty = Math.max(1, Math.min(maxCount, Number(e.target.value)));
                setCount(nextQty);
                runGenerator(slug, nextQty);
              }}
              className="w-full rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-mono tabular-nums focus:border-blue-700 focus:outline-none"
            />
          </div>

          {slug === 'random-ip-addresses' && (
            <>
              <div className="w-32">
                <label htmlFor="ip-version" className="block text-xs font-medium text-gray-600 mb-1">
                  Protocol
                </label>
                <select
                  id="ip-version"
                  value={ipVersion}
                  onChange={(e) => {
                    const nextVer = e.target.value as 'ipv4' | 'ipv6';
                    setIpVersion(nextVer);
                    runGenerator(slug, count, undefined, { ipVer: nextVer });
                  }}
                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm focus:border-blue-700 focus:outline-none"
                >
                  <option value="ipv4">IPv4</option>
                  <option value="ipv6">IPv6</option>
                </select>
              </div>
              {ipVersion === 'ipv4' && (
                <label className="flex items-center gap-2 pb-1.5 text-sm text-gray-700 cursor-pointer whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={ipPrivateOnly}
                    onChange={(e) => {
                      const nextPriv = e.target.checked;
                      setIpPrivateOnly(nextPriv);
                      runGenerator(slug, count, undefined, { ipPriv: nextPriv });
                    }}
                    className="h-4 w-4 rounded border-gray-300 text-blue-700 focus:ring-blue-700"
                  />
                  RFC 1918 Private
                </label>
              )}
            </>
          )}

          {slug === 'random-mac-addresses' && (
            <>
              <div className="w-36">
                <label htmlFor="mac-sep" className="block text-xs font-medium text-gray-600 mb-1">
                  Notation
                </label>
                <select
                  id="mac-sep"
                  value={macSeparator}
                  onChange={(e) => {
                    const nextSep = e.target.value as ':' | '-';
                    setMacSeparator(nextSep);
                    runGenerator(slug, count, undefined, { macSep: nextSep });
                  }}
                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm focus:border-blue-700 focus:outline-none"
                >
                  <option value=":">Colon (AA:BB:CC)</option>
                  <option value="-">Hyphen (AA-BB-CC)</option>
                </select>
              </div>
              <label className="flex items-center gap-2 pb-1.5 text-sm text-gray-700 cursor-pointer whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={macUppercase}
                  onChange={(e) => {
                    const nextUpper = e.target.checked;
                    setMacUppercase(nextUpper);
                    runGenerator(slug, count, undefined, { macUpper: nextUpper });
                  }}
                  className="h-4 w-4 rounded border-gray-300 text-blue-700 focus:ring-blue-700"
                />
                Uppercase hex
              </label>
            </>
          )}

          {slug === 'random-emails' && (
            <div className="w-48">
              <label htmlFor="email-domain-mode" className="block text-xs font-medium text-gray-600 mb-1">
                Domain pool
              </label>
              <select
                id="email-domain-mode"
                value={emailDomainMode}
                onChange={(e) => {
                  const nextDom = e.target.value as 'example.com' | 'mixed';
                  setEmailDomainMode(nextDom);
                  runGenerator(slug, count, undefined, { emailDom: nextDom });
                }}
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm focus:border-blue-700 focus:outline-none"
              >
                <option value="example.com">RFC 2606 (example.*)</option>
                <option value="mixed">QA Sandbox Domains</option>
              </select>
            </div>
          )}

          {slug === 'test-credit-cards' && (
            <div className="w-44">
              <label htmlFor="card-network" className="block text-xs font-medium text-gray-600 mb-1">
                Card network
              </label>
              <select
                id="card-network"
                value={cardNetwork}
                onChange={(e) => {
                  const nextNet = e.target.value as 'all' | 'Visa' | 'Mastercard' | 'American Express';
                  setCardNetwork(nextNet);
                  runGenerator(slug, count, undefined, { cardNet: nextNet });
                }}
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm focus:border-blue-700 focus:outline-none"
              >
                <option value="all">All Networks</option>
                <option value="Visa">Visa</option>
                <option value="Mastercard">Mastercard</option>
                <option value="American Express">American Express</option>
              </select>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-mono text-gray-500 mr-1 tabular-nums">Seed {seedUsed}</span>
          <button
            type="button"
            onClick={handleCopyText}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50 whitespace-nowrap shrink-0"
          >
            {copiedState === 'text' ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedState === 'text' ? 'Copied' : 'Copy All'}
          </button>
          <button
            type="button"
            onClick={handleCopyJson}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50 whitespace-nowrap shrink-0"
          >
            {copiedState === 'json' ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Code2 className="w-3.5 h-3.5" />}
            {copiedState === 'json' ? 'Copied JSON' : 'JSON'}
          </button>
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            CSV
          </button>
          <button
            type="button"
            onClick={handleCopySeedLink}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50 whitespace-nowrap shrink-0"
          >
            {copiedState === 'link' ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Link2 className="w-3.5 h-3.5" />}
            {copiedState === 'link' ? 'Link Copied' : 'Share'}
          </button>
        </div>
      </div>

      {slug === 'random-ip-addresses' && (
        <ol data-testid="devdata-ip-list" className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {ips.map((ip, idx) => (
            <li
              key={`${ip}-${idx}`}
              className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 bg-[#FAFAFA] px-3.5 py-2.5 text-sm"
            >
              <span className="font-mono text-gray-900 font-medium break-all tabular-nums">{ip}</span>
              <span className="text-xs text-gray-500 shrink-0">
                {ipVersion === 'ipv6' ? 'IPv6' : ipPrivateOnly ? 'RFC 1918' : 'IPv4'}
              </span>
            </li>
          ))}
        </ol>
      )}

      {slug === 'random-mac-addresses' && (
        <ol data-testid="devdata-mac-list" className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {macs.map((mac, idx) => (
            <li
              key={`${mac}-${idx}`}
              className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 bg-[#FAFAFA] px-3.5 py-2.5 text-sm"
            >
              <span className="font-mono text-gray-900 font-medium tabular-nums">{mac}</span>
              <span className="text-xs text-gray-500 shrink-0">Unicast Local</span>
            </li>
          ))}
        </ol>
      )}

      {slug === 'random-emails' && (
        <ol data-testid="devdata-email-list" className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {emails.map((email, idx) => (
            <li
              key={`${email}-${idx}`}
              className="flex items-center gap-2.5 rounded-lg border border-gray-200 bg-[#FAFAFA] px-3.5 py-2.5 text-sm"
            >
              <span className="font-mono text-xs text-gray-400 tabular-nums">{idx + 1}.</span>
              <span className="font-mono text-gray-900 font-medium break-all">{email}</span>
            </li>
          ))}
        </ol>
      )}

      {slug === 'random-addresses' && (
        <div className="overflow-x-auto border border-gray-200 rounded-lg">
          <table data-testid="devdata-address-table" className="w-full text-left text-sm">
            <thead className="bg-gray-50 border-b border-gray-200 text-xs text-gray-600">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Street Address</th>
                <th className="px-4 py-2.5 font-semibold">City</th>
                <th className="px-4 py-2.5 font-semibold">State / Prov</th>
                <th className="px-4 py-2.5 font-semibold">Postal Code</th>
                <th className="px-4 py-2.5 font-semibold">Country</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {addresses.map((a, idx) => (
                <tr key={`${a.street}-${idx}`}>
                  <td className="px-4 py-2.5 font-medium text-gray-900">{a.street}</td>
                  <td className="px-4 py-2.5 text-gray-700">{a.city}</td>
                  <td className="px-4 py-2.5 text-gray-700">{a.region}</td>
                  <td className="px-4 py-2.5 font-mono text-xs text-gray-700 tabular-nums">{a.postalCode}</td>
                  <td className="px-4 py-2.5 text-gray-600">{a.country}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {slug === 'test-credit-cards' && (
        <div className="space-y-3">
          <p className="text-xs text-gray-600">
            Strictly synthetic Luhn-10 valid card formats for checkout validation and UI form QA. Zero real accounts or funds.
          </p>
          <div className="overflow-x-auto border border-gray-200 rounded-lg">
            <table data-testid="devdata-card-table" className="w-full text-left text-sm">
              <thead className="bg-gray-50 border-b border-gray-200 text-xs text-gray-600">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Network</th>
                  <th className="px-4 py-2.5 font-semibold">Luhn-10 Test Number</th>
                  <th className="px-4 py-2.5 font-semibold">Mock Expiry</th>
                  <th className="px-4 py-2.5 font-semibold">Mock CVV</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Checksum</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {cards.map((card, idx) => (
                  <tr key={`${card.number}-${idx}`}>
                    <td className="px-4 py-2.5 font-medium text-gray-900">{card.network}</td>
                    <td className="px-4 py-2.5 font-mono font-semibold text-gray-900 tabular-nums">{card.number}</td>
                    <td className="px-4 py-2.5 font-mono text-gray-700 tabular-nums">{card.expiry}</td>
                    <td className="px-4 py-2.5 font-mono text-gray-700 tabular-nums">{card.cvv}</td>
                    <td className="px-4 py-2.5 text-right text-xs font-medium text-emerald-700">Luhn Valid</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
