export function toPlainText(lines: string[]): string {
  return lines.join('\n');
}

export function toCsv(headers: string[], rows: string[][]): string {
  const escape = (cell: string) => {
    const needsQuotes = /[",\n]/.test(cell);
    const escaped = cell.replace(/"/g, '""');
    return needsQuotes ? `"${escaped}"` : escaped;
  };
  const headerLine = headers.map(escape).join(',');
  const bodyLines = rows.map((row) => row.map(escape).join(','));
  return [headerLine, ...bodyLines].join('\n');
}

export function toMarkdownList(items: string[], ordered = true): string {
  return items
    .map((item, idx) => (ordered ? `${idx + 1}. ${item}` : `- ${item}`))
    .join('\n');
}

export function downloadTextFile(filename: string, content: string, mimeType = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function copyToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function buildSeedPermalink(pathname: string, seed: string): string {
  if (typeof window === 'undefined') {
    return `${pathname}?seed=${encodeURIComponent(seed)}`;
  }
  const url = new URL(window.location.href);
  url.pathname = pathname;
  url.searchParams.set('seed', seed);
  return url.toString();
}
