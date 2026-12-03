import { useEffect, useState } from 'react';
import { Check, Copy, Link2, Pause, Play, RefreshCw, RotateCcw } from 'lucide-react';
import {
  generateBoggleBoard,
  generateNumbers,
  generateRandomDates,
  randomInt,
  rollDicePool,
  shuffleList,
  type DiceRollResult,
  type NumberGenResult,
} from '../../utils/randomEngine';
import { buildSeedPermalink, copyToClipboard } from '../../utils/exportHelpers';

interface NumberGameProps {
  slug: string;
}

export function NumberAndGameTools({ slug }: NumberGameProps) {
  const [copied, setCopied] = useState(false);

  // Random Numbers state
  const [numMin, setNumMin] = useState(1);
  const [numMax, setNumMax] = useState(100);
  const [numCount, setNumCount] = useState(10);
  const [numUnique, setNumUnique] = useState(true);
  const [numSort, setNumSort] = useState<'none' | 'asc' | 'desc'>('asc');
  const [numError, setNumError] = useState<string | null>(null);
  const [numResult, setNumResult] = useState<NumberGenResult>(() =>
    generateNumbers({ min: 1, max: 100, count: 10, unique: true, sort: 'asc' }),
  );

  // Dice Roller state
  const [diceCount, setDiceCount] = useState(2);
  const [diceSides, setDiceSides] = useState(6);
  const [diceModifier, setDiceModifier] = useState(0);
  const [diceResult, setDiceResult] = useState<DiceRollResult>(() => rollDicePool(2, 6, 0));
  const [diceHistory, setDiceHistory] = useState<DiceRollResult[]>(() => [diceResult]);

  // Decision Maker state
  const [decisionMode, setDecisionMode] = useState<'coin' | 'yesno' | 'custom'>('coin');
  const [customChoices, setCustomChoices] = useState(
    'Order Thai takeout\nCook pasta at home\nTry the new ramen spot\nMake grain bowls',
  );
  const [decisionOutput, setDecisionOutput] = useState<string>('Heads');
  const [headsTally, setHeadsTally] = useState(1);
  const [tailsTally, setTailsTally] = useState(0);

  // Random Dates state
  const [startDate, setStartDate] = useState('2026-01-01');
  const [endDate, setEndDate] = useState('2026-12-31');
  const [dateCount, setDateCount] = useState(8);
  const [weekdaysOnly, setWeekdaysOnly] = useState(true);
  const [dateError, setDateError] = useState<string | null>(null);
  const [dateResults, setDateResults] = useState<string[]>(() =>
    generateRandomDates({ startDate: '2026-01-01', endDate: '2026-12-31', count: 8, weekdaysOnly: true }),
  );

  // Boggle 5x5 state
  const initialBoggleSeed =
    typeof window !== 'undefined' && slug === 'boggle-board'
      ? new URLSearchParams(window.location.search).get('seed') ?? ''
      : '';
  const [boggle, setBoggle] = useState<{ cells: string[]; seedUsed: string }>(() =>
    generateBoggleBoard(initialBoggleSeed || undefined),
  );
  const [boggleSeconds, setBoggleSeconds] = useState(180);
  const [boggleRunning, setBoggleRunning] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (!boggleRunning || boggleSeconds <= 0) {
      if (boggleSeconds <= 0 && boggleRunning) setBoggleRunning(false);
      return;
    }
    const id = window.setInterval(() => {
      setBoggleSeconds((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [boggleRunning, boggleSeconds]);

  useEffect(() => {
    if (slug === 'boggle-board') {
      const seedParam = new URLSearchParams(window.location.search).get('seed') ?? '';
      setBoggle(generateBoggleBoard(seedParam || undefined));
      setBoggleRunning(false);
      setBoggleSeconds(180);
    }
  }, [slug]);

  const handleGenerateNumbers = () => {
    try {
      setNumError(null);
      const res = generateNumbers({
        min: numMin,
        max: numMax,
        count: numCount,
        unique: numUnique,
        sort: numSort,
      });
      setNumResult(res);
    } catch (err) {
      setNumError((err as Error).message);
    }
  };

  const handleRollDice = (overrideSides?: number) => {
    const sides = overrideSides ?? diceSides;
    if (overrideSides !== undefined) setDiceSides(overrideSides);
    const res = rollDicePool(diceCount, sides, diceModifier);
    setDiceResult(res);
    setDiceHistory((prev) => [res, ...prev].slice(0, 8));
  };

  const handleDecide = () => {
    if (decisionMode === 'coin') {
      const pick = randomInt(0, 1) === 0 ? 'Heads' : 'Tails';
      setDecisionOutput(pick);
      if (pick === 'Heads') setHeadsTally((c) => c + 1);
      else setTailsTally((c) => c + 1);
    } else if (decisionMode === 'yesno') {
      const options = ['Yes', 'No'];
      setDecisionOutput(options[randomInt(0, 1)]);
    } else {
      const res = shuffleList(customChoices.split('\n'), { trimEmpty: true, limit: 1 });
      setDecisionOutput(res.items[0] || 'Add at least one option');
    }
  };

  const handleGenerateDates = () => {
    try {
      setDateError(null);
      const res = generateRandomDates({
        startDate,
        endDate,
        count: dateCount,
        weekdaysOnly,
      });
      setDateResults(res);
    } catch (err) {
      setDateError((err as Error).message);
    }
  };

  const handleCopy = async (text: string) => {
    if (await copyToClipboard(text)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  if (slug === 'random-numbers') {
    return (
      <div className="bg-white border border-gray-200 rounded-xl p-5 sm:p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="num-min" className="block text-xs font-medium text-gray-600 mb-1">
                  Minimum (inclusive)
                </label>
                <input
                  id="num-min"
                  type="number"
                  value={numMin}
                  onChange={(e) => setNumMin(Number(e.target.value))}
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm font-mono tabular-nums focus:border-blue-700 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="num-max" className="block text-xs font-medium text-gray-600 mb-1">
                  Maximum (inclusive)
                </label>
                <input
                  id="num-max"
                  type="number"
                  value={numMax}
                  onChange={(e) => setNumMax(Number(e.target.value))}
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm font-mono tabular-nums focus:border-blue-700 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="num-count" className="block text-xs font-medium text-gray-600 mb-1">
                  Quantity (1–1000)
                </label>
                <input
                  id="num-count"
                  type="number"
                  min={1}
                  max={1000}
                  value={numCount}
                  onChange={(e) => setNumCount(Math.max(1, Number(e.target.value)))}
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm font-mono tabular-nums focus:border-blue-700 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="num-sort" className="block text-xs font-medium text-gray-600 mb-1">
                  Sort order
                </label>
                <select
                  id="num-sort"
                  value={numSort}
                  onChange={(e) => setNumSort(e.target.value as 'none' | 'asc' | 'desc')}
                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
                >
                  <option value="asc">Ascending</option>
                  <option value="desc">Descending</option>
                  <option value="none">Draw order</option>
                </select>
              </div>
            </div>

            <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                checked={numUnique}
                onChange={(e) => setNumUnique(e.target.checked)}
                className="h-4 w-4 rounded border-gray-300 text-blue-700 focus:ring-blue-700"
              />
              Unique numbers only (without replacement)
            </label>

            {numError && (
              <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {numError}
              </p>
            )}

            <button
              type="button"
              onClick={handleGenerateNumbers}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800"
            >
              <RefreshCw className="w-4 h-4" />
              Generate Numbers
            </button>
          </div>

          <div className="lg:col-span-7 flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200">
              <span className="text-sm font-semibold text-gray-900">
                Generated Integers <span className="font-normal text-gray-500 tabular-nums">· {numResult.numbers.length} values</span>
              </span>
              <button
                type="button"
                onClick={() => handleCopy(numResult.numbers.join(', '))}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>

            <div className="mt-4 flex-1 rounded-lg border border-gray-200 bg-[#FAFAFA] p-4 space-y-4">
              <div data-testid="numbers-output" className="flex flex-wrap gap-2">
                {numResult.numbers.map((n, idx) => (
                  <span
                    key={`${n}-${idx}`}
                    className="inline-flex items-center justify-center min-w-[3rem] px-3 py-2 bg-white border border-gray-200 rounded-lg font-mono text-base font-semibold text-gray-900 tabular-nums"
                  >
                    {n}
                  </span>
                ))}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-gray-200 text-xs">
                <div>
                  <span className="block text-gray-500">Sum</span>
                  <span className="font-mono font-semibold text-gray-900 tabular-nums">{numResult.sum}</span>
                </div>
                <div>
                  <span className="block text-gray-500">Average</span>
                  <span className="font-mono font-semibold text-gray-900 tabular-nums">{numResult.average}</span>
                </div>
                <div>
                  <span className="block text-gray-500">Min Drawn</span>
                  <span className="font-mono font-semibold text-gray-900 tabular-nums">{numResult.minGenerated}</span>
                </div>
                <div>
                  <span className="block text-gray-500">Max Drawn</span>
                  <span className="font-mono font-semibold text-gray-900 tabular-nums">{numResult.maxGenerated}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (slug === 'dice-roller') {
    return (
      <div className="bg-white border border-gray-200 rounded-xl p-5 sm:p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-4">
            <div>
              <span className="block text-xs font-medium text-gray-600 mb-2">Polyhedral Die Preset</span>
              <div className="flex flex-wrap gap-2">
                {[4, 6, 8, 10, 12, 20, 100].map((sides) => (
                  <button
                    key={sides}
                    type="button"
                    onClick={() => handleRollDice(sides)}
                    className={`px-3 py-1.5 text-xs font-mono font-semibold rounded-lg border ${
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

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label htmlFor="dice-count" className="block text-xs font-medium text-gray-600 mb-1">
                  Dice count
                </label>
                <input
                  id="dice-count"
                  type="number"
                  min={1}
                  max={50}
                  value={diceCount}
                  onChange={(e) => setDiceCount(Math.max(1, Math.min(50, Number(e.target.value))))}
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm font-mono tabular-nums focus:border-blue-700 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="dice-sides" className="block text-xs font-medium text-gray-600 mb-1">
                  Sides
                </label>
                <input
                  id="dice-sides"
                  type="number"
                  min={2}
                  max={1000}
                  value={diceSides}
                  onChange={(e) => setDiceSides(Math.max(2, Math.min(1000, Number(e.target.value))))}
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm font-mono tabular-nums focus:border-blue-700 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="dice-mod" className="block text-xs font-medium text-gray-600 mb-1">
                  Modifier
                </label>
                <input
                  id="dice-mod"
                  type="number"
                  min={-100}
                  max={100}
                  value={diceModifier}
                  onChange={(e) => setDiceModifier(Number(e.target.value))}
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm font-mono tabular-nums focus:border-blue-700 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleRollDice()}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800"
            >
              <RefreshCw className="w-4 h-4" />
              Roll {diceCount}d{diceSides}
              {diceModifier !== 0 ? (diceModifier > 0 ? `+${diceModifier}` : diceModifier) : ''}
            </button>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div className="rounded-lg border border-gray-200 bg-[#FAFAFA] p-6 text-center">
              <div className="text-xs text-gray-500">
                Total ({diceResult.rolls.length}d{diceResult.sides}
                {diceResult.modifier !== 0
                  ? diceResult.modifier > 0
                    ? ` + ${diceResult.modifier}`
                    : ` - ${Math.abs(diceResult.modifier)}`
                  : ''}
                )
              </div>
              <div data-testid="dice-total" className="mt-1 font-mono text-5xl font-bold text-gray-900 tabular-nums">
                {diceResult.total}
              </div>
              {diceResult.isCriticalMax && (
                <div className="mt-2 text-xs font-semibold text-emerald-700">Natural Maximum</div>
              )}
              {diceResult.isCriticalMin && (
                <div className="mt-2 text-xs font-semibold text-amber-700">Natural 1</div>
              )}
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {diceResult.rolls.map((r, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center justify-center w-10 h-10 bg-white border border-gray-200 rounded-lg font-mono text-sm font-semibold text-gray-900 tabular-nums"
                  >
                    {r}
                  </span>
                ))}
              </div>
            </div>

            {diceHistory.length > 1 && (
              <div>
                <h3 className="text-xs font-semibold text-gray-600 mb-2">Recent Session Rolls</h3>
                <div className="divide-y divide-gray-200 border border-gray-200 rounded-lg bg-white text-xs">
                  {diceHistory.slice(1).map((h, idx) => (
                    <div key={idx} className="flex items-center justify-between px-3 py-2">
                      <span className="font-mono text-gray-600 tabular-nums">
                        {h.rolls.length}d{h.sides} [{h.rolls.join(', ')}]
                        {h.modifier !== 0 ? ` ${h.modifier > 0 ? '+' : ''}${h.modifier}` : ''}
                      </span>
                      <span className="font-mono font-semibold text-gray-900 tabular-nums">
                        = {h.total}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (slug === 'boggle-board') {
    const mins = Math.floor(boggleSeconds / 60);
    const secs = String(boggleSeconds % 60).padStart(2, '0');

    const handleNewBoard = () => {
      setBoggle(generateBoggleBoard());
      setBoggleRunning(false);
      setBoggleSeconds(180);
    };

    const handleShareBoard = async () => {
      const url = buildSeedPermalink('/generators/boggle-board', boggle.seedUsed);
      if (await copyToClipboard(url)) {
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 1700);
      }
    };

    return (
      <div className="bg-white border border-gray-200 rounded-xl p-5 sm:p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-lg border border-gray-200 bg-[#FAFAFA] p-5 text-center space-y-3">
              <div className="text-xs font-medium text-gray-500">Round Countdown</div>
              <div
                data-testid="boggle-timer"
                className={`font-mono text-4xl font-bold tabular-nums ${
                  boggleSeconds === 0 ? 'text-red-700' : 'text-gray-900'
                }`}
              >
                {mins}:{secs}
              </div>
              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setBoggleRunning((r) => !r)}
                  disabled={boggleSeconds === 0}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-50"
                >
                  {boggleRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {boggleRunning ? 'Pause' : 'Start 3:00 Timer'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBoggleRunning(false);
                    setBoggleSeconds(180);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-gray-700 border border-gray-200 bg-white rounded-lg hover:bg-gray-50"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>
              </div>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={handleNewBoard}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800"
              >
                <RefreshCw className="w-4 h-4" />
                New 5×5 Board
              </button>
              <button
                type="button"
                onClick={handleShareBoard}
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Link2 className="w-3.5 h-3.5" />}
                {copiedLink ? 'Board URL Copied' : `Share Board Seed (${boggle.seedUsed})`}
              </button>
            </div>

            <p className="text-xs text-gray-500">
              Rolls 25 six-sided letter dice, including a Qu face. Not affiliated with a board-game publisher.
            </p>
          </div>

          <div className="lg:col-span-7 flex justify-center">
            <div
              data-testid="boggle-grid"
              aria-label="5 by 5 Boggle letter board"
              className="grid grid-cols-5 gap-2 sm:gap-2.5 w-full max-w-md p-3 sm:p-4 rounded-xl border border-gray-200 bg-[#FAFAFA]"
            >
              {boggle.cells.map((letter, idx) => (
                <div
                  key={`${letter}-${idx}`}
                  className="aspect-square flex items-center justify-center rounded-lg border border-gray-200 bg-white font-display text-xl sm:text-2xl font-bold text-gray-900 select-all"
                >
                  {letter}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (slug === 'decision-maker') {
    return (
      <div className="bg-white border border-gray-200 rounded-xl p-5 sm:p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-4">
            <div role="tablist" aria-label="Decision mode" className="flex gap-1 p-1 bg-gray-100 rounded-lg">
              {(
                [
                  { id: 'coin', label: 'Coin Flip' },
                  { id: 'yesno', label: 'Yes / No' },
                  { id: 'custom', label: 'Custom Options' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={decisionMode === tab.id}
                  aria-controls="decision-result"
                  onClick={() => {
                    setDecisionMode(tab.id);
                    if (tab.id === 'coin') setDecisionOutput('Heads');
                    if (tab.id === 'yesno') setDecisionOutput('Yes');
                  }}
                  className={`flex-1 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                    decisionMode === tab.id ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {decisionMode === 'custom' && (
              <div>
                <label htmlFor="custom-decisions" className="block text-xs font-medium text-gray-600 mb-1.5">
                  Candidate choices (one per line)
                </label>
                <textarea
                  id="custom-decisions"
                  rows={6}
                  value={customChoices}
                  onChange={(e) => setCustomChoices(e.target.value)}
                  className="w-full rounded-lg border border-gray-200 bg-[#FAFAFA] px-3 py-2 text-sm focus:border-blue-700 focus:bg-white focus:outline-none"
                />
              </div>
            )}

            <button
              type="button"
              onClick={handleDecide}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800"
            >
              <RefreshCw className="w-4 h-4" />
              {decisionMode === 'coin' ? 'Flip Coin' : decisionMode === 'yesno' ? 'Draw Yes or No' : 'Pick One Option'}
            </button>

            {decisionMode === 'coin' && (
              <div className="flex items-center justify-between text-xs text-gray-600 pt-2 border-t border-gray-100 tabular-nums">
                <span>Session Heads: {headsTally}</span>
                <span>Session Tails: {tailsTally}</span>
              </div>
            )}
          </div>

          <div
            id="decision-result"
            aria-live="polite"
            className="lg:col-span-7 rounded-lg border border-gray-200 bg-[#FAFAFA] p-8 flex flex-col items-center justify-center text-center"
          >
            <span className="text-xs text-gray-500">Decision</span>
            <p data-testid="decision-output" className="mt-2 font-display text-3xl sm:text-4xl font-bold text-gray-900">
              {decisionOutput}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 sm:p-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="date-start" className="block text-xs font-medium text-gray-600 mb-1">
                Start date
              </label>
              <input
                id="date-start"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm font-mono focus:border-blue-700 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="date-end" className="block text-xs font-medium text-gray-600 mb-1">
                End date
              </label>
              <input
                id="date-end"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm font-mono focus:border-blue-700 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="date-count" className="block text-xs font-medium text-gray-600 mb-1">
              Number of dates (1–100)
            </label>
            <input
              id="date-count"
              type="number"
              min={1}
              max={100}
              value={dateCount}
              onChange={(e) => setDateCount(Math.max(1, Math.min(100, Number(e.target.value))))}
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm font-mono tabular-nums focus:border-blue-700 focus:outline-none"
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
            <input
              type="checkbox"
              checked={weekdaysOnly}
              onChange={(e) => setWeekdaysOnly(e.target.checked)}
              className="h-4 w-4 rounded border-gray-300 text-blue-700 focus:ring-blue-700"
            />
            Weekdays only (Monday–Friday)
          </label>

          {dateError && (
            <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {dateError}
            </p>
          )}

          <button
            type="button"
            onClick={handleGenerateDates}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800"
          >
            <RefreshCw className="w-4 h-4" />
            Generate Dates
          </button>
        </div>

        <div className="lg:col-span-7 flex flex-col">
          <div className="flex items-center justify-between pb-3 border-b border-gray-200">
            <span className="text-sm font-semibold text-gray-900">ISO-8601 Dates</span>
            <button
              type="button"
              onClick={() => handleCopy(dateResults.join('\n'))}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          <ul className="mt-4 divide-y divide-gray-200 bg-white border border-gray-200 rounded-lg">
            {dateResults.map((d, idx) => (
              <li key={`${d}-${idx}`} className="flex items-center justify-between px-4 py-2.5 text-sm">
                <span className="font-mono font-medium text-gray-900 tabular-nums">{d}</span>
                <span className="text-xs text-gray-500">
                  {new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                    timeZone: 'UTC',
                  })}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
