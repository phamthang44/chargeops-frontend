import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useApi, formatDateTimeVn, type StaffEquipmentHistoryItem } from '@chargeops/api';
import {
  Drawer,
  EmptyState,
  IconArrowRight,
  IconClock,
  IconHistory,
  IconShield,
  IconUsers,
  IconWrench,
  Skeleton,
  StatusPill,
} from '@chargeops/ui';
import { ApiErrorState } from '../../shared/components/ApiErrorState';
import { formatStatusReason } from '../../shared/equipment/formatStatusReason';

export interface StaffHistoryTarget {
  type: 'chargePoint' | 'connector';
  chargePointId: string;
  chargePointName?: string;
  chargePointCode?: string;
  connectorId?: string;
  connectorCode?: string;
}

export interface StaffStatusHistoryDrawerProps {
  open: boolean;
  onClose: () => void;
  stationId: string;
  target: StaffHistoryTarget | null;
}

/**
 * Status-change timeline for one charge point or connector, fed by the staff
 * history endpoints (`/staff/stations/{id}/charge-points/{cpId}/status-history`
 * and its connector sibling) — the owner drawer's endpoints require OWNER.
 */
export function StaffStatusHistoryDrawer({
  open,
  onClose,
  stationId,
  target,
}: StaffStatusHistoryDrawerProps) {
  const { t } = useTranslation('common');
  const api = useApi();
  const isConnector = target?.type === 'connector';

  const { data, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: [
      'staff',
      'history',
      target?.type,
      stationId,
      target?.chargePointId,
      target?.connectorId,
    ],
    queryFn: async () => {
      if (!target || !stationId) return [];
      if (target.type === 'chargePoint') {
        const page = await api.staffOperations.chargePointHistory(stationId, target.chargePointId, {
          page: 0,
          size: 50,
        });
        return page.items;
      }
      if (target.connectorId) {
        const page = await api.staffOperations.connectorHistory(
          stationId,
          target.chargePointId,
          target.connectorId,
          { page: 0, size: 50 },
        );
        return page.items;
      }
      return [];
    },
    enabled: Boolean(open && target && stationId),
  });

  const events: StaffEquipmentHistoryItem[] = data ?? [];
  const itemName = isConnector
    ? `${target?.connectorCode || target?.connectorId} (${target?.chargePointName || target?.chargePointCode || ''})`
    : `${target?.chargePointName || target?.chargePointCode || target?.chargePointId}`;

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-ctl bg-brand-soft text-brand">
            <IconHistory size={16} />
          </span>
          <div>
            <div className="text-[15px] font-bold text-ink">
              {isConnector
                ? t('equipmentHistory.titleConnector', 'Lịch sử trạng thái Súng sạc')
                : t('equipmentHistory.titleChargePoint', 'Lịch sử trạng thái Trụ sạc')}
            </div>
            <div className="text-[12px] tabular-nums text-muted">{itemName}</div>
          </div>
        </div>
      }
      width="500px"
    >
      <div className="flex flex-col gap-4 text-[13px] text-body">
        {isLoading && (
          <div className="flex flex-col gap-3">
            <Skeleton className="h-20 w-full rounded-card" />
            <Skeleton className="h-20 w-full rounded-card" />
          </div>
        )}

        {!isLoading && error && (
          <ApiErrorState
            error={error}
            compact
            eyebrow={t('equipmentHistory.error.eyebrow', 'Lịch sử trạng thái')}
            title={t('equipmentHistory.error.title', 'Không thể tải lịch sử trạng thái')}
            onRetry={() => refetch()}
            isRetrying={isFetching}
          />
        )}

        {!isLoading && !error && events.length === 0 && (
          <div className="py-8">
            <EmptyState
              title={t('equipmentHistory.empty.title', 'Chưa có lịch sử trạng thái')}
              description={t(
                'equipmentHistory.empty.description',
                'Thiết bị này chưa ghi nhận bất kỳ sự kiện thay đổi trạng thái nào.',
              )}
            />
          </div>
        )}

        {!isLoading && !error && events.length > 0 && (
          <div className="divide-y divide-hairline">
            {events.map((evt, idx) => {
              const actorKey = evt.actorType ? evt.actorType.toLowerCase() : '';
              const actorLabel = t(`equipmentHistory.actor.${actorKey}`, {
                defaultValue: evt.actorType || '',
              });

              const actorBadgeClass =
                evt.actorType === 'STAFF'
                  ? 'border-owner/30 bg-owner-soft text-owner'
                  : evt.actorType === 'ADMIN'
                    ? 'border-brand/30 bg-brand-soft text-brand'
                    : 'border-line bg-surface-2 text-faint';

              return (
                <div key={evt.id || idx} className="flex flex-col gap-2 py-3.5 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-medium ${actorBadgeClass}`}
                      >
                        {evt.actorType === 'SYSTEM' ? (
                          <IconWrench size={11} />
                        ) : evt.actorType === 'ADMIN' ? (
                          <IconShield size={11} />
                        ) : (
                          <IconUsers size={11} />
                        )}
                        <span>{actorLabel}</span>
                      </span>
                      <span className="text-[12px] text-muted">
                        {evt.dimension === 'CHARGE_POINT'
                          ? t('equipmentHistory.chargePointLabel', 'Trụ sạc')
                          : t('equipmentHistory.connectorLabel', 'Súng sạc')}
                      </span>
                    </div>
                    <span className="flex items-center gap-1 tabular-nums text-faint">
                      <IconClock size={11} />
                      <span>{formatDateTimeVn(evt.performedAt)}</span>
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-[12px]">
                    <StatusPill
                      tone={toneFor(evt.fromStatus)}
                      label={t(`equipmentHistory.status.${evt.fromStatus}`, {
                        defaultValue: evt.fromStatus,
                      })}
                    />
                    <IconArrowRight size={12} className="text-faint" aria-hidden="true" />
                    <StatusPill
                      tone={toneFor(evt.toStatus)}
                      label={t(`equipmentHistory.status.${evt.toStatus}`, {
                        defaultValue: evt.toStatus,
                      })}
                    />
                  </div>

                  {evt.reason && (
                    <div className="rounded-ctl bg-surface-2 px-2.5 py-1.5 text-[12px] leading-relaxed text-body">
                      <span className="font-medium text-muted">
                        {t('equipmentHistory.reasonLabel', 'Lý do:')}{' '}
                      </span>
                      <span className="font-medium text-ink">{formatStatusReason(evt.reason, t, evt)}</span>
                    </div>
                  )}

                  {evt.performedByDisplayName && (
                    <div className="text-[11.5px] text-faint">
                      {t('equipmentHistory.performedBy', 'Thực hiện bởi:')}{' '}
                      <span className="font-medium text-muted">{evt.performedByDisplayName}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Drawer>
  );
}

const STATUS_TONES: Record<string, 'good' | 'warn' | 'bad' | 'brand' | 'neutral'> = {
  PENDING_ACTIVATION: 'neutral',
  ACTIVE: 'good',
  SUSPENDED: 'warn',
  AVAILABLE: 'good',
  OFFLINE: 'bad',
  MAINTENANCE: 'warn',
  IN_USE: 'brand',
};

function toneFor(status: string): 'good' | 'warn' | 'bad' | 'brand' | 'neutral' {
  return STATUS_TONES[String(status).toUpperCase()] ?? 'neutral';
}
