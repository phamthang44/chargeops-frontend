import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@chargeops/auth';
import {
  formatVnd,
  formatVndCompact,
  useApi,
  type OwnerDashboardPeriod,
  type OwnerFinanceAnalytics,
} from '@chargeops/api';
import {
  Button,
  Card,
  IconArrowRight,
  IconCalendar,
  IconCard,
  IconCheckCircle,
  IconChevronDown,
  IconChevronRight,
  IconPin,
  IconRefreshCw,
  MetricStrip,
  Skeleton,
} from '@chargeops/ui';
import { ApiErrorState } from '../../../shared/components/ApiErrorState';

export interface OwnerFinanceChartsProps {
  stationId?: string;
  period: OwnerDashboardPeriod;
  onSelectStation?: (stationId: string) => void;
}

export function OwnerFinanceCharts({ stationId, period, onSelectStation }: OwnerFinanceChartsProps) {
  const { t, i18n } = useTranslation('ownerDashboard');
  const { user } = useAuth();
  const api = useApi();

  // Include the Vietnam calendar day so the report window rolls over at midnight.
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date());
  const report = useQuery({
    queryKey: ['owner-finance-analytics', user?.id, stationId, period, day],
    queryFn: () => api.ownerFinance.analytics({ stationId, period }),
    enabled: !!user,
    refetchInterval: 60000,
    retry: false,
  });

  const locale = i18n.language.startsWith('en') ? 'en-US' : 'vi-VN';
  // Same money format as every other owner screen (formatVnd from @chargeops/api).
  const money = (value: number) => formatVnd(value);
  const signedGross = (value: number) => (value > 0 ? `+${money(value)}` : money(value));
  const signedRefund = (value: number) => (value > 0 ? `−${money(value)}` : money(value));
  const date = (value: string) =>
    new Intl.DateTimeFormat(locale, { day: '2-digit', month: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' }).format(
      new Date(`${value}T12:00:00+07:00`),
    );
  const fullDate = (value: string) =>
    new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'Asia/Ho_Chi_Minh' }).format(
      new Date(`${value}T12:00:00+07:00`),
    );

  return (
    <section aria-labelledby="owner-finance-title" className="space-y-4">
      {/* Section Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 id="owner-finance-title" className="text-base sm:text-lg font-semibold text-ink">
              {t('finance.title')}
            </h2>
            {/* Plain note, not a pulsing badge: it tells the reader where the numbers come from. */}
            <span className="text-[12px] text-muted">{t('finance.simulatorBadge')}</span>
          </div>
          <p className="max-w-3xl text-xs sm:text-sm text-muted leading-relaxed">
            {t('finance.description')}
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Button
            variant="secondary"
            accent="owner"
            size="sm"
            onClick={() => void report.refetch()}
            disabled={report.isFetching}
            icon={<IconRefreshCw size={14} className={report.isFetching ? 'animate-spin' : ''} />}
          >
            {report.isFetching ? t('actions.refreshing') : t('actions.refresh')}
          </Button>
        </div>
      </div>

      {report.isError ? (
        <ApiErrorState error={report.error} compact onRetry={() => void report.refetch()} />
      ) : report.isPending ? (
        <FinanceSkeleton />
      ) : (
        <>
          {/* KPI Summary Cards */}
          <FinanceKpis data={report.data} money={money} t={t} />

          {/* Main Dual Analytics Cards */}
          <div className="grid gap-4 xl:grid-cols-2">
            <CashFlowCard
              daily={report.data.daily}
              money={money}
              signedGross={signedGross}
              signedRefund={signedRefund}
              date={date}
              fullDate={fullDate}
              t={t}
            />
            <StationRankingCard
              stations={report.data.stations}
              stationCount={report.data.stationCount}
              selectedStationId={stationId}
              onSelectStation={onSelectStation}
              money={money}
              signedGross={signedGross}
              signedRefund={signedRefund}
              t={t}
            />
          </div>

          {/* Footer Metadata */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
            <p>
              {t('finance.generatedAt', {
                time: new Intl.DateTimeFormat(locale, {
                  dateStyle: 'short',
                  timeStyle: 'medium',
                  timeZone: 'Asia/Ho_Chi_Minh',
                }).format(new Date(report.data.generatedAt)),
              })}
            </p>
            <p className="text-[11px] text-faint">{t('finance.unit')}</p>
          </div>
        </>
      )}
    </section>
  );
}

function FinanceSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-[84px] rounded-card" />
      <div className="grid gap-4 xl:grid-cols-2">
        <Skeleton className="h-80 rounded-card" />
        <Skeleton className="h-80 rounded-card" />
      </div>
    </div>
  );
}

function FinanceKpis({
  data,
  money,
  t,
}: {
  data: OwnerFinanceAnalytics;
  money: (n: number) => string;
  t: (key: string, opts?: any) => string;
}) {
  const refundRate =
    data.grossVnd > 0 ? ((data.refundedVnd / data.grossVnd) * 100).toFixed(1) : '0';
  const isNetPositive = data.netVnd >= 0;

  // MetricStrip cell, same markup as MetricCard; colour only when net goes negative.
  const tile = (label: string, value: string, note?: string, negative = false) => (
    <div className="bg-surface px-4 py-3">
      <div className="text-[12px] font-medium text-muted">{label}</div>
      <div
        className={`mt-0.5 break-words text-[20px] font-semibold tracking-[-0.01em] tabular-nums ${
          negative ? 'text-bad' : 'text-ink'
        }`}
      >
        {value}
      </div>
      {note && <div className={`mt-0.5 text-[12px] ${negative ? 'text-bad' : 'text-faint'}`}>{note}</div>}
    </div>
  );

  return (
    <MetricStrip>
      {tile(t('finance.grossVnd'), money(data.grossVnd))}
      {tile(t('finance.refundedVnd'), money(data.refundedVnd), t('finance.refundRate', { rate: refundRate }))}
      {tile(
        t('finance.netVnd'),
        money(data.netVnd),
        isNetPositive ? undefined : t('finance.negativeCashflow'),
        !isNetPositive,
      )}
    </MetricStrip>
  );
}


function CashFlowCard({
  daily,
  money,
  signedGross,
  signedRefund,
  date,
  fullDate,
  t,
}: {
  daily: OwnerFinanceAnalytics['daily'];
  money: (n: number) => string;
  signedGross: (n: number) => string;
  signedRefund: (n: number) => string;
  date: (s: string) => string;
  fullDate: (s: string) => string;
  t: (key: string, opts?: any) => string;
}) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [showTable, setShowTable] = useState(false);

  const activeRow = hoveredIndex !== null && daily[hoveredIndex] ? daily[hoveredIndex] : null;
  const hasData = daily.some((r) => r.grossVnd > 0 || r.refundedVnd > 0);

  return (
    <Card className="flex flex-col justify-between p-4 sm:p-6">
      <div>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="font-semibold text-ink">{t('finance.dailyTitle')}</h3>
            <p className="mt-0.5 text-xs text-muted">{t('finance.dailySubtitle')}</p>
          </div>

          {/* Legend */}
          <div className="flex flex-wrap items-center gap-3 text-xs text-body">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-owner" />
              {t('finance.receiptsLegend')}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-warn" />
              {t('finance.refundsLegend')}
            </span>
          </div>
        </div>

        {/* Live Inspection Bar */}
        <div className="mt-3 min-h-[38px] rounded-ctl bg-surface-2 px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          {activeRow ? (
            <>
              <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                <IconCalendar size={13} className="text-owner" />
                {fullDate(activeRow.date)}
              </span>
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-owner-deep">
                  {signedGross(activeRow.grossVnd)}
                </span>
                <span className="text-warn-deep">
                  {signedRefund(activeRow.refundedVnd)}
                </span>
                <span
                  className={`font-semibold tabular-nums ${
                    activeRow.netVnd < 0 ? 'text-bad' : 'text-ink'
                  }`}
                >
                  {t('finance.netLegend')}: {money(activeRow.netVnd)}
                </span>
              </div>
            </>
          ) : (
            <span className="text-muted">{t('finance.inspectHint')}</span>
          )}
        </div>

        {/* Chart View */}
        {!hasData ? (
          <p className="flex min-h-52 items-center justify-center text-sm text-muted">
            {t('finance.empty')}
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto pb-1">
            <CashFlowSvg
              daily={daily}
              money={money}
              date={date}
              hoveredIndex={hoveredIndex}
              onHover={setHoveredIndex}
            />
          </div>
        )}
      </div>

      {/* Collapsible Data Table */}
      <div className="mt-4 border-t border-hairline pt-3">
        <button
          type="button"
          onClick={() => setShowTable(!showTable)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-owner hover:text-owner-strong transition-colors py-1 cursor-pointer"
        >
          <span>{showTable ? t('finance.hideData') : t('finance.showData')}</span>
          <IconChevronDown
            size={14}
            className={`transition-transform duration-200 ${showTable ? 'rotate-180' : ''}`}
          />
        </button>

        {showTable && (
          <div className="mt-3 max-h-64 overflow-y-auto rounded-card border border-line">
            <table className="w-full text-right text-xs tabular-nums">
              <thead className="sticky top-0 bg-surface-2 text-muted text-[12px] border-b border-line">
                <tr>
                  <th scope="col" className="p-2.5 text-left font-semibold">
                    {t('finance.date')}
                  </th>
                  <th scope="col" className="p-2.5 font-semibold text-owner">
                    {t('finance.receiptsLegend')}
                  </th>
                  <th scope="col" className="p-2.5 font-semibold text-warn">
                    {t('finance.refundsLegend')}
                  </th>
                  <th scope="col" className="p-2.5 font-semibold text-ink">
                    {t('finance.netLegend')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {daily.map((row) => (
                  <tr key={row.date} className="hover:bg-row-hover transition-colors">
                    <th scope="row" className="p-2.5 text-left font-normal text-body">
                      {date(row.date)}
                    </th>
                    <td className="p-2.5 text-body">{money(row.grossVnd)}</td>
                    <td className="p-2.5 text-body">{money(row.refundedVnd)}</td>
                    <td
                      className={`p-2.5 font-semibold ${
                        row.netVnd < 0 ? 'text-bad' : 'text-owner-deep'
                      }`}
                    >
                      {money(row.netVnd)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Card>
  );
}

function CashFlowSvg({
  daily,
  money,
  date,
  hoveredIndex,
  onHover,
}: {
  daily: OwnerFinanceAnalytics['daily'];
  money: (n: number) => string;
  date: (s: string) => string;
  hoveredIndex: number | null;
  onHover: (index: number | null) => void;
}) {
  const max = Math.max(1, ...daily.flatMap((row) => [row.grossVnd, row.refundedVnd]));
  const count = daily.length;
  // Usable width and coordinate setup
  const chartWidth = 640;
  const chartHeight = 220;
  const leftMargin = 95;
  const rightMargin = 20;
  const topMargin = 20;
  const baselineY = 175;
  const plotWidth = chartWidth - leftMargin - rightMargin;
  const plotHeight = baselineY - topMargin;
  const step = plotWidth / count;
  const barWidth = Math.min(24, Math.max(4, step * 0.36));

  const ticks = [0, 0.5, 1];

  return (
    <svg
      viewBox={`0 0 ${chartWidth} ${chartHeight}`}
      className={`w-full ${count > 10 ? 'min-w-[480px]' : ''} h-auto select-none`}
      role="img"
      onMouseLeave={() => onHover(null)}
    >
      {/* Grid horizontal guidelines & Y-axis labels */}
      {ticks.map((ratio) => {
        const y = baselineY - ratio * plotHeight;
        return (
          <g key={ratio}>
            <line
              x1={leftMargin}
              x2={chartWidth - rightMargin}
              y1={y}
              y2={y}
              stroke="currentColor"
              strokeDasharray={ratio > 0 ? '3 3' : 'none'}
              className="text-line"
              opacity={ratio === 0 ? 0.9 : 0.5}
            />
            <text
              x={leftMargin - 10}
              y={y + 3.5}
              textAnchor="end"
              fontSize="10"
              fill="currentColor"
              className="text-muted tabular-nums"
            >
              {formatVndCompact(max * ratio)}
            </text>
          </g>
        );
      })}

      {/* Daily Bars & Hover columns */}
      {daily.map((row, index) => {
        const colCenterX = leftMargin + index * step + step / 2;
        const grossH = (row.grossVnd / max) * plotHeight;
        const refundH = (row.refundedVnd / max) * plotHeight;
        const isHovered = hoveredIndex === index;

        // Skip label collisions on long periods (e.g. 30 days)
        const showLabel =
          count <= 10 ||
          index === 0 ||
          index === count - 1 ||
          index % Math.ceil(count / 7) === 0;

        return (
          <g
            key={row.date}
            className="cursor-pointer"
            onMouseEnter={() => onHover(index)}
            onClick={() => onHover(index)}
          >
            {/* Hover highlight background */}
            <rect
              x={leftMargin + index * step + 1}
              y={topMargin - 5}
              width={step - 2}
              height={plotHeight + 10}
              rx="4"
              fill="currentColor"
              className={`transition-colors ${
                isHovered ? 'text-owner/10' : 'text-transparent'
              }`}
            />

            {/* Gross Receipts Bar */}
            <rect
              x={colCenterX - barWidth - 1}
              y={baselineY - grossH}
              width={barWidth}
              height={Math.max(grossH > 0 ? 3 : 0, grossH)}
              rx="3"
              fill="var(--color-owner)"
              className={`transition-opacity ${isHovered ? 'opacity-100' : 'opacity-90'}`}
            />

            {/* Refund Bar */}
            <rect
              x={colCenterX + 1}
              y={baselineY - refundH}
              width={barWidth}
              height={Math.max(refundH > 0 ? 3 : 0, refundH)}
              rx="3"
              fill="var(--color-warn)"
              className={`transition-opacity ${isHovered ? 'opacity-100' : 'opacity-90'}`}
            />

            {/* Date label */}
            {showLabel && (
              <text
                x={colCenterX}
                y={baselineY + 18}
                textAnchor="middle"
                fontSize="10"
                fill="currentColor"
                className={`tabular-nums transition-colors ${
                  isHovered ? 'text-owner font-bold' : 'text-muted'
                }`}
              >
                {date(row.date)}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

function StationRankingCard({
  stations,
  stationCount,
  selectedStationId,
  onSelectStation,
  money,
  signedGross,
  signedRefund,
  t,
}: {
  stations: OwnerFinanceAnalytics['stations'];
  stationCount: number;
  selectedStationId?: string;
  onSelectStation?: (stationId: string) => void;
  money: (n: number) => string;
  signedGross: (n: number) => string;
  signedRefund: (n: number) => string;
  t: (key: string, opts?: any) => string;
}) {
  const max = Math.max(1, ...stations.map((row) => Math.abs(row.netVnd)));

  return (
    <Card className="flex flex-col justify-between p-4 sm:p-6">
      <div>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="font-semibold text-ink">{t('finance.stationsTitle')}</h3>
            <p className="mt-0.5 text-xs text-muted">
              {t('finance.stationLimit', { count: stationCount, shown: stations.length })}
            </p>
          </div>
        </div>

        {!stations.length ? (
          <p className="flex min-h-52 items-center justify-center text-sm text-muted">
            {t('finance.emptyStation')}
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-hairline">
            {stations.map((row, index) => {
              const rank = index + 1;
              const isSelected = selectedStationId === row.stationId;
              const barPercent = Math.min(100, Math.round((Math.abs(row.netVnd) / max) * 100));
              const isNetPositive = row.netVnd >= 0;

              return (
                <li
                  key={row.stationId}
                  onClick={() => onSelectStation?.(isSelected ? '' : row.stationId)}
                  className={`-mx-2 cursor-pointer rounded-ctl px-2 py-3 transition-colors ${
                    isSelected ? 'bg-owner-soft' : 'hover:bg-row-hover'
                  }`}
                  title={isSelected ? t('finance.clearStationFilter') : t('finance.filterToStation')}
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="w-4 shrink-0 text-center tabular-nums text-[12px] font-semibold text-muted">
                        {rank}
                      </span>
                      <span className="truncate font-medium text-ink text-sm">
                        {row.stationName}
                      </span>
                      <span className="shrink-0 tabular-nums text-[11.5px] text-faint">
                        {row.stationCode}
                      </span>
                    </div>

                    <div className="text-right">
                      <strong
                        className={`tabular-nums text-sm font-semibold ${
                          isNetPositive ? 'text-owner-deep' : 'text-bad'
                        }`}
                      >
                        {money(row.netVnd)}
                      </strong>
                    </div>
                  </div>

                  {/* Flow breakdown pill */}
                  <div className="mt-1 flex items-center justify-between pl-6 text-[12px] text-muted">
                    <div className="flex items-center gap-1.5 tabular-nums">
                      <span>{signedGross(row.grossVnd)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{signedRefund(row.refundedVnd)}</span>
                    </div>
                    <span className="tabular-nums text-[11.5px] text-faint">
                      {t('finance.stationShare', { share: barPercent })}
                    </span>
                  </div>

                  {/* Share bar: flat fill, no track (the share % is printed above). */}
                  <div className="mt-2 pl-6" aria-hidden="true">
                    <div
                      className={`h-1 rounded-full ${isNetPositive ? 'bg-owner' : 'bg-bad'}`}
                      style={{ width: `${barPercent}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {stations.length > 0 && selectedStationId && (
        <div className="mt-4 border-t border-hairline pt-3 flex justify-end">
          <Button
            variant="ghost"
            accent="owner"
            size="sm"
            onClick={() => onSelectStation?.('')}
            className="text-owner text-xs"
          >
            {t('finance.clearStationFilter')}
          </Button>
        </div>
      )}
    </Card>
  );
}
