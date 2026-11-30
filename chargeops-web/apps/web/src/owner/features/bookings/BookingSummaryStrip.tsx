import { useTranslation } from 'react-i18next';
import type { OwnerBookingSummary } from '@chargeops/api';
import { MetricCard, MetricStrip } from '@chargeops/ui';

/** Five-metric count strip above the bookings table (BKG-047 / FE-15). */
export function BookingSummaryStrip({ summary }: { summary: OwnerBookingSummary }) {
  const { t } = useTranslation('owner');
  const active = summary.confirmed + summary.inSession;
  return (
    <MetricStrip className="mb-4">
      <MetricCard label={t('bookings.metrics.totalBookings')} value={String(summary.totalBookings)} />
      <MetricCard label={t('bookings.metrics.activeBookings')} value={String(active)} sub={t('bookings.metrics.activeSub')} />
      <MetricCard label={t('bookings.metrics.completed')} value={String(summary.completed)} />
      <MetricCard
        label={t('bookings.metrics.cancelled')}
        value={String(summary.cancelled)}
        sub={summary.noShow > 0 ? t('bookings.metrics.noShowSub', { count: summary.noShow }) : undefined}
      />
      <MetricCard
        label={t('bookings.metrics.expired')}
        value={String(summary.expired)}
        sub={t('bookings.metrics.expiredSub')}
      />
    </MetricStrip>
  );
}
