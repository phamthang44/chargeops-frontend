import { useTranslation } from 'react-i18next';
import {
  CodeText,
  IconCheckCircle,
  IconAlertTriangle,
  StatusPill,
} from '@chargeops/ui';
import { formatDateTimeVn, type RefundAttemptItem } from '@chargeops/api';

export interface RefundAttemptTimelineProps {
  attempts?: RefundAttemptItem[];
}

export function RefundAttemptTimeline({ attempts = [] }: RefundAttemptTimelineProps) {
  const { t } = useTranslation('admin');

  if (!attempts || attempts.length === 0) {
    return (
      <div className="rounded-ctl border border-dashed border-hairline p-4 text-center text-[12.5px] text-muted">
        {t(
          'refunds.timeline.empty',
          'No refund execution attempts have been recorded yet.'
        )}
      </div>
    );
  }

  const hasFailedAttempt = attempts.some((a) => a.status === 'FAILED');

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-[12px] font-medium text-muted">
          {t('refunds.timeline.title', {
            count: attempts.length,
            defaultValue: `Lịch sử các lần thực thi (${attempts.length})`,
          })}
        </span>
        <span className="text-[11px] font-semibold text-brand">
          {t('refunds.timeline.notice', 'Bảo lưu quyền hoàn tiền khi giao dịch gián đoạn')}
        </span>
      </div>

      {hasFailedAttempt && (
        <div className="rounded-card border border-warn-border bg-warn-soft p-3 text-[11.5px] text-body flex items-start gap-2.5">
          <IconAlertTriangle size={15} className="text-warn shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <span className="font-semibold text-warn-deep block">
              {t('refunds.timeline.failedTitle', 'Failed attempt: review the refund record')}
            </span>
            <span className="text-muted leading-relaxed block">
              {t('refunds.timeline.failedDesc', 'This attempt did not succeed. Check the failure reason and current refund record before retrying; the attempt history does not confirm that funds were transferred.')}
            </span>
          </div>
        </div>
      )}

      <div className="relative pl-6 space-y-4 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-[2px] before:bg-line-3">
        {attempts.map((attempt) => {
          const isSuccess = attempt.status === 'SUCCEEDED';
          const isSimulator = attempt.executionMode === 'SIMULATOR';

          const attemptKey = attempt.attemptId || attempt.id || String(attempt.sequenceNo);

          return (
            <div key={attemptKey} className="relative group">
              {/* Dot icon */}
              <div
                className={`absolute -left-6 top-1 flex h-4 w-4 items-center justify-center rounded-full border-2 bg-surface ${
                  isSuccess
                    ? 'border-good text-good'
                    : 'border-bad text-bad'
                }`}
              >
                {isSuccess ? (
                  <IconCheckCircle size={10} strokeWidth={3} />
                ) : (
                  <IconAlertTriangle size={10} strokeWidth={3} />
                )}
              </div>

              {/* Card content */}
              <div
                className={`rounded-ctl border p-3 text-[12px] transition-all ${
                  isSuccess
                    ? 'border-good-soft bg-good-soft/20'
                    : 'border-bad-soft bg-bad-soft/20'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5 flex-wrap">
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold text-body">
                      {t('refunds.timeline.attemptNum', {
                        seq: attempt.sequenceNo,
                        defaultValue: `Lần #${attempt.sequenceNo}`,
                      })}
                    </span>
                    <span
                      className={`inline-block rounded-ctl px-1.5 py-0.5 text-[10.5px] font-semibold ${
                        isSimulator
                          ? 'bg-brand-soft text-brand border border-brand-line'
                          : 'bg-warn-pill text-warn-deep border border-warn-border'
                      }`}
                    >
                      {isSimulator
                        ? t('refunds.timeline.modeSimulator', 'Simulator')
                        : t('refunds.timeline.modeManual', 'Manual record')}
                    </span>
                    {attempt.executionTrigger === 'SYSTEM_POLICY' ? (
                      <span className="inline-flex items-center gap-1 rounded-ctl px-1.5 py-0.5 text-[10.5px] font-semibold bg-info-soft text-info border border-info/20">
                        {t('refunds.timeline.triggerSystem', 'Tự động hệ thống')}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-ctl px-1.5 py-0.5 text-[10.5px] font-semibold bg-brand-soft text-brand border border-brand-line">
                        {t('refunds.timeline.triggerAdmin', 'Admin can thiệp')}
                      </span>
                    )}
                  </div>

                  <StatusPill
                    tone={isSuccess ? 'good' : 'bad'}
                    label={isSuccess
                      ? t('refunds.timeline.statusSucceeded', 'Đã ghi nhận thành công')
                      : t('refunds.timeline.statusFailed', 'Lần thử không thành công')}
                  />
                </div>

                <div className="space-y-1 text-muted text-[11.5px]">
                  {attempt.transferReference && (
                    <div className="flex items-center gap-1.5">
                      <span className="text-faint">{t('refunds.timeline.reference', 'Mã tham chiếu:')}</span>
                      <CodeText value={attempt.transferReference} tone="ink" />
                    </div>
                  )}

                  {attempt.failureCode && (
                    <div className="flex items-center gap-1.5 text-bad">
                      <span className="font-semibold">{t('refunds.timeline.errorCode', 'Mã lỗi:')}</span>
                      <span className="tabular-nums">{attempt.failureCode}</span>
                    </div>
                  )}

                  {!isSuccess && (
                    <div className="rounded bg-bad-soft/40 px-2.5 py-1 text-[11px] text-bad font-medium mt-1">
                      Lần thử không thành công · Nghĩa vụ hoàn tiền vẫn được bảo lưu PENDING.
                    </div>
                  )}

                  {attempt.requestKey && (
                    <div className="flex items-center gap-1.5 text-[11.5px] text-faint">
                      <span>Idempotency-Key:</span>
                      <CodeText value={attempt.requestKey} tone="faint" />
                    </div>
                  )}

                  {attempt.note && (
                    <div className="italic text-body/90 pt-0.5">
                      "{attempt.note}"
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-1 border-t border-hairline/60 text-[10.5px] text-faint">
                    <span>
                      {attempt.performedBy || 'demo-user-02@example.com'}
                    </span>
                    <span>
                      {formatDateTimeVn(attempt.performedAt || attempt.completedAt || attempt.startedAt)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
