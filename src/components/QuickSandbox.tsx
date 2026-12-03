import { useState } from 'react';
import { ArrowRight, Check, Copy, RefreshCw } from 'lucide-react';
import { generateNumbers, rollDicePool, shuffleList } from '../utils/randomEngine';
import { copyToClipboard } from '../utils/exportHelpers';

interface QuickSandboxProps {
  onNavigate: (path: string) => void;
}

type SandboxMode = 'shuffle' | 'pick' | 'number' | 'dice';

const DEFAULT_SAMPLE = 'Maya Lin\nLiam Chen\nSofia Alvarez\nNoah Patel\nChloe Brooks\nOmar Haddad';

export function QuickSandbox({ onNavigate }: QuickSandboxProps) {
  const [mode, setMode] = useState<SandboxMode>('shuffle');
  const [listInput, setListInput] = useState(DEFAULT_SAMPLE);
  const [shuffledItems, setShuffledItems] = useState<string[]>(() =>
    shuffleList(DEFAULT_SAMPLE.split('\n')).items,
  );
  const [seedUsed, setSeedUsed] = useState<string>('');
  const [numMin, setNumMin] = useState(1);
  const [numMax, setNumMax] = useState(100);
  const [numberResult, setNumberResult] = useState<number>(() =>
    generateNumbers({ min: 1, max: 100, count: 1, unique: false, sort: 'none' }).numbers[0],
  );
  const [diceSides, setDiceSides] = useState(20);
  const [diceResult, setDiceResult] = useState<number>(() => rollDicePool(1, 20).total);
  const [copied, setCopied] = useState(false);

  const runShuffleOrPick = (targetMode: 'shuffle' | 'pick') => {
    const res = shuffleList(listInput.split('\n'), {
      removeDuplicates: true,
      trimEmpty: true,
      limit: targetMode === 'pick' ? 1 : undefined,
    });
    setShuffledItems(res.items);
    setSeedUsed(res.seedUsed);
  };

  const runNumber = () => {
    const res = generateNumbers({
      min: numMin,
      max: numMax,
      count: 1,
      unique: false,
      sort: 'none',
    });
    setNumberResult(res.numbers[0]);
    setSeedUsed(res.seedUsed);
  };

  const runDice = (sides = diceSides) => {
    setDiceSides(sides);
    setDiceResult(rollDicePool(1, sides).total);
  };

  const handleCopy = async () => {
    const text =
      mode === 'number'
        ? String(numberResult)
        : mode === 'dice'
          ? `d${diceSides}: ${diceResult}`
          : shuffledItems.join('\n');
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const fullToolPath =
    mode === 'number'
      ? '/generators/random-numbers'
      : mode === 'dice'
        ? '/generators/dice-roller'
        : '/generators/list-randomizer';

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-gray-200">
        <div role="tablist" aria-label="Quick randomizer mode" className="flex items-center gap-1 p-1 bg-gray-100 rounded-lg">
          {(
            [
              { id: 'shuffle', label: 'Shuffle List' },
              { id: 'pick', label: 'Pick Winner' },
              { id: 'number', label: 'Number' },
              { id: 'dice', label: 'Roll Dice' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={mode === tab.id}
              onClick={() => {
                setMode(tab.id);
                if (tab.id === 'shuffle' || tab.id === 'pick') {
                  runShuffleOrPick(tab.id);
                }
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors duration-150 ${
                mode === tab.id
                  ? 'bg-white text-gray-900 shadow-xs'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleCopy}
          aria-label="Copy current result"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50 whitespace-nowrap shrink-0"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>

      {(mode === 'shuffle' || mode === 'pick') && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-5">
          <div>
            <label htmlFor="quick-list-input" className="block text-xs font-medium text-gray-600 mb-2">
              Items (one per line)
            </label>
            <textarea
              id="quick-list-input"
              rows={6}
              value={listInput}
              onChange={(e) => setListInput(e.target.value)}
              className="w-full rounded-lg border border-gray-200 bg-[#FAFAFA] px-3 py-2.5 text-sm text-gray-900 focus:border-blue-700 focus:bg-white focus:outline-none"
              placeholder="Enter names, choices, or tasks..."
            />
            <div className="mt-3 flex items-center gap-3">
              <button
                type="button"
                onClick={() => runShuffleOrPick(mode)}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors duration-150 whitespace-nowrap shrink-0"
              >
                <RefreshCw className="w-4 h-4" />
                {mode === 'pick' ? 'Pick 1 Winner' : 'Shuffle Order'}
              </button>
              <a
                href={fullToolPath}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(fullToolPath);
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline whitespace-nowrap shrink-0"
              >
                Full options
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          <div className="flex flex-col">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-gray-600">
                {mode === 'pick' ? 'Selected Winner' : 'Randomized Output'}
              </span>
              {seedUsed && (
                <span className="text-xs font-mono text-gray-500 tabular-nums">
                  Seed: {seedUsed}
                </span>
              )}
            </div>
            <div className="flex-1 rounded-lg border border-gray-200 bg-[#FAFAFA] p-3">
              {shuffledItems.length === 0 ? (
                <p className="text-sm text-gray-500">Enter at least one item to randomize.</p>
              ) : mode === 'pick' ? (
                <div className="h-full flex flex-col justify-center py-6 px-2">
                  <span className="text-xs text-gray-500">Selected at random</span>
                  <p className="mt-1 font-display text-2xl font-bold text-gray-900">
                    {shuffledItems[0]}
                  </p>
                </div>
              ) : (
                <ol className="space-y-1.5 text-sm text-gray-900">
                  {shuffledItems.slice(0, 8).map((item, idx) => (
                    <li key={`${item}-${idx}`} className="flex items-baseline gap-2.5">
                      <span className="w-5 text-right font-mono text-xs text-gray-400 tabular-nums">
                        {idx + 1}.
                      </span>
                      <span className="truncate">{item}</span>
                    </li>
                  ))}
                  {shuffledItems.length > 8 && (
                    <li className="text-xs text-gray-500 pl-7 tabular-nums">
                      +{shuffledItems.length - 8} more items
                    </li>
                  )}
                </ol>
              )}
            </div>
          </div>
        </div>
      )}

      {mode === 'number' && (
        <div className="pt-5 grid grid-cols-1 md:grid-cols-2 gap-5 items-center">
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="quick-min" className="block text-xs font-medium text-gray-600 mb-1.5">
                  Minimum
                </label>
                <input
                  id="quick-min"
                  type="number"
                  value={numMin}
                  onChange={(e) => setNumMin(Number(e.target.value))}
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm font-mono tabular-nums focus:border-blue-700 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="quick-max" className="block text-xs font-medium text-gray-600 mb-1.5">
                  Maximum
                </label>
                <input
                  id="quick-max"
                  type="number"
                  value={numMax}
                  onChange={(e) => setNumMax(Number(e.target.value))}
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm font-mono tabular-nums focus:border-blue-700 focus:outline-none"
                />
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={runNumber}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 whitespace-nowrap shrink-0"
              >
                <RefreshCw className="w-4 h-4" />
                Generate Integer
              </button>
              <a
                href="/generators/random-numbers"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/generators/random-numbers');
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline whitespace-nowrap shrink-0"
              >
                Multi-number & stats
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
          <div className="rounded-lg border border-gray-200 bg-[#FAFAFA] py-8 px-4 text-center">
            <div className="text-xs text-gray-500">Uniform CSPRNG Result</div>
            <div className="mt-1 font-mono text-5xl font-semibold text-gray-900 tabular-nums">
              {numberResult}
            </div>
          </div>
        </div>
      )}

      {mode === 'dice' && (
        <div className="pt-5 grid grid-cols-1 md:grid-cols-2 gap-5 items-center">
          <div className="space-y-4">
            <div>
              <span className="block text-xs font-medium text-gray-600 mb-2">Choose die</span>
              <div className="flex flex-wrap gap-2">
                {[4, 6, 8, 10, 12, 20, 100].map((sides) => (
                  <button
                    key={sides}
                    type="button"
                    onClick={() => runDice(sides)}
                    className={`px-3 py-1.5 text-xs font-mono font-medium rounded-lg border transition-colors duration-150 ${
                      diceSides === sides
                        ? 'border-blue-700 bg-blue-50 text-blue-800'
                        : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    d{sides}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => runDice(diceSides)}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 whitespace-nowrap shrink-0"
              >
                <RefreshCw className="w-4 h-4" />
                Roll d{diceSides}
              </button>
              <a
                href="/generators/dice-roller"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/generators/dice-roller');
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline whitespace-nowrap shrink-0"
              >
                Pool & modifiers
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
          <div className="rounded-lg border border-gray-200 bg-[#FAFAFA] py-8 px-4 text-center">
            <div className="text-xs text-gray-500">1d{diceSides} Roll</div>
            <div className="mt-1 font-mono text-5xl font-semibold text-gray-900 tabular-nums">
              {diceResult}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
