import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Download, Link2, Lock, LockOpen, Upload } from 'lucide-react';
import {
  GIVEAWAY_BRUTE_FORCE_NOTE,
  GIVEAWAY_PATH,
  GIVEAWAY_SLOW_HINT_ENTRIES,
  GIVEAWAY_VERSION,
  buildGiveawayProof,
  buildGiveawayProofUrl,
  createGiveawaySession,
  drawGiveaway,
  editGiveawayInput,
  editGiveawaySettings,
  lockGiveaway,
  parseGiveawayProofJson,
  parseGiveawayProofQuery,
  previewGiveaway,
  replayGiveaway,
  serializeGiveawayProof,
  unlockGiveaway,
  type GiveawayProof,
  type GiveawaySession,
} from '../../utils/giveawayDraw';
import { copyToClipboard, downloadTextFile } from '../../utils/exportHelpers';

const EXAMPLE_LIST = ['Ada Lovelace', 'Bea Santos', 'Cleo Rahman', 'Diego Okonkwo', 'Elena Cho'].join('\n');

interface GiveawayDrawToolProps {
  search: string;
  onNavigate: (path: string) => void;
}

function formatResult(session: GiveawaySession): string {
  const locked = session.locked;
  const result = session.result;
  if (!locked || !result) return '';
  const lines = [
    'Verifiable giveaway draw',
    `Algorithm version: ${GIVEAWAY_VERSION}`,
    `Digest: ${locked.digest}`,
    `Seed: ${result.seed}`,
    `Dedupe: ${locked.payload.dedupe ? 'on' : 'off'}`,
    `Weighted tickets: ${locked.payload.weighted ? 'on' : 'off'}`,
    `Winners (${result.winners.length}):`,
    ...result.winners.map((name, index) => `${index + 1}. ${name}`),
    `Runners-up (${result.runnersUp.length}):`,
    ...(result.runnersUp.length > 0
      ? result.runnersUp.map((name, index) => `${index + 1}. ${name}`)
      : ['None']),
    `Local device time: ${result.localDeviceTime}`,
    result.timeNote,
  ];
  return lines.join('\n');
}

export function GiveawayDrawTool({ search, onNavigate }: GiveawayDrawToolProps) {
  const [session, setSession] = useState<GiveawaySession>(() => createGiveawaySession(EXAMPLE_LIST));
  const [error, setError] = useState<string | null>(null);
  const [incoming, setIncoming] = useState<GiveawayProof | null>(null);
  const [proofText, setProofText] = useState('');
  const [replayMessage, setReplayMessage] = useState<string | null>(null);
  const [includeEntries, setIncludeEntries] = useState(false);
  const [copied, setCopied] = useState<'result' | 'link' | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!search) {
      setIncoming(null);
      return;
    }
    const parsed = parseGiveawayProofQuery(search);
    if (!parsed.ok) {
      setIncoming(null);
      if (/proof=|digest=/i.test(search)) setError(parsed.error);
      return;
    }
    setIncoming(parsed.proof);
    setSession(
      createGiveawaySession('', {
        dedupe: parsed.proof.dedupe,
        weighted: parsed.proof.weighted,
        winnerCount: parsed.proof.winnerCount,
        runnerUpCount: parsed.proof.runnerUpCount,
      }),
    );
    setError(null);
    setReplayMessage(null);
    setIncludeEntries(false);
  }, [search]);

  const preview = useMemo(
    () => previewGiveaway(session.inputText, session.settings),
    [session.inputText, session.settings],
  );

  const locked = session.phase !== 'editing';
  const liveHint = session.phase === 'editing' && session.inputText.trim() && !preview.ok ? preview.error : null;

  const apply = (next: { ok: boolean; error: string | null; session: GiveawaySession }) => {
    setSession(next.session);
    setError(next.ok ? null : next.error);
  };

  const onLock = async () => {
    setBusy(true);
    try {
      apply(await lockGiveaway(session));
    } finally {
      setBusy(false);
    }
  };

  const onDraw = () => {
    apply(drawGiveaway(session));
  };

  const onUnlock = () => {
    apply(unlockGiveaway(session));
    setReplayMessage(null);
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    const text = await file.text();
    apply(editGiveawayInput(session, text));
  };

  const onLoadProof = () => {
    const parsed = parseGiveawayProofJson(proofText);
    if (!parsed.ok) {
      setReplayMessage(parsed.error);
      return;
    }
    if (session.phase !== 'editing') {
      setReplayMessage('Unlock the current list before loading another proof. Unlocking voids the current proof.');
      return;
    }
    const nextInput = session.inputText === EXAMPLE_LIST ? '' : session.inputText;
    const cleared = editGiveawayInput(session, nextInput);
    setIncoming(parsed.proof);
    apply(
      editGiveawaySettings(cleared.session, {
        dedupe: parsed.proof.dedupe,
        weighted: parsed.proof.weighted,
        winnerCount: parsed.proof.winnerCount,
        runnerUpCount: parsed.proof.runnerUpCount,
      }),
    );
    setReplayMessage('Proof loaded. Paste the same list, then verify. The file is not uploaded.');
  };

  const onVerify = async () => {
    if (!incoming) {
      setReplayMessage('Load a proof file or open a proof link first.');
      return;
    }
    setBusy(true);
    try {
      const outcome = await replayGiveaway(session.inputText, incoming, session.settings);
      setReplayMessage(outcome.message);
    } finally {
      setBusy(false);
    }
  };

  const onCopyResult = async () => {
    if (await copyToClipboard(formatResult(session))) {
      setCopied('result');
      setTimeout(() => setCopied(null), 1800);
    }
  };

  const onCopyLink = async () => {
    const proof = buildGiveawayProof(session, false);
    if (!proof) return;
    if (await copyToClipboard(buildGiveawayProofUrl(proof))) {
      setCopied('link');
      setTimeout(() => setCopied(null), 1800);
    }
  };

  const onDownload = () => {
    const proof = buildGiveawayProof(session, includeEntries);
    if (!proof) return;
    downloadTextFile(
      'randomkit-giveaway-proof.json',
      serializeGiveawayProof(proof),
      'application/json;charset=utf-8',
    );
  };

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 sm:p-6 space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <label htmlFor="giveaway-entries" className="text-sm font-semibold text-gray-900">
              Entries, one per line
            </label>
            <button
              type="button"
              onClick={() => apply(editGiveawayInput(session, ''))}
              disabled={locked}
              className="text-xs font-medium text-gray-500 hover:text-gray-900 disabled:opacity-40"
            >
              Clear input
            </button>
          </div>
          <textarea
            id="giveaway-entries"
            rows={12}
            value={session.inputText}
            readOnly={locked}
            onChange={(event) => apply(editGiveawayInput(session, event.target.value))}
            className="w-full rounded-lg border border-gray-200 bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-gray-900 leading-relaxed focus:border-blue-700 focus:bg-white focus:outline-none read-only:bg-gray-50"
            placeholder="One name per line, or CSV with name and an optional weight"
            spellCheck={false}
          />
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer">
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Read a text or CSV file</span>
              <input
                type="file"
                accept=".txt,.csv,text/plain,text/csv"
                disabled={locked}
                className="sr-only"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = '';
                  void onFile(file);
                }}
              />
            </label>
            <span className="text-xs text-gray-500">The file stays in this browser. It is not uploaded.</span>
          </div>
          {session.phase === 'editing' && session.inputText === EXAMPLE_LIST && (
            <p className="text-xs text-gray-500">These names are an example. Replace them before a real draw.</p>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="giveaway-winners" className="block text-xs font-medium text-gray-600 mb-1">
                Winners
              </label>
              <input
                id="giveaway-winners"
                type="number"
                min={1}
                step={1}
                disabled={locked}
                value={session.settings.winnerCount}
                onChange={(event) => {
                  const parsed = Number(event.target.value);
                  apply(editGiveawaySettings(session, { winnerCount: Number.isFinite(parsed) ? parsed : 0 }));
                }}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm font-mono tabular-nums focus:border-blue-700 focus:outline-none disabled:bg-gray-50"
              />
            </div>
            <div>
              <label htmlFor="giveaway-runners" className="block text-xs font-medium text-gray-600 mb-1">
                Runners-up
              </label>
              <input
                id="giveaway-runners"
                type="number"
                min={0}
                step={1}
                disabled={locked}
                value={session.settings.runnerUpCount}
                onChange={(event) => {
                  const parsed = Number(event.target.value);
                  apply(editGiveawaySettings(session, { runnerUpCount: Number.isFinite(parsed) ? parsed : 0 }));
                }}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm font-mono tabular-nums focus:border-blue-700 focus:outline-none disabled:bg-gray-50"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input
              type="checkbox"
              checked={session.settings.dedupe}
              disabled={locked}
              onChange={(event) => apply(editGiveawaySettings(session, { dedupe: event.target.checked }))}
              className="h-4 w-4 rounded border-gray-300 text-blue-700 focus:ring-blue-700"
            />
            Remove duplicates, case-insensitive, keeping the first spelling
          </label>
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input
              type="checkbox"
              checked={session.settings.weighted}
              disabled={locked}
              onChange={(event) => apply(editGiveawaySettings(session, { weighted: event.target.checked }))}
              className="h-4 w-4 rounded border-gray-300 text-blue-700 focus:ring-blue-700"
            />
            Weighted tickets, positive integers only
          </label>

          {session.phase === 'editing' && preview.ok && preview.prepared.sawWeightColumn && !session.settings.weighted && (
            <p className="text-xs text-gray-600">
              A weight column is present. Turn weighted tickets on to use it. While it is off, each row is one ticket.
            </p>
          )}
          {session.phase === 'editing' && preview.ok && preview.prepared.slowHint && (
            <p className="text-xs text-gray-600">
              More than {GIVEAWAY_SLOW_HINT_ENTRIES} entries can be slow on this device. The draw still runs in the browser.
            </p>
          )}
          {liveHint && (
            <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {liveHint}
            </p>
          )}
          {error && error !== liveHint && (
            <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}
          {session.unlockWarning && (
            <p role="status" className="text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              {session.unlockWarning}
            </p>
          )}

          <div className="flex flex-wrap gap-2 pt-2 border-t border-gray-100">
            <button
              type="button"
              onClick={() => void onLock()}
              disabled={locked || busy}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Lock className="w-4 h-4" aria-hidden="true" />
              Lock list
            </button>
            <button
              type="button"
              onClick={onDraw}
              disabled={session.phase !== 'locked' || busy}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-blue-800 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Draw winners
            </button>
            <button
              type="button"
              onClick={onUnlock}
              disabled={!locked}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <LockOpen className="w-4 h-4" aria-hidden="true" />
              Unlock
            </button>
          </div>
          <p className="text-xs text-gray-500">
            {session.phase === 'editing'
              ? 'Draw stays off until you lock a digest. Unlocking later clears the result and voids that proof.'
              : 'The list and settings are frozen. Unlocking clears the winners and voids the current proof.'}
          </p>
        </div>

        <div className="lg:col-span-7 lg:border-l lg:border-gray-200 lg:pl-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-gray-900">
              {session.phase === 'drawn' ? 'Draw result' : session.phase === 'locked' ? 'Locked digest' : 'Result'}
            </h2>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void onCopyResult()}
                disabled={!session.result}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-50"
              >
                {copied === 'result' ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                {copied === 'result' ? 'Copied' : 'Copy result'}
              </button>
              <button
                type="button"
                onClick={() => void onCopyLink()}
                disabled={!session.result}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-50"
              >
                {copied === 'link' ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Link2 className="w-3.5 h-3.5" />}
                {copied === 'link' ? 'Link copied' : 'Copy proof link'}
              </button>
              <button
                type="button"
                onClick={onDownload}
                disabled={!session.result}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" />
                Download proof JSON
              </button>
            </div>
          </div>

          {session.locked ? (
            <dl className="grid grid-cols-1 gap-3 text-sm">
              <div>
                <dt className="text-xs font-medium text-gray-500">Digest (SHA-256)</dt>
                <dd className="mt-1 font-mono text-xs break-all text-gray-900" data-testid="giveaway-digest">
                  {session.locked.digest}
                </dd>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <dt className="text-xs font-medium text-gray-500">Algorithm version</dt>
                  <dd className="mt-1 font-mono text-xs text-gray-900">{GIVEAWAY_VERSION}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-gray-500">Distinct names</dt>
                  <dd className="mt-1 tabular-nums text-gray-900">{session.locked.poolSize}</dd>
                </div>
              </div>
              {session.result && (
                <>
                  <div>
                    <dt className="text-xs font-medium text-gray-500">Seed</dt>
                    <dd className="mt-1 font-mono text-sm text-gray-900">{session.result.seed}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-gray-500">Winners</dt>
                    <dd>
                      <ol className="mt-1 divide-y divide-gray-200 border border-gray-200 rounded-lg" data-testid="giveaway-winners">
                        {session.result.winners.map((name, index) => (
                          <li key={`winner-${name}-${index}`} className="px-3 py-2">
                            <span className="font-mono text-xs text-gray-400 tabular-nums">{index + 1}. </span>
                            {name}
                          </li>
                        ))}
                      </ol>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-gray-500">Runners-up</dt>
                    <dd>
                      {session.result.runnersUp.length === 0 ? (
                        <p className="mt-1 text-gray-500">None</p>
                      ) : (
                        <ol className="mt-1 divide-y divide-gray-200 border border-gray-200 rounded-lg">
                          {session.result.runnersUp.map((name, index) => (
                            <li key={`runner-${name}-${index}`} className="px-3 py-2">
                              <span className="font-mono text-xs text-gray-400 tabular-nums">{index + 1}. </span>
                              {name}
                            </li>
                          ))}
                        </ol>
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-gray-500">Local device time</dt>
                    <dd className="mt-1 text-gray-900">
                      {session.result.localDeviceTime}
                      <span className="block text-xs text-gray-500 mt-1">{session.result.timeNote}</span>
                    </dd>
                  </div>
                </>
              )}
            </dl>
          ) : (
            <p className="text-sm text-gray-500">
              Lock the list to freeze the digest. Draw is available only after that. The example names are not a real giveaway.
            </p>
          )}

          {session.locked?.slowHint && (
            <p className="text-xs text-gray-600">
              More than {GIVEAWAY_SLOW_HINT_ENTRIES} entries can be slow on this device. The draw still runs in the browser.
            </p>
          )}

          <label className="flex items-start gap-2 text-sm text-gray-700">
            <input
              type="checkbox"
              checked={includeEntries}
              onChange={(event) => setIncludeEntries(event.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-gray-300 text-blue-700 focus:ring-blue-700"
            />
            <span>
              Include the canonical list in the downloaded file. The file stays on this device and is not uploaded. Proof links never include the list.
            </span>
          </label>

          <p className="text-xs text-gray-600 leading-relaxed">{GIVEAWAY_BRUTE_FORCE_NOTE}</p>
          <p className="text-xs text-gray-600 leading-relaxed">
            Organizers must follow the rules that apply where the giveaway runs. This page does not give legal advice.
          </p>
        </div>
      </div>

      <section aria-labelledby="giveaway-replay" className="border-t border-gray-100 pt-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="giveaway-replay" className="text-sm font-semibold text-gray-900">
            Replay a proof
          </h2>
          {incoming && (
            <button
              type="button"
              onClick={() => {
                setIncoming(null);
                setReplayMessage(null);
                setError(null);
                setProofText('');
                setSession(createGiveawaySession(EXAMPLE_LIST));
                if (search) onNavigate(GIVEAWAY_PATH);
              }}
              className="text-xs font-medium text-blue-800 hover:underline"
            >
              Start a new draw
            </button>
          )}
        </div>
        <p className="text-sm text-gray-600">
          Paste a proof file, or open a proof link, then supply the same list. Verification stays in this browser.
        </p>
        {incoming && (
          <div className="text-sm text-gray-800 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 space-y-1">
            <p>
              Claimed winners: {incoming.winners.join(', ') || 'none'}. Claimed runners-up:{' '}
              {incoming.runnersUp.join(', ') || 'none'}.
            </p>
            <p className="font-mono text-xs break-all text-gray-600">Digest {incoming.digest}</p>
            <p className="font-mono text-xs text-gray-600">Seed {incoming.seed}</p>
          </div>
        )}
        <label htmlFor="giveaway-proof-json" className="block text-xs font-medium text-gray-600">
          Proof JSON
        </label>
        <textarea
          id="giveaway-proof-json"
          rows={4}
          value={proofText}
          onChange={(event) => setProofText(event.target.value)}
          className="w-full rounded-lg border border-gray-200 bg-[#FAFAFA] px-3.5 py-2.5 text-xs font-mono text-gray-900 focus:border-blue-700 focus:bg-white focus:outline-none"
          placeholder="Paste proof JSON here. It does not need the full list."
          spellCheck={false}
        />
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onLoadProof}
            className="px-3 py-2 text-xs font-medium text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50"
          >
            Load proof JSON
          </button>
          <button
            type="button"
            onClick={() => void onVerify()}
            disabled={!incoming || busy}
            className="px-3 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-50"
          >
            Verify replay
          </button>
        </div>
        {replayMessage && (
          <p role="status" className="text-sm text-gray-800 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2">
            {replayMessage}
          </p>
        )}
      </section>
    </div>
  );
}
