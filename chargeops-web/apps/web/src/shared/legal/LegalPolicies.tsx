import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import {
  formatDateVn,
  useApi,
  type LegalDocType,
  type TargetAudience,
} from '@chargeops/api';
import {
  Button,
  Card,
  IconArrowRight,
  IconInfoCircle,
  IconSearch,
  IconTag,
  PageHeader,
  SearchInput,
  Skeleton,
  useToast,
} from '@chargeops/ui';
import { PolicyMarkdownViewer } from '../components/PolicyMarkdownViewer';

const DOC_TYPE_LABELS: Record<LegalDocType, string> = {
  TERMS_OF_SERVICE: 'Điều khoản dịch vụ',
  PRIVACY_POLICY: 'Chính sách bảo mật',
  LICENSE_AGREEMENT: 'Thỏa thuận cấp phép',
  OPERATIONAL_REGULATION: 'Quy chế vận hành',
};

const OPERATION_SLUGS = ['station-equipment', 'station-staff', 'station-incident', 'refund-attempts', 'station-discovery'];
const GENERAL_SLUGS = [
  'terms-of-service',
  'privacy-policy',
  'operational-regulations',
  'cancellation-and-refund',
  'payment-reconciliation',
  'qr-check-in',
  'booking-',
  'time-package-pricing',
];
const REFERENCE_SECTIONS = /^(căn cứ nghiệp vụ|căn cứ và điều hướng|business references|sources and navigation)$/i;

/**
 * Strips editorial metadata that older documents still carry (scope notes, revision lines,
 * business-reference sections) and the leading H1, which the header card already shows.
 * Admin views keep the raw markdown; this only affects the reader view.
 */
export function legalReaderContent(content: string): string {
  const out: string[] = [];
  let dropping = false;
  let seenTitle = false;
  for (const line of content.replace(/\r\n/g, '\n').split('\n')) {
    const trimmed = line.trim();
    const heading = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (heading) {
      if (heading[1] === '#' && !seenTitle) {
        seenTitle = true;
        continue;
      }
      dropping = heading[1].length >= 2 && REFERENCE_SECTIONS.test(heading[2].replace(/\*\*/g, '').trim());
      if (dropping) continue;
    }
    if (dropping) continue;
    if (/^>\s*(\*\*)?(phạm vi|scope)\s*:/i.test(trimmed)) continue;
    if (/^(\*\*)?(phiên bản nội dung|content version|content revision)\s*:/i.test(trimmed)) continue;
    out.push(line);
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

export interface LegalPoliciesProps {
  /** Narrow the list to one audience (owner console); omit for every active doc (staff). */
  audience?: TargetAudience;
  /** Slug selected on first render; falls back to the first doc of the filtered list. */
  defaultSlug?: string;
  /** react-query list key prefix so owner/staff caches never collide. */
  queryKeyPrefix?: string;
  title?: string;
  subtitle?: string;
}

/**
 * Shared legal document browser (list + in-doc search + markdown viewer).
 * Extracted from the owner console so the staff console can reuse it — i18n
 * lives in the `ui` namespace, data scope comes from the props.
 */
export function LegalPolicies({
  audience,
  defaultSlug,
  queryKeyPrefix = 'shared',
  title,
  subtitle,
}: LegalPoliciesProps) {
  const { t, i18n } = useTranslation('ui');
  const api = useApi();
  const toast = useToast();
  const [searchInput, setSearchInput] = useState('');
  const [committedSearch, setCommittedSearch] = useState('');
  const [selectedSlug, setSelectedSlug] = useState<string | undefined>(defaultSlug);
  const [inDocSearch, setInDocSearch] = useState('');
  const [selectedGroup, setSelectedGroup] = useState<'all' | 'license' | 'operation' | 'general'>('all');

  const currentLocale = i18n.language?.startsWith('en') ? 'en' : 'vi';

  // Reset selected slug when language switch occurs so it picks the active language document
  useEffect(() => {
    setSelectedSlug(undefined);
  }, [currentLocale]);

  const getDocTypeLabel = (docType: LegalDocType) =>
    t(`legal.docTypes.${docType}`, { defaultValue: DOC_TYPE_LABELS[docType] || docType });

  // Fetch list of documents — scoped by currentLocale and committedSearch
  const { data: listData, isLoading: listLoading, isFetching: listFetching } = useQuery({
    queryKey: [`${queryKeyPrefix}-legal-documents`, currentLocale, committedSearch],
    queryFn: () =>
      api.legalDocuments.list({
        audience,
        locale: currentLocale,
        search: committedSearch.trim() || undefined,
      }),
  });

  const handleTriggerSearch = (e?: React.FormEvent) => {
    e?.preventDefault();
    setCommittedSearch(searchInput.trim());
  };

  const handleClearSearch = () => {
    setSearchInput('');
    setCommittedSearch('');
  };

  const allDocs = listData?.items ?? [];

  // Group filter
  const filteredDocs = useMemo(() => {
    if (selectedGroup === 'all') return allDocs;
    if (selectedGroup === 'license') {
      return allDocs.filter((d) => d.docType === 'LICENSE_AGREEMENT' || d.slug.includes('license'));
    }
    if (selectedGroup === 'operation') {
      return allDocs.filter((d) => OPERATION_SLUGS.some((prefix) => d.slug.startsWith(prefix)));
    }
    return allDocs.filter((d) => GENERAL_SLUGS.some((prefix) => d.slug.startsWith(prefix)));
  }, [allDocs, selectedGroup]);

  // Default select first doc if selectedSlug not in filtered list
  const activeSlug = useMemo(() => {
    if (selectedSlug && filteredDocs.some((d) => d.slug === selectedSlug)) return selectedSlug;
    // The locale reset clears selectedSlug, so look up the default in the current language.
    const baseDefault = defaultSlug?.replace(/-en$/, '');
    const localizedDefault = baseDefault && (currentLocale === 'en' ? `${baseDefault}-en` : baseDefault);
    if (localizedDefault && filteredDocs.some((d) => d.slug === localizedDefault)) return localizedDefault;
    return filteredDocs[0]?.slug ?? defaultSlug ?? (currentLocale === 'en' ? 'terms-of-service-en' : 'terms-of-service');
  }, [currentLocale, defaultSlug, filteredDocs, selectedSlug]);

  // Fetch full detail of active document
  const { data: activeDoc, isLoading: docLoading } = useQuery({
    queryKey: ['legal-document-detail', activeSlug],
    queryFn: () => api.legalDocuments.get(activeSlug),
    enabled: Boolean(activeSlug),
  });

  return (
    <>
      <PageHeader
        title={
          title ??
          t('legal.title', { defaultValue: 'Chính sách & Quy định Nền tảng' })
        }
        subtitle={
          subtitle ??
          t('legal.subtitle', {
            defaultValue:
              'Các quy định chủ trạm cần nắm: giấy phép trạm, giá và giờ hoạt động, thiết bị, nhân viên, sự cố, hoàn tiền và sổ đối soát.',
          })
        }
      />

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[330px_minmax(0,1fr)]">
        {/* Left Sidebar: Topic Filter + Document Selector */}
        <div className="flex flex-col gap-3">
          {/* Quick Search with explicit search button & Enter trigger */}
          <form onSubmit={handleTriggerSearch} className="flex flex-col gap-1.5">
            <div className="flex items-center gap-1.5">
              <div className="relative min-w-0 flex-1">
                <SearchInput
                  value={searchInput}
                  onChange={setSearchInput}
                  placeholder={t('legal.search.placeholder', {
                    defaultValue: 'Tìm theo tiêu đề, từ khóa...',
                  })}
                  accent="owner"
                  className="w-full"
                />
              </div>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                className="shrink-0 gap-1 px-3 py-2 font-medium"
                disabled={listFetching}
                title={t('legal.search.btnTitle', { defaultValue: 'Tìm kiếm tài liệu' })}
              >
                <IconSearch size={14} />
                <span>{t('legal.search.btn', { defaultValue: 'Tìm' })}</span>
              </Button>
            </div>
            {(searchInput || committedSearch) && (
              <div className="flex items-center justify-between px-1 text-[11.5px]">
                <span className="truncate text-muted">
                  {committedSearch ? (
                    <>
                      {t('legal.search.filtering', { defaultValue: 'Đang lọc: ' })}{' '}
                      <strong className="font-semibold text-ink">{committedSearch}</strong>
                    </>
                  ) : (
                    <span>{t('legal.search.hint', { defaultValue: 'Nhấn Tìm để tra cứu' })}</span>
                  )}
                </span>
                <button
                  type="button"
                  onClick={handleClearSearch}
                  className="shrink-0 font-semibold text-owner hover:underline cursor-pointer"
                >
                  {t('legal.search.clear', { defaultValue: 'Xóa lọc' })}
                </button>
              </div>
            )}
          </form>

          {/* Group Filter Chips */}
          <div className="flex flex-wrap items-center gap-1 rounded-xl border border-line bg-surface p-1">
            <button
              onClick={() => setSelectedGroup('all')}
              className={`rounded-lg px-2.5 py-1 text-[11.5px] font-semibold transition ${
                selectedGroup === 'all'
                  ? 'bg-ink text-surface shadow-xs'
                  : 'text-muted hover:bg-canvas hover:text-ink'
              }`}
            >
              {t('legal.groups.all', {
                count: allDocs.length,
                defaultValue: `Tất cả (${allDocs.length})`,
              })}
            </button>
            <button
              onClick={() => setSelectedGroup('license')}
              className={`rounded-lg px-2.5 py-1 text-[11.5px] font-semibold transition ${
                selectedGroup === 'license'
                  ? 'bg-ink text-surface shadow-xs'
                  : 'text-muted hover:bg-canvas hover:text-ink'
              }`}
            >
              {t('legal.groups.license', { defaultValue: 'Giấy phép' })}
            </button>
            <button
              onClick={() => setSelectedGroup('operation')}
              className={`rounded-lg px-2.5 py-1 text-[11.5px] font-semibold transition ${
                selectedGroup === 'operation'
                  ? 'bg-ink text-surface shadow-xs'
                  : 'text-muted hover:bg-canvas hover:text-ink'
              }`}
            >
              {t('legal.groups.operation', { defaultValue: 'Vận hành' })}
            </button>
            <button
              onClick={() => setSelectedGroup('general')}
              className={`rounded-lg px-2.5 py-1 text-[11.5px] font-semibold transition ${
                selectedGroup === 'general'
                  ? 'bg-ink text-surface shadow-xs'
                  : 'text-muted hover:bg-canvas hover:text-ink'
              }`}
            >
              {t('legal.groups.general', { defaultValue: 'Chung' })}
            </button>
          </div>

          {/* Document list cards */}
          <div className="flex flex-col gap-2">
            {listLoading ? (
              <div className="flex flex-col gap-2">
                <Skeleton className="h-16 rounded-xl" />
                <Skeleton className="h-16 rounded-xl" />
                <Skeleton className="h-16 rounded-xl" />
                <Skeleton className="h-16 rounded-xl" />
              </div>
            ) : filteredDocs.length === 0 ? (
              <Card className="p-4 text-center text-[12.5px] text-muted">
                {t('legal.empty', { defaultValue: 'Không tìm thấy tài liệu phù hợp' })}
              </Card>
            ) : (
              filteredDocs.map((d) => {
                const isSelected = d.slug === activeSlug;
                const isOwnerDoc = d.targetAudience === 'OWNER';

                return (
                  <button
                    key={d.slug}
                    onClick={() => {
                      setSelectedSlug(d.slug);
                      setInDocSearch('');
                    }}
                    className={`group relative flex w-full items-start justify-between rounded-xl p-3.5 text-left transition ${
                      isSelected
                        ? 'border-2 border-owner bg-owner-soft shadow-xs'
                        : 'border border-line bg-surface hover:border-line hover:bg-surface-2'
                    }`}
                  >
                    <div className="min-w-0 flex-1 pr-2">
                      <div className="mb-1 flex flex-wrap items-center gap-x-1.5 gap-y-1">
                        <span
                          className={`whitespace-nowrap rounded px-1.5 py-0.5 text-[11px] font-bold ${
                            isSelected ? 'bg-owner/20 text-owner-deep' : 'bg-chip text-muted'
                          }`}
                        >
                          {getDocTypeLabel(d.docType)}
                        </span>
                        {isOwnerDoc && (
                          <span className="whitespace-nowrap rounded bg-good-soft px-1 py-0.5 text-[10px] font-semibold text-good-deep">
                            {t('legal.audience.ownerBadge', { defaultValue: 'Chủ trạm' })}
                          </span>
                        )}
                        <span className="max-w-full truncate tabular-nums text-[11px] text-ghost" title={`v${d.version}`}>
                          v{d.version}
                        </span>
                      </div>

                      <div
                        className={`text-[13px] font-bold leading-snug transition ${
                          isSelected ? 'text-owner-deep' : 'text-ink group-hover:text-owner'
                        }`}
                      >
                        {d.title}
                      </div>

                      <p className="mt-1 line-clamp-1 text-[11.5px] leading-relaxed text-muted">
                        {d.summary}
                      </p>
                    </div>

                    <IconArrowRight
                      size={15}
                      className={`mt-2 shrink-0 transition ${
                        isSelected ? 'text-owner-deep translate-x-0.5' : 'text-faint group-hover:text-body'
                      }`}
                    />
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Main Viewer */}
        <div>
          {docLoading || !activeDoc ? (
            <Skeleton className="h-[600px] rounded-card" />
          ) : (
            <div className="flex flex-col gap-4">
              {/* Document Overview Header Card */}
              <div className="rounded-card border border-line bg-surface p-6 shadow-xs">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-md bg-owner-soft px-2.5 py-0.5 tabular-nums text-[11px] font-bold text-owner-deep">
                    <IconTag size={12} />
                    {getDocTypeLabel(activeDoc.docType)}
                  </span>
                  <span className="rounded-md bg-chip px-2 py-0.5 text-[11px] font-medium text-body">
                    {activeDoc.targetAudience === 'OWNER'
                      ? t('legal.audience.forOwner', { defaultValue: 'Áp dụng cho Chủ trạm' })
                      : t('legal.audience.systemWide', { defaultValue: 'Toàn hệ thống' })}
                  </span>
                  <span className="rounded-md border border-line bg-canvas px-2 py-0.5 tabular-nums text-[11.5px] text-muted">
                    v{activeDoc.version}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-good-soft px-2 py-0.5 text-[10px] font-bold text-good-deep">
                    <span className="h-1.5 w-1.5 rounded-full bg-good" />
                    {t('legal.viewer.effective', { defaultValue: 'Hiệu lực' })}
                  </span>
                  <span className="text-[11.5px] text-ghost">
                    {t('legal.viewer.updatedAt', {
                      date: formatDateVn(activeDoc.updatedAt),
                      defaultValue: `Cập nhật: ${formatDateVn(activeDoc.updatedAt)}`,
                    })}
                  </span>
                </div>

                {activeDoc.eyebrow && (
                  <div className="text-[12px] font-medium text-owner">
                    {activeDoc.eyebrow}
                  </div>
                )}
                <h1 className="text-[23px] font-extrabold text-ink">{activeDoc.title}</h1>

                {activeDoc.summary && (
                  <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-owner-border bg-owner-soft/50 p-3.5 text-[13px] leading-relaxed text-owner-deep">
                    <IconInfoCircle size={16} className="mt-0.5 shrink-0 text-owner" />
                    <div>{activeDoc.summary}</div>
                  </div>
                )}
              </div>

              {/* In-Document Search Input */}
              <div className="flex items-center gap-2.5 rounded-xl border border-line bg-surface px-3.5 py-2 shadow-xs">
                <IconSearch size={16} className="text-muted shrink-0" />
                <input
                  type="text"
                  value={inDocSearch}
                  onChange={(e) => setInDocSearch(e.target.value)}
                  placeholder={t('legal.viewer.inDocSearchPlaceholder', {
                    defaultValue: 'Tìm từ khóa trong tài liệu này...',
                  })}
                  className="min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-muted"
                />
                {inDocSearch && (
                  <button
                    onClick={() => setInDocSearch('')}
                    className="rounded-md px-2 py-0.5 text-[11px] font-medium text-muted hover:bg-canvas cursor-pointer"
                  >
                    {t('legal.viewer.clearInDocSearch', { defaultValue: 'Xóa' })}
                  </button>
                )}
              </div>

              {/* Policy Markdown Viewer with Table of Contents */}
              <PolicyMarkdownViewer
                content={legalReaderContent(activeDoc.content)}
                searchQuery={inDocSearch}
                showToc={true}
                onCopySuccess={() =>
                  toast(
                    t('legal.viewer.copiedToast', {
                      defaultValue: 'Đã chép mã nguồn Markdown vào clipboard',
                    }),
                    'success',
                  )
                }
              />
            </div>
          )}
        </div>
      </div>
    </>
  );
}
