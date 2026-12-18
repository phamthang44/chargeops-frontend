import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthGate, AuthProvider, type Role } from '@chargeops/auth';
import { ToastProvider } from '@chargeops/ui';
import { RoleRouter } from './RoleRouter';
import { ThemeProvider } from './theme';
import i18n from './i18n';
import { shouldRetryApiError } from '@chargeops/api';
import { AppErrorBoundary } from './shared/components/AppErrorBoundary';

/**
 * ChargeOps operator console — one app, one origin, one Keycloak client.
 *
 * MOCK MODE (current): there is no portal picker. We stand in for a Keycloak
 * token by choosing a mock identity; `?as=admin|owner|staff|driver` in the URL
 * selects which set of realm roles the "token" carries (default: owner). This
 * is purely a demo affordance — in real mode the roles come from the decoded
 * access token via rolesFromRealm(realm_access.roles) and nothing is picked.
 */
const MOCK_USERS: Record<string, { id: string; name: string; email: string; roles: Role[] }> = {
  admin: { id: '00000000-0000-4000-8000-000000000001', name: 'Quản trị hệ thống', email: 'demo-user-02@example.com', roles: ['platform_admin'] },
  owner: { id: '00000000-0000-4000-8000-000000000002', name: 'Vũ Anh (EVGo Co.)', email: 'demo-user-12@example.com', roles: ['station_owner'] },
  staff: { id: '00000000-0000-4000-8000-000000000003', name: 'Nhân viên Trạm Hà Đông', email: 'demo-user-15@example.com', roles: ['staff'] },
  driver: { id: '00000000-0000-4000-8000-000000000004', name: 'Tài xế', email: 'demo-user-05@example.com', roles: ['driver'] },
};

function pickMockUser() {
  const as = new URLSearchParams(window.location.search).get('as');
  return MOCK_USERS[as ?? ''] ?? MOCK_USERS.owner;
}

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: shouldRetryApiError, refetchOnWindowFocus: false } },
});

// Cached API data (station province/ward names, location lists…) is localized
// server-side via Accept-Language — drop the cache so queries refetch in the
// new language.
i18n.on('languageChanged', () => {
  queryClient.invalidateQueries();
});

export function App() {
  return (
    <AppErrorBoundary>
      <ThemeProvider>
        <AuthProvider mockUser={pickMockUser()}>
          <AuthGate>
            <QueryClientProvider client={queryClient}>
              <ToastProvider>
                <BrowserRouter>
                  <RoleRouter />
                </BrowserRouter>
              </ToastProvider>
            </QueryClientProvider>
          </AuthGate>
        </AuthProvider>
      </ThemeProvider>
    </AppErrorBoundary>
  );
}
