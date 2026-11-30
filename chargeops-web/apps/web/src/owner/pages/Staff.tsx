import { useTranslation } from 'react-i18next';
import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useApi, formatDateVn, type StationStaffMember, type Station } from '@chargeops/api';
import {
  Avatar,
  Banner,
  Button,
  Card,
  EmptyState,
  FilterTabs,
  IconPlusCircle,
  IconUsers,
  PageHeader,
  SearchInput,
  Select,
  Skeleton,
  StatusPill,
  useToast,
} from '@chargeops/ui';
import { getApiErrorMessage } from '../../i18n';
import {
  StaffAssignForm,
  StaffCapabilityMatrix,
  RevokeStaffModal,
  InviteStaffModal,
  StaffInvitationsTable,
} from '../features/staff';

type StaffTab = 'members' | 'invitations';

export function Staff() {
  const { t } = useTranslation('owner');
  const api = useApi();
  const qc = useQueryClient();
  const toast = useToast();

  const [search, setSearch] = useState('');
  const [stationFilter, setStationFilter] = useState('ALL');
  const [memberToRevoke, setMemberToRevoke] = useState<StationStaffMember | null>(null);
  const [tab, setTab] = useState<StaffTab>('members');
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteStationId, setInviteStationId] = useState('');

  const stationsQ = useQuery({
    queryKey: ['stations', 'mine'],
    queryFn: () => api.stations.mine(),
  });

  const stationsList: Station[] = useMemo(() => {
    return (
      (Array.isArray(stationsQ.data)
        ? stationsQ.data
        : (stationsQ.data as { items?: Station[] } | undefined)?.items) ?? []
    );
  }, [stationsQ.data]);

  const staffQ = useQuery({
    queryKey: ['staff', 'mine', stationFilter],
    queryFn: () => api.staff.list(stationFilter === 'ALL' ? undefined : stationFilter),
    enabled: stationsQ.isSuccess,
  });

  const filterStationOptions = useMemo(() => {
    return [
      { value: 'ALL', label: t('staff.list.allStations') },
      ...stationsList
        .filter((s) => s.status === 'active' || s.status === 'ACTIVE')
        .map((s) => ({ value: s.id, label: s.name })),
    ];
  }, [stationsList, t]);

  const invitableStations = useMemo(
    () => stationsList.filter((s) => s.status === 'active' || s.status === 'ACTIVE'),
    [stationsList],
  );

  // Invitations are per station — default the filter to the first active one.
  useEffect(() => {
    if (inviteStationId || !invitableStations[0]) return;
    setInviteStationId(invitableStations[0].id);
  }, [invitableStations, inviteStationId]);

  const inviteStation =
    invitableStations.find((s) => s.id === inviteStationId) ?? invitableStations[0] ?? null;

  const inviteStationOptions = invitableStations.map((s) => ({ value: s.id, label: s.name }));

  const revokeMutation = useMutation({
    mutationFn: (m: StationStaffMember) =>
      api.staff.revoke(m.stationId, m.assignmentId),
    onSuccess: (_r, m) => {
      qc.invalidateQueries({ queryKey: ['staff'] });
      toast(
        t('staff.revokeToast', {
          name: m.displayName || m.name || m.email,
          station: m.stationName,
        }),
        'success',
      );
      setMemberToRevoke(null);
    },
    onError: (e) => toast(getApiErrorMessage(e), 'error'),
  });

  // Filter staff by station and search term
  const filteredStaff = useMemo(() => {
    const list = staffQ.data ?? [];
    return list.filter((m) => {
      if (stationFilter !== 'ALL' && m.stationId !== stationFilter) {
        return false;
      }
      if (search.trim()) {
        const query = search.trim().toLowerCase();
        const matchName = (m.displayName || m.name || '').toLowerCase().includes(query);
        const matchEmail = (m.email || '').toLowerCase().includes(query);
        const matchNote = (m.note || '').toLowerCase().includes(query);
        const matchStation = (m.stationName || '').toLowerCase().includes(query);
        if (!matchName && !matchEmail && !matchNote && !matchStation) {
          return false;
        }
      }
      return true;
    });
  }, [staffQ.data, stationFilter, search]);

  // Group filtered staff by station
  const byStation = useMemo(() => {
    const map = new Map<string, { stationName: string; members: StationStaffMember[] }>();
    for (const m of filteredStaff) {
      const entry = map.get(m.stationId) ?? { stationName: m.stationName, members: [] };
      entry.members.push(m);
      map.set(m.stationId, entry);
    }
    return [...map.entries()];
  }, [filteredStaff]);

  return (
    <>
      <PageHeader title={t('staff.title')} subtitle={t('staff.subtitle')} />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <FilterTabs<StaffTab>
          tabs={[
            { key: 'members', label: t('staff.tabs.members'), count: filteredStaff.length },
            { key: 'invitations', label: t('staff.tabs.invitations') },
          ]}
          active={tab}
          onChange={setTab}
          accent="owner"
        />
        <Button accent="owner" onClick={() => setInviteOpen(true)} disabled={!inviteStation}>
          <IconPlusCircle size={15} />
          {t('staff.invite.openBtn')}
        </Button>
      </div>

      {tab === 'members' && (
        <div className="grid items-start gap-4 lg:grid-cols-[1fr_1.4fr]">
          {/* Left Column: Assignment Form & Capability Matrix */}
          <div className="flex flex-col gap-4">
            <StaffAssignForm stations={stationsList} />
            <StaffCapabilityMatrix />
          </div>

          {/* Right Column: Staff Management List */}
          <div className="flex flex-col gap-3.5">
            {/* Header & Filter Toolbar */}
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                <span className="text-[15px] font-bold text-ink">{t('staff.list.title')}</span>
                <span className="rounded-full bg-owner-soft px-2.5 py-0.5 text-[11px] font-bold text-owner-deep">
                  {t('staff.list.count', { count: filteredStaff.length })}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="w-48 sm:w-56">
                  <SearchInput
                    value={search}
                    onChange={setSearch}
                    placeholder={t('staff.list.searchPlaceholder')}
                    accent="owner"
                  />
                </div>
                <div className="w-40 sm:w-44">
                  <Select
                    value={stationFilter}
                    onChange={setStationFilter}
                    options={filterStationOptions}
                    accent="owner"
                  />
                </div>
              </div>
            </div>

            {/* List Content */}
            {staffQ.isLoading ? (
              <Card className="p-4 flex flex-col gap-3">
                {Array.from({ length: 3 }, (_, i) => (
                  <Skeleton key={i} className="h-16 w-full rounded-ctl" />
                ))}
              </Card>
            ) : byStation.length === 0 ? (
              <Card className="p-6">
                <EmptyState>
                  {(staffQ.data?.length ?? 0) === 0
                    ? t('staff.list.empty')
                    : t('staff.list.noSearchResult')}
                </EmptyState>
              </Card>
            ) : (
              <div className="flex flex-col gap-3.5">
                {byStation.map(([id, { stationName, members }]) => (
                  <Card key={id} className="overflow-hidden">
                    {/* Station Header */}
                    <div className="flex items-center justify-between gap-3 border-b border-hairline bg-surface-2 px-4 py-2.5">
                      <span className="truncate text-[13px] font-semibold text-ink">{stationName}</span>
                      <span className="shrink-0 tabular-nums text-[11.5px] text-faint">{id}</span>
                    </div>

                    {/* Staff Members at Station */}
                    <div className="divide-y divide-hairline">
                      {members.map((m) => {
                        const staffName = m.displayName || m.name || m.email;
                        const dateStr = m.assignedAt || m.createdAt || '';

                        return (
                          <div
                            key={m.assignmentId}
                            className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div className="flex items-start gap-3 min-w-0">
                              {/* Avatar */}
                              <Avatar name={staffName} src={m.avatarUrl} size="md" tone="owner" />

                              {/* Details */}
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="truncate text-[13.5px] font-semibold text-ink">
                                    {staffName}
                                  </span>
                                  <StatusPill tone="good" label={t('staff.list.activeBadge')} />
                                </div>

                                <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[12.5px] text-muted">
                                  <span className="break-all">{m.email}</span>
                                  {m.maskedPhone && <span>· {m.maskedPhone}</span>}
                                  {dateStr && (
                                    <span>· {t('staff.list.since', { date: formatDateVn(dateStr) })}</span>
                                  )}
                                </div>

                                {m.note && (
                                  <div className="mt-1 text-[12px] text-body">
                                    <span className="mr-1 text-muted">{t('staff.list.note')}:</span>
                                    {m.note}
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Revoke Button */}
                            <div className="shrink-0 self-end sm:self-center">
                              <Button
                                variant="danger-soft"
                                size="sm"
                                onClick={() => setMemberToRevoke(m)}
                              >
                                {t('staff.list.revokeBtn')}
                              </Button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </Card>
                ))}
              </div>
            )}

            {/* Revoke Information Footer Note */}
            <Banner
              status="info"
              title={t('staff.list.note')}
              description={t('staff.list.revokeNote')}
              className="!mb-0"
            />
          </div>
        </div>
      )}

      {tab === 'invitations' && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-[13px] font-bold text-ink">{t('staff.invitations.stationLabel')}</span>
            <div className="w-64">
              <Select
                value={inviteStation?.id ?? ''}
                onChange={setInviteStationId}
                options={inviteStationOptions}
                accent="owner"
                aria-label={t('staff.invitations.stationLabel')}
              />
            </div>
          </div>

          {inviteStation ? (
            <StaffInvitationsTable stationId={inviteStation.id} />
          ) : (
            <Card className="p-6">
              <EmptyState title={t('staff.invitations.noStation')} />
            </Card>
          )}
        </div>
      )}

      {/* Revoke Confirmation Modal */}
      <RevokeStaffModal
        member={memberToRevoke}
        open={Boolean(memberToRevoke)}
        onClose={() => setMemberToRevoke(null)}
        onConfirm={(m) => revokeMutation.mutate(m)}
        isPending={revokeMutation.isPending}
      />

      {/* Staff invitation (Ops-01) — always targets the station chosen in the invitations tab */}
      <InviteStaffModal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        stationId={inviteStation?.id ?? null}
        stationName={inviteStation?.name}
      />
    </>
  );
}
