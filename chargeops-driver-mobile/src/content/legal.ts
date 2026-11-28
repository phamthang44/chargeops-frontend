import { BUNDLED_LEGAL_COPY, LEGAL_COPY_PUBLISHED_ON } from './legalCopy.generated';
import { parseLegalMarkdown, type LegalSection } from './legalMarkdown';

export type { LegalBlock, LegalBlockKind, LegalSection } from './legalMarkdown';

export type LegalDocType = 'terms' | 'privacy';

export interface LegalDocument {
  title: string;
  /** Content revision, shown so the reader can tell which wording applies. */
  version: string;
  /** ISO date (yyyy-mm-dd) or timestamp of the last update; formatted by the sheet. */
  updatedAt: string;
  /** Short highlighted note, e.g. that payments in this demo use a test environment. */
  notice: string | null;
  intro: string[];
  sections: LegalSection[];
}

export function legalLocale(language: string): 'vi' | 'en' {
  return language.toLowerCase().startsWith('en') ? 'en' : 'vi';
}

export function buildLegalDocument(input: {
  title: string;
  version: string;
  updatedAt: string;
  summary?: string | null;
  content: string;
}): LegalDocument {
  const parsed = parseLegalMarkdown(input.content);
  return {
    title: input.title,
    version: input.version,
    updatedAt: input.updatedAt,
    notice: parsed.notice,
    intro: parsed.intro.length > 0 ? parsed.intro : input.summary ? [input.summary] : [],
    sections: parsed.sections,
  };
}

/** The copy bundled with the app; identical to what the API publishes for the same version. */
export function legalDocument(type: LegalDocType, language: string): LegalDocument {
  const copy = BUNDLED_LEGAL_COPY[type][legalLocale(language)];
  return buildLegalDocument({ ...copy, updatedAt: LEGAL_COPY_PUBLISHED_ON });
}
