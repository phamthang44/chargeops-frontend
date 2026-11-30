import { useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Button,
  Card,
  CodeText,
  EmptyState,
  FilterTabs,
  IconCalendar,
  IconClock,
  MetricCard,
  MetricStrip,
  Pagination,
  SearchInput,
  Skeleton,
  StatusPill,
  type FilterTab,
} from '@chargeops/ui';
import {
  formatDateTimeVn,
  formatVnd,
  formatVndCompact,
  useApi,
  type RefundDetail,
  type RefundStatus,
} from '@chargeops/api';
import { RefundExecutionDrawer } from './RefundExecutionDrawer';

const PAGE_SIZE = 10;
type FilterKey = RefundStatus | 'all';
type DateFilterKey = 'all' | 'today' | '7days' | '30days';
const GRID = '1.1fr 1.3fr 1.2fr 1.2fr 1.1fr 1fr 1.15fr 1.1fr';

export function RefundQueueTab() {
  const { t } = useTranslation('admin');
  const api = useApi();
  const queryClient = useQueryClient();

  const [statusFilter, setStatusFilter] = useState<FilterKey>('all');
  const [dateFilter, setDateFilter] = useState<DateFilterKey>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [selectedRefund, setSelectedRefund] = useState<RefundDetail | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const summaryQuery = useQuery({
    queryKey: ['refunds', 'summary'],
    queryFn: () => api.refunds.summary(),
    enabled: Boolean(api.refunds),
  });

  const listQuery = useQuery({
    queryKey: ['refunds', 'list', { status: statusFilter, search, page }],
    queryFn: () =>
      api.refunds.list({
        status: statusFilter,
        search: search.trim() || undefined,
        page,
        pageSize: PAGE_SIZE,
      }),
    enabled: Boolean(api.refunds),
    placeholderData: keepPreviousData,
  });

  const handleOpenDrawer = (refund: RefundDetail) => {
    setSelectedRefund(refund);
    setIsDrawerOpen(true);
  };

  const handleCloseDrawer = () => {
    setIsDrawerOpen(false);
    setSelectedRefund(null);
  };

  const handleSuccessExecution = () => {
    queryClient.invalidateQueries({ queryKey: ['refunds'] });
    queryClient.invalidateQueries({ queryKey: ['transactions'] });
  };

  const filterTabs: FilterTab<FilterKey>[] = [
    { key: 'all', label: t('refunds.tabs.all', 'Tất cả hồ sơ') },
    { key: 'PENDING', label: t('refunds.tabs.pending', 'Đang chờ xử lý (PENDING)') },
    { key: 'SUCCEEDED', label: t('refunds.tabs.succeeded', 'Đã hoàn tất (SUCCEEDED)') },
  ];

  const s = summaryQuery.data;
  const data = listQuery.data;

  // Filter by date range (all, today, 7days, 30days) and sort by Exception Queue priority
  const displayItems = useMemo(() => {
    if (!data?.items) return [];
    let items = data.items;
    if (dateFilter !== 'all') {
      const now = new Date();
      items = items.filter((r) => {
        const decisionTime = r.decisionAt || r.completedAt;
        if (!decisionTime) return true;
        const d = new Date(decisionTime);
        if (isNaN(d.getTime())) return true;
        if (dateFilter === 'today') {
          return d.toDateString() === now.toDateString();
        }
        if (dateFilter === '7days') {
          return now.getTime() - d.getTime() <= 7 * 24 * 60 * 60 * 1000;
        }
        if (dateFilter === '30days') {
          return now.getTime() - d.getTime() <= 30 * 24 * 60 * 60 * 1000;
        }
        return true;
      });
    }

    // Exception Queue Priority:
    // 1. Items needing owner intervention (requiresOwnerAction or failed attempt)
    // 2. Other pending items (auto-processing or owner-required)
    // 3. Completed (SUCCEEDED) items
    // Within same priority, newest decisionAt first
    return [...items].sort((a, b) => {
      const aNeedsAction = a.status === 'PENDING' && ((a.requiresOwnerAction ?? a.requiresAdminAction) || (a.attempts && a.attempts.some((att) => att.status === 'FAILED')));
      const bNeedsAction = b.status === 'PENDING' && ((b.requiresOwnerAction ?? b.requiresAdminAction) || (b.attempts && b.attempts.some((att) => att.status === 'FAILED')));
      if (aNeedsAction && !bNeedsAction) return -1;
      if (!aNeedsAction && bNeedsAction) return 1;

      const aPending = a.status === 'PENDING';
      const bPending = b.status === 'PENDING';
      if (aPending && !bPending) return -1;
      if (!aPending && bPending) return 1;

      const aTime = new Date(a.decisionAt || a.completedAt || 0).getTime();
      const bTime = new Date(b.decisionAt || b.completedAt || 0).getTime();
      return bTime - aTime;
    });
  }, [data?.items, dateFilter]);

  const total = dateFilter !== 'all' ? displayItems.length : (data?.total ?? 0);

  const getReasonLabel = (reason: string) => {
    switch (reason) {
      case 'VOLUNTARY_GRACE':
        return {
          label: t('refunds.reasons.VOLUNTARY_GRACE', 'Ân hạn 10 phút'),
          tone: 'good' as const,
        };
      case 'STATION_FAILURE':
        return {
          label: t('refunds.reasons.STATION_FAILURE', 'Sự cố trạm sạc'),
          tone: 'bad' as const,
        };
      case 'EXCESS_PAYMENT':
        return {
          label: t('refunds.reasons.EXCESS_PAYMENT', 'Thanh toán thừa'),
          tone: 'brand' as const,
        };
      default:
        return {
          label: reason,
          tone: 'neutral' as const,
        };
    }
  };

  const failedAttemptsCount = useMemo(() => {
    if (!data?.items) return 0;
    return data.items.filter(
      (r) => r.status === 'PENDING' && ((r.requiresOwnerAction ?? r.requiresAdminAction) || r.attempts?.some((a) => a.status === 'FAILED'))
    ).length;
  }, [data?.items]);

  return (
    <>
      {/* 1. Summary Strip */}
      {s ? (
        <MetricStrip className="mb-4">
          <MetricCard
            label={t('refunds.kpi.pending', 'Đang chờ xử lý')}
            value={s.totalPendingAmountVnd > 0 ? formatVndCompact(s.totalPendingAmountVnd) : String(s.totalPendingCount)}
            sub={
              s.totalPendingCount > 0
                ? t('refunds.kpi.pendingDelta', {
                    count: s.totalPendingCount,
                    defaultValue: `${s.totalPendingCount} khoản mở nghĩa vụ`,
                  })
                : t('refunds.kpi.pendingCountLabel', 'Không có khoản tồn đọng')
            }
          />
          <MetricCard
            label={t('refunds.kpi.succeeded', 'Đã hoàn tất')}
            value={s.totalSucceededAmountVnd > 0 ? formatVndCompact(s.totalSucceededAmountVnd) : String(s.totalSucceededCount)}
            sub={
              s.totalSucceededAmountVnd > 0
                ? t('refunds.kpi.succeededDelta', {
                    count: s.totalSucceededCount,
                    defaultValue: `${s.totalSucceededCount} hoàn tất`,
                  })
                : t('refunds.kpi.succeededCountLabel', 'Đã xử lý thành công')
            }
          />
          <MetricCard
            label={t('refunds.kpi.total', 'Tổng nghĩa vụ hoàn')}
            value={
              s.totalPendingAmountVnd + s.totalSucceededAmountVnd > 0
                ? formatVndCompact(s.totalPendingAmountVnd + s.totalSucceededAmountVnd)
                : String(s.totalPendingCount + s.totalSucceededCount)
            }
            sub={t('refunds.kpi.totalDelta', {
              count: s.totalPendingCount + s.totalSucceededCount,
              defaultValue: `${s.totalPendingCount + s.totalSucceededCount} tổng số hồ sơ`,
            })}
          />
          <MetricCard
            label={t('refunds.kpi.actionRequired', 'Cần can thiệp')}
            value={String(failedAttemptsCount)}
            sub={
              failedAttemptsCount > 0
                ? t('refunds.kpi.actionRequiredDelta', {
                    count: failedAttemptsCount,
                    defaultValue: `${failedAttemptsCount} lần thử thất bại`,
                  })
                : t('refunds.kpi.actionRequiredZero', 'Không có lỗi tồn đọng')
            }
          />
        </MetricStrip>
      ) : (
        <Skeleton className="mb-4 h-[78px] w-full rounded-card" />
      )}

      {/* 2. Controls & Search Toolbar */}
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <FilterTabs
          tabs={filterTabs}
          active={statusFilter}
          onChange={(k) => {
            setPage(0);
            setStatusFilter(k);
          }}
          accent="brand"
        />

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Quick Date Range Filter */}
          <div className="flex items-center gap-1 rounded-card border border-line bg-surface p-1">
            <span className="flex items-center gap-1 pl-2 pr-1 text-[11px] font-semibold text-faint">
              <IconCalendar size={13} />
            </span>
            {(
              [
                { key: 'all', label: 'Tất cả' },
                { key: 'today', label: 'Hôm nay' },
                { key: '7days', label: '7 ngày' },
                { key: '30days', label: '30 ngày' },
              ] as const
            ).map((df) => (
              <button
                key={df.key}
                type="button"
                onClick={() => {
                  setPage(0);
                  setDateFilter(df.key);
                }}
                className={`rounded-ctl px-2.5 py-1 text-[11px] font-semibold transition-all ${
                  dateFilter === df.key
                    ? 'bg-brand text-white'
                    : 'text-muted hover:text-body hover:bg-surface-2'
                }`}
              >
                {df.label}
              </button>
            ))}
          </div>

          <div className="w-full sm:w-[260px]">
            <SearchInput
              value={search}
              onChange={(val) => {
                setPage(0);
                setSearch(val);
              }}
              placeholder={t('refunds.searchPlaceholder', 'Tìm mã refund, booking, tài xế…')}
            />
          </div>
        </div>
      </div>

      {/* 3. Table Card (single border) */}
      <Card className="overflow-hidden">
        {listQuery.isLoading || !data ? (
          <div className="p-4 space-y-2.5">
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={i} className="h-12 w-full rounded-ctl" />
            ))}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <div className="min-w-[920px]">
                {/* Header */}
                <div
                  className="grid border-b border-line bg-surface-2 px-4 py-3 text-[12px] font-medium text-muted"
                  style={{ gridTemplateColumns: GRID }}
                >
                  <span>{t('refunds.table.cols.id', 'Mã hoàn tiền')}</span>
                  <span>{t('refunds.table.cols.booking', 'Đơn đặt chỗ')}</span>
                  <span>{t('refunds.table.cols.station', 'Trạm sạc')}</span>
                  <span>{t('refunds.table.cols.reason', 'Lý do hoàn')}</span>
                  <span className="text-right">{t('refunds.table.cols.amount', 'Số tiền')}</span>
                  <span className="text-center">{t('refunds.table.cols.status', 'Trạng thái')}</span>
                  <span>{t('refunds.table.cols.date', 'Ngày phát sinh')}</span>
                  <span className="text-right">{t('refunds.table.cols.actions', 'Thao tác')}</span>
                </div>

                {/* Rows */}
                {displayItems.length === 0 ? (
                  <EmptyState>{t('refunds.table.empty', 'Không có khoản hoàn tiền nào khớp với bộ lọc.')}</EmptyState>
                ) : (
                  displayItems.map((r) => {
                    const reasonInfo = getReasonLabel(r.reason);
                    const isPending = r.status === 'PENDING';
                    const refundKey = r.refundId || r.id;
                    const isGrace = r.reason === 'VOLUNTARY_GRACE';
                    const hasFailedAttempt = Boolean(r.attempts && r.attempts.some((a) => a.status === 'FAILED'));
                    const needsOwnerAction = Boolean((r.requiresOwnerAction ?? r.requiresAdminAction) || hasFailedAttempt);
                    const isAutoProcessing = isPending && isGrace && !needsOwnerAction && (r.executionPolicy === 'AUTO_FIRST_ATTEMPT' || !r.executionPolicy);

                    return (
                      <div
                        key={refundKey}
                        className="group grid items-center border-b border-hairline px-4 py-3 text-[12.5px] font-medium transition-colors hover:bg-row-hover"
                        style={{ gridTemplateColumns: GRID }}
                      >
                        {/* ID + Copy */}
                        <div className="flex items-center gap-1.5 min-w-0">
                          <CodeText value={refundKey} tone="brand" />
                          {r.attempts && r.attempts.length > 0 && (
                            <span
                              className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-medium ${
                                hasFailedAttempt ? 'bg-bad-soft text-bad font-semibold' : 'bg-chip text-muted'
                              }`}
                              title={t('refunds.table.attemptsTitle', {
                                count: r.attempts.length,
                                defaultValue: `${r.attempts.length} lần thử`,
                              })}
                            >
                              x{r.attempts.length}
                            </span>
                          )}
                        </div>

                        {/* Booking Code & Driver */}
                        <div className="min-w-0">
                          <div className="min-w-0">
                            <CodeText value={r.bookingCode || r.bookingId} tone="ink" />
                          </div>
                          <div className="text-[11px] text-muted truncate">
                            {r.driverName || '—'}
                          </div>
                        </div>

                        {/* Station Name */}
                        <div className="truncate text-body text-[12px] font-medium pr-2">
                          {r.stationName || '—'}
                        </div>

                        {/* Reason Chip */}
                        <div>
                          <StatusPill tone={reasonInfo.tone} label={reasonInfo.label} />
                        </div>

                        {/* Amount */}
                        <div className="text-right tabular-nums font-semibold text-good text-[13px]">
                          +{formatVnd(r.amount)}
                        </div>

                        {/* Status */}
                        <div className="text-center flex flex-col items-center gap-0.5">
                          {isPending ? (
                            needsOwnerAction ? (
                              <>
                                <StatusPill tone="bad" label={t('refunds.status.actionRequired', 'Cần can thiệp')} />
                                <span className="text-[11.5px] text-muted">
                                  {hasFailedAttempt
                                    ? t('refunds.status.failedAttemptSub', 'Lỗi lần thử')
                                    : t('refunds.status.adminRequiredSub', 'Admin đối soát')}
                                </span>
                              </>
                            ) : isAutoProcessing ? (
                              <>
                                <StatusPill tone="brand" label={t('refunds.status.autoProcessing', 'Tự động xử lý')} />
                                <span className="text-[11.5px] text-muted">
                                  {t('refunds.status.autoProcessingSub', 'Hệ thống đang chạy')}
                                </span>
                              </>
                            ) : (
                              <StatusPill tone="warn" label={t('refunds.status.pendingSub', 'Chờ xử lý')} />
                            )
                          ) : (
                            <StatusPill tone="good" label={t('refunds.status.succeededSub', 'Đã hoàn tất')} />
                          )}
                        </div>

                        {/* Date & Time */}
                        <div className="flex items-center gap-1.5 text-[12px] text-body tabular-nums">
                          <IconClock size={12} className="shrink-0 text-faint" />
                          <span>{formatDateTimeVn(r.decisionAt)}</span>
                        </div>

                        {/* Actions */}
                        <div className="flex justify-end">
                          {isPending ? (
                            needsOwnerAction ? (
                              <Button
                                size="sm"
                                variant="danger-soft"
                                onClick={() => handleOpenDrawer(r)}
                              >
                                {t('refunds.table.retryBtn', 'Thử lại / Can thiệp')}
                              </Button>
                            ) : isAutoProcessing ? (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleOpenDrawer(r)}
                                className="text-brand"
                              >
                                {t('refunds.table.viewDetailBtn', 'Xem chi tiết')}
                              </Button>
                            ) : (
                              <Button
                                size="sm"
                                variant="primary"
                                onClick={() => handleOpenDrawer(r)}
                              >
                                {t('refunds.table.processBtn', 'Xử lý hoàn')}
                              </Button>
                            )
                          ) : (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleOpenDrawer(r)}
                            >
                              {t('refunds.table.viewDetailBtn', 'Xem chi tiết')}
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <div className="border-t border-line bg-surface-2 px-2.5 py-2">
              <Pagination page={page} pageSize={PAGE_SIZE} total={total} onPage={setPage} />
            </div>
          </>
        )}
      </Card>

      {/* 4. Execution Drawer */}
      <RefundExecutionDrawer
        open={isDrawerOpen}
        refund={selectedRefund}
        onClose={handleCloseDrawer}
        onSuccess={handleSuccessExecution}
      />
    </>
  );
}

