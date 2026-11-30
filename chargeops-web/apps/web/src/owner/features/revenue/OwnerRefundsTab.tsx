import { useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Button,
  Card,
  EmptyState,
  FilterTabs,
  IconAlertTriangle,
  IconCheckCircle,
  IconClock,
  CodeText,
  MetricCard,
  MetricStrip,
  Pagination,
  SearchInput,
  Skeleton,
  StatusPill,
  useToast,
  type FilterTab,
} from '@chargeops/ui';
import {
  useApi,
  formatDateVn,
  formatTimeVn,
  formatVnd,
  formatVndCompact,
  type OwnerRefund,
  type RefundStatus,
} from '@chargeops/api';
import { RefundAttemptsDrawer } from './RefundAttemptsDrawer';
import { OwnerRefundRetryModal } from './OwnerRefundRetryModal';

const PAGE_SIZE = 10;
type FilterKey = RefundStatus | 'all' | 'ACTION_REQUIRED';
const GRID = '124px 124px 1fr 1.1fr 1fr 1.1fr 0.8fr 1.2fr';

export function OwnerRefundsTab() {
  const { t } = useTranslation(['owner', 'common']);
  const api = useApi();
  const queryClient = useQueryClient();
  const toast = useToast();

  const [statusFilter, setStatusFilter] = useState<FilterKey>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [selectedRefund, setSelectedRefund] = useState<OwnerRefund | null>(null);
  const [retryRefund, setRetryRefund] = useState<OwnerRefund | null>(null);
  const [isAttemptsDrawerOpen, setIsAttemptsDrawerOpen] = useState(false);
  const [isRetryModalOpen, setIsRetryModalOpen] = useState(false);
  const [loadingAttemptsRefundId, setLoadingAttemptsRefundId] = useState<string | null>(null);

  // Dedicated Summary Query with 30s auto polling
  const summaryQuery = useQuery({
    queryKey: ['ownerRefunds', 'summary'],
    queryFn: () => api.ownerRefunds.summary(),
    refetchInterval: 30000,
  });

  // Paginated List Query
  const listQuery = useQuery({
    queryKey: [
      'ownerRefunds',
      'list',
      { status: statusFilter === 'ACTION_REQUIRED' ? 'PENDING' : statusFilter === 'all' ? undefined : statusFilter, page, pageSize: PAGE_SIZE },
    ],
    queryFn: () =>
      api.ownerRefunds.list({
        status: statusFilter === 'ACTION_REQUIRED' ? 'PENDING' : statusFilter === 'all' ? undefined : statusFilter,
        page,
        pageSize: PAGE_SIZE,
      }),
    placeholderData: keepPreviousData,
  });

  const s = summaryQuery.data;
  const data = listQuery.data;

  const handleOpenAttempts = async (r: OwnerRefund) => {
    setLoadingAttemptsRefundId(r.refundId);
    try {
      const detail = await api.ownerRefunds.get(r.refundId);
      setSelectedRefund(detail);
      setIsAttemptsDrawerOpen(true);
    } catch {
      toast(
        t('finance.attemptsDrawer.loadError', 'Không thể tải lịch sử hoàn tiền. Vui lòng thử lại.'),
        'error',
      );
    } finally {
      setLoadingAttemptsRefundId(null);
    }
  };

  const handleOpenRetry = (r: OwnerRefund) => {
    setRetryRefund(r);
    setIsRetryModalOpen(true);
  };

  const handleRetrySuccess = () => {
    queryClient.invalidateQueries({ queryKey: ['ownerRefunds'] });
    queryClient.invalidateQueries({ queryKey: ['ownerFinance'] });
  };

  const filterTabs: FilterTab<FilterKey>[] = [
    { key: 'all', label: t('finance.refunds.tabs.all', 'Tất cả hồ sơ') },
    { key: 'PENDING', label: t('finance.refunds.tabs.pending', 'Đang chờ xử lý (PENDING)') },
    { key: 'SUCCEEDED', label: t('finance.refunds.tabs.succeeded', 'Đã hoàn tất (SUCCEEDED)') },
    {
      key: 'ACTION_REQUIRED',
      label: t('finance.refunds.tabs.actionRequired', 'Cần Owner thử lại'),
      count: s && s.requiresOwnerActionCount > 0 ? s.requiresOwnerActionCount : undefined,
    },
  ];

  // Client search and filter for ACTION_REQUIRED
  const displayItems = useMemo(() => {
    if (!data?.items) return [];
    let items = data.items;
    if (statusFilter === 'ACTION_REQUIRED') {
      items = items.filter((r) => r.requiresOwnerAction);
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      items = items.filter(
        (r) =>
          r.refundId.toLowerCase().includes(q) ||
          r.bookingCode.toLowerCase().includes(q) ||
          r.bookingId.toLowerCase().includes(q) ||
          r.stationId.toLowerCase().includes(q),
      );
    }
    return items;
  }, [data?.items, statusFilter, search]);

  const total = search.trim() || statusFilter === 'ACTION_REQUIRED' ? displayItems.length : (data?.total ?? 0);

  return (
    <>
      {/* 1. Summary strip (same MetricStrip as the ledger tab and the Chargers screen) */}
      {s ? (
        <MetricStrip className="mb-5">
          <MetricCard
            label={t('finance.refunds.kpi.pending', 'Đang chờ xử lý')}
            value={String(s.totalPendingCount)}
            sub={`${t('finance.refunds.kpi.pendingNotice', 'Nghĩa vụ mở')} · ${formatVndCompact(s.pendingRefundAmountVnd)}`}
          />
          <MetricCard
            label={t('finance.refunds.kpi.succeeded', 'Đã hoàn tất')}
            value={String(s.totalSucceededCount)}
            sub={formatVndCompact(s.totalRefundAmountVnd)}
          />
          {/* Same cell markup as MetricCard; the count turns red only when the owner must act. */}
          <div className="bg-surface px-4 py-3">
            <div className="text-[12px] font-medium text-muted">
              {t('finance.refunds.kpi.actionRequired', 'Cần owner thử lại')}
            </div>
            <div
              className={`mt-0.5 text-[20px] font-semibold tabular-nums tracking-[-0.01em] ${s.requiresOwnerActionCount > 0 ? 'text-bad' : 'text-ink'}`}
            >
              {s.requiresOwnerActionCount}
            </div>
            <div className="mt-0.5 text-[12px] text-faint">
              <span className={s.requiresOwnerActionCount > 0 ? 'font-medium text-bad' : ''}>
                {s.requiresOwnerActionCount > 0
                  ? t('finance.refunds.kpi.needsIntervention', 'Cần can thiệp')
                  : t('finance.refunds.kpi.noErrors', 'Không có lỗi')}
              </span>
              {' · '}
              {s.totalFailedAttemptsCount} {t('finance.refunds.kpi.failedAttemptsSuffix', 'lần thử lỗi')}
            </div>
          </div>
          <MetricCard
            label={t('finance.refunds.kpi.totalAmount', 'Tổng tiền hoàn')}
            value={formatVndCompact(s.totalRefundAmountVnd)}
            sub={formatVnd(s.totalRefundAmountVnd)}
          />
        </MetricStrip>
      ) : (
        <Skeleton className="mb-5 h-[84px] rounded-card" />
      )}

      {/* 2. Controls & Search Toolbar */}
      <div className="mb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <FilterTabs
          tabs={filterTabs}
          active={statusFilter}
          onChange={(k) => {
            setPage(0);
            setStatusFilter(k);
          }}
          accent="brand"
        />

        <div className="w-full sm:w-[280px]">
          <SearchInput
            value={search}
            onChange={(val) => {
              setPage(0);
              setSearch(val);
            }}
            placeholder={t('finance.refunds.searchPlaceholder', 'Tìm mã refund, booking, trạm...')}
          />
        </div>
      </div>

      {/* 3. Table Card (single outline) */}
      <Card className="overflow-hidden">
        {listQuery.isLoading || !data ? (
          <div className="p-4 space-y-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-11 w-full rounded-lg" />
            ))}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <div className="min-w-[900px]">
                <div
                  className="grid bg-surface-2 px-4 py-3 text-[12px] font-medium text-muted border-b border-hairline"
                  style={{ gridTemplateColumns: GRID }}
                >
                  <span>{t('finance.refunds.table.cols.id', 'MÃ REFUND')}</span>
                  <span>{t('finance.refunds.table.cols.booking', 'ĐƠN ĐẶT CHỖ')}</span>
                  <span>{t('finance.refunds.table.cols.station', 'TRẠM SẠC')}</span>
                  <span>{t('finance.refunds.table.cols.reason', 'LÝ DO HOÀN')}</span>
                  <span className="text-right">{t('finance.refunds.table.cols.amount', 'SỐ TIỀN')}</span>
                  <span className="text-center">{t('finance.refunds.table.cols.status', 'TRẠNG THÁI')}</span>
                  <span className="text-center">{t('finance.refunds.table.cols.attempts', 'LẦN THỬ')}</span>
                  <span className="text-right">{t('finance.refunds.table.cols.actions', 'THAO TÁC')}</span>
                </div>

                {displayItems.length === 0 ? (
                  <EmptyState className="py-12">
                    {t('finance.refunds.table.empty', 'Không có khoản hoàn tiền nào khớp bộ lọc.')}
                  </EmptyState>
                ) : (
                  displayItems.map((r) => {
                    const isPending = r.status === 'PENDING';
                    const hasFailedAttempt = r.requiresOwnerAction
                      || Boolean(r.attempts && r.attempts.some((a) => a.status === 'FAILED'));
                    const attemptsCount = r.attempts?.length ? r.attempts.length : null;

                    return (
                      <div
                        key={r.refundId}
                        className="grid items-center border-b border-hairline px-4 py-3 text-[12.5px] font-medium transition-colors hover:bg-surface-2/60 group"
                        style={{ gridTemplateColumns: GRID }}
                      >
                        {/* Refund id + booking code: shortened, full value in title + copy button */}
                        <div className="min-w-0 pr-2">
                          <CodeText className="relative" value={r.refundId} tone="brand" />
                        </div>
                        <div className="min-w-0 pr-2">
                          <CodeText className="relative" value={r.bookingCode || r.bookingId} tone="ink" />
                        </div>

                        {/* Station */}
                        <div className="text-[12px] text-body truncate pr-2 tabular-nums">
                          #{r.stationId}
                        </div>

                        {/* Reason */}
                        <div>
                          <span className="inline-flex items-center rounded-full bg-line-3 px-2 py-0.5 text-[10.5px] font-semibold text-body">
                            {r.reason === 'VOLUNTARY_GRACE'
                              ? t('finance.refunds.reasons.voluntaryGrace', 'Ân hạn 10 phút')
                              : r.reason === 'STATION_UNAVAILABLE'
                              ? t('finance.refunds.reasons.stationUnavailable', 'Trạm không phục vụ')
                              : r.reason}
                          </span>
                        </div>

                        {/* Amount */}
                        <div className="text-right tabular-nums font-bold text-[13px] text-good">
                          +{formatVnd(r.amount)}
                        </div>

                        {/* Status */}
                        <div className="text-center">
                          {isPending ? (
                            r.requiresOwnerAction ? (
                              <StatusPill tone="bad" label={t('finance.refunds.statusPill.actionRequired', 'Cần thử lại')} />
                            ) : (
                              <StatusPill tone="warn" label={t('finance.refunds.tabs.pending', 'Chờ xử lý')} />
                            )
                          ) : (
                            <StatusPill tone="good" label={t('finance.refunds.tabs.succeeded', 'Đã hoàn tất')} />
                          )}
                        </div>

                        {/* Attempts count */}
                        <div className="text-center">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11.5px] tabular-nums font-bold ${
                              hasFailedAttempt
                                ? 'bg-bad-soft text-bad border border-bad/30'
                                : 'bg-surface-2 text-muted border border-hairline'
                            }`}
                          >
                            {attemptsCount === null ? '—' : `x${attemptsCount}`}
                          </span>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center justify-end gap-1.5">
                          {r.requiresOwnerAction && (
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => handleOpenRetry(r)}
                              className="h-7 px-2 text-[11px] font-semibold border-bad/30 text-bad hover:bg-bad-soft/30"
                            >
                              {t('finance.refunds.table.retryBtn', 'Thử lại')}
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleOpenAttempts(r)}
                            disabled={loadingAttemptsRefundId === r.refundId}
                            className="h-7 px-2 text-[11px] font-semibold text-muted hover:text-ink rounded-lg"
                          >
                            {loadingAttemptsRefundId === r.refundId
                              ? t('common:loading', 'Đang tải...')
                              : t('finance.refunds.table.historyBtn', 'Lịch sử')}
                          </Button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <div className="border-t border-hairline px-4 py-2.5 flex items-center justify-between">
              <span className="text-[11.5px] text-faint">
                {t('common:total', 'Tổng số')}: <strong className="text-ink font-semibold">{total}</strong> {t('finance.refunds.table.recordsUnit', 'hồ sơ')}
              </span>
              <Pagination page={page} pageSize={PAGE_SIZE} total={total} onPage={setPage} />
            </div>
          </>
        )}
      </Card>

      {/* Drawers & Modals */}
      <RefundAttemptsDrawer
        open={isAttemptsDrawerOpen}
        refund={selectedRefund}
        onClose={() => {
          setIsAttemptsDrawerOpen(false);
          setSelectedRefund(null);
        }}
        onOpenRetry={handleOpenRetry}
      />

      <OwnerRefundRetryModal
        open={isRetryModalOpen}
        refund={retryRefund}
        onClose={() => {
          setIsRetryModalOpen(false);
          setRetryRefund(null);
        }}
        onSuccess={handleRetrySuccess}
      />
    </>
  );
}
