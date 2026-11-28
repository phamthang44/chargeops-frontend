import { BUNDLED_LEGAL_COPY, LEGAL_COPY_PUBLISHED_ON } from "./legalCopy.generated";

export type LegalPageKind = "terms" | "privacy";

export interface LegalSection {
  title: string;
  body: string[];
}

export interface LegalPageContent {
  kind: LegalPageKind;
  title: string;
  eyebrow: string;
  description: string;
  /** Content revision, shown so readers can tell which wording applies. */
  version: string;
  updatedAt: string;
  /** Short highlighted note, e.g. that payments in this demo use a test environment. */
  notice: string | null;
  /** Paragraphs before the first section. */
  intro: string[];
  sections: LegalSection[];
}

const DROPPED_SECTIONS = /^(căn cứ nghiệp vụ|căn cứ và điều hướng|business references|sources and navigation)$/i;
const DROPPED_LINE = /^(phiên bản nội dung|content version|content revision)\s*:/i;
const DROPPED_NOTICE = /^(phạm vi|scope)\s*:/i;

const plain = (text: string) =>
  text
    .replace(/\*\*/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .trim();

/**
 * Parses legal markdown into the page model. Editorial metadata (scope notes, revision lines,
 * business-reference sections) is dropped because it is not written for readers.
 */
export function parseLegalMarkdown(content: string): Pick<LegalPageContent, "notice" | "intro" | "sections"> {
  const notice: string[] = [];
  const intro: string[] = [];
  const sections: LegalSection[] = [];
  let current: LegalSection | null = null;
  let dropping = false;

  for (const rawLine of content.replace(/\r\n/g, "\n").split("\n")) {
    const indented = /^\s{2,}\S/.test(rawLine);
    const line = rawLine.trim();
    if (!line || line === "---" || /^#\s/.test(line)) continue;

    const heading = line.match(/^#{2,4}\s+(.+)$/);
    if (heading) {
      const title = plain(heading[1]);
      dropping = DROPPED_SECTIONS.test(title);
      current = dropping ? null : { title, body: [] };
      if (current) sections.push(current);
      continue;
    }
    if (dropping) continue;

    if (line.startsWith(">")) {
      const quote = plain(line.replace(/^>\s?/, ""));
      if (quote && !DROPPED_NOTICE.test(quote) && !current) notice.push(quote);
      continue;
    }
    const text = plain(line.replace(/^(?:\d+\.|[-*])\s+/, ""));
    if (!text || DROPPED_LINE.test(text) || /^\|?[\s:|-]+\|?$/.test(text)) continue;
    const entry = line.startsWith("|")
      ? text.split("|").map((cell) => cell.trim()).filter(Boolean).join(" · ")
      : indented
        ? `– ${text}`
        : text;

    if (current) current.body.push(entry);
    else intro.push(entry);
  }

  return {
    notice: notice.length > 0 ? notice.join(" ") : null,
    intro,
    sections: sections.filter((section) => section.body.length > 0),
  };
}

function formatDate(value: string): string {
  const dateOnly = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (dateOnly) return `${dateOnly[3]}/${dateOnly[2]}/${dateOnly[1]}`;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Ho_Chi_Minh" });
}

/** The copy bundled at build time; identical to what the API publishes for the same version. */
function bundledPage(kind: LegalPageKind): LegalPageContent {
  const copy = BUNDLED_LEGAL_COPY[kind].vi;
  return {
    kind,
    title: copy.title,
    eyebrow: copy.eyebrow,
    description: copy.summary,
    version: copy.version,
    updatedAt: formatDate(LEGAL_COPY_PUBLISHED_ON),
    ...parseLegalMarkdown(copy.content),
  };
}

export async function getLegalPage(kind: LegalPageKind): Promise<LegalPageContent> {
  const fallback = bundledPage(kind);
  const slug = kind === "terms" ? "terms-of-service" : "privacy-policy";
  const apiBase = process.env.NEXT_PUBLIC_API_URL || process.env.API_URL || "http://localhost:8081";

  try {
    const res = await fetch(`${apiBase}/api/v1/legal-documents/${slug}`, {
      next: { revalidate: 3600 },
      headers: { Accept: "application/json" },
    });

    if (res.ok) {
      const payload = await res.json();
      const data = payload?.data || payload;
      if (data && typeof data.content === "string" && data.content.trim().length > 0) {
        const parsed = parseLegalMarkdown(data.content);
        if (parsed.sections.length > 0) {
          return {
            kind,
            title: data.title || fallback.title,
            eyebrow: data.eyebrow || fallback.eyebrow,
            description: data.summary || fallback.description,
            version: data.version || fallback.version,
            updatedAt: formatDate(data.updatedAt || data.effectiveFrom || LEGAL_COPY_PUBLISHED_ON),
            ...parsed,
          };
        }
      }
    }
  } catch {
    // Graceful fallback when the backend is unreachable during build or offline.
  }

  return fallback;
}
