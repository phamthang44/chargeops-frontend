import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import {
  BOOKING_STATUS,
  formatDateVn,
  formatTimeVn,
  useApi,
} from '@chargeops/api';
import {
  Button,
  Card,
  CodeText,
  DateTimeInput,
  EmptyState,
  IconArrowRight,
  IconRefreshCw,
  PageHeader,
  Pagination,
  Select,
  Skeleton,
  StatusPill,
} from '@chargeops/ui';
import { ApiErrorState } from '../../shared/components/ApiErrorState';
import { useStaffStation } from '../context/StaffStationContext';
import { useStaffEquipment } from '../hooks/useStaffEquipment';

const PAGE_SIZE = 20;
/** Mã · Thời gian · Tài xế · [SĐT] · Cổng · Trạng thái */
const GRID_WITH_PHONE = 'minmax(130px,0.9fr) 1.3fr 1.1fr 0.85fr 1fr 0.9fr';
const GRID_NO_PHONE = 'minmax(130px,0.9fr) 1.3fr 1.2fr 1fr 0.9fr';

/**
 * BKG-048 operational bookings, scoped to the assigned station and filtered by
 * connector / time window (Ops-05). Read-only: the DTO carries neither money
 * fields nor `driverPhone` (zero-leakage contract), and there is no plate data
 * anywhere yet — so the phone cell is a placeholder and the plate column is
 * omitted entirely instead of shipping an always-empty column. Contacting a
 * driver belongs in a dedicated flow, not in this list.
 */
export function StaffBookings() {
  const { t } = useTranslation('staff');
  const api = useApi();
  const { selectedStationId, currentStation } = useStaffStation();
  const stationId = selectedStationId || '';
  const equipment = useStaffEquipment(selectedStationId || undefined);

  const [connectorId, setConnectorId] = useState('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(0);

  // Any filter change collapses the paging window back to the first page.
  useEffect(() => {
    setPage(0);
  }, [connectorId, from, to, stationId]);

  const params = useMemo(() => {
    const p: { connectorId?: string; from?: string; to?: string; page: number; size: number } = {
      page,
      size: PAGE_SIZE,
    };
    if (connectorId !== 'all') p.connectorId = connectorId;
    if (from) p.from = new Date(from).toISOString();
    if (to) p.to = new Date(to).toISOString();
    return p;
  }, [connectorId, from, to, page]);

  const bookingsQ = useQuery({
    queryKey: ['staff', 'bookings', stationId, params],
    queryFn: () => api.staffOperations.listBookings(stationId, params),
    enabled: Boolean(stationId),
    placeholderData: (prev) => prev,
  });

  const connectorOptions = useMemo(
    () => [
      { value: 'all', label: t('bookings.filter.allConnectors') },
      ...equipment.connectors.map((c) => ({
        value: c.id,
        label: c.code || c.id,
      })),
    ],
    [equipment.connectors, t],
  );

  const rows = bookingsQ.data?.items ?? [];
  const total = bookingsQ.data?.total ?? 0;
  const isFiltered = connectorId !== 'all' || Boolean(from || to);
  const phoneOf = (b: (typeof rows)[number]) =>
    (b as { driverPhone?: string | null }).driverPhone?.trim() || '';
  const hasAnyPhone = rows.some((b) => Boolean(phoneOf(b)));
  const gridCols = hasAnyPhone ? GRID_WITH_PHONE : GRID_NO_PHONE;

  const resetFilters = () => {
    setConnectorId('all');
    setFrom('');
    setTo('');
  };

  return (
    <>
      <PageHeader
        title={t('bookings.title')}
        subtitle={
          currentStation
            ? t('bookings.subtitle', { station: currentStation.name })
            : t('bookings.subtitleFallback')
        }
      />

      <section
        aria-label={t('bookings.filter.eyebrow')}
        className="mb-4 rounded-card border border-line bg-surface p-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-baseline gap-1.5" role="status">
            <span className="sr-only">{t('bookings.filter.resultCount', { count: total })}</span>
            <span className="text-[15px] font-semibold tabular-nums text-ink" aria-hidden="true">
              {total}
            </span>
            <span className="text-[12px] text-muted" aria-hidden="true">
              {t('bookings.filter.countNoun')}
            </span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={resetFilters}
            disabled={!isFiltered}
            icon={<IconRefreshCw size={13} />}
          >
            {t('bookings.filter.reset')}
          </Button>
        </div>

        {/* Controls — connector · range with directional cue */}
        <div className="mt-3 flex flex-wrap items-start gap-3">
          <div className="w-full sm:w-52">
            <div className="mb-1.5 text-[12px] font-semibold text-body">
              {t('bookings.filter.connector')}
            </div>
            <Select
              value={connectorId}
              onChange={setConnectorId}
              options={connectorOptions}
              accent="owner"
              aria-label={t('bookings.filter.connector')}
            />
          </div>

          <div className="flex w-full flex-wrap items-start gap-x-3 gap-y-3 sm:flex-1">
            <div className="w-full min-w-0 sm:w-auto sm:min-w-[176px] sm:flex-1">
              <DateTimeInput
                label={t('bookings.filter.from')}
                value={from}
                onChange={setFrom}
                accent="owner"
                showEmptyHint={false}
              />
            </div>
            <div className="mt-[37px] hidden shrink-0 sm:block" aria-hidden="true">
              <IconArrowRight size={14} className="text-faint" />
            </div>
            <div className="w-full min-w-0 sm:w-auto sm:min-w-[176px] sm:flex-1">
              <DateTimeInput
                label={t('bookings.filter.to')}
                value={to}
                onChange={setTo}
                accent="owner"
                showEmptyHint={false}
              />
            </div>
          </div>
        </div>
      </section>

      {bookingsQ.error ? (
        <ApiErrorState
          error={bookingsQ.error}
          eyebrow={t('bookings.error.eyebrow', { defaultValue: 'Lịch đặt chỗ' })}
          title={t('bookings.error.title', { defaultValue: 'Không thể tải danh sách lịch đặt chỗ' })}
          onRetry={() => bookingsQ.refetch()}
          isRetrying={bookingsQ.isFetching}
        />
      ) : bookingsQ.isLoading ? (
        <Skeleton className="h-[380px] rounded-card" />
      ) : (
        <Card className="overflow-x-auto p-0">
          <div className={hasAnyPhone ? 'min-w-[860px]' : 'min-w-[720px]'}>
            <div
              className="grid bg-surface-2 px-4 py-[11px] text-[12px] font-medium text-muted"
              style={{ gridTemplateColumns: gridCols }}
            >
              <span>{t('bookings.table.cols.id')}</span>
              <span>{t('bookings.table.cols.time')}</span>
              <span>{t('bookings.table.cols.driver')}</span>
              {hasAnyPhone && <span>{t('bookings.table.cols.phone')}</span>}
              <span>{t('bookings.table.cols.connector')}</span>
              <span className="text-center">{t('bookings.table.cols.status')}</span>
            </div>

            {rows.length === 0 ? (
              <EmptyState>{t('bookings.emptyState')}</EmptyState>
            ) : (
              rows.map((b) => {
                const meta = BOOKING_STATUS[b.status] ?? { label: b.status, tone: 'neutral' as const };
                const phone = phoneOf(b);
                return (
                  <div
                    key={b.bookingId}
                    className="grid items-center border-b border-hairline px-4 py-3 text-[12.5px] font-medium last:border-b-0 hover:bg-row-hover"
                    style={{ gridTemplateColumns: gridCols }}
                  >
                    <div className="min-w-0">
                      <CodeText value={b.bookingCode || b.bookingId} tone="brand" />
                    </div>
                    <span className="text-muted">
                      {formatDateVn(b.startAt)} · {formatTimeVn(b.startAt)}–{formatTimeVn(b.endAt)}
                    </span>
                    <span className="truncate font-semibold">{b.driverDisplayName || '—'}</span>
                    {hasAnyPhone && (
                      <span className="tabular-nums text-muted">
                        {phone || t('bookings.table.noData')}
                      </span>
                    )}
                    <span className="text-muted">{b.connectorCode || b.connectorId}</span>
                    <span className="text-center">
                      <StatusPill tone={meta.tone} label={meta.label} />
                    </span>
                  </div>
                );
              })
            )}
          </div>

          <Pagination page={page} pageSize={PAGE_SIZE} total={total} onPage={setPage} />
        </Card>
      )}
    </>
  );
}
