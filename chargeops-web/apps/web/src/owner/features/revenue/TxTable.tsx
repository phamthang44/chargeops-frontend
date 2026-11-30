import { useTranslation } from 'react-i18next';
import { formatDateVn, formatVnd, type Transaction } from '@chargeops/api';
import { Card, CodeText, EmptyState } from '@chargeops/ui';
import { METHOD_META } from './methodMeta';

const GRID = '124px 124px 0.8fr 0.9fr 1fr 0.9fr';

/** Payment green, refund red — signed amount shown with the type colour. */
function typeColor(t: Transaction) {
  return t.type === 'refund' ? 'var(--color-bad)' : 'var(--color-good)';
}

/** Desktop transactions table. */
export function TxTable({ rows }: { rows: Transaction[] }) {
  const { t } = useTranslation('owner');
  return (
    <div className="min-w-[720px]">
      <div
        className="grid bg-surface-2 px-4 py-[11px] text-[12px] font-medium text-muted"
        style={{ gridTemplateColumns: GRID }}
      >
        <span>{t('revenue.table.cols.txId')}</span>
        <span>{t('revenue.table.cols.bookingId')}</span>
        <span>{t('revenue.table.cols.type')}</span>
        <span>{t('revenue.table.cols.method')}</span>
        <span className="text-right">{t('revenue.table.cols.amount')}</span>
        <span>{t('revenue.table.cols.date')}</span>
      </div>
      {rows.length === 0 ? (
        <EmptyState>{t('revenue.table.empty')}</EmptyState>
      ) : (
        rows.map((tx) => {
          const color = typeColor(tx);
          return (
            <div
              key={tx.id}
              className="grid items-center border-b border-hairline px-4 py-[11px] text-[12.5px] font-medium"
              style={{ gridTemplateColumns: GRID }}
            >
              <span className="min-w-0 pr-2">
                <CodeText className="relative" value={tx.id} tone="brand" />
              </span>
              <span className="min-w-0 pr-2">
                <CodeText className="relative" value={tx.bookingId} tone="ink" />
              </span>
              <span>
                <span className="text-[11.5px] font-semibold" style={{ color }}>
                  {tx.type === 'refund' ? t('revenue.table.types.refund') : t('revenue.table.types.payment')}
                </span>
              </span>
              <span className="text-muted">{t(`revenue.methods.${tx.method}`, { defaultValue: METHOD_META[tx.method].label })}</span>
              <span className="text-right font-semibold" style={{ color }}>
                {tx.amountVnd < 0 ? '−' : ''}
                {formatVnd(Math.abs(tx.amountVnd))}
              </span>
              <span className="text-[11.5px] text-faint">{formatDateVn(tx.date)}</span>
            </div>
          );
        })
      )}
    </div>
  );
}

/** Mobile transaction cards. */
export function TxCards({ rows }: { rows: Transaction[] }) {
  const { t } = useTranslation('owner');
  if (rows.length === 0) return <EmptyState>{t('revenue.table.empty')}</EmptyState>;
  return (
    <div className="flex flex-col gap-2.5">
      {rows.map((tx) => {
        const color = typeColor(tx);
        return (
          <Card key={tx.id} className="p-[13px]">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <CodeText value={tx.id} tone="brand" className="relative min-w-0" />
              <span className="text-[13px] font-semibold" style={{ color }}>
                {tx.amountVnd < 0 ? '−' : ''}
                {formatVnd(Math.abs(tx.amountVnd))}
              </span>
            </div>
            <div className="flex items-center justify-between text-[12px] font-medium text-muted">
              <span>
                {t('revenue.table.typeWithMethod', {
                  type: tx.type === 'refund' ? t('revenue.table.types.refund') : t('revenue.table.types.payment'),
                  method: t(`revenue.methods.${tx.method}`, { defaultValue: METHOD_META[tx.method].label }),
                })}
              </span>
              <span className="flex min-w-0 items-center gap-1.5">
                <CodeText className="relative" value={tx.bookingId} tone="ink" copyable={false} />
                <span aria-hidden="true">·</span>
                <span className="shrink-0">{formatDateVn(tx.date)}</span>
              </span>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
