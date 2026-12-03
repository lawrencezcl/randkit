import { useEffect, useState } from 'react';
import { Check, Code2, Copy, Download, Link2, RefreshCw, SlidersHorizontal } from 'lucide-react';
import { DATASET_REGISTRY, type DatasetItem } from '../../data/datasets';
import { sampleDataset } from '../../utils/randomEngine';
import { buildSeedPermalink, copyToClipboard, downloadTextFile, toCsv } from '../../utils/exportHelpers';

interface DatasetGeneratorProps {
  slug: string;
  onNavigate: (path: string) => void;
}

export function DatasetGenerator({ slug, onNavigate }: DatasetGeneratorProps) {
  const activeConfig = DATASET_REGISTRY[slug] ?? DATASET_REGISTRY['random-words'];
  const urlSeed =
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('seed') ?? '' : '';

  const [quantity, setQuantity] = useState<number>(activeConfig.defaultQty);
  const [allowDuplicates, setAllowDuplicates] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [copiedState, setCopiedState] = useState<'text' | 'json' | 'link' | null>(null);

  const [draw, setDraw] = useState<{ items: DatasetItem[]; seedUsed: string }>(() =>
    sampleDataset(activeConfig.items, activeConfig.defaultQty, false, urlSeed || undefined),
  );

  useEffect(() => {
    const cfg = DATASET_REGISTRY[slug] ?? DATASET_REGISTRY['random-words'];
    const currentSeed = new URLSearchParams(window.location.search).get('seed') ?? '';
    setQuantity(cfg.defaultQty);
    setDraw(sampleDataset(cfg.items, cfg.defaultQty, allowDuplicates, currentSeed || undefined));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  const handleRerun = (nextQty = quantity, nextDup = allowDuplicates, explicitSeed?: string) => {
    const cfg = DATASET_REGISTRY[slug] ?? DATASET_REGISTRY['random-words'];
    setDraw(sampleDataset(cfg.items, nextQty, nextDup, explicitSeed));
  };

  const handleCopyText = async () => {
    const text = draw.items.map((item) => item.label).join('\n');
    if (await copyToClipboard(text)) {
      setCopiedState('text');
      setTimeout(() => setCopiedState(null), 1700);
    }
  };

  const handleCopyJson = async () => {
    const payload = JSON.stringify(
      draw.items.map((item) => ({ value: item.label, detail: item.meta ?? null })),
      null,
      2,
    );
    if (await copyToClipboard(payload)) {
      setCopiedState('json');
      setTimeout(() => setCopiedState(null), 1700);
    }
  };

  const handleCopySeedLink = async () => {
    const url = buildSeedPermalink(`/generators/${slug}`, draw.seedUsed);
    if (await copyToClipboard(url)) {
      setCopiedState('link');
      setTimeout(() => setCopiedState(null), 1700);
    }
  };

  const handleDownloadCsv = () => {
    const csv = toCsv(
      ['Index', 'Item', 'Detail'],
      draw.items.map((item, idx) => [String(idx + 1), item.label, item.meta ?? '']),
    );
    downloadTextFile(`randomkit-${slug}.csv`, csv, 'text/csv;charset=utf-8');
  };

  const isLongCopy = ['random-dinner', 'icebreaker-questions', 'random-acts-of-kindness'].includes(slug);

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-gray-200">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleRerun()}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            <RefreshCw className="w-4 h-4" />
            Rerun
          </button>
          <button
            type="button"
            onClick={() => setShowSettings((prev) => !prev)}
            aria-expanded={showSettings}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50 whitespace-nowrap shrink-0"
          >
            <SlidersHorizontal className="w-4 h-4" />
            Edit Settings
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-mono text-gray-500 mr-1 tabular-nums">
            Seed {draw.seedUsed}
          </span>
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

      <ol
        data-testid="dataset-output-grid"
        className={`grid gap-3 ${
          isLongCopy
            ? 'grid-cols-1 md:grid-cols-2'
            : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
        }`}
      >
        {draw.items.map((item, idx) => (
          <li
            key={`${item.label}-${idx}`}
            className="flex items-start gap-2.5 rounded-lg border border-gray-200 bg-[#FAFAFA] px-3.5 py-3"
          >
            <span className="font-mono text-xs text-gray-400 tabular-nums pt-0.5 shrink-0">
              {idx + 1}.
            </span>
            <div className="min-w-0">
              <div className="font-display text-sm sm:text-base font-semibold text-gray-900 break-words">
                {item.label}
              </div>
              {item.meta && (
                <div className="mt-0.5 text-xs text-gray-500">
                  {item.meta}
                </div>
              )}
            </div>
          </li>
        ))}
      </ol>

      {showSettings && (
        <div className="pt-4 border-t border-gray-200 grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
          <div className="sm:col-span-2">
            <label htmlFor="dataset-switcher" className="block text-xs font-medium text-gray-600 mb-1">
              Dataset (switch generator)
            </label>
            <select
              id="dataset-switcher"
              value={slug}
              onChange={(e) => onNavigate(`/generators/${e.target.value}`)}
              className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
            >
              {Object.entries(DATASET_REGISTRY).map(([key, cfg]) => (
                <option key={key} value={key}>
                  {cfg.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="dataset-qty" className="block text-xs font-medium text-gray-600 mb-1">
              Quantity (1–48)
            </label>
            <input
              id="dataset-qty"
              type="number"
              min={1}
              max={48}
              value={quantity}
              onChange={(e) => {
                const nextQty = Math.max(1, Math.min(48, Number(e.target.value)));
                setQuantity(nextQty);
                handleRerun(nextQty, allowDuplicates);
              }}
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm font-mono tabular-nums focus:border-blue-700 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between gap-3 pb-2">
            <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                checked={allowDuplicates}
                onChange={(e) => {
                  const nextDup = e.target.checked;
                  setAllowDuplicates(nextDup);
                  handleRerun(quantity, nextDup);
                }}
                className="h-4 w-4 rounded border-gray-300 text-blue-700 focus:ring-blue-700"
              />
              Duplicates
            </label>
          </div>
        </div>
      )}
    </div>
  );
}
