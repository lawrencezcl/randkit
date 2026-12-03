import { useEffect, useState } from 'react';
import { ArrowRight, Check, Copy, Download, RefreshCw } from 'lucide-react';
import {
  COUNTRIES,
  CURATED_DECKS,
  FIRST_NAMES_FEMALE,
  FIRST_NAMES_MALE,
  LAST_NAMES,
  PASSPHRASE_WORDS,
  type CountryEntry,
} from '../../data/datasets';
import {
  calculateEntropyBits,
  generateColorPalette,
  generatePassword,
  randomInt,
  shuffleList,
  type GeneratedColor,
  type PasswordResult,
} from '../../utils/randomEngine';
import { copyToClipboard, downloadTextFile, toCsv } from '../../utils/exportHelpers';

interface DataSecurityProps {
  slug: string;
  onNavigate: (path: string) => void;
}

function drawNames(
  format: 'full' | 'first' | 'last',
  style: 'all' | 'feminine' | 'masculine',
  count: number,
): string[] {
  const firstPool =
    style === 'feminine'
      ? FIRST_NAMES_FEMALE
      : style === 'masculine'
        ? FIRST_NAMES_MALE
        : [...FIRST_NAMES_FEMALE, ...FIRST_NAMES_MALE];

  const out: string[] = [];
  const seen = new Set<string>();
  let guard = 0;

  while (out.length < count && guard < count * 20) {
    guard++;
    const first = firstPool[randomInt(0, firstPool.length - 1)];
    const last = LAST_NAMES[randomInt(0, LAST_NAMES.length - 1)];
    const name = format === 'first' ? first : format === 'last' ? last : `${first} ${last}`;
    if (!seen.has(name)) {
      seen.add(name);
      out.push(name);
    }
  }
  return out;
}

function drawCountries(continent: string, count: number): CountryEntry[] {
  const filtered = continent === 'All' ? COUNTRIES : COUNTRIES.filter((c) => c.continent === continent);
  const shuffled = shuffleList(
    filtered.map((c) => c.name),
    { limit: count },
  );
  return shuffled.items
    .map((name) => filtered.find((entry) => entry.name === name)!)
    .filter(Boolean);
}

export function DataAndSecurityTools({ slug, onNavigate }: DataSecurityProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Names state
  const getInitialNameConfig = (targetSlug: string): { fmt: 'full' | 'first' | 'last'; sty: 'all' | 'feminine' | 'masculine' } => {
    if (targetSlug === 'female-names') return { fmt: 'first', sty: 'feminine' };
    if (targetSlug === 'male-names') return { fmt: 'first', sty: 'masculine' };
    if (targetSlug === 'last-names') return { fmt: 'last', sty: 'all' };
    return { fmt: 'full', sty: 'all' };
  };
  const initCfg = getInitialNameConfig(slug);
  const [nameFormat, setNameFormat] = useState<'full' | 'first' | 'last'>(initCfg.fmt);
  const [nameStyle, setNameStyle] = useState<'all' | 'feminine' | 'masculine'>(initCfg.sty);
  const [nameCount, setNameCount] = useState(12);
  const [generatedNames, setGeneratedNames] = useState<string[]>(() => drawNames(initCfg.fmt, initCfg.sty, 12));

  useEffect(() => {
    if (['random-names', 'female-names', 'male-names', 'last-names'].includes(slug)) {
      const nextCfg = getInitialNameConfig(slug);
      setNameFormat(nextCfg.fmt);
      setNameStyle(nextCfg.sty);
      setGeneratedNames(drawNames(nextCfg.fmt, nextCfg.sty, nameCount));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  // Password / Passphrase state
  const [pwTab, setPwTab] = useState<'password' | 'passphrase'>('password');
  const [pwLength, setPwLength] = useState(16);
  const [pwUpper, setPwUpper] = useState(true);
  const [pwLower, setPwLower] = useState(true);
  const [pwNumbers, setPwNumbers] = useState(true);
  const [pwSymbols, setPwSymbols] = useState(true);
  const [pwExcludeAmbiguous, setPwExcludeAmbiguous] = useState(true);
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwResult, setPwResult] = useState<PasswordResult>(() =>
    generatePassword({
      length: 16,
      upper: true,
      lower: true,
      numbers: true,
      symbols: true,
      excludeAmbiguous: true,
    }),
  );
  const [phraseWords, setPhraseWords] = useState(5);
  const [phraseSep, setPhraseSep] = useState('-');
  const [phraseResult, setPhraseResult] = useState<string>(() => {
    const picked = shuffleList(PASSPHRASE_WORDS, { limit: 5 }).items;
    return picked.join('-');
  });

  // Countries state
  const [continent, setContinent] = useState('All');
  const [countryCount, setCountryCount] = useState(6);
  const [countryResults, setCountryResults] = useState<CountryEntry[]>(() => drawCountries('All', 6));

  // Colors state
  const [harmony, setHarmony] = useState<'random' | 'analogous' | 'complementary' | 'monochromatic'>('analogous');
  const [colorCount, setColorCount] = useState(5);
  const [colors, setColors] = useState<GeneratedColor[]>(() => generateColorPalette(5, 'analogous'));

  // Curated choices state
  const [deckId, setDeckId] = useState(CURATED_DECKS[0].id);
  const [deckDrawCount, setDeckDrawCount] = useState(3);
  const [deckResults, setDeckResults] = useState<string[]>(() =>
    shuffleList(CURATED_DECKS[0].items, { limit: 3 }).items,
  );

  const handleCopy = async (text: string, key = 'main') => {
    if (await copyToClipboard(text)) {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1600);
    }
  };

  if (['random-names', 'female-names', 'male-names', 'last-names'].includes(slug)) {
    return (
      <div className="bg-white border border-gray-200 rounded-xl p-5 sm:p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-4">
            <div>
              <label htmlFor="name-format" className="block text-xs font-medium text-gray-600 mb-1">
                Name format
              </label>
              <select
                id="name-format"
                value={nameFormat}
                onChange={(e) => setNameFormat(e.target.value as 'full' | 'first' | 'last')}
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
              >
                <option value="full">Full name (First + Last)</option>
                <option value="first">First name only</option>
                <option value="last">Surname only</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="name-style" className="block text-xs font-medium text-gray-600 mb-1">
                  First-name pool
                </label>
                <select
                  id="name-style"
                  value={nameStyle}
                  onChange={(e) => setNameStyle(e.target.value as 'all' | 'feminine' | 'masculine')}
                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
                >
                  <option value="all">All names</option>
                  <option value="feminine">Feminine</option>
                  <option value="masculine">Masculine</option>
                </select>
              </div>
              <div>
                <label htmlFor="name-count" className="block text-xs font-medium text-gray-600 mb-1">
                  Quantity (1–50)
                </label>
                <input
                  id="name-count"
                  type="number"
                  min={1}
                  max={50}
                  value={nameCount}
                  onChange={(e) => setNameCount(Math.max(1, Math.min(50, Number(e.target.value))))}
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm font-mono tabular-nums focus:border-blue-700 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => setGeneratedNames(drawNames(nameFormat, nameStyle, nameCount))}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800"
            >
              <RefreshCw className="w-4 h-4" />
              Rerun Names
            </button>
          </div>

          <div className="lg:col-span-7 flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gray-200">
              <span className="text-sm font-semibold text-gray-900">
                Generated Names <span className="font-normal text-gray-500 tabular-nums">· {generatedNames.length} entries</span>
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCopy(generatedNames.join('\n'))}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50"
                >
                  {copiedKey === 'main' ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedKey === 'main' ? 'Copied' : 'Copy List'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadTextFile(
                      `randomkit-${slug}.csv`,
                      toCsv(['Index', 'Name'], generatedNames.map((n, i) => [String(i + 1), n])),
                      'text/csv;charset=utf-8',
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  CSV
                </button>
              </div>
            </div>
            <ol data-testid="names-output-list" className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
              {generatedNames.map((n, idx) => (
                <li
                  key={`${n}-${idx}`}
                  className="flex items-center gap-2.5 px-3.5 py-2 rounded-lg border border-gray-200 bg-[#FAFAFA] text-sm font-medium text-gray-900"
                >
                  <span className="font-mono text-xs text-gray-400 tabular-nums">{idx + 1}.</span>
                  <span>{n}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    );
  }

  if (slug === 'password-generator') {
    const phraseEntropy = calculateEntropyBits(phraseWords, PASSPHRASE_WORDS.length);

    const runPassword = () => {
      try {
        setPwError(null);
        setPwResult(
          generatePassword({
            length: pwLength,
            upper: pwUpper,
            lower: pwLower,
            numbers: pwNumbers,
            symbols: pwSymbols,
            excludeAmbiguous: pwExcludeAmbiguous,
          }),
        );
      } catch (err) {
        setPwError((err as Error).message);
      }
    };

    const runPassphrase = () => {
      const words = shuffleList(PASSPHRASE_WORDS, { limit: phraseWords }).items;
      setPhraseResult(words.join(phraseSep));
    };

    return (
      <div className="bg-white border border-gray-200 rounded-xl p-5 sm:p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-4">
            <div role="tablist" aria-label="Credential mode" className="flex gap-1 p-1 bg-gray-100 rounded-lg">
              <button
                type="button"
                role="tab"
                aria-selected={pwTab === 'password'}
                onClick={() => setPwTab('password')}
                className={`flex-1 px-3 py-1.5 text-xs font-medium rounded-md ${
                  pwTab === 'password' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-600'
                }`}
              >
                Password
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={pwTab === 'passphrase'}
                onClick={() => setPwTab('passphrase')}
                className={`flex-1 px-3 py-1.5 text-xs font-medium rounded-md ${
                  pwTab === 'passphrase' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-600'
                }`}
              >
                Passphrase
              </button>
            </div>

            {pwTab === 'password' ? (
              <>
                <div>
                  <div className="flex justify-between text-xs font-medium text-gray-700 mb-1">
                    <label htmlFor="pw-length">Length</label>
                    <span className="font-mono tabular-nums">{pwLength} characters</span>
                  </div>
                  <input
                    id="pw-length"
                    type="range"
                    min={8}
                    max={64}
                    value={pwLength}
                    onChange={(e) => setPwLength(Number(e.target.value))}
                    className="w-full accent-blue-700"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5 text-sm text-gray-700">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={pwUpper} onChange={(e) => setPwUpper(e.target.checked)} className="h-4 w-4 rounded text-blue-700" />
                    Uppercase (A–Z)
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={pwLower} onChange={(e) => setPwLower(e.target.checked)} className="h-4 w-4 rounded text-blue-700" />
                    Lowercase (a–z)
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={pwNumbers} onChange={(e) => setPwNumbers(e.target.checked)} className="h-4 w-4 rounded text-blue-700" />
                    Numbers (0–9)
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={pwSymbols} onChange={(e) => setPwSymbols(e.target.checked)} className="h-4 w-4 rounded text-blue-700" />
                    Symbols (!@#$%)
                  </label>
                </div>
                <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pwExcludeAmbiguous}
                    onChange={(e) => setPwExcludeAmbiguous(e.target.checked)}
                    className="h-4 w-4 rounded text-blue-700"
                  />
                  Exclude ambiguous characters (0, O, 1, l, I)
                </label>
                {pwError && (
                  <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                    {pwError}
                  </p>
                )}
                <button
                  type="button"
                  onClick={runPassword}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800"
                >
                  <RefreshCw className="w-4 h-4" />
                  Generate Password
                </button>
              </>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="phrase-words" className="block text-xs font-medium text-gray-600 mb-1">
                      Word count (3–10)
                    </label>
                    <input
                      id="phrase-words"
                      type="number"
                      min={3}
                      max={10}
                      value={phraseWords}
                      onChange={(e) => setPhraseWords(Math.max(3, Math.min(10, Number(e.target.value))))}
                      className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm font-mono tabular-nums focus:border-blue-700 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="phrase-sep" className="block text-xs font-medium text-gray-600 mb-1">
                      Separator
                    </label>
                    <select
                      id="phrase-sep"
                      value={phraseSep}
                      onChange={(e) => setPhraseSep(e.target.value)}
                      className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
                    >
                      <option value="-">Hyphen (-)</option>
                      <option value=".">Dot (.)</option>
                      <option value="_">Underscore (_)</option>
                      <option value=" ">Space ( )</option>
                    </select>
                  </div>
                </div>
                <p className="text-xs text-gray-500 leading-relaxed">
                  Words are drawn from an original RandomKit list of {PASSPHRASE_WORDS.length} English words, not the EFF Diceware list. The phrase stays in this browser.
                </p>
                <button
                  type="button"
                  onClick={runPassphrase}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800"
                >
                  <RefreshCw className="w-4 h-4" />
                  Generate Passphrase
                </button>
              </>
            )}
          </div>

          <div className="lg:col-span-7 flex flex-col justify-center rounded-lg border border-gray-200 bg-[#FAFAFA] p-6">
            <div className="text-xs text-gray-500">
              {pwTab === 'password'
                ? `${pwResult.strengthLabel} · ${pwResult.entropyBits} bits of Shannon entropy`
                : `Passphrase from an original ${PASSPHRASE_WORDS.length}-word list · ${phraseEntropy} bits of entropy`}
            </div>
            <div
              data-testid="password-output"
              aria-live="polite"
              className="mt-3 p-4 rounded-lg border border-gray-200 bg-white font-mono text-lg sm:text-xl font-semibold text-gray-900 break-all"
            >
              {pwTab === 'password' ? pwResult.value : phraseResult}
            </div>
            <div className="mt-4 flex items-center justify-between gap-3">
              <span className="text-xs text-gray-500">Created in this browser. Not uploaded.</span>
              <button
                type="button"
                onClick={() => handleCopy(pwTab === 'password' ? pwResult.value : phraseResult)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-gray-800 bg-white border border-gray-200 rounded-lg hover:bg-gray-50"
              >
                {copiedKey === 'main' ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedKey === 'main' ? 'Copied' : 'Copy Credential'}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (slug === 'random-countries') {
    return (
      <div className="bg-white border border-gray-200 rounded-xl p-5 sm:p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 space-y-4">
            <div>
              <label htmlFor="country-continent" className="block text-xs font-medium text-gray-600 mb-1">
                Continent filter
              </label>
              <select
                id="country-continent"
                value={continent}
                onChange={(e) => setContinent(e.target.value)}
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
              >
                <option value="All">All Continents</option>
                <option value="Africa">Africa</option>
                <option value="Americas">Americas</option>
                <option value="Asia">Asia</option>
                <option value="Europe">Europe</option>
                <option value="Oceania">Oceania</option>
              </select>
            </div>
            <div>
              <label htmlFor="country-count" className="block text-xs font-medium text-gray-600 mb-1">
                Number of countries (1–15)
              </label>
              <input
                id="country-count"
                type="number"
                min={1}
                max={15}
                value={countryCount}
                onChange={(e) => setCountryCount(Math.max(1, Math.min(15, Number(e.target.value))))}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm font-mono tabular-nums focus:border-blue-700 focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => setCountryResults(drawCountries(continent, countryCount))}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800"
            >
              <RefreshCw className="w-4 h-4" />
              Pick Countries
            </button>
          </div>

          <div className="lg:col-span-8">
            <div className="overflow-x-auto border border-gray-200 rounded-lg">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 border-b border-gray-200 text-xs text-gray-600">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">Country</th>
                    <th className="px-4 py-2.5 font-semibold">Capital</th>
                    <th className="px-4 py-2.5 font-semibold">Continent</th>
                    <th className="px-4 py-2.5 font-semibold text-right">ISO</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {countryResults.map((c) => (
                    <tr key={c.iso}>
                      <td className="px-4 py-2.5 font-medium text-gray-900">{c.name}</td>
                      <td className="px-4 py-2.5 text-gray-600">{c.capital}</td>
                      <td className="px-4 py-2.5 text-gray-600">{c.continent}</td>
                      <td className="px-4 py-2.5 text-right font-mono text-xs text-gray-500">{c.iso}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (slug === 'random-colors') {
    return (
      <div className="bg-white border border-gray-200 rounded-xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-end gap-4">
          <div className="w-48">
            <label htmlFor="color-harmony" className="block text-xs font-medium text-gray-600 mb-1">
              Harmony mode
            </label>
            <select
              id="color-harmony"
              value={harmony}
              onChange={(e) =>
                setHarmony(e.target.value as 'random' | 'analogous' | 'complementary' | 'monochromatic')
              }
              className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
            >
              <option value="analogous">Analogous</option>
              <option value="complementary">Complementary</option>
              <option value="monochromatic">Monochromatic</option>
              <option value="random">Pure Random</option>
            </select>
          </div>
          <div className="w-32">
            <label htmlFor="color-count" className="block text-xs font-medium text-gray-600 mb-1">
              Swatches (2–10)
            </label>
            <input
              id="color-count"
              type="number"
              min={2}
              max={10}
              value={colorCount}
              onChange={(e) => setColorCount(Math.max(2, Math.min(10, Number(e.target.value))))}
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm font-mono tabular-nums focus:border-blue-700 focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => setColors(generateColorPalette(colorCount, harmony))}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800"
          >
            <RefreshCw className="w-4 h-4" />
            Generate Palette
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {colors.map((c, idx) => (
            <div key={`${c.hex}-${idx}`} className="border border-gray-200 rounded-lg overflow-hidden bg-white">
              <div className="h-24 w-full border-b border-gray-200" style={{ backgroundColor: c.hex }} />
              <div className="p-3 space-y-1.5">
                <button
                  type="button"
                  onClick={() => handleCopy(c.hex, c.hex)}
                  className="w-full flex items-center justify-between font-mono text-sm font-semibold text-gray-900 hover:text-blue-700"
                >
                  <span>{c.hex}</span>
                  {copiedKey === c.hex ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5 text-gray-400" />}
                </button>
                <div className="text-xs font-mono text-gray-500 tabular-nums">
                  rgb({c.r}, {c.g}, {c.b})
                </div>
                <div className="text-xs text-gray-600 tabular-nums pt-1 border-t border-gray-100">
                  vs White {c.contrastWhite}:1 · vs Black {c.contrastBlack}:1
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Curated choices (random-choices)
  const activeDeck = CURATED_DECKS.find((d) => d.id === deckId) ?? CURATED_DECKS[0];
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 sm:p-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-4">
          <div>
            <label htmlFor="deck-select" className="block text-xs font-medium text-gray-600 mb-1">
              Curated topic deck
            </label>
            <select
              id="deck-select"
              value={deckId}
              onChange={(e) => {
                const nextId = e.target.value;
                setDeckId(nextId);
                const deck = CURATED_DECKS.find((d) => d.id === nextId) ?? CURATED_DECKS[0];
                setDeckResults(shuffleList(deck.items, { limit: deckDrawCount }).items);
              }}
              className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
            >
              {CURATED_DECKS.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.label}
                </option>
              ))}
            </select>
            <p className="mt-1.5 text-xs text-gray-500">{activeDeck.description}</p>
          </div>

          <div>
            <label htmlFor="deck-count" className="block text-xs font-medium text-gray-600 mb-1">
              Ideas to draw (1–8)
            </label>
            <input
              id="deck-count"
              type="number"
              min={1}
              max={8}
              value={deckDrawCount}
              onChange={(e) => setDeckDrawCount(Math.max(1, Math.min(8, Number(e.target.value))))}
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm font-mono tabular-nums focus:border-blue-700 focus:outline-none"
            />
          </div>

          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setDeckResults(shuffleList(activeDeck.items, { limit: deckDrawCount }).items)}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800"
            >
              <RefreshCw className="w-4 h-4" />
              Draw {deckDrawCount} {deckDrawCount === 1 ? 'Idea' : 'Ideas'}
            </button>

            <a
              href={`/generators/list-randomizer?preset=${activeDeck.id}`}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(`/generators/list-randomizer?preset=${activeDeck.id}`);
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50"
            >
              Customize full deck in List Randomizer
              <ArrowRight className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="flex items-center justify-between pb-3 border-b border-gray-200">
            <span className="text-sm font-semibold text-gray-900">{activeDeck.label}</span>
            <button
              type="button"
              onClick={() => handleCopy(deckResults.join('\n'))}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50"
            >
              {copiedKey === 'main' ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedKey === 'main' ? 'Copied' : 'Copy'}
            </button>
          </div>
          <ul className="mt-4 space-y-2.5">
            {deckResults.map((item, idx) => (
              <li
                key={`${item}-${idx}`}
                className="px-4 py-3 rounded-lg border border-gray-200 bg-[#FAFAFA] text-sm font-medium text-gray-900"
              >
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
