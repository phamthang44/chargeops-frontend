import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  formatDateTimeVn,
  formatTimeVn,
  useApi,
  type StaffDashboardBookingView,
  type StaffDashboardTicketView,
} from '@chargeops/api';
import {
  Button,
  Card,
  CodeText,
  EmptyState,
  FilterTabs,
  IconArrowRight,
  IconCalendar,
  IconChevronLeft,
  IconChevronRight,
  IconClock,
  IconLifebuoy,
  IconPin,
  IconRefreshCw,
  IconUsers,
  IconWrench,
  MetricCard,
  MetricStrip,
  Skeleton,
  StatusPill,
  type PillTone,
} from '@chargeops/ui';
import { ApiErrorState } from '../../shared/components/ApiErrorState';
import { useStaffStation } from '../context/StaffStationContext';

const PAGE_SIZE = 5;
const POLL_INTERVAL = () =>
  typeof document !== 'undefined' && document.visibilityState === 'visible' ? 30_000 : false;

function formatTime(value?: string | null) {
  return value ? formatTimeVn(value) : '—';
}

function formatDateTime(value?: string | null) {
  return value ? formatDateTimeVn(value) : '—';
}

export function Dashboard() {
  const { t } = useTranslation('staffDashboard');
  const api = useApi();
  const navigate = useNavigate();
  const { selectedStationId, currentStation } = useStaffStation();
  const [bookingView, setBookingView] = useState<StaffDashboardBookingView>('UPCOMING');
  const [ticketView, setTicketView] = useState<StaffDashboardTicketView>('UNCLAIMED');
  const [bookingPage, setBookingPage] = useState(1);
  const [equipmentPage, setEquipmentPage] = useState(1);
  const [ticketPage, setTicketPage] = useState(1);
  const stationId = selectedStationId;

  const summary = useQuery({
    queryKey: ['staff-dashboard', 'summary', stationId],
    queryFn: () => api.dashboard.staffSummary(stationId!),
    enabled: Boolean(stationId),
    refetchInterval: POLL_INTERVAL,
    refetchOnWindowFocus: true,
  });

  const bookings = useQuery({
    queryKey: ['staff-dashboard', 'bookings', stationId, bookingView, bookingPage],
    queryFn: () => api.dashboard.staffBookings(stationId!, bookingView, bookingPage, PAGE_SIZE),
    enabled: Boolean(stationId),
    refetchInterval: POLL_INTERVAL,
    refetchOnWindowFocus: true,
  });

  const equipment = useQuery({
    queryKey: ['staff-dashboard', 'equipment', stationId, equipmentPage],
    queryFn: () => api.dashboard.staffEquipment(stationId!, equipmentPage, PAGE_SIZE),
    enabled: Boolean(stationId),
    refetchInterval: POLL_INTERVAL,
    refetchOnWindowFocus: true,
  });

  const tickets = useQuery({
    queryKey: ['staff-dashboard', 'tickets', stationId, ticketView, ticketPage],
    queryFn: () => api.dashboard.staffTickets(stationId!, ticketView, ticketPage, PAGE_SIZE),
    enabled: Boolean(stationId),
    refetchInterval: POLL_INTERVAL,
    refetchOnWindowFocus: true,
  });

  const refresh = () => {
    void Promise.all([summary.refetch(), bookings.refetch(), equipment.refetch(), tickets.refetch()]);
  };
  const isRefreshing = [summary, bookings, equipment, tickets].some((query) => query.isFetching);

  const stationName = summary.data?.stationName || currentStation?.name || t('title');
  const stationAddress = summary.data?.address || currentStation?.address || t('stationAddressUnavailable');
  const operationalStatus = summary.data?.operationalStatus || currentStation?.operationalStatus;

  const statusLabel = (value: string) =>
    t(`status.${value}`, { defaultValue: value.replaceAll('_', ' ') });

  return (
    <div className="space-y-5 pb-8">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="text-[12.5px] font-medium text-muted">{t('title')}</div>
          <h1 className="mt-0.5 text-[22px] font-bold tracking-[-0.01em] text-ink">{stationName}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] text-muted">
            <span className="inline-flex min-w-0 items-center gap-1.5">
              <IconPin size={14} className="shrink-0" />
              <span className="truncate">{stationAddress}</span>
            </span>
            {operationalStatus && (
              <StatusPill tone={statusTone(operationalStatus)} label={statusLabel(operationalStatus)} />
            )}
            {summary.data?.generatedAt && (
              <span className="tabular-nums text-[12.5px] text-muted">
                · {t('updatedAt', { time: formatTime(summary.data.generatedAt) })}
              </span>
            )}
          </div>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={refresh}
          disabled={isRefreshing}
          icon={<IconRefreshCw size={13} className={isRefreshing ? 'animate-spin' : ''} />}
        >
          {isRefreshing ? t('refreshing') : t('refresh')}
        </Button>
      </header>

      {!stationId ? (
        <Card className="p-0">
          <EmptyState title={t('states.noStation')} />
        </Card>
      ) : (
        <>
          <section aria-label={t('kpi.section')}>
            {summary.isLoading ? (
              <Skeleton className="h-[78px] w-full rounded-card" />
            ) : summary.error ? (
              <ApiErrorState
                error={summary.error}
                compact
                title={t('states.summaryError')}
                onRetry={() => void summary.refetch()}
                isRetrying={summary.isFetching}
              />
            ) : (
              <MetricStrip>
                <MetricCard
                  label={t('kpi.bookingsToday')}
                  value={String(summary.data?.bookingsToday ?? 0)}
                  sub={t('kpi.bookingsTodayHint')}
                />
                <MetricCard
                  label={t('kpi.chargingNow')}
                  value={String(summary.data?.chargingBookings ?? 0)}
                  sub={t('kpi.chargingNowHint')}
                />
                <MetricCard
                  label={t('kpi.availableConnectors')}
                  value={String(summary.data?.availableConnectors ?? 0)}
                  sub={t('kpi.availableConnectorsHint')}
                />
                <MetricCard
                  label={t('kpi.unclaimedTickets')}
                  value={String(summary.data?.unclaimedTickets ?? 0)}
                  sub={t('kpi.unclaimedTicketsHint')}
                />
              </MetricStrip>
            )}
          </section>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
            {/* Upcoming and in-progress bookings */}
            <Card className="overflow-hidden p-0 xl:col-span-6" role="region" aria-labelledby="staff-bookings-title">
              <PanelHeader
                id="staff-bookings-title"
                title={t('bookings.title')}
                actionLabel={t('bookings.all')}
                onAction={() => navigate('../bookings')}
                icon={<IconCalendar size={16} className="text-brand" />}
              />

              <div className="border-b border-hairline px-4 py-2">
                <FilterTabs
                  active={bookingView}
                  tabs={[
                    { key: 'UPCOMING', label: t('bookings.upcoming') },
                    { key: 'CHARGING', label: t('bookings.charging') },
                  ]}
                  onChange={(val) => {
                    setBookingView(val);
                    setBookingPage(1);
                  }}
                />
              </div>

              {bookings.isLoading ? (
                <ListSkeleton />
              ) : bookings.error ? (
                <div className="p-4">
                  <ApiErrorState
                    error={bookings.error}
                    compact
                    title={t('states.bookingsError')}
                    onRetry={() => void bookings.refetch()}
                    isRetrying={bookings.isFetching}
                  />
                </div>
              ) : bookings.data?.items.length ? (
                <div className="divide-y divide-hairline">
                  {bookings.data.items.map((booking) => (
                    <button
                      key={booking.bookingId}
                      type="button"
                      onClick={() => navigate('../bookings')}
                      className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-row-hover"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1.5 tabular-nums text-[12.5px] font-medium text-ink">
                            <IconClock size={13} className="shrink-0 text-muted" />
                            {formatTime(booking.startAt)}–{formatTime(booking.endAt)}
                          </span>
                          <StatusPill tone={statusTone(booking.status)} label={statusLabel(booking.status)} />
                        </div>

                        <p className="mt-1 truncate text-[13.5px] font-semibold text-ink">
                          {booking.driverDisplayName}
                          <span className="ml-1.5 font-normal tabular-nums text-[12.5px] text-muted">
                            · {booking.connectorCode}
                          </span>
                        </p>

                        {bookingView === 'CHARGING' && (
                          <p className="mt-0.5 text-[12px] text-muted">
                            {t('bookings.startedAt', { time: formatTime(booking.chargingStartedAt) })}
                          </p>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <CodeText
                          value={booking.bookingCode || booking.bookingId}
                          copyable={false}
                          tone="ink"
                        />
                        <IconChevronRight size={14} className="text-faint" />
                      </div>
                    </button>
                  ))}
                </div>
              ) : (
                <EmptyState
                  title={t(bookingView === 'UPCOMING' ? 'bookings.emptyUpcoming' : 'bookings.emptyCharging')}
                />
              )}

              {(bookings.data?.totalPages ?? 0) > 1 && (
                <div className="border-t border-hairline px-4 py-2.5">
                  <PaginationBar
                    page={bookings.data?.page ?? bookingPage}
                    pages={bookings.data?.totalPages ?? 0}
                    onChange={setBookingPage}
                    label={t('pagination', {
                      page: bookings.data?.page ?? bookingPage,
                      pages: bookings.data?.totalPages ?? 0,
                    })}
                  />
                </div>
              )}
            </Card>

            {/* Equipment that needs a look */}
            <Card className="overflow-hidden p-0 xl:col-span-6" role="region" aria-labelledby="staff-equipment-title">
              <PanelHeader
                id="staff-equipment-title"
                title={t('equipment.title')}
                actionLabel={t('equipment.all')}
                onAction={() => navigate('../chargers')}
                icon={<IconWrench size={16} className="text-warn" />}
              />

              {equipment.isLoading ? (
                <ListSkeleton />
              ) : equipment.error ? (
                <div className="p-4">
                  <ApiErrorState
                    error={equipment.error}
                    compact
                    title={t('states.equipmentError')}
                    onRetry={() => void equipment.refetch()}
                    isRetrying={equipment.isFetching}
                  />
                </div>
              ) : equipment.data?.items.length ? (
                <div className="divide-y divide-hairline">
                  {equipment.data.items.map((item) => (
                    <button
                      key={`${item.equipmentType}-${item.equipmentId}`}
                      type="button"
                      onClick={() =>
                        navigate(
                          `../chargers?chargePointId=${encodeURIComponent(item.chargePointId)}${
                            item.connectorId ? `&connectorId=${encodeURIComponent(item.connectorId)}` : ''
                          }`,
                        )
                      }
                      className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-row-hover"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="tabular-nums text-[13.5px] font-semibold text-ink">{item.code}</span>
                          <span className="text-[12px] text-muted">
                            · {t(`equipment.types.${item.equipmentType}`)}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-[12px] text-warn-deep">
                          {t(`equipment.reasons.${item.reasonCode}`, { defaultValue: item.reasonCode })}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <StatusPill
                          tone={statusTone(item.chargePointStatus || item.connectorStatus || 'OFFLINE')}
                          label={statusLabel(item.chargePointStatus || item.connectorStatus || 'OFFLINE')}
                        />
                        <IconChevronRight size={14} className="text-faint" />
                      </div>
                    </button>
                  ))}
                </div>
              ) : (
                <EmptyState title={t('equipment.empty')} description={t('equipment.emptyDesc')} />
              )}

              {(equipment.data?.totalPages ?? 0) > 1 && (
                <div className="border-t border-hairline px-4 py-2.5">
                  <PaginationBar
                    page={equipment.data?.page ?? equipmentPage}
                    pages={equipment.data?.totalPages ?? 0}
                    onChange={setEquipmentPage}
                    label={t('pagination', {
                      page: equipment.data?.page ?? equipmentPage,
                      pages: equipment.data?.totalPages ?? 0,
                    })}
                  />
                </div>
              )}
            </Card>

            {/* Open support tickets */}
            <Card className="overflow-hidden p-0 xl:col-span-12" role="region" aria-labelledby="staff-tickets-title">
              <PanelHeader
                id="staff-tickets-title"
                title={t('tickets.title')}
                actionLabel={t('tickets.all')}
                onAction={() => navigate('../tickets')}
                icon={<IconLifebuoy size={16} className="text-brand" />}
              />

              <div className="border-b border-hairline px-4 py-2">
                <FilterTabs
                  active={ticketView}
                  tabs={[
                    { key: 'UNCLAIMED', label: t('tickets.unclaimed') },
                    { key: 'MINE', label: t('tickets.mine') },
                  ]}
                  onChange={(val) => {
                    setTicketView(val);
                    setTicketPage(1);
                  }}
                />
              </div>

              {tickets.isLoading ? (
                <ListSkeleton />
              ) : tickets.error ? (
                <div className="p-4">
                  <ApiErrorState
                    error={tickets.error}
                    compact
                    title={t('states.ticketsError')}
                    onRetry={() => void tickets.refetch()}
                    isRetrying={tickets.isFetching}
                  />
                </div>
              ) : tickets.data?.items.length ? (
                <div className="divide-y divide-hairline">
                  {tickets.data.items.map((ticket) => (
                    <button
                      key={ticket.ticketId}
                      type="button"
                      onClick={() => navigate(`../tickets/${encodeURIComponent(ticket.ticketId)}`)}
                      className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-row-hover"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <CodeText
                            value={ticket.ticketCode || ticket.ticketId}
                            copyable={false}
                            tone="brand"
                          />
                          <span className="tabular-nums text-[12px] text-muted">
                            · {formatDateTime(ticket.createdAt)}
                          </span>
                        </div>

                        <p className="mt-1 truncate text-[13.5px] font-semibold text-ink">{ticket.subject}</p>

                        <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-muted">
                          <IconUsers size={12} className="shrink-0 text-faint" />
                          <span className="truncate">{ticket.handlerDisplayName || t('tickets.notClaimed')}</span>
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <StatusPill tone={statusTone(ticket.status)} label={statusLabel(ticket.status)} />
                        <IconChevronRight size={14} className="text-faint" />
                      </div>
                    </button>
                  ))}
                </div>
              ) : (
                <EmptyState
                  title={t(ticketView === 'UNCLAIMED' ? 'tickets.emptyUnclaimed' : 'tickets.emptyMine')}
                />
              )}

              {(tickets.data?.totalPages ?? 0) > 1 && (
                <div className="border-t border-hairline px-4 py-2.5">
                  <PaginationBar
                    page={tickets.data?.page ?? ticketPage}
                    pages={tickets.data?.totalPages ?? 0}
                    onChange={setTicketPage}
                    label={t('pagination', {
                      page: tickets.data?.page ?? ticketPage,
                      pages: tickets.data?.totalPages ?? 0,
                    })}
                  />
                </div>
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

function statusTone(value: string): PillTone {
  switch (String(value).toUpperCase()) {
    case 'OPERATING':
    case 'AVAILABLE':
    case 'ACTIVE':
    case 'CHECKED_IN':
    case 'CHARGING':
    case 'RESOLVED':
      return 'good';
    case 'CONFIRMED':
    case 'IN_PROGRESS':
    case 'IN_USE':
      return 'brand';
    case 'MAINTENANCE':
    case 'OPEN':
    case 'PENDING':
    case 'PENDING_APPROVAL':
    case 'SUSPENDED':
    case 'PAUSED':
      return 'warn';
    case 'OFFLINE':
    case 'CANCELLED':
    case 'EXPIRED':
    case 'REJECTED':
      return 'bad';
    default:
      return 'neutral';
  }
}

function PanelHeader({
  id,
  title,
  actionLabel,
  onAction,
  icon,
}: {
  id: string;
  title: string;
  actionLabel: string;
  onAction: () => void;
  icon?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline bg-surface-2 px-4 py-3">
      <div className="flex items-center gap-2">
        {icon}
        <h2 id={id} className="text-[15px] font-semibold text-ink">
          {title}
        </h2>
      </div>

      <button
        type="button"
        onClick={onAction}
        className="inline-flex items-center gap-1 rounded-ctl px-2 py-1 text-[12px] font-medium text-brand transition-colors hover:bg-brand-soft"
      >
        <span>{actionLabel}</span>
        <IconArrowRight size={13} />
      </button>
    </div>
  );
}

function PaginationBar({
  page,
  pages,
  onChange,
  label,
}: {
  page: number;
  pages: number;
  onChange: (page: number) => void;
  label: string;
}) {
  if (pages <= 1) return null;
  return (
    <div className="flex items-center justify-between text-[12px] text-muted">
      <span className="font-medium tabular-nums">{label}</span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
          aria-label="Previous page"
          className="flex h-7 w-7 items-center justify-center rounded-ctl border border-line bg-surface text-ink transition-colors hover:bg-canvas disabled:pointer-events-none disabled:opacity-40"
        >
          <IconChevronLeft size={13} />
        </button>
        <button
          type="button"
          disabled={page >= pages}
          onClick={() => onChange(page + 1)}
          aria-label="Next page"
          className="flex h-7 w-7 items-center justify-center rounded-ctl border border-line bg-surface text-ink transition-colors hover:bg-canvas disabled:pointer-events-none disabled:opacity-40"
        >
          <IconChevronRight size={13} />
        </button>
      </div>
    </div>
  );
}

function ListSkeleton() {
  return (
    <div className="divide-y divide-hairline">
      {Array.from({ length: 3 }, (_, index) => (
        <div key={index} className="flex items-center justify-between px-4 py-3">
          <div className="space-y-2">
            <Skeleton className="h-4 w-32 rounded-ctl" />
            <Skeleton className="h-3 w-48 rounded-ctl" />
          </div>
          <Skeleton className="h-5 w-16 rounded-full" />
        </div>
      ))}
    </div>
  );
}
