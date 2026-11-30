import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, IconChevronDown, IconInfo, StatusPill } from '@chargeops/ui';

export function ChargerStatusGuide() {
  const { t } = useTranslation('owner');
  const [open, setOpen] = useState(false);

  return (
    <div className="mb-4">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-muted hover:text-ink transition-colors cursor-pointer"
      >
        <IconInfo size={14} className="text-owner shrink-0" />
        <span>{t('chargers.statusGuide.title', 'Ý nghĩa các trạng thái Trụ & Cổng sạc')}</span>
        <IconChevronDown
          size={13}
          className={`text-faint shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <Card className="mt-2 p-3.5 bg-surface-2/60 border border-line">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11.5px]">
            {/* Left Column: ChargePoint Operational Statuses */}
            <div className="space-y-2">
              <div className="text-[12px] font-medium text-muted">
                {t('chargers.statusGuide.cpSection', 'Trạng thái Trụ sạc (Charge Point)')}
              </div>
              <div className="flex items-start gap-2 rounded-ctl bg-surface p-2.5 border border-hairline">
                <StatusPill tone="good" label={t('chargers.statusGuide.onlineTitle', 'Hoạt động (Online)')} className="shrink-0" />
                <span className="text-muted leading-relaxed">
                  {t('chargers.statusGuide.onlineDesc', 'Trụ kết nối mạng ổn định, các cổng sạc sẵn sàng tiếp nhận xe.')}
                </span>
              </div>
              <div className="flex items-start gap-2 rounded-ctl bg-surface p-2.5 border border-hairline">
                <StatusPill tone="warn" label={t('chargers.statusGuide.maintTitle', 'Bảo trì (Maintenance)')} className="shrink-0" />
                <span className="text-muted leading-relaxed">
                  {t('chargers.statusGuide.maintDesc', 'Trụ đang bảo dưỡng kỹ thuật, tạm dừng nhận đặt chỗ trên mọi cổng con.')}
                </span>
              </div>
              <div className="flex items-start gap-2 rounded-ctl bg-surface p-2.5 border border-hairline">
                <StatusPill tone="neutral" label={t('chargers.statusGuide.offlineTitle', 'Ngoại tuyến (Offline)')} className="shrink-0" />
                <span className="text-muted leading-relaxed">
                  {t('chargers.statusGuide.offlineDesc', 'Mất kết nối mạng hoặc ngắt điện, tự động bảo vệ không nhận đơn mới.')}
                </span>
              </div>
              <div className="flex items-start gap-2 rounded-ctl bg-surface p-2.5 border border-hairline">
                <StatusPill tone="brand" label={t('chargers.statusGuide.pendingTitle', 'Chờ kích hoạt (Pending)')} className="shrink-0" />
                <span className="text-muted leading-relaxed">
                  {t('chargers.statusGuide.pendingDesc', 'Trụ mới cấp hạ tầng từ Admin, cần kiểm tra nghiệm thu trước khi mở bán.')}
                </span>
              </div>
            </div>

            {/* Right Column: Connector Runtime Statuses */}
            <div className="space-y-2">
              <div className="text-[12px] font-medium text-muted">
                {t('chargers.statusGuide.connSection', 'Trạng thái Cổng sạc (Connector / Port)')}
              </div>
              <div className="flex items-start gap-2 rounded-ctl bg-surface p-2.5 border border-hairline">
                <StatusPill tone="good" label={t('chargers.statusGuide.availTitle', 'Sẵn sàng (Available)')} className="shrink-0" />
                <span className="text-muted leading-relaxed">
                  {t('chargers.statusGuide.availDesc', 'Cổng sạc rảnh rỗi, tài xế có thể đặt chỗ trước hoặc quét mã cắm sạc ngay.')}
                </span>
              </div>
              <div className="flex items-start gap-2 rounded-ctl bg-surface p-2.5 border border-hairline">
                <StatusPill tone="brand" label={t('chargers.statusGuide.chargingTitle', 'Đang sạc (In Use)')} className="shrink-0" />
                <span className="text-muted leading-relaxed">
                  {t('chargers.statusGuide.chargingDesc', 'The booking is in charging status. This screen does not show live energy or SoC measurements.')}
                </span>
              </div>
              <div className="flex items-start gap-2 rounded-ctl bg-surface p-2.5 border border-hairline">
                <StatusPill tone="bad" label={t('chargers.statusGuide.incidentTitle', 'Sự cố (Incident)')} className="shrink-0" />
                <span className="text-muted leading-relaxed">
                  {t('chargers.statusGuide.incidentDesc', 'Cổng báo lỗi khẩn cấp BKG-054, tạm dừng mọi lượt đặt để bảo đảm an toàn.')}
                </span>
              </div>
              <div className="flex items-start gap-2 rounded-ctl bg-surface p-2.5 border border-hairline">
                <StatusPill tone="neutral" label={t('chargers.statusGuide.connOfflineTitle', 'Tắt súng (Offline)')} className="shrink-0" />
                <span className="text-muted leading-relaxed">
                  {t('chargers.statusGuide.connOfflineDesc', 'Cổng bị ngắt riêng lẻ hoặc kế thừa trạng thái ngắt điện từ trụ sạc cha.')}
                </span>
              </div>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
