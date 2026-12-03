import { useEffect, useState } from 'react';
import { Check, Copy, Download, Eye, EyeOff, Link2, RefreshCw } from 'lucide-react';
import {
  generateDraftOrder,
  generatePairs,
  generateSecretSanta,
  shuffleList,
  splitIntoTeams,
  type DraftOrderResult,
  type PairResult,
  type SecretSantaResult,
  type ShuffleResult,
  type TeamSplitResult,
} from '../../utils/randomEngine';
import {
  buildSeedPermalink,
  copyToClipboard,
  downloadTextFile,
  toCsv,
  toPlainText,
} from '../../utils/exportHelpers';
import { CURATED_DECKS } from '../../data/datasets';

const DEFAULT_ROSTER = [
  'Avery Chen',
  'Jordan Patel',
  'Maya Alvarez',
  'Liam O’Connor',
  'Priya Nair',
  'Noah Takahashi',
  'Sofia Lindqvist',
  'Mateo Silva',
  'Elena Novak',
  'Caleb Brooks',
].join('\n');

interface ListToolProps {
  slug: string;
}

export function ListAndTeamTools({ slug }: ListToolProps) {
  const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const urlSeed = params?.get('seed') ?? '';
  const presetId = params?.get('preset') ?? '';

  const initialText = (() => {
    if (presetId) {
      const deck = CURATED_DECKS.find((d) => d.id === presetId);
      if (deck) return deck.items.join('\n');
    }
    return DEFAULT_ROSTER;
  })();

  const [inputText, setInputText] = useState(initialText);
  const [seedInput, setSeedInput] = useState(urlSeed);
  const [copiedState, setCopiedState] = useState<'result' | 'link' | null>(null);

  // List Randomizer state
  const [removeDuplicates, setRemoveDuplicates] = useState(true);
  const [limitCount, setLimitCount] = useState<string>('');
  const [shuffleResult, setShuffleResult] = useState<ShuffleResult>(() =>
    shuffleList(initialText.split('\n'), {
      removeDuplicates: true,
      trimEmpty: true,
      seed: urlSeed || undefined,
    }),
  );

  // Team Generator state
  const [teamMode, setTeamMode] = useState<'teams' | 'size'>('teams');
  const [teamCount, setTeamCount] = useState(3);
  const [assignLeaders, setAssignLeaders] = useState(true);
  const [teamResult, setTeamResult] = useState<TeamSplitResult>(() =>
    splitIntoTeams(initialText.split('\n'), {
      mode: 'teams',
      count: 3,
      assignLeaders: true,
      seed: urlSeed || undefined,
    }),
  );

  // Pair Generator state
  const [oddHandling, setOddHandling] = useState<'group-of-three' | 'bye'>('group-of-three');
  const [pairResult, setPairResult] = useState<PairResult>(() =>
    generatePairs(initialText.split('\n'), 'group-of-three', urlSeed || undefined),
  );

  // Draft Order state
  const [draftRounds, setDraftRounds] = useState(3);
  const [snakeDraft, setSnakeDraft] = useState(true);
  const [draftResult, setDraftResult] = useState<DraftOrderResult>(() =>
    generateDraftOrder(initialText.split('\n'), 3, true, urlSeed || undefined),
  );

  // Secret Santa state
  const [santaResult, setSantaResult] = useState<SecretSantaResult>(() =>
    generateSecretSanta(initialText.split('\n'), urlSeed || undefined),
  );
  const [revealedGivers, setRevealedGivers] = useState<Record<string, boolean>>({});
  const [santaError, setSantaError] = useState<string | null>(null);

  const runAction = (explicitSeed?: string) => {
    const lines = inputText.split('\n');
    const seedToUse = explicitSeed !== undefined ? explicitSeed : undefined;

    if (slug === 'list-randomizer') {
      const parsedLimit = Number(limitCount);
      const res = shuffleList(lines, {
        removeDuplicates,
        trimEmpty: true,
        limit: parsedLimit > 0 ? parsedLimit : undefined,
        seed: seedToUse,
      });
      setShuffleResult(res);
      setSeedInput(res.seedUsed);
    } else if (slug === 'team-generator') {
      const res = splitIntoTeams(lines, {
        mode: teamMode,
        count: teamCount,
        assignLeaders,
        seed: seedToUse,
      });
      setTeamResult(res);
      setSeedInput(res.seedUsed);
    } else if (slug === 'pair-generator') {
      const res = generatePairs(lines, oddHandling, seedToUse);
      setPairResult(res);
      setSeedInput(res.seedUsed);
    } else if (slug === 'draft-order') {
      const res = generateDraftOrder(lines, draftRounds, snakeDraft, seedToUse);
      setDraftResult(res);
      setSeedInput(res.seedUsed);
    } else if (slug === 'secret-santa') {
      try {
        setSantaError(null);
        const res = generateSecretSanta(lines, seedToUse);
        setSantaResult(res);
        setRevealedGivers({});
        setSeedInput(res.seedUsed);
      } catch (err) {
        setSantaError((err as Error).message);
      }
    }
  };

  useEffect(() => {
    const search = new URLSearchParams(window.location.search);
    const activeUrlSeed = search.get('seed') ?? '';
    const activePreset = search.get('preset') ?? '';
    if (activePreset) {
      const deck = CURATED_DECKS.find((d) => d.id === activePreset);
      if (deck) {
        const nextText = deck.items.join('\n');
        setInputText(nextText);
      }
    }
    setSeedInput(activeUrlSeed);
    runAction(activeUrlSeed || undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  const activeSeed =
    slug === 'list-randomizer'
      ? shuffleResult.seedUsed
      : slug === 'team-generator'
        ? teamResult.seedUsed
        : slug === 'pair-generator'
          ? pairResult.seedUsed
          : slug === 'secret-santa'
            ? santaResult.seedUsed
            : draftResult.seedUsed;

  const handleCopyResult = async () => {
    let text = '';
    if (slug === 'list-randomizer') {
      text = toPlainText(shuffleResult.items);
    } else if (slug === 'team-generator') {
      text = teamResult.teams
        .map((t) => `${t.name}:\n${t.members.map((m) => `  - ${m}`).join('\n')}`)
        .join('\n\n');
    } else if (slug === 'pair-generator') {
      const lines = pairResult.pairs.map((p, i) => `Pair ${i + 1}: ${p.join(' + ')}`);
      if (pairResult.byeMember) lines.push(`Bye: ${pairResult.byeMember}`);
      text = toPlainText(lines);
    } else if (slug === 'draft-order') {
      text = draftResult.order.map((p, i) => `${i + 1}. ${p}`).join('\n');
    } else if (slug === 'secret-santa') {
      text = santaResult.assignments.map((a) => `${a.giver} -> ${a.receiver}`).join('\n');
    }

    if (await copyToClipboard(text)) {
      setCopiedState('result');
      setTimeout(() => setCopiedState(null), 1800);
    }
  };

  const handleCopySeedLink = async () => {
    const link = buildSeedPermalink(`/generators/${slug}`, activeSeed);
    if (await copyToClipboard(link)) {
      setCopiedState('link');
      setTimeout(() => setCopiedState(null), 1800);
    }
  };

  const handleDownloadCsv = () => {
    if (slug === 'list-randomizer') {
      const csv = toCsv(
        ['Rank', 'Item'],
        shuffleResult.items.map((item, idx) => [String(idx + 1), item]),
      );
      downloadTextFile('randomkit-shuffled-list.csv', csv, 'text/csv;charset=utf-8');
    } else if (slug === 'team-generator') {
      const rows: string[][] = [];
      teamResult.teams.forEach((team) => {
        team.members.forEach((member) => {
          rows.push([team.name, member, team.leader === member ? 'Captain' : 'Member']);
        });
      });
      downloadTextFile('randomkit-teams.csv', toCsv(['Team', 'Member', 'Role'], rows), 'text/csv;charset=utf-8');
    } else if (slug === 'pair-generator') {
      const rows = pairResult.pairs.map((p, i) => [`Pair ${i + 1}`, ...p]);
      downloadTextFile('randomkit-pairs.csv', toCsv(['Group', 'Member 1', 'Member 2', 'Member 3'], rows), 'text/csv;charset=utf-8');
    } else if (slug === 'secret-santa') {
      const rows = santaResult.assignments.map((a) => [a.giver, a.receiver]);
      downloadTextFile('randomkit-secret-santa.csv', toCsv(['Giver', 'Recipient'], rows), 'text/csv;charset=utf-8');
    } else if (slug === 'draft-order') {
      const rows: string[][] = [];
      draftResult.rounds.forEach((r) => {
        r.picks.forEach((p) => {
          rows.push([String(r.round), String(p.slotInRound), String(p.overallPick), p.participant]);
        });
      });
      downloadTextFile(
        'randomkit-draft-board.csv',
        toCsv(['Round', 'Slot', 'Overall Pick', 'Participant'], rows),
        'text/csv;charset=utf-8',
      );
    }
  };

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 sm:p-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <label htmlFor="list-input-area" className="text-sm font-semibold text-gray-900">
              Input Items (one per line)
            </label>
            <button
              type="button"
              onClick={() => setInputText('')}
              className="text-xs font-medium text-gray-500 hover:text-gray-900"
            >
              Clear input
            </button>
          </div>
          <textarea
            id="list-input-area"
            rows={10}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            className="w-full rounded-lg border border-gray-200 bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-gray-900 leading-relaxed focus:border-blue-700 focus:bg-white focus:outline-none"
            placeholder="Paste names, tasks, or options here..."
          />

          {slug === 'list-randomizer' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={removeDuplicates}
                  onChange={(e) => setRemoveDuplicates(e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-blue-700 focus:ring-blue-700"
                />
                Remove duplicates
              </label>
              <div>
                <label htmlFor="limit-output" className="block text-xs font-medium text-gray-600 mb-1">
                  Pick top N (optional)
                </label>
                <input
                  id="limit-output"
                  type="number"
                  min={1}
                  placeholder="All items"
                  value={limitCount}
                  onChange={(e) => setLimitCount(e.target.value)}
                  className="w-full rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-mono tabular-nums focus:border-blue-700 focus:outline-none"
                />
              </div>
            </div>
          )}

          {slug === 'team-generator' && (
            <div className="space-y-3 pt-1">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="team-mode" className="block text-xs font-medium text-gray-600 mb-1">
                    Split mode
                  </label>
                  <select
                    id="team-mode"
                    value={teamMode}
                    onChange={(e) => setTeamMode(e.target.value as 'teams' | 'size')}
                    className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
                  >
                    <option value="teams">Number of teams</option>
                    <option value="size">Members per team</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="team-count" className="block text-xs font-medium text-gray-600 mb-1">
                    {teamMode === 'teams' ? 'Teams' : 'Target size'}
                  </label>
                  <input
                    id="team-count"
                    type="number"
                    min={1}
                    max={50}
                    value={teamCount}
                    onChange={(e) => setTeamCount(Math.max(1, Number(e.target.value)))}
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm font-mono tabular-nums focus:border-blue-700 focus:outline-none"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={assignLeaders}
                  onChange={(e) => setAssignLeaders(e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-blue-700 focus:ring-blue-700"
                />
                Designate a random captain for each team
              </label>
            </div>
          )}

          {slug === 'pair-generator' && (
            <div>
              <label htmlFor="odd-handling" className="block text-xs font-medium text-gray-600 mb-1">
                If participant count is odd
              </label>
              <select
                id="odd-handling"
                value={oddHandling}
                onChange={(e) => setOddHandling(e.target.value as 'group-of-three' | 'bye')}
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
              >
                <option value="group-of-three">Merge last member into a group of three</option>
                <option value="bye">Assign last member a bye</option>
              </select>
            </div>
          )}

          {slug === 'draft-order' && (
            <div className="grid grid-cols-2 gap-3 items-end">
              <div>
                <label htmlFor="draft-rounds" className="block text-xs font-medium text-gray-600 mb-1">
                  Rounds to display
                </label>
                <input
                  id="draft-rounds"
                  type="number"
                  min={1}
                  max={15}
                  value={draftRounds}
                  onChange={(e) => setDraftRounds(Math.max(1, Math.min(15, Number(e.target.value))))}
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm font-mono tabular-nums focus:border-blue-700 focus:outline-none"
                />
              </div>
              <label className="flex items-center gap-2 pb-2 text-sm text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={snakeDraft}
                  onChange={(e) => setSnakeDraft(e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-blue-700 focus:ring-blue-700"
                />
                Snake draft order
              </label>
            </div>
          )}

          {slug === 'secret-santa' && (
            <div className="space-y-2">
              <p className="text-xs text-gray-600">
                Single Hamiltonian cycle derangement guarantees zero self-assignments.
              </p>
              {santaError && (
                <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {santaError}
                </p>
              )}
            </div>
          )}

          <div className="pt-2 border-t border-gray-100 space-y-3">
            <div>
              <label htmlFor="verification-seed" className="block text-xs font-medium text-gray-600 mb-1">
                Verification seed (leave blank for fresh CSPRNG draw)
              </label>
              <div className="flex gap-2">
                <input
                  id="verification-seed"
                  type="text"
                  value={seedInput}
                  onChange={(e) => setSeedInput(e.target.value)}
                  placeholder="Optional custom seed..."
                  className="flex-1 rounded-lg border border-gray-200 px-3 py-2 text-sm font-mono focus:border-blue-700 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => runAction(seedInput.trim() || undefined)}
                  className="px-3 py-2 text-xs font-medium text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50 whitespace-nowrap shrink-0"
                >
                  Replay Seed
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => runAction(undefined)}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors duration-150"
            >
              <RefreshCw className="w-4 h-4" />
              {slug === 'list-randomizer'
                ? 'Shuffle List'
                : slug === 'team-generator'
                  ? 'Generate Teams'
                  : slug === 'pair-generator'
                    ? 'Generate Pairs'
                    : slug === 'secret-santa'
                      ? 'Generate Assignments'
                      : 'Generate Draft Order'}
            </button>
          </div>
        </div>

        <div className="lg:col-span-7 lg:border-l lg:border-gray-200 lg:pl-6 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-gray-200">
            <div className="text-sm font-semibold text-gray-900">
              Output{' '}
              <span className="font-normal text-gray-500 tabular-nums">
                · Seed {activeSeed}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyResult}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50 whitespace-nowrap shrink-0"
              >
                {copiedState === 'result' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-700" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copiedState === 'result' ? 'Copied' : 'Copy'}
              </button>
              <button
                type="button"
                onClick={handleCopySeedLink}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50 whitespace-nowrap shrink-0"
              >
                {copiedState === 'link' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-700" />
                ) : (
                  <Link2 className="w-3.5 h-3.5" />
                )}
                {copiedState === 'link' ? 'Link Copied' : 'Share Seed URL'}
              </button>
              <button
                type="button"
                onClick={handleDownloadCsv}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50 whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </button>
            </div>
          </div>

          <div className="mt-4 flex-1" aria-live="polite">
            {slug === 'list-randomizer' && (
              <>
                {shuffleResult.items.length === 0 ? (
                  <p className="text-sm text-gray-500">Add one or more items on the left and click Shuffle List.</p>
                ) : (
                  <>
                    <div className="text-xs text-gray-500 mb-3 tabular-nums">
                      Showing {shuffleResult.items.length} of {shuffleResult.uniqueCount} unique items ({shuffleResult.originalCount} total input lines)
                    </div>
                    <ol data-testid="shuffled-output-list" className="divide-y divide-gray-200 bg-white border border-gray-200 rounded-lg">
                      {shuffleResult.items.map((item, idx) => (
                        <li key={`${item}-${idx}`} className="flex items-center gap-3 px-3.5 py-2.5 text-sm text-gray-900">
                          <span className="w-7 text-right font-mono text-xs text-gray-400 tabular-nums">
                            {idx + 1}.
                          </span>
                          <span className="font-medium">{item}</span>
                        </li>
                      ))}
                    </ol>
                  </>
                )}
              </>
            )}

            {slug === 'team-generator' && (
              <>
                {teamResult.teams.length === 0 ? (
                  <p className="text-sm text-gray-500">Add participant names on the left to split into teams.</p>
                ) : (
                  <div data-testid="team-output-grid" className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {teamResult.teams.map((team) => (
                      <div key={team.name} className="bg-white border border-gray-200 rounded-lg p-3.5">
                        <div className="flex items-baseline justify-between pb-2 border-b border-gray-100">
                          <h3 className="text-sm font-semibold text-gray-900">{team.name}</h3>
                          <span className="text-xs text-gray-500 tabular-nums">
                            {team.members.length} {team.members.length === 1 ? 'member' : 'members'}
                          </span>
                        </div>
                        <ul className="mt-2.5 space-y-1.5 text-sm text-gray-800">
                          {team.members.map((m) => (
                            <li key={m} className="flex items-center justify-between gap-2">
                              <span>{m}</span>
                              {team.leader === m && (
                                <span className="text-xs font-medium text-blue-700">Captain</span>
                              )}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}

            {slug === 'pair-generator' && (
              <div className="space-y-3">
                {pairResult.pairs.length === 0 && !pairResult.byeMember ? (
                  <p className="text-sm text-gray-500">Enter at least two items to generate pairs.</p>
                ) : (
                  <div className="divide-y divide-gray-200 bg-white border border-gray-200 rounded-lg">
                    {pairResult.pairs.map((pair, idx) => (
                      <div key={idx} className="flex items-center justify-between gap-4 px-4 py-2.5 text-sm">
                        <span className="font-mono text-xs text-gray-400 tabular-nums">
                          Pair {idx + 1}
                        </span>
                        <span className="font-medium text-gray-900 text-right">
                          {pair.join('  ·  ')}
                        </span>
                      </div>
                    ))}
                    {pairResult.byeMember && (
                      <div className="flex items-center justify-between gap-4 px-4 py-2.5 text-sm bg-gray-50">
                        <span className="font-mono text-xs text-gray-500">Bye</span>
                        <span className="font-medium text-gray-700">{pairResult.byeMember}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {slug === 'secret-santa' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-gray-500 tabular-nums">
                    {santaResult.assignments.length} conflict-free matches · Click Reveal individually for privacy
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const allRevealed = santaResult.assignments.every((a) => revealedGivers[a.giver]);
                      if (allRevealed) {
                        setRevealedGivers({});
                      } else {
                        const next: Record<string, boolean> = {};
                        santaResult.assignments.forEach((a) => {
                          next[a.giver] = true;
                        });
                        setRevealedGivers(next);
                      }
                    }}
                    className="text-xs font-medium text-blue-700 hover:underline whitespace-nowrap"
                  >
                    {santaResult.assignments.every((a) => revealedGivers[a.giver]) ? 'Hide All' : 'Reveal All'}
                  </button>
                </div>

                <ul data-testid="secret-santa-list" className="divide-y divide-gray-200 bg-white border border-gray-200 rounded-lg">
                  {santaResult.assignments.map((pair) => {
                    const isOpen = Boolean(revealedGivers[pair.giver]);
                    return (
                      <li key={pair.giver} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                        <div className="min-w-0">
                          <span className="font-medium text-gray-900">{pair.giver}</span>
                          <span className="mx-2 text-gray-400" aria-hidden="true">→</span>
                          <span className={isOpen ? 'font-semibold text-blue-800' : 'text-gray-400 font-mono'}>
                            {isOpen ? pair.receiver : '••••••••'}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setRevealedGivers((prev) => ({
                              ...prev,
                              [pair.giver]: !prev[pair.giver],
                            }))
                          }
                          aria-label={isOpen ? `Hide recipient for ${pair.giver}` : `Reveal recipient for ${pair.giver}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-gray-700 border border-gray-200 rounded-md hover:bg-gray-50 whitespace-nowrap shrink-0"
                        >
                          {isOpen ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          {isOpen ? 'Hide' : 'Reveal'}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {slug === 'draft-order' && (
              <div className="space-y-4">
                {draftResult.order.length === 0 ? (
                  <p className="text-sm text-gray-500">Enter league managers to generate a draft order.</p>
                ) : (
                  <>
                    <div className="bg-white border border-gray-200 rounded-lg p-3.5">
                      <h3 className="text-xs font-semibold text-gray-600 mb-2">Round 1 Draft Order</h3>
                      <ol className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-sm">
                        {draftResult.order.map((name, idx) => (
                          <li key={name} className="flex items-center gap-2">
                            <span className="w-6 font-mono text-xs text-gray-400 tabular-nums">
                              #{idx + 1}
                            </span>
                            <span className="font-medium text-gray-900">{name}</span>
                          </li>
                        ))}
                      </ol>
                    </div>

                    <div className="overflow-x-auto bg-white border border-gray-200 rounded-lg">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-gray-200 bg-gray-50 text-gray-600">
                          <tr>
                            <th className="px-3 py-2 font-semibold">Pick</th>
                            <th className="px-3 py-2 font-semibold">Round</th>
                            <th className="px-3 py-2 font-semibold">Manager</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {draftResult.rounds.flatMap((r) =>
                            r.picks.map((p) => (
                              <tr key={p.overallPick}>
                                <td className="px-3 py-2 font-mono text-gray-500 tabular-nums">
                                  #{p.overallPick}
                                </td>
                                <td className="px-3 py-2 text-gray-600 tabular-nums">
                                  R{r.round}.{p.slotInRound}
                                </td>
                                <td className="px-3 py-2 font-medium text-gray-900">{p.participant}</td>
                              </tr>
                            )),
                          )}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
