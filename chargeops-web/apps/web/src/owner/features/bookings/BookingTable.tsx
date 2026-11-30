import { useTranslation } from 'react-i18next';
import {
  BOOKING_STATUS,
  formatDuration,
  formatTimeVn,
  formatVnd,
  type OwnerBookingListItem,
} from '@chargeops/api';
import { CodeText, EmptyState, StatusPill } from '@chargeops/ui';

/** Code column is fixed: CodeText keeps any code (23-char backend code, 36-char UUID) to ~13 glyphs + copy button. */
const GRID = '124px 1.2fr 1.1fr 0.8fr 1fr 0.7fr 0.9fr 0.8fr';

/** Desktop bookings table (BKG-047 / FE-15). Click a row to open the detail drawer. */
export function BookingTable({
  rows,
  onOpen,
}: {
  rows: OwnerBookingListItem[];
  onOpen: (b: OwnerBookingListItem) => void;
}) {
  const { t } = useTranslation('owner');
  const headers = [
    t('bookings.table.cols.id'),
    t('bookings.table.cols.driver'),
    t('bookings.table.cols.station'),
    t('bookings.table.cols.charger'),
    t('bookings.table.cols.slot'),
    t('bookings.table.cols.duration'),
    t('bookings.table.cols.amount'),
    t('bookings.table.cols.status'),
  ];

  return (
    <div className="min-w-[820px]">
      <div
        className="grid bg-surface-2 px-4 py-[11px] text-[12px] font-medium text-muted"
        style={{ gridTemplateColumns: GRID }}
      >
        {headers.map((h, i) => (
          <span key={h} className={i === 6 ? 'text-right' : i === 7 ? 'text-center' : ''}>
            {h}
          </span>
        ))}
      </div>

      {rows.length === 0 ? (
        <EmptyState>{t('bookings.emptyState')}</EmptyState>
      ) : (
        rows.map((b) => {
          const meta = BOOKING_STATUS[b.status] ?? { label: b.status, tone: 'neutral' };
          const statusLabel = t(`bookings.status.${b.status}`, { defaultValue: meta.label });
          const durationMin = Math.max(1, Math.round((new Date(b.endAt).getTime() - new Date(b.startAt).getTime()) / 60000));
          return (
            <div
              key={b.bookingId}
              onClick={() => onOpen(b)}
              className="grid cursor-pointer items-center border-b border-hairline px-4 py-3 text-[12.5px] font-medium hover:bg-row-hover"
              style={{ gridTemplateColumns: GRID }}
            >
              <span className="min-w-0 pr-2">
                <CodeText className="relative" value={b.bookingCode || b.bookingId} tone="brand" />
              </span>
              <span className="truncate pr-2 font-semibold">{b.driverDisplayName}</span>
              <span className="truncate pr-2 text-muted">{b.stationName}</span>
              <span className="text-muted">{b.connectorCode || b.connectorId}</span>
              <span className="text-muted">
                {formatTimeVn(b.startAt)}–{formatTimeVn(b.endAt)}
              </span>
              <span className="tabular-nums text-[11.5px] text-muted">{formatDuration(durationMin)}</span>
              <span className="text-right font-semibold">{formatVnd(b.totalAmount)}</span>
              <span className="text-center">
                <StatusPill tone={meta.tone} label={statusLabel} />
              </span>
            </div>
          );
        })
      )}
    </div>
  );
}
