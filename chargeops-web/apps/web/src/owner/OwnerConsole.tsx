import { useMemo, useCallback, type ComponentType } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import {
  ApiProvider,
  createServices,
  useApi,
  resolveNotificationI18n,
  type OwnerOperationsSummary as OwnerDashboardData,
  type StaffDashboard as StaffDashboardData,
  type Station,
  type AppNotification,
} from '@chargeops/api';
import { useAuth } from '@chargeops/auth';
import i18n from '../i18n';
import {
  AppShell,
  ComingSoon,
  IconCalendar,
  IconBell,
  IconBolt,
  IconCard,
  IconChat,
  IconGrid,
  IconLifebuoy,
  IconPin,
  IconShield,
  IconTag,
  IconUsers,
  IconBook,
  IconSparkles,
  NotificationBell,
  NotificationToastStack,
  type NotificationItem,
  type ShellNavItem,
} from '@chargeops/ui';
import { OwnerDashboard as Dashboard } from './pages/OwnerDashboard';
import { Stations } from './pages/Stations';
import { Bookings } from './pages/Bookings';
import { Chargers } from './pages/Chargers';
import {
  useNotifications,
  useUnreadCount,
  useMarkAsRead,
  useMarkAllAsRead,
  useDeleteNotification,
} from '../shared/notifications/useNotifications';
import { useNotificationRealtime } from '../shared/notifications/useNotificationRealtime';
import { formatRelativeTime } from '../shared/notifications/formatRelativeTime';
import { Pricing } from './pages/Pricing';
import { License } from './pages/License';
import { Assistant } from './pages/Assistant';
import { OwnerAgentsSetup } from './pages/OwnerAgentsSetup';
import { LegalPolicies } from '../shared/legal/LegalPolicies';
import { Revenue } from './pages/Revenue';
import { Staff } from './pages/Staff';
import { NotificationsShowcase } from './pages/NotificationsShowcase';
import { OwnerNotifications } from './pages/OwnerNotifications';
import { Dashboard as StaffDashboard } from '../staff/pages/Dashboard';
import { TicketsRoute } from '../shared/tickets/TicketsRoute';
import { SettingsPage } from '../shared/settings/SettingsPage';
import { useUserProfile } from '../shared/profile/useUserProfile';
import { HeaderSearch } from '../shared/search/HeaderSearch';
import { makeGlobalLoad, type GlobalSearchRoutes } from '../shared/search/makeGlobalLoad';
import { PlatformSwitcher } from '../shared/nav/PlatformSwitcher';

/** Screens with a real implementation (others fall back to ComingSoon). */
const PAGES: Record<string, ComponentType> = {
  dashboard: Dashboard,
  stations: Stations,
  bookings: Bookings,
  chargers: Chargers,
  pricing: Pricing,
  revenue: Revenue,
  license: License,
  assistant: Assistant,
  agents: OwnerAgentsSetup,
  legal: () => (
    <LegalPolicies audience="OWNER" defaultSlug="station-owner-license-agreement" queryKeyPrefix="owner" />
  ),
  staff: Staff,
  notifications: OwnerNotifications,
  'notifications-showcase': NotificationsShowcase,
  tickets: () => <TicketsRoute admin={false} />,
};

// Sidebar sections: day-to-day operations, the business setup, then reference.
const NAV = [
  { key: 'dashboard', group: 'operations', icon: <IconGrid size={17} /> },
  { key: 'notifications', group: 'operations', icon: <IconBell size={17} /> },
  { key: 'bookings', group: 'operations', icon: <IconCalendar size={17} /> },
  { key: 'chargers', group: 'operations', icon: <IconBolt size={17} /> },
  { key: 'tickets', group: 'operations', icon: <IconLifebuoy size={17} /> },
  { key: 'stations', group: 'business', icon: <IconPin size={17} /> },
  { key: 'pricing', group: 'business', icon: <IconTag size={17} /> },
  { key: 'revenue', group: 'business', icon: <IconCard size={17} /> },
  { key: 'staff', group: 'business', icon: <IconUsers size={17} /> },
  { key: 'license', group: 'business', icon: <IconShield size={17} /> },
  { key: 'assistant', group: 'reference', icon: <IconChat size={17} /> },
  { key: 'agents', group: 'reference', icon: <IconSparkles size={17} /> },
  { key: 'legal', group: 'reference', icon: <IconBook size={17} /> },
];

/**
 * Station staff reuse the owner shell but only see day-to-day operations
 * (FR17 capability matrix). Anything absent here has no route generated either,
 * so a hand-typed /staff/staff URL falls through to the dashboard rather than
 * rendering an owner-only screen. This is UX convenience, not the security
 * boundary — BR-ACC-05 requires the server to enforce it independently.
 */
const STAFF_KEYS = new Set(['dashboard', 'bookings', 'chargers', 'tickets']);

// Owner and staff both see station-scoped data.
/**
 * Owner console, mounted at `base` (`/owner` or `/staff`). When `reduced`, the
 * menu is trimmed to the staff subset — owner-only pages have no route, so a
 * hand-typed URL falls through to the dashboard.
 */
import { OwnerStationProvider, useOwnerStation } from './context/OwnerStationContext';

function OwnerConsoleContent({
  base,
  reduced,
  nav,
  activeKey,
}: {
  base: string;
  reduced: boolean;
  nav: (ShellNavItem & { title: string; subtitle: string })[];
  activeKey: string;
}) {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { t } = useTranslation('owner');
  const api = useApi();
  const { avatarUrl } = useUserProfile();
  const { stations, selectedStationId, setSelectedStationId, currentStation } = useOwnerStation();

  const searchLoad = useMemo(() => {
    const routes: GlobalSearchRoutes = {
      TICKET: (tk) => navigate(`${base}/tickets/${tk.id}`),
      CHARGER: () => navigate(`${base}/chargers`),
      BOOKING: () => navigate(`${base}/bookings`),
      LICENSE: () => navigate(`${base}/license`),
      LEGAL_DOCUMENT: () => navigate(`${base}/legal`),
    };
    // Staff subset has no stations route — drop the group instead of a dead row.
    if (!reduced) {
      routes.STATION = (s) => {
        setSelectedStationId(s.id);
        navigate(`${base}/stations?stationId=${s.id}`);
      };
    }
    return makeGlobalLoad(api.search, routes);
  }, [api, base, navigate, reduced, setSelectedStationId]);

  // Same queryKey/queryFn the Dashboard page itself uses — react-query dedupes, no extra network call after first mount.
  const dashboardQuery = useQuery<OwnerDashboardData | StaffDashboardData>({
    queryKey: reduced ? ['dashboard', 'staff'] : ['dashboard', 'owner'],
    queryFn: () => (reduced ? api.dashboard.staff() : api.dashboard.owner()),
  });

  const notifContext = reduced ? 'staff' : 'owner';
  const notifParams = useMemo(
    () => ({
      context: notifContext,
      size: 5,
    }),
    [notifContext],
  );
  const { items: serverNotifications = [] } = useNotifications(notifParams);
  const { data: serverUnreadCount } = useUnreadCount({
    context: notifContext,
  });
  const mutationScope = useMemo(
    () => ({ context: notifContext }),
    [notifContext],
  );
  const markAsRead = useMarkAsRead(mutationScope);
  const markAllAsRead = useMarkAllAsRead(mutationScope);
  const deleteNotif = useDeleteNotification(mutationScope);

  const handleNavigate = useCallback(
    (path: string) => navigate(`${base}${path}`),
    [base, navigate],
  );

  const { toasts, dismissToast, connectionStatus } = useNotificationRealtime({
    context: notifContext,
    onNavigate: handleNavigate,
  });

  const notificationItems = useMemo<NotificationItem[]>(() => {
    // 1. Defensively extract notifications array regardless of envelope shape
    const notifArray: AppNotification[] = Array.isArray(serverNotifications)
      ? serverNotifications
      : Array.isArray((serverNotifications as any)?.items)
        ? (serverNotifications as any).items
        : Array.isArray((serverNotifications as any)?.data)
          ? (serverNotifications as any).data
          : [];

    const items: NotificationItem[] = notifArray.map((n) => {
      const displayTime = n.time || formatRelativeTime(n.createdAt, t);

      const navigateToTarget = () => {
        if (n.primaryAction?.actionUrl) {
          navigate(`${base}${n.primaryAction.actionUrl}`);
        } else if (n.target?.type === 'OPEN_BOOKING' && n.target.bookingId) {
          navigate(`${base}/bookings?bookingId=${n.target.bookingId}`);
        } else if (n.target?.type === 'OPEN_TICKET' && n.target.ticketId) {
          navigate(`${base}/tickets/${n.target.ticketId}`);
        } else if (n.target?.type === 'OPEN_STATION' && n.target.stationId) {
          navigate(`${base}/stations?stationId=${n.target.stationId}`);
        } else if (n.target?.type === 'OPEN_REFUND') {
          navigate(`${base}/revenue`);
        } else if (n.category === 'booking') {
          navigate(`${base}/bookings`);
        } else if (n.category === 'ticket') {
          navigate(`${base}/tickets`);
        } else if (n.category === 'station') {
          navigate(`${base}/stations`);
        } else {
          navigate(`${base}/notifications`);
        }
      };

      return {
        id: n.id,
        source: 'persisted',
        title: resolveNotificationI18n(n.title, t),
        subtitle: resolveNotificationI18n(n.subtitle, t),
        body: resolveNotificationI18n(n.body, t),
        time: displayTime,
        tone: n.tone ?? n.severity,
        read: n.read,
        category: n.category,
        stationName: n.stationName,
        chargerId: n.chargerId,
        badge: n.badge,
        actionLabel: resolveNotificationI18n(n.actionLabel || n.primaryAction?.label, t),
        onSelect: navigateToTarget,
        onAction: navigateToTarget,
      };
    });

    return items;
  }, [serverNotifications, base, navigate, t]);

  return (
    <>
      {connectionStatus === 'reconnecting' && <div role="status" className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-full border border-warn-border bg-warn-soft px-4 py-2 text-xs font-medium text-warn-deep">{t('common:realtime.reconnecting')}</div>}
      <NotificationToastStack toasts={toasts} onDismiss={dismissToast} />
      <AppShell
      nav={nav}
      activeKey={activeKey}
      onNavigate={(key) => navigate(`${base}/${key}`)}
      accent="owner"
      rolePill={
        reduced
          ? { label: t('console.role.staff'), bg: 'var(--color-chip)', fg: 'var(--color-muted)' }
          : { label: t('console.role.owner'), bg: 'var(--color-owner-soft)', fg: 'var(--color-owner-deep)' }
      }
      station={currentStation ? `${currentStation.name} (${currentStation.stationCode || currentStation.id})` : undefined}
      stations={
        reduced
          ? undefined
          : stations.map((s) => ({
              id: s.id,
              name: s.name,
              stationCode: s.stationCode,
              city: s.city || s.provinceName,
              status: s.status,
            }))
      }
      selectedStationId={reduced ? undefined : selectedStationId}
      onSelectStation={reduced ? undefined : setSelectedStationId}
      userName={user?.name ?? '···'}
      userEmail={user?.email}
      userAvatarUrl={avatarUrl}
      search={<HeaderSearch load={searchLoad} accent="owner" />}
      platformSwitcher={<PlatformSwitcher />}
      notifications={
        <NotificationBell
          items={notificationItems}
          unreadCount={serverUnreadCount}
          categories={reduced ? ['all', 'ticket', 'account'] : ['all', 'ticket', 'finance']}
          emptyLabel={t('notifications.empty')}
          onOpenCenter={() => navigate(`${base}/notifications`)}
          onMarkRead={(id) => {
            if (id === 'offline' || id === 'license') return;
            markAsRead.mutate(id);
          }}
          onMarkAllRead={() => markAllAsRead.mutate()}
          onDismiss={(id) => {
            if (id === 'offline' || id === 'license') return;
            deleteNotif.mutate(id);
          }}
        />
      }
      onSettings={() => navigate(`${base}/settings`)}
      onLogout={logout}
    >
      <Routes>
        <Route index element={<Navigate to={`${base}/dashboard`} replace />} />
        {nav.map((n) => {
          const Page = n.key === 'dashboard' && reduced ? StaffDashboard : PAGES[n.key];
          return (
            <Route
              key={n.key}
              path={`${n.key}/*`}
              element={Page ? <Page /> : <ComingSoon title={n.title} />}
            />
          );
        })}
        {/* Settings lives behind the header avatar menu, not the sidebar. */}
        <Route path="settings" element={<SettingsPage accent="owner" />} />
        {/* Public entry point linked from chargeops.online ("Đăng ký kết nối trạm"). */}
        {!reduced && (
          <Route path="register" element={<Navigate to={`${base}/stations?register=1`} replace />} />
        )}
        <Route path="*" element={<Navigate to={`${base}/dashboard`} replace />} />
      </Routes>
    </AppShell>
    </>
  );
}

/**
 * Owner console, mounted at `base` (`/owner` or `/staff`). When `reduced`, the
 * menu is trimmed to the staff subset — owner-only pages have no route, so a
 * hand-typed URL falls through to the dashboard.
 */
export function OwnerConsole({ base, reduced = false }: { base: string; reduced?: boolean }) {
  const location = useLocation();
  const { getToken } = useAuth();
  const { t } = useTranslation('owner');
  const services = useMemo(
    () => createServices({ ownerView: true, getToken, getLanguage: () => i18n.language }),
    [getToken],
  );

  const items = reduced ? NAV.filter((n) => STAFF_KEYS.has(n.key)) : NAV;
  const nav: (ShellNavItem & { title: string; subtitle: string })[] = items.map((item) => ({
    key: item.key,
    icon: item.icon,
    group: t(`console.navGroup.${item.group}`),
    label: t(`console.nav.${item.key}.label`),
    title: t(`console.nav.${item.key}.title`),
    subtitle: t(`console.nav.${item.key}.subtitle`),
  }));

  const activeKey = location.pathname.split('/')[2] || 'dashboard';

  return (
    <ApiProvider services={services}>
      <OwnerStationProvider reduced={reduced}>
        <OwnerConsoleContent
          base={base}
          reduced={reduced}
          nav={nav}
          activeKey={activeKey}
        />
      </OwnerStationProvider>
    </ApiProvider>
  );
}
