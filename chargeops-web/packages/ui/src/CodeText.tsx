import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { IconCheck, IconCopy } from './icons';
import { useToast } from './Toast';

export type CodeTextTone = 'faint' | 'brand' | 'ink';
export type CodeTextSize = 'sm' | 'md';

export interface CodeTextProps {
  /** Full code (booking code, UUID, refund id...). Display is shortened, copy and a11y use this value. */
  value: string;
  /** Characters kept before the ellipsis. Default 7 (`BK-3F9A`), or 6 for a UUID (`3f9a2c`). */
  head?: number;
  /** Characters kept after the ellipsis. Default 4. */
  tail?: number;
  /** Show the copy button (visible on hover/focus, always on touch). Default true. */
  copyable?: boolean;
  tone?: CodeTextTone;
  /** `sm` = 11.5px (tables), `md` = 13px (drawer/modal titles). */
  size?: CodeTextSize;
  className?: string;
}

/** Codes of this length or shorter (mock `BK-39002`) are shown whole. */
const SHORT_LIMIT = 12;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const TONE: Record<CodeTextTone, string> = {
  faint: 'text-faint',
  brand: 'text-brand',
  ink: 'text-ink',
};

const SIZE: Record<CodeTextSize, { text: string; icon: number; button: string }> = {
  sm: { text: 'text-[11.5px]', icon: 12, button: 'h-[18px] w-[18px]' },
  md: { text: 'text-[13px]', icon: 13, button: 'h-5 w-5' },
};

/** Middle-ellipsis for long codes. Exported so tables can size columns or build labels from the same rule. */
export function shortenCode(value: string, head?: number, tail = 4): string {
  const h = head ?? (UUID_RE.test(value) ? 6 : 7);
  if (value.length <= SHORT_LIMIT || h + tail + 1 >= value.length) return value;
  return `${value.slice(0, h)}…${value.slice(-tail)}`;
}

async function writeClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to the legacy path (insecure origin, permission denied) */
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

/**
 * Compact display for long codes: mono, middle-ellipsis, full value in `title`,
 * to screen readers, and on the clipboard.
 *
 * @example
 * <CodeText value={b.bookingCode || b.bookingId} />              // BK-3F9A…F8B2 + copy button
 * <CodeText value={code} copyable={false} tone="brand" />        // shorten only
 * <CodeText value={code} size="md" tone="ink" />                 // drawer title
 */
export function CodeText({
  value,
  head,
  tail,
  copyable = true,
  tone = 'faint',
  size = 'sm',
  className = '',
}: CodeTextProps) {
  const { t } = useTranslation('ui');
  const toast = useToast();
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const s = SIZE[size];
  const shown = shortenCode(value, head, tail);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const stop = (e: MouseEvent | KeyboardEvent) => e.stopPropagation();

  const copy = async (e: MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const ok = await writeClipboard(value);
    if (!ok) {
      toast.error(t('codeText.copyFailed'));
      return;
    }
    toast.success(t('codeText.copied'));
    setCopied(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 1600);
  };

  const copyLabel = t('codeText.copyAria', { code: value });

  return (
    <span className={`group/code inline-flex max-w-full items-center gap-0.5 align-middle ${className}`}>
      <span
        title={value}
        className={`min-w-0 truncate font-mono tabular-nums ${s.text} ${TONE[tone]}`}
      >
        <span aria-hidden="true">{shown}</span>
        <span className="sr-only">{value}</span>
      </span>
      {copyable && (
        <button
          type="button"
          onClick={copy}
          onKeyDown={(e) => {
            // Enter/Space on the button must not reach a clickable row or drawer trigger.
            if (e.key === 'Enter' || e.key === ' ') stop(e);
          }}
          onMouseDown={stop}
          title={copyLabel}
          aria-label={copyLabel}
          className={`inline-flex shrink-0 cursor-pointer items-center justify-center rounded-ctl text-faint transition-opacity ${copied ? 'opacity-100' : 'opacity-0'} hover:bg-chip hover:text-ink focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand group-hover/code:opacity-100 pointer-coarse:opacity-100 ${s.button}`}
        >
          {copied ? (
            <IconCheck size={s.icon} strokeWidth={2} className="text-good" />
          ) : (
            <IconCopy size={s.icon} strokeWidth={1.8} />
          )}
        </button>
      )}
    </span>
  );
}
