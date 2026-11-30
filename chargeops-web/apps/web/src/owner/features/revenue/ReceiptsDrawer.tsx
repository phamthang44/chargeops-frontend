import { useTranslation } from 'react-i18next';
import {
  Drawer,
  Button,
  CodeText,
  IconClock,
  IconCard,
} from '@chargeops/ui';
import {
  formatDateVn,
  formatDateTimeVn,
  formatVnd,
  type OwnerFinanceBooking,
} from '@chargeops/api';

export interface ReceiptsDrawerProps {
  open: boolean;
  onClose: () => void;
  booking: OwnerFinanceBooking | null;
}

export function ReceiptsDrawer({ open, onClose, booking }: ReceiptsDrawerProps) {
  const { t } = useTranslation(['owner', 'common']);

  if (!booking) return null;

  const receipts = booking.receipts || [];

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={
        <div>
          <div className="text-[14px] font-bold text-ink">
            {t('finance.receiptsDrawer.title', 'Chứng từ thanh toán')}
          </div>
          <div className="flex min-w-0 items-center gap-1.5 text-[12px] font-medium text-muted">
            <CodeText className="relative" value={booking.bookingCode || booking.bookingId} tone="ink" />
            <span aria-hidden="true">·</span>
            <span className="truncate">{booking.stationName}</span>
          </div>
        </div>
      }
      width="480px"
    >
      <div className="space-y-4 p-5">
        {/* Transparent Evidence Banner */}
        <div className="rounded-card bg-surface-2 p-3 text-[12px] text-muted">
          <div className="font-semibold text-ink flex items-center gap-1.5 mb-1">
            <IconCard size={14} className="text-brand" />
            <span>{t('finance.receiptsDrawer.simulatorNotice', 'Simulator payment evidence')}</span>
          </div>
          <p className="leading-relaxed text-[11.5px]">
            {t(
              'finance.receiptsDrawer.simulatorNoticeDesc',
              'These records document Simulator transactions for platform reconciliation. A successful status does not confirm a real bank transfer.'
            )}
          </p>
        </div>

        {/* Summary Card */}
        <div className="rounded-card border border-line bg-surface p-4 space-y-2">
          <div className="flex justify-between text-[12px]">
            <span className="text-muted">{t('finance.receiptsDrawer.collected', 'Thu ghi nhận')}:</span>
            <span className="tabular-nums font-bold text-good">+{formatVnd(booking.collectedAmount)}</span>
          </div>
          <div className="flex justify-between text-[12px]">
            <span className="text-muted">{t('finance.receiptsDrawer.refunded', 'Đã hoàn trả')}:</span>
            <span className={`tabular-nums ${booking.refundedAmount > 0 ? 'font-bold text-bad' : 'text-faint'}`}>
              {booking.refundedAmount > 0 ? `−${formatVnd(booking.refundedAmount)}` : '—'}
            </span>
          </div>
          <div className="border-t border-hairline pt-2 flex justify-between text-[13px] font-bold">
            <span className="text-ink">{t('finance.receiptsDrawer.net', 'Thu ròng ghi nhận')}:</span>
            <span className="tabular-nums text-ink">+{formatVnd(booking.netRecordedAmount)}</span>
          </div>
        </div>

        {/* Receipts List */}
        <div>
          <h4 className="text-[12px] font-medium text-muted mb-2.5">
            {t('finance.receiptsDrawer.listTitle', 'Danh sách biên lai')} ({receipts.length})
          </h4>

          {receipts.length === 0 ? (
            <div className="rounded-card border border-dashed border-line py-8 text-center text-[12px] text-muted">
              {t('finance.receiptsDrawer.empty', 'Chưa có chứng từ giao dịch được ghi nhận.')}
            </div>
          ) : (
            <div className="divide-y divide-hairline rounded-card border border-line">
              {receipts.map((r, idx) => (
                <div
                  key={r.receiptId || idx}
                  className="px-3.5 py-3 text-[12px]"
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <CodeText className="relative" value={r.transactionRef || r.receiptId} tone="brand" />
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-muted">
                    <span className="flex items-center gap-1 tabular-nums">
                      <IconClock size={11} className="text-faint" />
                      {r.receivedAt ? formatDateTimeVn(r.receivedAt) : '—'}
                    </span>
                    <span className="tabular-nums font-bold text-ink text-[12.5px]">
                      {formatVnd(r.amount)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Close button */}
        <div className="pt-2">
          <Button variant="secondary" onClick={onClose} className="w-full">
            {t('common:close', 'Đóng')}
          </Button>
        </div>
      </div>
    </Drawer>
  );
}
