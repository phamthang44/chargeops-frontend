/**
 * Turns a legal document's markdown (from the API or the bundled copy) into the blocks the
 * legal sheet renders. Inline `**bold**` markers are kept so the sheet can render them;
 * use `plainText` for search. Editorial metadata (scope notes, revision lines and
 * "business references" sections) is dropped because it is not written for drivers.
 */

export type LegalBlockKind = 'paragraph' | 'item' | 'subitem';

export interface LegalBlock {
  kind: LegalBlockKind;
  text: string;
}

export interface LegalSection {
  title: string;
  /** The "Quick summary" section, rendered as a highlighted card. */
  highlight: boolean;
  blocks: LegalBlock[];
}

export interface ParsedLegalMarkdown {
  notice: string | null;
  intro: string[];
  sections: LegalSection[];
}

const SUMMARY_TITLES = new Set(['tóm tắt nhanh', 'quick summary']);
const DROPPED_SECTIONS = new Set([
  'căn cứ nghiệp vụ',
  'căn cứ và điều hướng',
  'business references',
  'sources and navigation',
]);
const DROPPED_LINE = /^(phiên bản nội dung|content version|content revision)\s*:/i;
const DROPPED_NOTICE = /^(\*\*)?(phạm vi|scope)\s*:/i;

export function plainText(text: string): string {
  return text.replace(/\*\*/g, '');
}

function cleanInline(text: string): string {
  return text
    .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, '$2')
    .replace(/\[\[([^\]]+)\]\]/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .trim();
}

function tableRow(line: string): string | null {
  const cells = line.split('|').map((cell) => cell.trim()).filter(Boolean);
  if (cells.length === 0 || cells.every((cell) => /^:?-{2,}:?$/.test(cell))) return null;
  return cells.join(' · ');
}

export function parseLegalMarkdown(content: string): ParsedLegalMarkdown {
  const notice: string[] = [];
  const intro: string[] = [];
  const sections: LegalSection[] = [];
  let current: LegalSection | null = null;
  let dropping = false;

  for (const rawLine of content.replace(/\r\n/g, '\n').split('\n')) {
    const indented = /^\s{2,}\S/.test(rawLine);
    const line = rawLine.trim();
    if (!line || line === '---' || /^#\s/.test(line)) continue;

    const heading = line.match(/^#{2,4}\s+(.+)$/);
    if (heading) {
      const title = plainText(heading[1]).trim();
      const key = title.toLowerCase();
      dropping = DROPPED_SECTIONS.has(key);
      current = dropping ? null : { title, highlight: SUMMARY_TITLES.has(key), blocks: [] };
      if (current) sections.push(current);
      continue;
    }
    if (dropping) continue;

    if (line.startsWith('>')) {
      const quote = cleanInline(line.replace(/^>\s?/, ''));
      if (quote && !DROPPED_NOTICE.test(quote) && !current) notice.push(quote);
      continue;
    }
    if (DROPPED_LINE.test(plainText(line))) continue;

    let block: LegalBlock;
    if (line.startsWith('|')) {
      const row = tableRow(line);
      if (!row) continue;
      block = { kind: 'item', text: cleanInline(row) };
    } else {
      const listItem = line.match(/^(?:\d+\.|[-*])\s+(.+)$/);
      block = listItem
        ? { kind: indented ? 'subitem' : 'item', text: cleanInline(listItem[1]) }
        : { kind: 'paragraph', text: cleanInline(line) };
    }
    if (!block.text) continue;

    if (current) current.blocks.push(block);
    else intro.push(block.text);
  }

  return {
    notice: notice.length > 0 ? notice.join(' ') : null,
    intro,
    sections: sections.filter((section) => section.blocks.length > 0),
  };
}
