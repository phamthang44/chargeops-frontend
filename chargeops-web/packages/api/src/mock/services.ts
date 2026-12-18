/**
 * In-memory implementation of every service — the app's data source until the
 * Spring Boot backend exists. Simulates network latency so loading states are
 * real, and mutates the in-memory DB so flows (cancel, approve, rename…) feel
 * live within a session.
 */
import type { Services, LegalDocumentDetail, GlobalSearchGroup, GlobalSearchHit, GlobalSearchType } from '../services';
import { ApiError } from '../http';
import { mockOwnerFinanceAnalytics } from './ownerFinanceAnalytics';
import type {
  AdministrativeProvince,
  AdministrativeWard,
  Booking,
  BookingStatus,
  BookingSummary,
  ChargePoint,
  Connector,
  License,
  LicenseStatus,
  LicenseStatusEventDto,
  OwnerOperationsSummary,
  OwnerDashboardActivity,
  OwnerDashboardAttentionItem,
  OwnerDashboardAttentionPage,
  OwnerDashboardStationPage,
  StaffDashboardSummary,
  StaffDashboardPage,
  StaffDashboardBookingItem,
  StaffDashboardBookingView,
  StaffDashboardEquipmentItem,
  StaffDashboardTicketItem,
  StaffDashboardTicketView,
  PaymentMethod,
  ExecuteRefundRequest,
  RefundAttemptItem,
  RefundDetail,
  RefundQueueSummary,
  RefundStatus,
  OwnerFinanceBooking,
  OwnerFinanceSummary,
  OwnerRefund,
  OwnerRefundsSummary,
  OwnerRefundRetryPayload,
  TicketEscalation,
  TicketEscalationsSummary,
  EscalateTicketPayload,
  ReviewTicketEscalationPayload,
  Station,
  StationRegistrationDetail,
  StationApprovalDetail,
  StationApprovalSummary,
  StationAsset,
  StaffAssignmentStatus,
  CurrentStaffContextResponse,
  StationStaffMember,
  StationStatusHistory,
  TicketMessage,
  TicketStatus,
  TicketEvent,
  StationTicketKpis,
  AssignTicketRequest,
  ResolveTicketRequest,
  TransactionSummary,
  UserProfile,
  UserProfileUpdateRequest,
  ApiBookingStatus,
  OwnerBookingListItem,
  OwnerBookingDetail,
  OwnerBookingSummary,
  OperationalBooking,
  AdminRefundPolicyContext,
  AdminBookingDossier,
  AdminReviewRefundPolicyPayload,
  AdminReviewRefundPolicyResponse,
  OwnerAcceptStationFailurePayload,
  OwnerCancelBookingPayload,
  OwnerStationFailureContext,
  StationFailureCommandResponse,
  ServiceFailureDecisionSummary,
  ConnectorIncidentResponse,
  ConnectorStatusEvent,
  ReportConnectorIncidentRequest,
  RecoverConnectorIncidentRequest,
  ResolveIncidentSessionRequest,
  AffectedIncidentBooking,
  StaffStationOverview,
  StaffChargePointItem,
  StaffConnectorItem,
  StaffEquipmentHistoryItem,
  StaffInvitationResponse,
  StaffInvitationStatus,
  StaffOperationalBooking,
  AdminUserProfile,
  AdminUserSummary,
  AdminUserStatusRequest,
  AdminUserStatusResponse,
  AdminUserRole,
  AdminUserStatusValue,
  AdminOperationsSummary,
  AdminDashboardApprovalItem,
  AdminDashboardTicketItem,
  AdminDashboardQueuePage,
  DashboardSort,
  Page,
  ProhibitedTerm,
  ProhibitedTermInput,
  ProhibitedTermUpdate,
  ProhibitedTermStatusUpdate,
  ProhibitedTermChange,
  ProhibitedTermCheckRequest,
  ProhibitedTermCheckResult,
  ProhibitedTermFilterParams,
  StationAmenitiesResponse,
  OwnerAiAgentCatalog,
  OwnerAiAgentConnection,
} from '../types';
import { STATION_SCOPED_CATEGORIES, AMENITY_CATALOG } from '../types';
import { buildMockDb } from './seed';
import { initialMockProhibitedTerms, initialMockTermChanges } from './prohibited-terms.data';

let mockTerms: ProhibitedTerm[] = [...initialMockProhibitedTerms];
let mockChanges: ProhibitedTermChange[] = [...initialMockTermChanges];

const MOCK_PROVINCES: AdministrativeProvince[] = [
  { code: '01', name: 'Hà Nội', fullName: 'Thành phố Hà Nội' },
  { code: '79', name: 'Hồ Chí Minh', fullName: 'Thành phố Hồ Chí Minh' },
  { code: '48', name: 'Đà Nẵng', fullName: 'Thành phố Đà Nẵng' },
  { code: '92', name: 'Cần Thơ', fullName: 'Thành phố Cần Thơ' },
  { code: '31', name: 'Hải Phòng', fullName: 'Thành phố Hải Phòng' },
];

const MOCK_WARDS: Record<string, AdministrativeWard[]> = {
  '01': [
    { code: '00001', provinceCode: '01', name: 'Phúc Xá', fullName: 'Phường Phúc Xá' },
    { code: '00004', provinceCode: '01', name: 'Trúc Bạch', fullName: 'Phường Trúc Bạch' },
    { code: '00006', provinceCode: '01', name: 'Vĩnh Phúc', fullName: 'Phường Vĩnh Phúc' },
    { code: '00028', provinceCode: '01', name: 'Hàng Bạc', fullName: 'Phường Hàng Bạc' },
    { code: '00037', provinceCode: '01', name: 'Tràng Tiền', fullName: 'Phường Tràng Tiền' },
  ],
  '79': [
    { code: '26734', provinceCode: '79', name: 'Bến Nghé', fullName: 'Phường Bến Nghé' },
    { code: '26737', provinceCode: '79', name: 'Bến Thành', fullName: 'Phường Bến Thành' },
    { code: '26740', provinceCode: '79', name: 'Cầu Kho', fullName: 'Phường Cầu Kho' },
    { code: '26743', provinceCode: '79', name: 'Cầu Ông Lãnh', fullName: 'Phường Cầu Ông Lãnh' },
    { code: '26746', provinceCode: '79', name: 'Cô Giang', fullName: 'Phường Cô Giang' },
    { code: '26884', provinceCode: '79', name: 'Thảo Điền', fullName: 'Phường Thảo Điền' },
  ],
  '48': [
    { code: '20194', provinceCode: '48', name: 'Hải Châu 1', fullName: 'Phường Hải Châu 1' },
    { code: '20197', provinceCode: '48', name: 'Hải Châu 2', fullName: 'Phường Hải Châu 2' },
    { code: '20200', provinceCode: '48', name: 'Thạch Thang', fullName: 'Phường Thạch Thang' },
  ],
  '92': [
    { code: '31147', provinceCode: '92', name: 'Tân An', fullName: 'Phường Tân An' },
    { code: '31150', provinceCode: '92', name: 'An Cư', fullName: 'Phường An Cư' },
    { code: '31153', provinceCode: '92', name: 'An Hòa', fullName: 'Phường An Hòa' },
  ],
  '31': [
    { code: '11383', provinceCode: '31', name: 'Hoàng Văn Thụ', fullName: 'Phường Hoàng Văn Thụ' },
    { code: '11386', provinceCode: '31', name: 'Minh Khai', fullName: 'Phường Minh Khai' },
  ],
};

const MOCK_PROVINCES_EN: Record<string, { name: string; fullName: string }> = {
  '01': { name: 'Hanoi', fullName: 'Hanoi City' },
  '79': { name: 'Ho Chi Minh City', fullName: 'Ho Chi Minh City' },
  '48': { name: 'Da Nang', fullName: 'Da Nang City' },
  '92': { name: 'Can Tho', fullName: 'Can Tho City' },
  '31': { name: 'Hai Phong', fullName: 'Hai Phong City' },
};

const MOCK_WARDS_EN: Record<string, Record<string, { name: string; fullName: string }>> = {
  '01': {
    '00001': { name: 'Phuc Xa', fullName: 'Phuc Xa Ward' },
    '00004': { name: 'Truc Bach', fullName: 'Truc Bach Ward' },
    '00006': { name: 'Vinh Phuc', fullName: 'Vinh Phuc Ward' },
    '00028': { name: 'Hang Bac', fullName: 'Hang Bac Ward' },
    '00037': { name: 'Trang Tien', fullName: 'Trang Tien Ward' },
  },
  '79': {
    '26734': { name: 'Ben Nghe', fullName: 'Ben Nghe Ward' },
    '26737': { name: 'Ben Thanh', fullName: 'Ben Thanh Ward' },
    '26740': { name: 'Cau Kho', fullName: 'Cau Kho Ward' },
    '26743': { name: 'Cau Ong Lanh', fullName: 'Cau Ong Lanh Ward' },
    '26746': { name: 'Co Giang', fullName: 'Co Giang Ward' },
    '26884': { name: 'Thao Dien', fullName: 'Thao Dien Ward' },
  },
  '48': {
    '20194': { name: 'Hai Chau 1', fullName: 'Hai Chau 1 Ward' },
    '20197': { name: 'Hai Chau 2', fullName: 'Hai Chau 2 Ward' },
    '20200': { name: 'Thach Thang', fullName: 'Thach Thang Ward' },
  },
  '92': {
    '31147': { name: 'Tan An', fullName: 'Tan An Ward' },
    '31150': { name: 'An Cu', fullName: 'An Cu Ward' },
    '31153': { name: 'An Hoa', fullName: 'An Hoa Ward' },
  },
  '31': {
    '11383': { name: 'Hoang Van Thu', fullName: 'Hoang Van Thu Ward' },
    '11386': { name: 'Minh Khai', fullName: 'Minh Khai Ward' },
  },
};

function localizedProvince(p: AdministrativeProvince, lang: string): AdministrativeProvince {
  if (!lang.startsWith('en')) return p;
  const en = MOCK_PROVINCES_EN[p.code];
  return en ? { ...p, name: en.name, fullName: en.fullName } : p;
}

function localizedWard(w: AdministrativeWard, lang: string): AdministrativeWard {
  if (!lang.startsWith('en')) return w;
  const en = MOCK_WARDS_EN[w.provinceCode]?.[w.code];
  return en ? { ...w, name: en.name, fullName: en.fullName } : w;
}

import { mockLegalDocs as initialMockLegalDocs } from './legal-documents.data';

const mockLegalDocs: LegalDocumentDetail[] = [...initialMockLegalDocs];


/**
 * BR-CHG-01 — a Connector is only live if its Charge Point is ACTIVE. Derived
 * here rather than stored so a device going offline never overwrites (and then
 * loses) the per-connector status the owner set.
 */
function effectiveRuntimeStatus(c: Connector, chargePoints: ChargePoint[]): Connector['runtimeStatus'] {
  const cp = chargePoints.find((x) => x.id === c.chargePointId);
  return cp?.provisioningStatus === 'ACTIVE' && cp?.operationalStatus === 'AVAILABLE' ? c.runtimeStatus : 'OFFLINE';
}

/**
 * BR-PAY-02, BR-PAY-03 (Booking v4.9):
 * 100% refund is ONLY applicable during the 10-minute grace period from payment confirmation
 * (strictly before freeCancellationDeadline and not checked in).
 * If outside grace, expired, unpaid, or no-show: refund is 0%.
 */
function computeRefundPct(b: Booking, now = Date.now()): number {
  if (b.status === 'pending') {
    return 0; // Unpaid cancellation: release hold, no refund
  }
  if (b.freeCancellationDeadline) {
    const deadlineMs = new Date(b.freeCancellationDeadline).getTime();
    return now < deadlineMs ? 100 : 0;
  }
  if (b.paymentConfirmedAt) {
    const confirmedMs = new Date(b.paymentConfirmedAt).getTime();
    const startMs = new Date(b.startAt).getTime();
    const deadlineMs = Math.min(confirmedMs + 10 * 60_000, startMs);
    return now < deadlineMs ? 100 : 0;
  }
  return 0;
}

const delay = (ms = 250 + Math.random() * 250) => new Promise((r) => setTimeout(r, ms));

/** UM-01 mock: map a legacy seed UserAccount onto the admin projection. */
function toAdminUser(u: {
  id: string;
  name: string;
  email: string;
  role: string;
  joined: string;
  status: string;
}): AdminUserProfile {
  const status: AdminUserStatusValue = u.status === 'suspended' ? 'SUSPENDED' : 'ACTIVE';
  const role = u.role as AdminUserRole;
  const actions =
    role === 'ADMIN' || role === 'OWNER' || role === 'UNKNOWN' || role === 'CONFLICT'
      ? ['VIEW_DETAIL']
      : status === 'ACTIVE'
        ? ['VIEW_DETAIL', 'SUSPEND']
        : ['VIEW_DETAIL', 'RESUME'];
  return {
    profileId: u.id,
    displayName: u.name,
    email: u.email,
    role,
    primaryRoleState: 'OK',
    status,
    statusReason: status === 'SUSPENDED' ? 'Vi phạm chính sách nền tảng' : undefined,
    statusChangedAt: status === 'SUSPENDED' ? '2026-09-20T08:00:00Z' : undefined,
    statusChangedBy: status === 'SUSPENDED' ? 'Quản trị hệ thống' : undefined,
    profileCreatedAt: u.joined,
    roleSyncedAt: u.joined,
    version: 0,
    actions,
  };
}

let seq = 3304;

export function createMockServices(scope: { ownerView: boolean; getLanguage?: () => string } = { ownerView: true }): Services {
  const db = buildMockDb();
  const currentLang = () => scope.getLanguage?.() ?? 'vi';
  const reviewedEscalations = new Map<string, TicketEscalation>();
  const mockIncidents = new Map<string, ConnectorIncidentResponse>();

  /**
   * STAFF Operations (Ops-03/04): optimistic-lock versions live beside the
   * entity because the shared ChargePoint/Connector records carry no version.
   */
  const staffVersions = new Map<string, number>();
  const staffHistory = new Map<string, StaffEquipmentHistoryItem[]>();
  let staffInvitations: StaffInvitationResponse[] | null = null;

  const mockVersion = (id: string) => staffVersions.get(id) ?? 1;
  const bumpVersion = (id: string) => {
    const next = mockVersion(id) + 1;
    staffVersions.set(id, next);
    return next;
  };

  const staffError = (status: number, code: string, message: string) =>
    new ApiError(status, code, message);

  const historyKey = (dimension: string, entityId: string) => `${dimension}:${entityId}`;

  const pushStaffHistory = (
    dimension: 'CHARGE_POINT' | 'CONNECTOR',
    entityId: string,
    fromStatus: string,
    toStatus: string,
    reason: string | null,
  ) => {
    const key = historyKey(dimension, entityId);
    const list = staffHistory.get(key) ?? [];
    list.unshift({
      id: 'HIST-' + seq++,
      dimension,
      fromStatus,
      toStatus,
      reason,
      actorType: 'STAFF',
      performedByDisplayName: 'Nhân viên Trạm Hà Đông',
      performedAt: new Date().toISOString(),
    });
    staffHistory.set(key, list);
  };

  const staffHistoryFor = (dimension: 'CHARGE_POINT' | 'CONNECTOR', entityId: string) => {
    const key = historyKey(dimension, entityId);
    if (!staffHistory.has(key)) {
      staffHistory.set(key, [
        {
          id: 'HIST-SEED-' + entityId,
          dimension,
          fromStatus: dimension === 'CHARGE_POINT' ? 'PENDING_ACTIVATION' : 'AVAILABLE',
          toStatus: dimension === 'CHARGE_POINT' ? 'AVAILABLE' : 'AVAILABLE',
          reason: dimension === 'CHARGE_POINT' ? 'Nghiệm thu kích hoạt' : 'Kiểm tra định kỳ',
          actorType: dimension === 'CHARGE_POINT' ? 'ADMIN' : 'OWNER',
          performedByDisplayName: dimension === 'CHARGE_POINT' ? 'Admin Quản trị' : 'Chủ trạm',
          performedAt: new Date(Date.now() - 6 * 86_400_000).toISOString(),
        },
      ]);
    }
    return staffHistory.get(key)!;
  };

  /**
   * Status events derived from incidents reported in this session — mirrors the backend,
   * which stores `INCIDENT_*:<id> - <detail>` on the event and resolves the full incident
   * text into `incidentAction`/`incidentId`/`incidentDetail` for display.
   */
  const incidentHistoryEvents = (connectorId: string): ConnectorStatusEvent[] => {
    const events: ConnectorStatusEvent[] = [];
    for (const incident of mockIncidents.values()) {
      if (incident.connectorId !== connectorId) continue;
      events.push({
        id: `CONN-EVT-REPORT-${incident.incidentId}`,
        fromStatus: 'AVAILABLE',
        toStatus: 'OFFLINE',
        reason: `INCIDENT_REPORT:${incident.incidentId} - ${incident.reason}`,
        incidentAction: 'INCIDENT_REPORT',
        incidentId: incident.incidentId,
        incidentDetail: incident.reason,
        actorType: 'OWNER',
        performedByDisplayName: 'Chủ trạm',
        performedAt: incident.reportedAt,
      });
      if (incident.recoveredAt) {
        const recovery = incident.recoveryReason;
        events.push({
          id: `CONN-EVT-RECOVER-${incident.incidentId}`,
          fromStatus: 'OFFLINE',
          toStatus: incident.runtimeStatus,
          reason: recovery
            ? `INCIDENT_RECOVER:${incident.incidentId} - ${recovery}`
            : `INCIDENT_RECOVER:${incident.incidentId}`,
          incidentAction: 'INCIDENT_RECOVER',
          incidentId: incident.incidentId,
          incidentDetail: recovery ?? incident.reason,
          actorType: 'OWNER',
          performedByDisplayName: 'Chủ trạm',
          performedAt: incident.recoveredAt,
        });
      }
    }
    return events.sort((a, b) => a.performedAt.localeCompare(b.performedAt));
  };

  /** Owner stations may only be invited into when they are actually operating. */
  const invitationStation = (stationId: string) => {
    const station = db.ownerStations.find((s) => s.id === stationId);
    if (!station || station.status !== 'active') {
      throw staffError(409, 'STAFF_INVITE_007', 'Station is not active for staff activation');
    }
    return station;
  };

  const seedStaffInvitations = (): StaffInvitationResponse[] => {
    if (!staffInvitations) {
      const now = Date.now();
      const day = 86_400_000;
      staffInvitations = [
        {
          invitationId: 'INV-1001',
          stationId: 'ST-1001',
          email: 'demo-user-07@example.com',
          status: 'ACCEPTED',
          expiresAt: new Date(now - 3 * day).toISOString(),
          sentAt: new Date(now - 5 * day).toISOString(),
          acceptedAt: new Date(now - 4 * day).toISOString(),
        },
        {
          invitationId: 'INV-1002',
          stationId: 'ST-1001',
          email: 'demo-user-08@example.com',
          status: 'SENT',
          expiresAt: new Date(now + 5 * day).toISOString(),
          sentAt: new Date(now - 2 * day).toISOString(),
          acceptedAt: null,
        },
        {
          invitationId: 'INV-1003',
          stationId: 'ST-1018',
          email: 'demo-user-16@example.com',
          status: 'SENT',
          expiresAt: new Date(now - day).toISOString(),
          sentAt: new Date(now - 8 * day).toISOString(),
          acceptedAt: null,
        },
        {
          invitationId: 'INV-1004',
          stationId: 'ST-1018',
          email: 'demo-user-17@example.com',
          status: 'CANCELLED',
          expiresAt: new Date(now + 6 * day).toISOString(),
          sentAt: new Date(now - day).toISOString(),
          acceptedAt: null,
        },
      ];
    }
    return staffInvitations;
  };

  /** Owner console sees only its stations' bookings; admin sees the platform. */
  const scopedBookings = () =>
    scope.ownerView
      ? db.bookings.filter((b) => db.ownerStationIds.includes(b.stationId))
      : db.bookings;

  /** Transactions scoped the same way (owner ⇒ own stations only). */
  const scopedTx = () =>
    scope.ownerView
      ? db.transactions.filter((t) => {
          const b = db.bookings.find((x) => x.id === t.bookingId);
          return b && db.ownerStationIds.includes(b.stationId);
        })
      : db.transactions;

  /**
   * BR-TKT-01 ticket routing. Owner/staff receive station-scoped categories
   * only (CHARGING_ISSUE, and BOOKING when linked to a station) and only for
   * their own stations. PAYMENT, ACCOUNT and OTHER are platform matters and
   * route to Admin — station access alone does not entitle an owner to a
   * driver's payment or account thread. Admin platform queue is separate.
   */
  const scopedTickets = () =>
    scope.ownerView
      ? db.tickets.filter(
          (tk) =>
            tk.stationId &&
            db.ownerStationIds.includes(tk.stationId) &&
            STATION_SCOPED_CATEGORIES.includes(tk.category),
        )
      : db.tickets;

  /**
   * Connectors reachable by the caller (BR-ACC-05). A Connector has no stationId
   * of its own — it inherits one through its Charge Point — so scoping has to
   * hop via chargePoints rather than filtering connectors directly.
   */
  const scopedConnectors = () => {
    if (!scope.ownerView) return db.connectors;
    const mine = new Set(
      db.chargePoints.filter((cp) => db.ownerStationIds.includes(cp.stationId)).map((cp) => cp.id),
    );
    return db.connectors.filter((c) => mine.has(c.chargePointId));
  };

  return {
    profile: {
      async get(): Promise<UserProfile> {
        await delay();
        return {
          id: '11111111-1111-1111-1111-111111111111',
          keycloakId: 'keycloak-001',
          email: 'demo-user-01@example.com',
          displayName: 'Admin ChargeOps',
          phone: '0901234567',
          status: 'active',
          profileCompleted: true,
        };
      },
      async update(req: UserProfileUpdateRequest): Promise<UserProfile> {
        await delay();
        return {
          id: '11111111-1111-1111-1111-111111111111',
          keycloakId: 'keycloak-001',
          email: 'demo-user-01@example.com',
          displayName: req.displayName,
          phone: req.phone,
          status: 'active',
          profileCompleted: true,
        };
      },
    },

    location: {
      async getProvinces() {
        await delay();
        const lang = currentLang();
        return MOCK_PROVINCES.map((p) => localizedProvince(p, lang));
      },
      async getWards(provinceCode: string) {
        await delay();
        const lang = currentLang();
        return (MOCK_WARDS[provinceCode] ?? []).map((w) => localizedWard(w, lang));
      },
    },

    aiAgents: {
      async connection(): Promise<OwnerAiAgentConnection> {
        await delay();
        return { lastInitializedAt: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString() };
      },
      async catalog(): Promise<OwnerAiAgentCatalog> {
        await delay();
        const stationCode = { name: 'stationCode', required: true };
        const optionalStationCode = { name: 'stationCode', required: false };
        const period = { name: 'period', required: false };
        const page = { name: 'page', required: false };
        return {
          tools: [
            { name: 'get_owner_activity', readOnly: true, arguments: [optionalStationCode, period] },
            { name: 'get_owner_operations_summary', readOnly: true, arguments: [] },
            { name: 'get_owner_station_detail', readOnly: true, arguments: [stationCode, period] },
            { name: 'list_owner_equipment_attention', readOnly: true, arguments: [optionalStationCode, page] },
            { name: 'list_owner_stations', readOnly: true, arguments: [period, page] },
          ],
          prompts: [
            { name: 'daily_operations_briefing', arguments: [] },
            { name: 'station_maintenance_review', arguments: [stationCode] },
          ],
        };
      },
    },

    dashboard: {
      async staffSummary(stationId): Promise<StaffDashboardSummary> {
        await delay();
        const station = db.ownerStations.find((item) => item.id === stationId);
        if (!station) throw new ApiError(404, 'NOT_FOUND', 'Station not found');
        const chargePoints = db.chargePoints.filter((cp) => cp.stationId === stationId);
        const cpIds = new Set(chargePoints.map((cp) => cp.id));
        const connectors = db.connectors.filter((connector) => cpIds.has(connector.chargePointId));
        const bookings = db.bookings.filter((booking) => booking.stationId === stationId) as any[];
        const tickets = db.tickets.filter((ticket) => ticket.stationId === stationId) as any[];
        const generatedAt = new Date().toISOString();
        const date = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date());
        return {
          stationId, stationName: station.name, address: station.address ?? '', stationStatus: String(station.status).toUpperCase(),
          operationalStatus: String(station.operationalStatus ?? 'OPERATING').toUpperCase(), generatedAt, date, timezone: 'Asia/Ho_Chi_Minh',
          bookingsToday: bookings.filter((booking) => booking.startAt && new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(booking.startAt)) === date).length,
          chargingBookings: bookings.filter((booking) => String(booking.status).toUpperCase() === 'CHARGING').length,
          availableConnectors: connectors.filter((connector) => effectiveRuntimeStatus(connector, chargePoints) === 'AVAILABLE').length,
          unclaimedTickets: tickets.filter((ticket) => ['OPEN', 'IN_PROGRESS'].includes(String(ticket.status).toUpperCase()) && !ticket.assignedHandlerId).length,
        };
      },
      async staffBookings(stationId, view, page = 1, size = 5): Promise<StaffDashboardPage<StaffDashboardBookingItem>> {
        await delay();
        const now = new Date();
        const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(now);
        const dayEnd = new Date(`${day}T00:00:00+07:00`).getTime() + 86400000;
        const rows = (db.bookings.filter((booking) => booking.stationId === stationId) as any[])
          .filter((booking) => view === 'CHARGING'
            ? String(booking.status).toUpperCase() === 'CHARGING'
            : ['CONFIRMED', 'CHECKED_IN'].includes(String(booking.status).toUpperCase()) && new Date(booking.startAt).getTime() >= now.getTime() && new Date(booking.startAt).getTime() < dayEnd)
          .sort((a, b) => (view === 'CHARGING' ? a.endAt.localeCompare(b.endAt) : a.startAt.localeCompare(b.startAt)) || String(a.id).localeCompare(String(b.id)))
          .map((booking) => {
            const connector = db.connectors.find((item) => item.id === booking.connectorId);
            return { bookingId: booking.id, bookingCode: booking.bookingCode ?? booking.id, status: String(booking.status).toUpperCase(),
              connectorId: booking.connectorId, connectorCode: connector?.connectorCode ?? '',
              driverDisplayName: booking.driverDisplayName ?? booking.driverName ?? '', startAt: booking.startAt, endAt: booking.endAt,
              checkedInAt: booking.checkedInAt ?? null, checkInDeadline: booking.checkInDeadline ?? null, chargingStartedAt: booking.chargingStartedAt ?? null };
          });
        return { stationId, generatedAt: now.toISOString(), items: rows.slice((page - 1) * size, page * size), page, size, totalElements: rows.length, totalPages: Math.ceil(rows.length / size) };
      },
      async staffEquipment(stationId, page = 1, size = 5): Promise<StaffDashboardPage<StaffDashboardEquipmentItem>> {
        await delay();
        const chargePoints = db.chargePoints.filter((cp) => cp.stationId === stationId);
        const cpRows = chargePoints.filter((cp) => cp.provisioningStatus === 'ACTIVE' && ['OFFLINE', 'MAINTENANCE'].includes(String(cp.operationalStatus).toUpperCase())).map((cp) => ({
          equipmentType: 'CHARGE_POINT' as const, equipmentId: cp.id, code: cp.chargePointCode ?? cp.id, chargePointId: cp.id, connectorId: null,
          chargePointStatus: String(cp.operationalStatus).toUpperCase(), connectorStatus: null,
          reasonCode: String(cp.operationalStatus).toUpperCase() === 'OFFLINE' ? 'CHARGE_POINT_OFFLINE' : 'CHARGE_POINT_MAINTENANCE', activeIncidentId: null,
        }));
        const cpIds = new Set(chargePoints.filter((cp) => cp.provisioningStatus === 'ACTIVE' && String(cp.operationalStatus).toUpperCase() === 'AVAILABLE').map((cp) => cp.id));
        const connectorRows = db.connectors.filter((connector) => cpIds.has(connector.chargePointId) && effectiveRuntimeStatus(connector, chargePoints) === 'OFFLINE').map((connector) => ({
          equipmentType: 'CONNECTOR' as const, equipmentId: connector.id, code: connector.connectorCode,
          chargePointId: connector.chargePointId, connectorId: connector.id, chargePointStatus: null, connectorStatus: 'OFFLINE',
          reasonCode: 'CONNECTOR_OFFLINE', activeIncidentId: (connector as any).activeIncidentId ?? null,
        }));
        const rows = [...cpRows, ...connectorRows];
        return { stationId, generatedAt: new Date().toISOString(), items: rows.slice((page - 1) * size, page * size), page, size, totalElements: rows.length, totalPages: Math.ceil(rows.length / size) };
      },
      async staffTickets(stationId, view: StaffDashboardTicketView, page = 1, size = 5): Promise<StaffDashboardPage<StaffDashboardTicketItem>> {
        await delay();
        const rows = (db.tickets.filter((ticket) => ticket.stationId === stationId) as any[])
          .filter((ticket) => ['OPEN', 'IN_PROGRESS'].includes(String(ticket.status).toUpperCase()) && (view === 'UNCLAIMED' ? !ticket.assignedHandlerId : ticket.assignedHandlerId === 'user-staff-01'))
          .sort((a, b) => String(a.createdAt ?? a.updatedAt).localeCompare(String(b.createdAt ?? b.updatedAt)))
          .map((ticket) => ({ ticketId: ticket.id, ticketCode: ticket.ticketCode ?? ticket.id, subject: ticket.subject, status: String(ticket.status).toUpperCase(),
            createdAt: ticket.createdAt ?? ticket.updatedAt, handlerId: ticket.assignedHandlerId ?? null, handlerDisplayName: ticket.assignedHandlerName ?? null }));
        return { stationId, generatedAt: new Date().toISOString(), items: rows.slice((page - 1) * size, page * size), page, size, totalElements: rows.length, totalPages: Math.ceil(rows.length / size) };
      },
      async ownerActivity({ period }): Promise<OwnerDashboardActivity> {
        await delay();
        const today = new Date();
        const count = period === '30d' ? 30 : 7;
        const daily = Array.from({ length: count }, (_, index) => {
          const date = new Date(today);
          date.setDate(today.getDate() - (count - index - 1));
          return { date: date.toISOString().slice(0, 10), sessionsStarted: index % 5 === 0 ? 0 : (index % 4) + 1 };
        });
        return { generatedAt: new Date().toISOString(), timezone: 'Asia/Ho_Chi_Minh', period,
          from: `${daily[0]?.date}T00:00:00+07:00`, to: `${new Date(today.getTime() + 86400000).toISOString().slice(0, 10)}T00:00:00+07:00`,
          sessionsStarted: daily.reduce((sum, item) => sum + item.sessionsStarted, 0), bookingsScheduled: 8,
          bookingsByStatus: { PENDING: 0, CONFIRMED: 4, CHECKED_IN: 1, CHARGING: 1, COMPLETED: 2, EXPIRED: 0, CANCELLED: 0 }, daily };
      },
      async ownerStations({ stationId, period, page = 1, size = 5 }): Promise<OwnerDashboardStationPage> {
        await delay();
        const rows = db.ownerStations.filter((station) => !stationId || station.id === stationId).map((station) => {
          const points = db.chargePoints.filter((cp) => cp.stationId === station.id);
          const connectors = db.connectors.filter((connector) => points.some((cp) => cp.id === connector.chargePointId));
          return { stationId: station.id, stationCode: station.stationCode || station.id, stationName: station.name, status: String(station.status),
            totalConnectors: connectors.length, availableConnectors: connectors.filter((c) => c.runtimeStatus === 'AVAILABLE').length,
            chargingConnectors: connectors.filter((c) => c.runtimeStatus === 'IN_USE').length,
            connectorsNeedingCheck: connectors.filter((c) => c.runtimeStatus === 'OFFLINE').length, sessionsStarted: 0 };
        });
        return { generatedAt: new Date().toISOString(), period, from: '', to: '', items: rows.slice((page - 1) * size, page * size), page, size, total: rows.length };
      },
      async ownerAttention({ kind, stationId, page = 1, size = 5 }): Promise<OwnerDashboardAttentionPage> {
        await delay();
        const points: OwnerDashboardAttentionItem[] = db.chargePoints.filter((point) => ['OFFLINE', 'MAINTENANCE'].includes(point.operationalStatus)).flatMap((point) => {
          const station = db.ownerStations.find((item) => item.id === point.stationId);
          return station ? [{ kind: 'EQUIPMENT' as const, entityId: point.id, code: point.chargePointCode || point.id,
            stationId: station.id, stationName: station.name, reasonCode: String(point.operationalStatus), status: String(point.operationalStatus), occurredAt: null }] : [];
        });
        const items: OwnerDashboardAttentionItem[] = kind === 'EQUIPMENT' ? points : [];
        const scoped = items.filter((item) => !stationId || item.stationId === stationId);
        return { generatedAt: new Date().toISOString(), kind, items: scoped.slice((page - 1) * size, page * size), page, size, total: scoped.length };
      },
      async owner(): Promise<OwnerOperationsSummary> {
        await delay();
        const myStations = db.ownerStations;
        const activeStations = myStations.filter((s: Station) => s.status === 'active' || s.status === 'ACTIVE').length;
        const pendingStations = myStations.filter((s: Station) => s.status === 'pending' || s.status === 'PENDING_APPROVAL').length;
        const mine = scopedConnectors();
        const live = mine.map((c) => ({ c, status: effectiveRuntimeStatus(c, db.chargePoints) }));
        const available = live.filter((x) => x.status === 'AVAILABLE').length;
        const inUse = live.filter((x) => x.status === 'IN_USE').length;
        const offline = live.filter((x) => x.status === 'OFFLINE').length;
        const myStationIds = new Set(myStations.map((s: Station) => s.id));
        const myCps = db.chargePoints.filter((cp) => myStationIds.has(cp.stationId));
        const onlineCps = myCps.filter((cp) => cp.operationalStatus === 'AVAILABLE').length;

        return {
          generatedAt: new Date().toISOString(),
          date: new Date().toISOString().slice(0, 10),
          timezone: 'Asia/Ho_Chi_Minh',
          stations: {
            totalStations: myStations.length,
            activeStations,
            visibleToDrivers: activeStations,
            pendingApproval: pendingStations,
            onlineChargePoints: onlineCps,
            totalChargePoints: myCps.length,
          },
          hardware: {
            totalConnectors: mine.length,
            availableConnectors: available,
            chargingConnectors: inUse,
            offlineConnectors: offline,
            unavailableConnectors: Math.max(0, mine.length - available - inUse - offline),
            sessionsToday: 12,
            averageUtilizationPercent: 45.5,
          },
        };
      },
      async admin(): Promise<AdminOperationsSummary> {
        await delay();
        const pendingStations = (db.approvalQueue ?? []).filter((s: any) => s.status === 'pending' || s.status === 'PENDING_APPROVAL');
        const platformTickets = (db.tickets ?? []).filter((t: any) => !t.stationId && ['open', 'in_progress', 'OPEN', 'IN_PROGRESS'].includes(String(t.status)));
        const escalatedCases = (db.tickets ?? []).filter((t: any) => Boolean(t.isEscalated || (t as any).escalation || (t as any).escalationId));
        return {
          activeStations: db.stationsDirectory?.length ?? 12,
          pendingApprovals: pendingStations.length,
          platformOpenTickets: platformTickets.length,
          escalatedOpenCases: Math.max(escalatedCases.length, 3),
          generatedAt: new Date().toISOString(),
        };
      },
      async adminApprovalsQueue(params): Promise<AdminDashboardQueuePage<AdminDashboardApprovalItem>> {
        await delay();
        const page = params?.page ?? 1;
        const size = params?.size ?? 5;
        const sort = params?.sort ?? 'OLDEST_FIRST';
        const pending = (db.approvalQueue ?? [])
          .filter((s: any) => s.status === 'pending' || s.status === 'PENDING_APPROVAL')
          .map((s: any, idx: number) => ({
            stationId: s.id,
            stationCode: s.stationCode || s.id,
            stationName: s.name,
            ownerDisplayName: s.ownerDisplayName || s.ownerName || 'Chủ trạm EV',
            provinceName: s.provinceName || s.city || (idx % 2 === 0 ? 'Thành phố Hà Nội' : 'Thành phố Hồ Chí Minh'),
            status: 'PENDING_APPROVAL' as const,
            submittedAt: s.submittedAt || s.createdAt || new Date(Date.now() - (idx + 1) * 3600000 * 5).toISOString(),
          }));

        pending.sort((a: AdminDashboardApprovalItem, b: AdminDashboardApprovalItem) => {
          const cmp = a.submittedAt.localeCompare(b.submittedAt) || a.stationId.localeCompare(b.stationId);
          return sort === 'OLDEST_FIRST' ? cmp : -cmp;
        });

        const totalElements = pending.length;
        const totalPages = Math.max(1, Math.ceil(totalElements / size));
        const start = (page - 1) * size;
        const items = pending.slice(start, start + size);

        return {
          items,
          total: totalElements,
          page,
          pageSize: size,
          counts: {},
          meta: {
            serverTime: Date.now(),
            apiVersion: '1.0.0',
            traceId: 'mock-trace-approvals',
            page,
            size,
            totalElements,
            totalPages,
            generatedAt: new Date().toISOString(),
            scope: 'PENDING_APPROVALS',
            sort,
          },
        };
      },
      async adminPlatformQueue(params): Promise<AdminDashboardQueuePage<AdminDashboardTicketItem>> {
        await delay();
        const page = params?.page ?? 1;
        const size = params?.size ?? 5;
        const sort = params?.sort ?? 'OLDEST_FIRST';

        let plat = (db.tickets ?? [])
          .filter((t: any) => !t.stationId && ['open', 'in_progress', 'OPEN', 'IN_PROGRESS'].includes(String(t.status)))
          .map((t: any) => ({
            ticketId: t.id,
            ticketCode: t.ticketCode || t.id,
            subject: t.subject || 'Hỗ trợ sự cố nạp tiền ví tài xế',
            status: String(t.status).toUpperCase() === 'IN_PROGRESS' ? ('IN_PROGRESS' as const) : ('OPEN' as const),
            createdAt: t.createdAt || '2026-10-15T09:00:00Z',
            reporterName: t.reporterName || 'Tài xế Nguyễn Văn A',
            stationId: null,
            stationName: null,
            escalationReason: null,
            escalationId: null,
            requestedAt: null,
            assignedHandlerId: t.assignedHandlerId || null,
            assignedHandlerName: t.assignedHandlerName || (t.assignedHandlerId ? 'Admin Chuyên trách' : null),
          }));

        if (plat.length === 0) {
          plat = [
            {
              ticketId: 'tk-plt-001',
              ticketCode: 'TK-10029',
              subject: 'Lỗi xác thực ngân hàng khi liên kết ví tài xế',
              status: 'OPEN',
              createdAt: new Date(Date.now() - 3600000 * 4).toISOString(),
              reporterName: 'Trần Đình Trọng',
              stationId: null,
              stationName: null,
              escalationReason: null,
              escalationId: null,
              requestedAt: null,
              assignedHandlerId: null,
              assignedHandlerName: null,
            },
            {
              ticketId: 'tk-plt-002',
              ticketCode: 'TK-10034',
              subject: 'Yêu cầu mở khóa tài khoản sau 3 lần sai mật khẩu',
              status: 'IN_PROGRESS',
              createdAt: new Date(Date.now() - 3600000 * 8).toISOString(),
              reporterName: 'Hoàng Kim Chi',
              stationId: null,
              stationName: null,
              escalationReason: null,
              escalationId: null,
              requestedAt: null,
              assignedHandlerId: 'user-admin-02',
              assignedHandlerName: 'Lê Văn Tuấn',
            },
            {
              ticketId: 'tk-plt-003',
              ticketCode: 'TK-10041',
              subject: 'Thắc mắc chính sách hoàn cọc đặt chỗ giờ cao điểm',
              status: 'OPEN',
              createdAt: new Date(Date.now() - 3600000 * 14).toISOString(),
              reporterName: 'Đỗ Mạnh Cường',
              stationId: null,
              stationName: null,
              escalationReason: null,
              escalationId: null,
              requestedAt: null,
              assignedHandlerId: null,
              assignedHandlerName: null,
            },
          ];
        }

        plat.sort((a: AdminDashboardTicketItem, b: AdminDashboardTicketItem) => {
          const cmp = a.createdAt.localeCompare(b.createdAt) || a.ticketId.localeCompare(b.ticketId);
          return sort === 'OLDEST_FIRST' ? cmp : -cmp;
        });

        const totalElements = plat.length;
        const totalPages = Math.max(1, Math.ceil(totalElements / size));
        const start = (page - 1) * size;
        const items = plat.slice(start, start + size);

        return {
          items,
          total: totalElements,
          page,
          pageSize: size,
          counts: {},
          meta: {
            serverTime: Date.now(),
            apiVersion: '1.0.0',
            traceId: 'mock-trace-platform',
            page,
            size,
            totalElements,
            totalPages,
            generatedAt: new Date().toISOString(),
            scope: 'PLATFORM_TICKETS',
            sort,
          },
        };
      },
      async adminEscalatedQueue(params): Promise<AdminDashboardQueuePage<AdminDashboardTicketItem>> {
        await delay();
        const page = params?.page ?? 1;
        const size = params?.size ?? 5;
        const sort = params?.sort ?? 'OLDEST_FIRST';

        const cases: AdminDashboardTicketItem[] = [
          {
            ticketId: 'tk-esc-001',
            ticketCode: 'TK-88910',
            subject: 'Yêu cầu trọng tài hủy đặt chỗ do trạm mất điện đột ngột',
            status: 'OPEN',
            createdAt: new Date(Date.now() - 3600000 * 18).toISOString(),
            reporterName: 'Lê Hoàng Long',
            stationId: 'st-01',
            stationName: 'Trạm Sạc Landmark 81',
            escalationReason: 'Trụ sạc ngắt kết nối giữa chừng, tài xế yêu cầu hoàn 100% cọc',
            escalationId: 'esc-901',
            requestedAt: new Date(Date.now() - 3600000 * 6).toISOString(),
            assignedHandlerId: null,
            assignedHandlerName: null,
          },
          {
            ticketId: 'tk-esc-002',
            ticketCode: 'TK-88915',
            subject: 'Khiếu nại phí phạt quá giờ do cảm biến đỗ xe báo sai',
            status: 'IN_PROGRESS',
            createdAt: new Date(Date.now() - 3600000 * 24).toISOString(),
            reporterName: 'Phạm Minh Tuấn',
            stationId: 'st-02',
            stationName: 'Trạm Sạc Thảo Điền Eco',
            escalationReason: 'Cảm biến báo xe chưa rời vị trí dù đã rút súng sạc đúng giờ',
            escalationId: 'esc-902',
            requestedAt: new Date(Date.now() - 3600000 * 10).toISOString(),
            assignedHandlerId: 'user-admin-01',
            assignedHandlerName: 'Võ Thị Kim Anh',
          },
          {
            ticketId: 'tk-esc-003',
            ticketCode: 'TK-88920',
            subject: 'Chủ trạm tranh chấp bồi thường hỏng ngàm khóa đầu súng CCS2',
            status: 'OPEN',
            createdAt: new Date(Date.now() - 3600000 * 30).toISOString(),
            reporterName: 'Đặng Quốc Huy (Chủ trạm)',
            stationId: 'st-03',
            stationName: 'Trạm Sạc Tây Hồ Premium',
            escalationReason: 'Tài xế làm rơi đầu súng CCS2 gãy ngàm khóa, hai bên không thống nhất chi phí sửa chữa',
            escalationId: 'esc-903',
            requestedAt: new Date(Date.now() - 3600000 * 12).toISOString(),
            assignedHandlerId: null,
            assignedHandlerName: null,
          },
          {
            ticketId: 'tk-esc-004',
            ticketCode: 'TK-88925',
            subject: 'Không thể sạc lại sau sự cố trạm sạc quá nhiệt',
            status: 'OPEN',
            createdAt: new Date(Date.now() - 3600000 * 48).toISOString(),
            reporterName: 'Nguyễn Thị Mai',
            stationId: 'st-04',
            stationName: 'Trạm Sạc Đà Nẵng Center',
            escalationReason: 'Hệ thống tự động trừ tiền nhưng không kích hoạt phiên sạc',
            escalationId: 'esc-904',
            requestedAt: new Date(Date.now() - 3600000 * 16).toISOString(),
            assignedHandlerId: null,
            assignedHandlerName: null,
          },
        ];

        cases.sort((a, b) => {
          const timeA = a.requestedAt || a.createdAt;
          const timeB = b.requestedAt || b.createdAt;
          const cmp = timeA.localeCompare(timeB) || a.ticketId.localeCompare(b.ticketId);
          return sort === 'OLDEST_FIRST' ? cmp : -cmp;
        });

        const totalElements = cases.length;
        const totalPages = Math.max(1, Math.ceil(totalElements / size));
        const start = (page - 1) * size;
        const items = cases.slice(start, start + size);

        return {
          items,
          total: totalElements,
          page,
          pageSize: size,
          counts: {},
          meta: {
            serverTime: Date.now(),
            apiVersion: '1.0.0',
            traceId: 'mock-trace-escalated',
            page,
            size,
            totalElements,
            totalPages,
            generatedAt: new Date().toISOString(),
            scope: 'ESCALATED_CASES',
            sort,
          },
        };
      },
      async staff() {
        await delay();
        // OFFLINE connectors drop out; AVAILABLE/IN_USE both count as connected/online
        const mine = scopedConnectors();
        const live = mine.map((c) => ({ c, status: effectiveRuntimeStatus(c, db.chargePoints) }));
        const online = live.filter((x) => x.status !== 'OFFLINE');
        const offline = live.find((x) => x.status === 'OFFLINE')?.c;
        const upcoming = scopedBookings()
          .filter((b) => b.status === 'confirmed' || b.status === 'pending')
          .slice(0, 4);
        const myTickets = scopedTickets();
        const recentTickets = [...myTickets]
          .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1))
          .slice(0, 4);
        return {
          kpis: {
            bookingsToday: 24,
            bookingsDelta: 4,
            chargersOnline: online.length,
            chargersTotal: mine.length,
            offlineChargerNote: offline ? `${offline.id} mất kết nối` : null,
            openTickets: myTickets.filter((t) => t.status === 'open' || t.status === 'in_progress').length,
            pendingCheckins: scopedBookings().filter((b) => b.status === 'confirmed').length,
          },
          chargers: mine.map((c) => ({
            id: c.id,
            name: c.name || c.connectorCode || c.id,
            zoneLabel: db.chargePoints.find((cp) => cp.id === c.chargePointId)?.zoneLabel ?? null,
            runtimeStatus: effectiveRuntimeStatus(c, db.chargePoints),
          })),
          upcomingBookings: upcoming.map((b) => ({
            id: b.id,
            startTime: b.startAt.slice(11, 16),
            driverName: b.driverName,
            connectorId: b.connectorId,
          })),
          recentTickets: recentTickets.map(({ id, subject, status, updatedAt }) => ({ id, subject, status, updatedAt })),
        };
      },
    },

    analytics: {
      async overview() {
        await delay();
        const months = ['T7', 'T8', 'T9', 'T10', 'T11', 'T12', 'T1', 'T2', 'T3', 'T4', 'T5', 'T6'];
        const base = 42_000_000;
        return {
          kpis: [
            { label: 'DOANH THU 12TH', value: '742tr', delta: '+18% so với kỳ trước', deltaPositive: true },
            { label: 'TỔNG ĐẶT CHỖ', value: '18.240', delta: '+2.140 lượt', deltaPositive: true },
            { label: 'TRẠM HOẠT ĐỘNG', value: '24', delta: '+2 tuần này', deltaPositive: true },
            { label: 'TỶ LỆ LẤP ĐẦY', value: '71%', delta: '+4 điểm', deltaPositive: true },
            { label: 'HỦY / NO-SHOW', value: '6,2%', delta: '-0,8 điểm', deltaPositive: true },
          ],
          revenueTrend: months.map((m, i) => ({ month: m, vnd: Math.round(base * (1 + i * 0.08 + (i % 3) * 0.02)) })),
          topStations: [
            { name: 'Trạm Cầu Giấy', revenueVnd: 15_800_000, pct: 100 },
            { name: 'Trạm Hà Đông', revenueVnd: 12_400_000, pct: 78 },
            { name: 'Trạm Thanh Xuân', revenueVnd: 9_100_000, pct: 58 },
            { name: 'Trạm Long Biên', revenueVnd: 7_600_000, pct: 48 },
            { name: 'Trạm Đống Đa', revenueVnd: 5_200_000, pct: 33 },
          ],
          peakHours: Array.from({ length: 24 }, (_, h) => {
            // twin peaks around 8h and 18h
            const morning = Math.exp(-((h - 8) ** 2) / 6);
            const evening = Math.exp(-((h - 18) ** 2) / 5) * 1.2;
            return { hour: h, sessions: Math.round((morning + evening) * 40) };
          }),
          connectorMix: [
            { connector: 'CCS2', pct: 48 },
            { connector: 'CHADEMO', pct: 24 },
            { connector: 'TYPE2', pct: 20 },
            { connector: 'GBT', pct: 8 },
          ],
        };
      },
    },

    bookings: {
      async list(params = {}) {
        await delay();
        const { status = 'all', search = '', searchIn = 'all', page = 0, pageSize = 10 } = params;
        const q = search.trim().toLowerCase();
        let rows = scopedBookings();
        if (status !== 'all') rows = rows.filter((b) => b.status === status);
        if (q) {
          const fieldsOf = (b: Booking): string[] => {
            switch (searchIn) {
              case 'id':
                return [b.id];
              case 'driver':
                return [b.driverName];
              case 'connector':
                return [b.connectorId];
              case 'station':
                return [b.stationName];
              default:
                return [b.id, b.driverName, b.connectorId, b.stationName];
            }
          };
          rows = rows.filter((b) => fieldsOf(b).some((f) => f.toLowerCase().includes(q)));
        }
        return { items: rows.slice(page * pageSize, (page + 1) * pageSize), total: rows.length, page, pageSize };
      },
      async get(id) {
        await delay(150);
        const b = db.bookings.find((x) => x.id === id);
        if (!b) throw new Error(`Không tìm thấy đặt chỗ ${id}`);
        return b;
      },
      async summary() {
        await delay();
        const rows = scopedBookings();
        const byStatus = { pending: 0, confirmed: 0, checkedin: 0, charging: 0, completed: 0, cancelled: 0 } as Record<BookingStatus, number>;
        for (const b of rows) byStatus[b.status]++;
        return {
          total: rows.length,
          byStatus,
          grossVnd: rows.filter((b) => b.status !== 'pending').reduce((s, b) => s + b.amountVnd, 0),
          refundedVnd: rows.reduce((s, b) => s + b.refundVnd, 0),
        } satisfies BookingSummary;
      },
      async cancel(id) {
        await delay();
        const b = await this.get(id);
        const refundPct = computeRefundPct(b);
        b.status = 'cancelled';
        b.refundPct = refundPct;
        b.refundVnd = Math.round((b.amountVnd * refundPct) / 100 / 1000) * 1000;
        return { ...b };
      },
      async activeFor(connectorIds) {
        await delay(180);
        const ids = new Set(connectorIds);
        return db.bookings
          .filter((b) => ids.has(b.connectorId) && (b.status === 'confirmed' || b.status === 'checkedin'))
          .sort((a, b) => (a.startAt < b.startAt ? -1 : 1));
      },
    },

    ownerBookings: {
      async export(params = {}) {
        const result = await this.list({ ...params, page: 0, pageSize: 10_001 });
        if (result.total > 10_000) {
          throw new ApiError(400, 'BKG_EXPORT_LIMIT_EXCEEDED', 'Narrow the filters to at most 10,000 bookings.');
        }
        const { createMockBookingWorkbook } = await import('./bookingExport');
        return createMockBookingWorkbook(result.items, params, currentLang());
      },
      async list(params = {}) {
        await delay();
        const { status, stationId, connectorId, from, to, page = 0, pageSize = 20 } = params;
        let rows = scopedBookings();
        if (stationId) rows = rows.filter((b) => b.stationId === stationId);
        if (connectorId) rows = rows.filter((b) => b.connectorId === connectorId);
        if (status && (status as any) !== 'all') {
          const sUpper = status.toUpperCase();
          rows = rows.filter((b) => {
            const bUpper = b.status === 'checkedin' ? 'CHECKED_IN' : b.status.toUpperCase();
            return bUpper === sUpper;
          });
        }
        if (from) {
          const fromMs = new Date(from).getTime();
          rows = rows.filter((b) => params.windowMode === 'START_IN_WINDOW'
            ? new Date(b.startAt).getTime() >= fromMs : new Date(b.endAt).getTime() > fromMs);
        }
        if (to) {
          const toMs = new Date(to).getTime();
          rows = rows.filter((b) => new Date(b.startAt).getTime() < toMs);
        }

        const direction = params.sort?.endsWith(',asc') ? 1 : -1;
        rows = [...rows].sort((a, b) => direction * (a.startAt.localeCompare(b.startAt) || a.id.localeCompare(b.id)));
        const items: OwnerBookingListItem[] = rows
          .slice(page * pageSize, (page + 1) * pageSize)
          .map((b) => {
            const apiStatus = (b.status === 'checkedin' ? 'CHECKED_IN' : b.status.toUpperCase()) as ApiBookingStatus;
            return {
              bookingId: b.id,
              bookingCode: b.id,
              status: apiStatus,
              persistedStatus: apiStatus,
              stateReconciliationPending: false,
              cancellationReason: b.status === 'cancelled' ? 'DRIVER_CANCELLED' : null,
              stationId: b.stationId,
              stationName: b.stationName,
              connectorId: b.connectorId,
              connectorCode: b.connectorId,
              driverDisplayName: b.driverName,
              startAt: b.startAt,
              endAt: b.endAt,
              checkInDeadline: b.expiresAt,
              checkedInAt: b.paymentConfirmedAt,
              totalAmount: b.amountVnd,
              currency: 'VND',
            };
          });

        return { items, total: rows.length, page, pageSize };
      },

      async get(bookingId: string) {
        await delay(150);
        const b = db.bookings.find((x) => x.id === bookingId);
        if (!b) throw new Error(`Không tìm thấy đặt chỗ ${bookingId}`);
        const apiStatus = (b.status === 'checkedin' ? 'CHECKED_IN' : b.status.toUpperCase()) as ApiBookingStatus;
        return {
          bookingId: b.id,
          bookingCode: b.id,
          status: apiStatus,
          persistedStatus: apiStatus,
          stateReconciliationPending: false,
          cancellationReason: b.status === 'cancelled' ? 'DRIVER_CANCELLED' : null,
          version: 1,
          driverDisplayName: b.driverName,
          station: {
            stationId: b.stationId,
            stationName: b.stationName,
            stationAddress: 'Trạm sạc ChargeOps',
            chargePointCode: 'CP-01',
            connectorId: b.connectorId,
            connectorCode: b.connectorId,
          },
          timezone: 'Asia/Ho_Chi_Minh',
          startAt: b.startAt,
          endAt: b.endAt,
          durationMin: b.durationMin,
          totalAmount: b.amountVnd,
          currency: 'VND',
          priceLines: (b.priceLines ?? []).map((pl, idx) => ({
            sequence: idx + 1,
            startAt: pl.fromAt,
            endAt: pl.toAt,
            durationMin: Math.max(1, Math.round((new Date(pl.toAt).getTime() - new Date(pl.fromAt).getTime()) / 60000)),
            label: pl.rateKind === 'peak' ? 'Giờ cao điểm' : pl.rateKind === 'offpeak' ? 'Giờ thấp điểm' : 'Giờ thường',
            periodCode: pl.rateKind === 'peak' ? 'PEAK' : pl.rateKind === 'offpeak' ? 'OFF_PEAK' : 'NORMAL',
            rateVndPerKwh: pl.rateVndPerKwh,
            estimatedEnergyKwh: pl.energyKwh,
            amount: pl.amountVnd,
          })),
          pricingBasis: {
            kind: 'ESTIMATED_ENERGY_FIXED_PACKAGE',
            rateUnit: 'VND_PER_KWH',
            formulaVersion: 'v4.9',
            energyFactor: 0.62,
            powerKw: b.powerKw,
            energyDecimalPlaces: 1,
          },
          policyVersion: 'booking-v4.9',
          paymentHoldExpiresAt: b.expiresAt || new Date(Date.now() + 600000).toISOString(),
          paymentConfirmedAt: b.paymentConfirmedAt,
          freeCancellationDeadline: b.freeCancellationDeadline,
          checkInOpensAt: b.startAt,
          checkInDeadline: b.endAt,
          checkedInAt: b.paymentConfirmedAt,
          payment: {
            paymentId: `PAY-${b.id}`,
            status: b.status === 'pending' ? 'PENDING' : b.status === 'cancelled' ? 'REFUNDED' : 'PAID',
            method: 'SIMULATOR',
            expectedAmount: b.amountVnd,
            collectedAmount: b.status === 'pending' ? 0 : b.amountVnd,
            appliedToPackageAmount: b.status === 'pending' ? 0 : b.amountVnd,
            packageRefundedAmount: b.refundVnd || 0,
            excessAmount: 0,
            unallocatedAmount: 0,
            currency: 'VND',
          },
          checkout: {
            status: b.status === 'pending' ? 'READY' : 'UNAVAILABLE',
            method: 'SIMULATOR',
            instruction: 'Quét mã VietQR hoặc sử dụng cổng Simulator để thanh toán.',
          },
          refunds: b.refundVnd ? [{
            refundId: `REF-${b.id}`,
            amount: b.refundVnd,
            reason: 'VOLUNTARY_GRACE',
            status: 'SUCCEEDED',
          }] : [],
          actions: {
            canCancelForStationFailure: true,
            canViewFinancials: true,
            canReportIncident: true,
          },
        } as OwnerBookingDetail;
      },

      async summary(params = {}) {
        await delay();
        const { status, stationId, connectorId, from, to } = params;
        let rows = scopedBookings();
        if (stationId) rows = rows.filter((b) => b.stationId === stationId);
        if (connectorId) rows = rows.filter((b) => b.connectorId === connectorId);
        if (status && (status as any) !== 'all') {
          const sUpper = status.toUpperCase();
          rows = rows.filter((b) => (b.status === 'checkedin' ? 'CHECKED_IN' : b.status.toUpperCase()) === sUpper);
        }
        if (from) {
          const fromMs = new Date(from).getTime();
          rows = rows.filter((b) => new Date(b.endAt).getTime() > fromMs);
        }
        if (to) {
          const toMs = new Date(to).getTime();
          rows = rows.filter((b) => new Date(b.startAt).getTime() < toMs);
        }

        const pending = rows.filter((b) => b.status === 'pending').length;
        const confirmed = rows.filter((b) => b.status === 'confirmed').length;
        const inSession = rows.filter((b) => b.status === 'checkedin' || b.status === 'charging').length;
        const completed = rows.filter((b) => b.status === 'completed').length;
        const cancelled = rows.filter((b) => b.status === 'cancelled').length;

        return {
          totalBookings: rows.length,
          pending,
          confirmed,
          inSession,
          completed,
          cancelled,
          expired: 0,
          noShow: 0,
        } as OwnerBookingSummary;
      },

      async activeFor(params) {
        await delay(180);
        const { stationId, chargePointId, connectorId, page = 0, size = 20 } = params;
        let rows = scopedBookings().filter(
          (b) => b.status === 'confirmed' || b.status === 'checkedin' || b.status === 'charging' || b.status === 'pending'
        );
        if (stationId) rows = rows.filter((b) => b.stationId === stationId);
        if (connectorId) rows = rows.filter((b) => b.connectorId === connectorId);
        if (chargePointId) {
          const cp = db.chargePoints.find((x) => x.id === chargePointId);
          const cIds = new Set((cp?.connectors ?? []).map((c) => c.id));
          if (cIds.size > 0) rows = rows.filter((b) => cIds.has(b.connectorId));
        }
        rows = rows.sort((a, b) => (a.startAt < b.startAt ? -1 : 1));

        const items: OperationalBooking[] = rows.slice(page * size, (page + 1) * size).map((b) => ({
          bookingId: b.id,
          bookingCode: b.id,
          status: (b.status === 'checkedin' ? 'CHECKED_IN' : b.status.toUpperCase()) as ApiBookingStatus,
          cancellationReason: b.status === 'cancelled' ? 'DRIVER_CANCELLED' : null,
          stationId: b.stationId,
          connectorId: b.connectorId,
          connectorCode: b.connectorId,
          driverDisplayName: b.driverName,
          startAt: b.startAt,
          endAt: b.endAt,
          checkInDeadline: b.endAt,
          checkedInAt: b.paymentConfirmedAt,
        }));

        return { items, total: rows.length, page, pageSize: size };
      },

      async getStationFailureContext(bookingId: string): Promise<OwnerStationFailureContext> {
        await delay(100);
        const b = db.bookings.find((x) => x.id === bookingId);
        const totalAmount = b?.amountVnd ?? 100000;
        const isPaid = b?.status !== 'pending';
        return {
          bookingId,
          bookingCode: b?.id ?? bookingId,
          bookingVersion: 1,
          decisionVersion: 0,
          status: (b?.status === 'checkedin' ? 'CHECKED_IN' : (b?.status || 'confirmed').toUpperCase()) as ApiBookingStatus,
          persistedStatus: (b?.status === 'checkedin' ? 'CHECKED_IN' : (b?.status || 'confirmed').toUpperCase()) as ApiBookingStatus,
          stateReconciliationPending: false,
          evaluatedAt: new Date().toISOString(),
          eligibleRefundAmountVnd: isPaid ? totalAmount : 0,
          cancelEligibility: {
            allowed: b?.status === 'pending' || b?.status === 'confirmed',
          },
          admissionEligibility: {
            allowed: b?.status === 'completed' || b?.status === 'cancelled',
          },
          latestDecision: null,
          refundSummary: null,
          historyDecisions: [],
        };
      },

      async cancelForStationFailure(bookingId: string, payload: OwnerCancelBookingPayload, _idempotencyKey: string): Promise<StationFailureCommandResponse> {
        await delay(200);
        const b = db.bookings.find((x) => x.id === bookingId);
        if (b) {
          b.status = 'cancelled';
        }
        const totalAmount = b?.amountVnd ?? 100000;
        const isPending = b?.status === 'pending';
        const decision: ServiceFailureDecisionSummary = {
          decisionId: 'DEC-' + seq++,
          sequenceNo: 1,
          kind: 'OWNER_CANCEL_BOOKING',
          result: isPending ? 'NO_APPLIED_PAYMENT' : 'FULL_REFUND',
          reason: payload.reason,
          decidedAt: new Date().toISOString(),
          actorKind: 'OWNER',
          actorDisplayName: 'Chủ trạm',
          refundId: isPending ? null : 'REF-' + seq++,
          amountVnd: isPending ? 0 : totalAmount,
          currency: 'VND',
        };
        return {
          bookingId,
          bookingVersion: 2,
          status: 'CANCELLED',
          cancellationReason: 'STATION_FAILURE',
          stateReconciliationPending: false,
          decisionVersion: 1,
          decision,
          refund: isPending ? null : {
            refundId: decision.refundId!,
            amount: totalAmount,
            currency: 'VND',
            status: 'PENDING',
            requiresOwnerAction: false,
          },
        };
      },

      async admitStationFailure(bookingId: string, payload: OwnerAcceptStationFailurePayload, _idempotencyKey: string): Promise<StationFailureCommandResponse> {
        await delay(200);
        const b = db.bookings.find((x) => x.id === bookingId);
        const totalAmount = b?.amountVnd ?? 100000;
        const decision: ServiceFailureDecisionSummary = {
          decisionId: 'DEC-' + seq++,
          sequenceNo: payload.expectedDecisionVersion + 1,
          kind: 'OWNER_ACCEPT_STATION_FAILURE',
          result: 'FULL_REFUND',
          reason: payload.reason,
          decidedAt: new Date().toISOString(),
          affectedAt: payload.affectedAt,
          actorKind: 'OWNER',
          actorDisplayName: 'Chủ trạm',
          refundId: 'REF-' + seq++,
          amountVnd: totalAmount,
          currency: 'VND',
        };
        return {
          bookingId,
          bookingVersion: payload.expectedVersion,
          status: (b?.status === 'checkedin' ? 'CHECKED_IN' : (b?.status || 'completed').toUpperCase()) as ApiBookingStatus,
          cancellationReason: 'STATION_FAILURE',
          stateReconciliationPending: false,
          decisionVersion: payload.expectedDecisionVersion + 1,
          decision,
          refund: {
            refundId: decision.refundId!,
            amount: totalAmount,
            currency: 'VND',
            status: 'PENDING',
            requiresOwnerAction: false,
          },
        };
      },
    },

    chargePoints: {
      async list(stationId) {
        await delay();
        return stationId ? db.chargePoints.filter((c) => c.stationId === stationId) : scope.ownerView ? db.chargePoints.filter((c) => db.ownerStationIds.includes(c.stationId)) : db.chargePoints;
      },
      async update(id, patch) {
        await delay();
        const cp = db.chargePoints.find((x) => x.id === id);
        if (!cp) throw new Error(`Không tìm thấy trụ sạc ${id}`);
        if (patch.name !== undefined) cp.name = patch.name;
        if (patch.zoneLabel !== undefined) cp.zoneLabel = patch.zoneLabel;
        return { ...cp };
      },
      async changeOperationalStatus(id, input) {
        await delay();
        const cp = db.chargePoints.find((x) => x.id === id);
        if (!cp) throw new Error(`Không tìm thấy trụ sạc ${id}`);
        cp.operationalStatus = input.operationalStatus;
        return { ...cp };
      },
      async provision(input) {
        await delay();
        const id = 'CP-' + seq++;
        const maxPowerKw = Math.max(...input.connectorGroups.map((group) => group.powerKw));
        const rec: ChargePoint = {
          id,
          stationId: input.stationId,
          name: input.name || input.chargePointCode || id,
          zoneLabel: input.zoneLabel ?? null,
          maxPowerKw,
          provisioningStatus: 'PENDING_ACTIVATION',
          operationalStatus: 'AVAILABLE',
        };
        db.chargePoints.unshift(rec);
        let connectorNumber = 1;
        input.connectorGroups.forEach((group) => {
          for (let index = 0; index < group.quantity; index += 1) {
            const connectorCode = `C-${String(connectorNumber++).padStart(2, '0')}`;
            db.connectors.unshift({
              id: 'CH-' + seq++,
              chargePointId: id,
              connectorCode,
              name: connectorCode,
              connectorType: group.connectorType,
              powerKw: group.powerKw,
              runtimeStatus: 'AVAILABLE',
              utilizationPct: 0,
              sessionsToday: 0,
              uptime30dPct: 0,
              kwhToday: 0,
              faultCount: 0,
              lastSeen: '—',
            });
          }
        });
        return { ...rec };
      },
      async activate(id, _stationId, expectedConnectorCount) {
        await delay();
        const cp = db.chargePoints.find((x) => x.id === id);
        if (!cp) throw new Error(`Không tìm thấy trụ sạc ${id}`);
        if (cp.provisioningStatus !== 'PENDING_ACTIVATION') {
          throw new Error('Chỉ trụ đang chờ kích hoạt mới có thể được kích hoạt.');
        }
        const actualConnectorCount = db.connectors.filter((c) => c.chargePointId === id).length;
        if (actualConnectorCount === 0) {
          throw new Error('Trụ sạc cần ít nhất một súng sạc trước khi kích hoạt.');
        }
        if (actualConnectorCount !== expectedConnectorCount) {
          throw new Error(`Số súng xác nhận (${expectedConnectorCount}) không khớp tồn kho (${actualConnectorCount}).`);
        }
        cp.provisioningStatus = 'ACTIVE';
        return { ...cp };
      },
      async suspend(id) {
        await delay();
        const cp = db.chargePoints.find((x) => x.id === id);
        if (!cp) throw new Error(`Không tìm thấy trụ sạc ${id}`);
        cp.provisioningStatus = 'SUSPENDED';
        return { ...cp };
      },
      async reactivate(id) {
        await delay();
        const cp = db.chargePoints.find((x) => x.id === id);
        if (!cp) throw new Error(`Không tìm thấy trụ sạc ${id}`);
        cp.provisioningStatus = 'ACTIVE';
        return { ...cp };
      },
      async get(id) {
        await delay();
        const cp = db.chargePoints.find((x) => x.id === id);
        if (!cp) throw new Error(`Không tìm thấy trụ sạc ${id}`);
        return { ...cp };
      },
      async remove(id) {
        await delay();
        const index = db.chargePoints.findIndex((cp) => cp.id === id);
        if (index < 0) throw new Error(`Không tìm thấy trụ sạc ${id}`);
        if (db.chargePoints[index].provisioningStatus !== 'PENDING_ACTIVATION') {
          throw new Error('Chỉ có thể xóa trụ đang chờ kích hoạt.');
        }
        db.chargePoints.splice(index, 1);
        for (let i = db.connectors.length - 1; i >= 0; i -= 1) {
          if (db.connectors[i].chargePointId === id) db.connectors.splice(i, 1);
        }
      },
      async statusHistory(id) {
        await delay();
        const cp = db.chargePoints.find((x) => x.id === id);
        if (!cp) return [];
        return [
          {
            id: 'CP-EVT-1',
            statusDimension: 'PROVISIONING' as const,
            fromStatus: 'PENDING_ACTIVATION',
            toStatus: cp.provisioningStatus,
            reason: cp.provisioningStatus === 'SUSPENDED' ? 'Tạm ngưng kiểm tra kỹ thuật' : 'Kích hoạt hoàn tất nghiệm thu',
            actorType: 'ADMIN' as const,
            performedById: 'usr-admin-1',
            performedByDisplayName: 'Admin Quản trị',
            performedAt: new Date().toISOString(),
          },
        ];
      },
    },

    connectors: {
      async list(chargePointId) {
        await delay();
        return chargePointId
          ? db.connectors.filter((c) => c.chargePointId === chargePointId)
          : scopedConnectors();
      },
      async update(id, patch) {
        await delay();
        const c = db.connectors.find((x) => x.id === id);
        if (!c) throw new Error(`Không tìm thấy connector ${id}`);
        if (patch.runtimeStatus !== undefined) c.runtimeStatus = patch.runtimeStatus;
        if (patch.connectorType !== undefined) c.connectorType = patch.connectorType;
        if (patch.powerKw !== undefined) c.powerKw = patch.powerKw;
        return { ...c };
      },
      async provision(input) {
        await delay();
        const cp = db.chargePoints.find((c) => c.id === input.chargePointId);
        if (!cp) throw new Error(`Không tìm thấy trụ sạc ${input.chargePointId}`);
        if (cp.provisioningStatus !== 'PENDING_ACTIVATION') {
          throw new Error('Không thể thêm súng sạc sau khi trụ đã kích hoạt.');
        }
        const code = input.connectorCode || ('C-0' + (db.connectors.filter((c) => c.chargePointId === input.chargePointId).length + 1));
        const rec: Connector = {
          id: 'CH-' + seq++,
          chargePointId: input.chargePointId,
          connectorCode: code,
          name: input.name || code,
          connectorType: input.connectorType,
          powerKw: input.powerKw,
          runtimeStatus: 'AVAILABLE',
          utilizationPct: 0,
          sessionsToday: 0,
          uptime30dPct: 0,
          kwhToday: 0,
          faultCount: 0,
          lastSeen: '—',
        };
        db.connectors.unshift(rec);
        cp.maxPowerKw = Math.max(cp.maxPowerKw, input.powerKw);
        return { ...rec };
      },
      async remove(id, _stationId, chargePointId) {
        await delay();
        const cp = db.chargePoints.find((item) => item.id === chargePointId);
        if (!cp) throw new Error(`Không tìm thấy trụ sạc ${chargePointId}`);
        if (cp.provisioningStatus !== 'PENDING_ACTIVATION') {
          throw new Error('Chỉ có thể xóa súng của trụ đang chờ kích hoạt.');
        }
        const index = db.connectors.findIndex((connector) => connector.id === id);
        if (index < 0) throw new Error(`Không tìm thấy connector ${id}`);
        db.connectors.splice(index, 1);
        const remaining = db.connectors.filter((connector) => connector.chargePointId === chargePointId);
        cp.maxPowerKw = remaining.length ? Math.max(...remaining.map((connector) => connector.powerKw)) : 0;
      },
      async statusHistory(id) {
        await delay();
        const c = db.connectors.find((x) => x.id === id);
        if (!c) return [];
        const events: ConnectorStatusEvent[] = [
          {
            id: 'CONN-EVT-1',
            fromStatus: 'AVAILABLE' as const,
            toStatus: c.runtimeStatus,
            reason: 'Thay đổi trạng thái vận hành súng sạc',
            actorType: 'OWNER' as const,
            performedById: 'usr-owner-1',
            performedByDisplayName: 'Chủ trạm',
            performedAt: new Date().toISOString(),
          },
          ...incidentHistoryEvents(id),
        ];
        return events.sort((a, b) => a.performedAt.localeCompare(b.performedAt));
      },
    },

    stations: {
      async mine() {
        await delay();
        return [...db.ownerStations];
      },
      async register(input) {
        await delay();
        const lang = currentLang();
        const province = MOCK_PROVINCES.find((p) => p.code === input.provinceCode);
        const ward = input.provinceCode ? MOCK_WARDS[input.provinceCode]?.find((w) => w.code === input.wardCode) : undefined;
        const provinceLocal = province ? localizedProvince(province, lang) : undefined;
        const wardLocal = ward ? localizedWard(ward, lang) : undefined;
        const cityName = provinceLocal?.name ?? input.city ?? 'Hà Nội';
        const addressText = [input.addressLine || input.address, wardLocal?.name, provinceLocal?.name].filter(Boolean).join(', ') || input.addressLine || input.address || '';
        const code = 'ST-' + (1057 + db.ownerStations.length);
        const chargers = input.plannedChargePointCount ?? input.plannedChargers ?? 4;
        const st: Station = {
          id: code,
          stationCode: code,
          name: input.name,
          city: cityName,
          address: addressText,
          ownerName: 'EVGo Co.',
          addressLine: input.addressLine,
          contactPhone: input.contactPhone,
          plannedChargePointCount: chargers,
          ...{ description: input.description, provinceCode: input.provinceCode, wardCode: input.wardCode, latitude: input.latitude, longitude: input.longitude, version: 0 },
          chargerCount: chargers,
          onlineCount: 0,
          status: 'pending',
          licenseSummary: null,
          rejectionReason: null,
          bookingsToday: 0,
          revenueWeekVnd: 0,
          utilizationPct: 0,
          submittedAt: new Date().toISOString().slice(0, 10),
        };
        db.ownerStations.push(st);
        return { ...st };
      },
      async registration(id) {
        await delay();
        const st = db.ownerStations.find((s) => s.id === id);
        if (!st) throw new Error('Station not found');
        return { ...st } as StationRegistrationDetail;
      },
      async updateRegistration(id, version, input) {
        const st = await this.registration(id);
        if (!['pending', 'PENDING_APPROVAL'].includes(st.status) || st.version !== version) throw new Error('Registration changed. Reload and try again.');
        const lang = currentLang();
        const province = MOCK_PROVINCES.find((p) => p.code === input.provinceCode);
        const ward = MOCK_WARDS[input.provinceCode]?.find((w) => w.code === input.wardCode);
        const provinceLocal = province ? localizedProvince(province, lang) : undefined;
        const wardLocal = ward ? localizedWard(ward, lang) : undefined;
        const updated = { ...st, ...input, provinceName: provinceLocal?.fullName, wardName: wardLocal?.fullName, address: undefined, version: version + 1 };
        Object.assign(db.ownerStations.find((s) => s.id === id)!, updated);
        return updated;
      },
      async withdrawRegistration(id, version) {
        const st = await this.registration(id);
        if (!['pending', 'PENDING_APPROVAL'].includes(st.status) || st.version !== version) throw new Error('Registration changed. Reload and try again.');
        Object.assign(db.ownerStations.find((s) => s.id === id)!, { status: 'WITHDRAWN', version: version + 1 });
      },
      async getAmenities(id) {
        await delay();
        const st = db.ownerStations.find((s) => s.id === id);
        if (!st) throw new Error(`Không tìm thấy trạm ${id}`);
        return { stationId: id, amenities: [...(st.amenities ?? [])] };
      },
      async updateAmenities(id, amenities) {
        await delay();
        // Owner may only edit their own stations (BR-STA-02) — scoped to ownerStations.
        const st = db.ownerStations.find((s) => s.id === id);
        if (!st) throw new Error(`Không tìm thấy trạm ${id}`);
        const unique = Array.from(new Set(amenities));
        const ordered = AMENITY_CATALOG.filter((code) => unique.includes(code));
        st.amenities = ordered;
        return { stationId: id, amenities: [...ordered] };
      },
      async changeOperationalStatus(stationId, input) {
        await delay();
        const st = db.ownerStations.find((s) => s.id === stationId);
        if (st) {
          st.operationalStatus = input.operationalStatus;
          st.operationalStatusReason = input.reason || null;
          if (input.operationalStatus === 'PAUSED') {
            st.operatingState = 'PAUSED_BY_OWNER';
            st.openNow = false;
          } else if (input.operationalStatus === 'MAINTENANCE') {
            st.operatingState = 'MAINTENANCE';
            st.openNow = false;
          } else if (input.operationalStatus === 'OPERATING') {
            st.operatingState = 'OPEN';
            st.openNow = true;
          }
        }
        return {
          stationId,
          operationalStatus: input.operationalStatus,
          reason: input.reason,
        };
      },
      async approvals(): Promise<StationApprovalSummary[]> {
        await delay();
        return db.approvalQueue
          .filter((s) => s.status === 'pending')
          .map((s) => ({
            id: s.id,
            stationCode: s.stationCode || s.id,
            name: s.name,
            ownerDisplayName: s.ownerDisplayName || s.ownerName || 'Chủ trạm',
            provinceName: s.provinceName || s.city || 'Hà Nội',
            plannedChargePointCount: s.plannedChargePointCount ?? s.chargerCount ?? 4,
            submittedAt: s.submittedAt || new Date().toISOString(),
            ownerName: s.ownerDisplayName || s.ownerName,
            city: s.provinceName || s.city,
            chargerCount: s.plannedChargePointCount ?? s.chargerCount ?? 4,
          }));
      },
      async approvalDetail(id): Promise<StationApprovalDetail> {
        await delay();
        const s =
          db.approvalQueue.find((x) => x.id === id || x.stationCode === id) ||
          db.ownerStations.find((x) => x.id === id || x.stationCode === id) ||
          db.allStations.find((x) => x.id === id || x.stationCode === id);
        if (!s) throw new Error(`Không tìm thấy hồ sơ ${id}`);

        return {
          id: s.id,
          stationCode: s.stationCode || s.id,
          name: s.name,
          ownerDisplayName: s.ownerDisplayName || s.ownerName || 'Chủ trạm',
          provinceName: s.provinceName || s.city || 'Hà Nội',
          wardName: s.wardName || 'Phường Dịch Vọng Hậu',
          addressLine: s.addressLine || s.address || '123 Cầu Giấy',
          plannedChargePointCount: s.plannedChargePointCount ?? s.chargerCount ?? 4,
          status: s.status,
          submittedAt: s.submittedAt || new Date().toISOString(),
          licenseSubmitted: s.licenseSubmitted ?? false,
          assets: s.assets ?? [],
        };
      },
      async all() {
        await delay();
        return [...db.allStations];
      },
      async adminList(params = {}) {
        await delay();
        let list = [...db.allStations];
        if (params.status && (params.status as string) !== 'all') {
          list = list.filter((s) => String(s.status).toUpperCase() === String(params.status).toUpperCase());
        }
        if (params.search) {
          const q = params.search.toLowerCase();
          list = list.filter((s) => s.name.toLowerCase().includes(q) || (s.stationCode || '').toLowerCase().includes(q));
        }
        const pageNo = params.pageNo ?? 1;
        const pageSize = params.pageSize ?? 8;
        const start = (pageNo - 1) * pageSize;
        const items = list.slice(start, start + pageSize).map((s) => ({
          id: s.id,
          stationCode: s.stationCode || s.id,
          name: s.name,
          addressLine: s.addressLine || s.address || 'Hà Nội',
          provinceName: s.provinceName || s.city || 'Hà Nội',
          wardName: s.wardName || 'Phường Dịch Vọng Hậu',
          ownerId: 'owner-1',
          ownerDisplayName: s.ownerDisplayName || s.ownerName || 'Chủ trạm EVGo',
          ownerEmail: 'demo-user-14@example.com',
          contactPhone: '0901234567',
          plannedChargePointCount: s.plannedChargePointCount ?? s.chargerCount ?? 4,
          status: s.status,
          createdAt: s.submittedAt || new Date().toISOString(),
          licenseSummary: typeof s.licenseSummary === 'object' ? s.licenseSummary : null,
        }));
        return {
          items,
          total: list.length,
          page: pageNo,
          pageSize,
        };
      },
      async adminDetail(id) {
        await delay();
        const s =
          db.allStations.find((x) => x.id === id || x.stationCode === id) ||
          db.ownerStations.find((x) => x.id === id || x.stationCode === id) ||
          db.approvalQueue.find((x) => x.id === id || x.stationCode === id);
        if (!s) throw new Error(`Không tìm thấy trạm ${id}`);
        return {
          id: s.id,
          stationCode: s.stationCode || s.id,
          name: s.name,
          description: 'Trạm sạc tiêu chuẩn ChargeOps.',
          addressLine: s.addressLine || s.address || '123 Cầu Giấy',
          provinceName: s.provinceName || s.city || 'Hà Nội',
          wardName: s.wardName || 'Phường Dịch Vọng Hậu',
          latitude: 21.028511,
          longitude: 105.854444,
          contactPhone: '0901234567',
          plannedChargePointCount: s.plannedChargePointCount ?? s.chargerCount ?? 4,
          status: s.status,
          createdAt: s.submittedAt || new Date().toISOString(),
          ownerId: 'owner-1',
          ownerDisplayName: s.ownerDisplayName || s.ownerName || 'Chủ trạm EVGo',
          ownerEmail: 'demo-user-14@example.com',
          ownerPhoneNumber: '0901234567',
          assets: s.assets ?? [],
          operatingPeriods: [
            { id: 'p-1', dayOfWeek: 'MONDAY', openTime: '06:00', closeTime: '23:00' },
            { id: 'p-2', dayOfWeek: 'TUESDAY', openTime: '06:00', closeTime: '23:00' },
            { id: 'p-3', dayOfWeek: 'WEDNESDAY', openTime: '06:00', closeTime: '23:00' },
            { id: 'p-4', dayOfWeek: 'THURSDAY', openTime: '06:00', closeTime: '23:00' },
            { id: 'p-5', dayOfWeek: 'FRIDAY', openTime: '06:00', closeTime: '23:00' },
            { id: 'p-6', dayOfWeek: 'SATURDAY', openTime: '06:00', closeTime: '23:00' },
            { id: 'p-7', dayOfWeek: 'SUNDAY', openTime: '06:00', closeTime: '23:00' },
          ],
          licenseSummary: typeof s.licenseSummary === 'object' ? s.licenseSummary : null,
        };
      },
      async approve(id): Promise<void> {
        await delay();
        const s = db.approvalQueue.find((x) => x.id === id);
        if (!s) throw new Error(`Không tìm thấy hồ sơ ${id}`);
        if (!s.licenseSubmitted) {
          const err = new Error('Trạm cần có License còn hiệu lực trước khi được duyệt.');
          (err as any).code = 'APPROVAL_003';
          throw err;
        }
        s.status = 'active';
      },
      async reject(id, reason): Promise<void> {
        await delay();
        const s = db.approvalQueue.find((x) => x.id === id);
        if (!s) throw new Error(`Không tìm thấy hồ sơ ${id}`);
        s.status = 'rejected';
        s.rejectionReason = reason;
      },
      async suspend(id, reason): Promise<void> {
        await delay();
        const s = db.allStations.find((x) => x.id === id) || db.ownerStations.find((x) => x.id === id);
        if (!s) throw new Error(`Không tìm thấy trạm ${id}`);
        s.status = 'suspended';
      },
      async reactivate(id, reason): Promise<void> {
        await delay();
        const s = db.allStations.find((x) => x.id === id) || db.ownerStations.find((x) => x.id === id);
        if (!s) throw new Error(`Không tìm thấy trạm ${id}`);
        s.status = 'active';
      },
      async statusHistory(id) {
        await delay();
        const station =
          db.ownerStations.find((s) => s.id === id || s.stationCode === id) ||
          db.approvalQueue.find((s) => s.id === id || s.stationCode === id) ||
          db.allStations.find((s) => s.id === id || s.stationCode === id);

        const list: StationStatusHistory[] = [];
        const baseTime = new Date('2026-06-20T08:30:00Z').getTime();

        list.push({
          id: `hist-${id}-1`,
          stationId: id,
          stationCode: station?.stationCode ?? id,
          stationName: station?.name ?? 'Trạm sạc',
          eventType: 'SUBMITTED',
          fromStatus: null,
          toStatus: 'PENDING_APPROVAL',
          reason: null,
          performedByName: station?.ownerDisplayName || station?.ownerName || 'Chủ trạm (Nguyễn Văn An)',
          performedByRole: 'STATION_OWNER',
          performedAt: new Date(baseTime).toISOString(),
        });

        if (station) {
          const st = (station.status || '').toLowerCase();
          if (st === 'rejected' || station.rejectionReason) {
            list.push({
              id: `hist-${id}-2`,
              stationId: id,
              stationCode: station.stationCode ?? id,
              stationName: station.name,
              eventType: 'REJECTED',
              fromStatus: 'PENDING_APPROVAL',
              toStatus: 'REJECTED',
              reason: station.rejectionReason || 'Hồ sơ chưa có giấy phép PCCC và gói dịch vụ License chưa kích hoạt.',
              performedByName: 'Admin Hệ Thống (Trần Quản Trị)',
              performedByRole: 'ADMIN',
              performedAt: new Date(baseTime + 86400000 * 2).toISOString(),
            });
          } else if (st === 'active') {
            list.push({
              id: `hist-${id}-2`,
              stationId: id,
              stationCode: station.stationCode ?? id,
              stationName: station.name,
              eventType: 'APPROVED',
              fromStatus: 'PENDING_APPROVAL',
              toStatus: 'ACTIVE',
              reason: null,
              performedByName: 'Admin Hệ Thống (Trần Quản Trị)',
              performedByRole: 'ADMIN',
              performedAt: new Date(baseTime + 86400000).toISOString(),
            });
          } else if (st === 'suspended') {
            list.push({
              id: `hist-${id}-2`,
              stationId: id,
              stationCode: station.stationCode ?? id,
              stationName: station.name,
              eventType: 'APPROVED',
              fromStatus: 'PENDING_APPROVAL',
              toStatus: 'ACTIVE',
              reason: null,
              performedByName: 'Admin Hệ Thống (Trần Quản Trị)',
              performedByRole: 'ADMIN',
              performedAt: new Date(baseTime + 86400000).toISOString(),
            });
            list.push({
              id: `hist-${id}-3`,
              stationId: id,
              stationCode: station.stationCode ?? id,
              stationName: station.name,
              eventType: 'SUSPENDED',
              fromStatus: 'ACTIVE',
              toStatus: 'SUSPENDED',
              reason: 'Bảo trì khẩn cấp đường dây trung thế theo yêu cầu EVN.',
              performedByName: 'Admin Hệ Thống (Lê Kiểm Soát)',
              performedByRole: 'ADMIN',
              performedAt: new Date(baseTime + 86400000 * 10).toISOString(),
            });
          }
        }
        return list;
      },
      async getAssets(stationId) {
        await delay();
        const s = db.ownerStations.find((x) => x.id === stationId) || db.allStations.find((x) => x.id === stationId);
        return s?.assets ?? [];
      },
      async registerAsset(stationId, input) {
        await delay();
        const s = db.ownerStations.find((x) => x.id === stationId) || db.allStations.find((x) => x.id === stationId);
        if (!s) throw new Error(`Không tìm thấy trạm ${stationId}`);
        if (!s.assets) s.assets = [];
        const isPrimary = Boolean(input.primary) || s.assets.length === 0;
        if (isPrimary) {
          s.assets.forEach((a) => (a.isPrimary = false));
        }
        const newAsset: StationAsset = {
          id: `asset-${Date.now()}`,
          assetUrl: input.assetUrl,
          storageKey: input.storageKey,
          assetType: input.assetType || 'IMAGE',
          altText: input.altText || s.name,
          isPrimary,
          displayOrder: s.assets.length,
        };
        s.assets.push(newAsset);
        return newAsset;
      },
      async deleteAsset(stationId, assetId) {
        await delay();
        const s = db.ownerStations.find((x) => x.id === stationId) || db.allStations.find((x) => x.id === stationId);
        if (s && s.assets) {
          s.assets = s.assets.filter((a) => a.id !== assetId && a.storageKey !== assetId);
        }
      },
      async setPrimaryAsset(stationId, assetId) {
        await delay();
        const s = db.ownerStations.find((x) => x.id === stationId) || db.allStations.find((x) => x.id === stationId);
        if (!s || !s.assets) throw new Error(`Không tìm thấy ảnh ${assetId}`);
        let target: StationAsset | undefined;
        s.assets.forEach((a) => {
          if (a.id === assetId || a.storageKey === assetId) {
            a.isPrimary = true;
            target = a;
          } else {
            a.isPrimary = false;
          }
        });
        if (!target) throw new Error(`Không tìm thấy ảnh ${assetId}`);
        return target;
      },
    },

    transactions: {
      async list(params = {}) {
        await delay();
        const { type = 'all', method = 'all', page = 0, pageSize = 12 } = params;
        let rows = scopedTx();
        if (type !== 'all') rows = rows.filter((t) => t.type === type);
        if (method !== 'all') rows = rows.filter((t) => t.method === method);
        return { items: rows.slice(page * pageSize, (page + 1) * pageSize), total: rows.length, page, pageSize };
      },
      async summary() {
        await delay();
        const rows = scopedTx();
        const payments = rows.filter((t) => t.type === 'payment');
        const refunds = rows.filter((t) => t.type === 'refund');
        const grossVnd = payments.reduce((s, t) => s + t.amountVnd, 0);
        const refundedVnd = refunds.reduce((s, t) => s + Math.abs(t.amountVnd), 0);

        // payment split by method
        const methods: PaymentMethod[] = ['VNPAY', 'MOMO', 'ATM'];
        const methodBreakdown = methods
          .map((m) => {
            const totalVnd = payments.filter((t) => t.method === m).reduce((s, t) => s + t.amountVnd, 0);
            return { method: m, totalVnd, pct: grossVnd ? Math.round((totalVnd / grossVnd) * 100) : 0 };
          })
          .filter((m) => m.totalVnd > 0)
          .sort((a, b) => b.totalVnd - a.totalVnd);

        // rolling 11-day trend
        const byDay = new Map<string, number>();
        for (const t of payments) {
          const d = t.date.slice(5); // MM-DD
          byDay.set(d, (byDay.get(d) ?? 0) + t.amountVnd);
        }
        const dailyTrend = [...byDay.entries()]
          .sort((a, b) => a[0].localeCompare(b[0]))
          .slice(-11)
          .map(([day, vnd]) => ({ day, vnd }));

        return {
          grossVnd,
          refundedVnd,
          netVnd: grossVnd - refundedVnd,
          avgVnd: payments.length ? Math.round(grossVnd / payments.length) : 0,
          payCount: payments.length,
          refundCount: refunds.length,
          methodBreakdown,
          dailyTrend,
        };
      },
    },

    refunds: {
      async list(params = {}) {
        await delay();
        let rows = [...db.refunds];
        if (params.status && params.status !== 'all') {
          rows = rows.filter((r) => r.status === params.status);
        }
        if (params.search) {
          const q = params.search.trim().toLowerCase();
          rows = rows.filter(
            (r) =>
              r.id.toLowerCase().includes(q) ||
              (r.refundId && r.refundId.toLowerCase().includes(q)) ||
              r.bookingId.toLowerCase().includes(q) ||
              (r.bookingCode && r.bookingCode.toLowerCase().includes(q)) ||
              (r.driverName && r.driverName.toLowerCase().includes(q)) ||
              (r.stationName && r.stationName.toLowerCase().includes(q)) ||
              (r.transferReference && r.transferReference.toLowerCase().includes(q))
          );
        }
        const page = params.page ?? 0;
        const pageSize = params.pageSize ?? 10;
        return {
          items: rows
            .slice(page * pageSize, (page + 1) * pageSize)
            .map((r) => ({ ...r, requiresOwnerAction: Boolean(r.requiresAdminAction) })),
          total: rows.length,
          page,
          pageSize,
        };
      },

      async get(refundId: string) {
        await delay();
        const r = db.refunds.find((x) => x.id === refundId || x.refundId === refundId);
        if (!r) throw new Error(`Không tìm thấy khoản hoàn tiền ${refundId}`);
        return { ...r, requiresOwnerAction: Boolean(r.requiresAdminAction) };
      },

      async summary() {
        await delay();
        const pending = db.refunds.filter((r) => r.status === 'PENDING');
        const succeeded = db.refunds.filter((r) => r.status === 'SUCCEEDED');
        return {
          totalPendingCount: pending.length,
          totalPendingAmountVnd: pending.reduce((sum, r) => sum + r.amount, 0),
          totalSucceededCount: succeeded.length,
          totalSucceededAmountVnd: succeeded.reduce((sum, r) => sum + r.amount, 0),
        };
      },

      async execute(refundId: string, req: ExecuteRefundRequest, idempotencyKey?: string) {
        await delay(350);
        const r = db.refunds.find((x) => x.id === refundId || x.refundId === refundId);
        if (!r) throw new Error(`Không tìm thấy khoản hoàn tiền ${refundId}`);

        if (r.status === 'SUCCEEDED') {
          throw new Error('Khoản hoàn tiền này đã được hoàn tất thành công (terminal state). Không thể thực thi lại.');
        }

        if (r.version !== req.expectedVersion) {
          throw new Error(`Xung đột phiên bản: Dữ liệu đã thay đổi trên máy chủ (Expected: ${req.expectedVersion}, Current: ${r.version}). Vui lòng tải lại trang.`);
        }

        const requestKey = idempotencyKey || `req-${Date.now()}`;
        const attempts = r.attempts ? [...r.attempts] : [];
        const existingAttempt = attempts.find((a) => a.requestKey === requestKey);
        if (existingAttempt) {
          return { ...r };
        }

        const attemptId = `ATT-${String(attempts.length + 1).padStart(3, '0')}`;
        const completedAt = req.performedAt || new Date().toISOString();
        const transferRef = req.transferReference || (req.executionMode === 'SIMULATOR' ? `SIM-REF-${Math.floor(100000 + Math.random() * 900000)}` : 'EXT-MANUAL-REF');

        const newAttempt: RefundAttemptItem = {
          id: attemptId,
          attemptId,
          sequenceNo: attempts.length + 1,
          executionMode: req.executionMode,
          executionTrigger: 'ADMIN',
          requestKey,
          status: req.outcome,
          transferReference: transferRef,
          failureCode: req.outcome === 'FAILED' ? 'SIMULATED_FAILURE' : undefined,
          note: req.note,
          startedAt: new Date(Date.now() - 500).toISOString(),
          performedAt: completedAt,
          completedAt,
          performedBy: 'demo-user-02@example.com',
        };

        attempts.unshift(newAttempt);
        r.attempts = attempts;
        r.version += 1;

        if (req.outcome === 'SUCCEEDED') {
          r.status = 'SUCCEEDED';
          r.requiresAdminAction = false;
          r.successfulAttemptId = attemptId;
          r.transferReference = transferRef;
          r.completedAt = completedAt;

          // Sync into general transactions log as refund
          db.transactions.unshift({
            id: `TX-RF-${r.id}`,
            bookingId: r.bookingId,
            stationName: r.stationName || 'Trạm sạc ChargeOps',
            type: 'refund',
            method: 'ATM',
            amountVnd: -r.amount,
            date: completedAt,
          });
        } else {
          r.requiresAdminAction = true;
        }

        return { ...r, requiresOwnerAction: Boolean(r.requiresAdminAction) };
      },
    },

    ownerFinance: {
      async analytics(params = {}) {
        await delay();
        return mockOwnerFinanceAnalytics(db.ownerStations, params);
      },
      async summary() {
        await delay();
        let grossVnd = 0;
        let refundedVnd = 0;
        let paidBookings = 0;
        for (const b of db.bookings) {
          grossVnd += b.amountVnd || 0;
          refundedVnd += b.refundVnd || 0;
          if (b.status === 'completed' || b.status === 'confirmed') paidBookings++;
        }
        return {
          grossVnd,
          refundedVnd,
          netVnd: grossVnd - refundedVnd,
          pendingRefundVnd: 0,
          totalBookings: db.bookings.length,
          paidBookings,
        };
      },
      async list(params = {}) {
        await delay();
        const items: OwnerFinanceBooking[] = db.bookings.map((b) => {
          const collected = b.amountVnd || 0;
          const refunded = b.refundVnd || 0;
          const hasRefund = Boolean(b.refundVnd);
          return {
            bookingId: b.id,
            bookingCode: (b as any).code || b.id.toUpperCase(),
            stationId: b.stationId,
            stationName: b.stationName,
            paymentStatus: b.status === 'completed' || b.status === 'confirmed' ? 'PAID' : 'PENDING',
            collectedAmount: collected,
            refundedAmount: refunded,
            pendingRefundAmount: 0,
            netRecordedAmount: collected - refunded,
            refundStatus: hasRefund ? 'SUCCEEDED' : null,
            paidAt: b.startAt,
            receipts: [
              {
                receiptId: `rcpt-${b.id}`,
                transactionRef: `SIM-TX-${b.id.slice(-6)}`,
                amount: collected,
                receivedAt: b.startAt,
              },
            ],
          };
        });
        const page = params.page ?? 0;
        const pageSize = params.pageSize ?? 20;
        return {
          items: items.slice(page * pageSize, (page + 1) * pageSize),
          total: items.length,
          page,
          pageSize,
        };
      },
      async get(bookingId: string) {
        await delay();
        const b = db.bookings.find((x) => x.id === bookingId);
        if (!b) throw new Error(`Không tìm thấy booking ${bookingId}`);
        const collected = b.amountVnd || 0;
        const refunded = b.refundVnd || 0;
        return {
          bookingId: b.id,
          bookingCode: (b as any).code || b.id.toUpperCase(),
          stationId: b.stationId,
          stationName: b.stationName,
          paymentStatus: 'PAID',
          collectedAmount: collected,
          refundedAmount: refunded,
          pendingRefundAmount: 0,
          netRecordedAmount: collected - refunded,
          refundStatus: refunded ? 'SUCCEEDED' : null,
          paidAt: b.startAt,
          receipts: [
            {
              receiptId: `rcpt-${b.id}`,
              transactionRef: `SIM-TX-${b.id.slice(-6)}`,
              amount: collected,
              receivedAt: b.startAt,
            },
          ],
        };
      },
    },

    ownerRefunds: {
      async summary() {
        await delay();
        let totalPendingCount = 0;
        let totalSucceededCount = 0;
        let totalFailedAttemptsCount = 0;
        let requiresOwnerActionCount = 0;
        let totalRefundAmountVnd = 0;
        let pendingRefundAmountVnd = 0;
        for (const r of db.refunds) {
          if (r.status === 'PENDING') {
            totalPendingCount++;
            pendingRefundAmountVnd += r.amount || 0;
          } else if (r.status === 'SUCCEEDED') {
            totalSucceededCount++;
            totalRefundAmountVnd += r.amount || 0;
          }
          if (r.requiresAdminAction) requiresOwnerActionCount++;
          if (r.attempts?.some((a: any) => a.status === 'FAILED')) totalFailedAttemptsCount++;
        }
        return {
          totalPendingCount,
          totalSucceededCount,
          totalFailedAttemptsCount,
          requiresOwnerActionCount,
          totalRefundAmountVnd,
          pendingRefundAmountVnd,
        };
      },
      async list(params = {}) {
        await delay();
        let rows: OwnerRefund[] = db.refunds.map((r) => ({
          refundId: r.id,
          bookingId: r.bookingId,
          bookingCode: r.bookingCode || r.bookingId,
          stationId: r.basisId || 'st-default',
          amount: r.amount,
          currency: r.currency || 'VND',
          reason: (r.reason as any) || 'VOLUNTARY_GRACE',
          status: r.status,
          requiresOwnerAction: Boolean(r.requiresAdminAction),
          version: r.version || 1,
          decisionAt: r.decisionAt || new Date().toISOString(),
          completedAt: r.completedAt || null,
          attempts: (r.attempts || []).map((a, i) => ({
            attemptId: a.id || `att-${i}`,
            sequenceNo: a.sequenceNo || i + 1,
            executionMode: a.executionMode || 'SIMULATOR',
            status: a.status === 'SUCCEEDED' ? 'SUCCEEDED' : a.status === 'FAILED' ? 'FAILED' : 'PENDING',
            startedAt: a.startedAt,
            completedAt: a.completedAt || null,
            failureReason: a.failureCode || null,
          })),
        }));
        if (params.status) {
          rows = rows.filter((x) => x.status === params.status);
        }
        const page = params.page ?? 0;
        const pageSize = params.pageSize ?? 20;
        return {
          items: rows.slice(page * pageSize, (page + 1) * pageSize),
          total: rows.length,
          page,
          pageSize,
        };
      },
      async get(refundId: string) {
        await delay();
        const r = db.refunds.find((x) => x.id === refundId || x.refundId === refundId);
        if (!r) throw new Error(`Không tìm thấy hoàn tiền ${refundId}`);
        return {
          refundId: r.id,
          bookingId: r.bookingId,
          bookingCode: r.bookingCode || r.bookingId,
          stationId: r.basisId || 'st-default',
          amount: r.amount,
          currency: r.currency || 'VND',
          reason: (r.reason as any) || 'VOLUNTARY_GRACE',
          status: r.status,
          requiresOwnerAction: Boolean(r.requiresAdminAction),
          version: r.version || 1,
          decisionAt: r.decisionAt || new Date().toISOString(),
          completedAt: r.completedAt || null,
          attempts: (r.attempts || []).map((a, i) => ({
            attemptId: a.id || `att-${i}`,
            sequenceNo: a.sequenceNo || i + 1,
            executionMode: a.executionMode || 'SIMULATOR',
            status: a.status === 'SUCCEEDED' ? 'SUCCEEDED' : a.status === 'FAILED' ? 'FAILED' : 'PENDING',
            startedAt: a.startedAt,
            completedAt: a.completedAt || null,
            failureReason: a.failureCode || null,
          })),
        };
      },
      async retry(refundId: string, payload: OwnerRefundRetryPayload) {
        await delay();
        const r = db.refunds.find((x) => x.id === refundId || x.refundId === refundId);
        if (!r) throw new Error(`Không tìm thấy hoàn tiền ${refundId}`);
        r.status = 'SUCCEEDED';
        r.requiresAdminAction = false;
        r.version = (payload.expectedVersion || r.version) + 1;
        r.completedAt = new Date().toISOString();
        return {
          refundId: r.id,
          bookingId: r.bookingId,
          bookingCode: r.bookingCode || r.bookingId,
          stationId: r.basisId || 'st-default',
          amount: r.amount,
          currency: r.currency || 'VND',
          reason: (r.reason as any) || 'VOLUNTARY_GRACE',
          status: 'SUCCEEDED' as const,
          requiresOwnerAction: false,
          version: r.version,
          decisionAt: r.decisionAt || new Date().toISOString(),
          completedAt: r.completedAt,
          attempts: [
            ...(r.attempts || []).map((a, i) => ({
              attemptId: a.id || `att-${i}`,
              sequenceNo: a.sequenceNo || i + 1,
              executionMode: a.executionMode || 'SIMULATOR',
              status: 'SUCCEEDED' as const,
              startedAt: a.startedAt,
              completedAt: new Date().toISOString(),
              failureReason: null,
            })),
          ],
        };
      },
    },

    licenses: {
      async issue(stationId, input) {
        await delay();
        const station =
          db.approvalQueue.find((s) => s.id === stationId || s.stationCode === stationId) ||
          db.ownerStations.find((s) => s.id === stationId || s.stationCode === stationId) ||
          db.allStations.find((s) => s.id === stationId || s.stationCode === stationId);
        if (!station) {
          const err = new Error(`Không tìm thấy trạm ${stationId}`);
          (err as any).code = 'LICENSE_001';
          throw err;
        }

        const hasActive = db.licenses.some(
          (l) => (l.stationId === stationId || l.stationId === station.id) && (l.status === 'ACTIVE' || l.status === 'active')
        );
        if (hasActive) {
          const err = new Error('Trạm sạc này đã có gói giấy phép (License) đang hoạt động.');
          (err as any).code = 'LICENSE_002';
          throw err;
        }

        const now = new Date();
        const startAt = now.toISOString();
        const expDate = new Date(now);
        if (input.plan === 'YEARLY' || (input.plan as any) === 'yearly') {
          expDate.setFullYear(expDate.getFullYear() + 1);
        } else {
          expDate.setMonth(expDate.getMonth() + 1);
        }
        const expiresAt = expDate.toISOString();
        const daysLeft = input.plan === 'YEARLY' || (input.plan as any) === 'yearly' ? 365 : 30;
        const fee = input.plan === 'YEARLY' ? 5000000 : 500000;
        const nextSeq = 1000 + db.licenses.length + 1;
        const licId = `lic-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

        const newLic: License = {
          id: licId,
          licenseCode: `LIC-${String(nextSeq).padStart(6, '0')}`,
          stationId: station.id,
          stationCode: station.stationCode || station.id,
          stationName: station.name,
          ownerName: station.ownerDisplayName || station.ownerName || 'Chủ trạm',
          plan: input.plan,
          feeAmount: fee,
          startAt,
          expiresAt,
          status: 'ACTIVE',
          daysLeft,
          expiringSoon: false,
          priceVnd: fee,
          startDate: startAt.split('T')[0],
          expiryDate: expiresAt.split('T')[0],
          createdAt: now.toISOString(),
          recordedByName: 'Quản trị hệ thống',
        };

        db.licenses.unshift(newLic);
        if (!db.licenseStatusEvents[licId]) {
          db.licenseStatusEvents[licId] = [];
        }
        db.licenseStatusEvents[licId].push({
          id: `LSE-${Date.now()}-1`,
          licenseId: licId,
          eventType: 'ISSUED',
          fromStatus: null,
          toStatus: 'ACTIVE',
          reason: 'Cấp mới License sau xác minh ngoài nền tảng',
          actorType: 'USER',
          performedByName: 'Quản trị hệ thống',
          performedAt: now.toISOString(),
        });

        station.licenseSubmitted = true;
        station.licenseSummary = `${input.plan === 'YEARLY' ? 'Năm' : 'Tháng'} · hết hạn ${expiresAt.split('T')[0]}`;
        return { ...newLic };
      },
      async mine(stationId?: string) {
        await delay();
        if (stationId) {
          const lic = db.licenses.find((x) => (x.stationId === stationId || x.stationCode === stationId) && (x.status === 'ACTIVE' || x.status === 'active')) || db.licenses.find((x) => x.stationId === stationId || x.stationCode === stationId);
          if (lic) return { ...lic };
        }
        return { ...db.licenses[0] };
      },
      async history(stationId: string) {
        await delay();
        return db.licenses.filter((x) => x.stationId === stationId || x.stationCode === stationId);
      },
      async list(params = {}) {
        await delay();
        let items = [...db.licenses];

        if (params.status && params.status !== 'all') {
          const s = String(params.status).toUpperCase();
          items = items.filter((l) => {
            const st = String(l.status).toUpperCase();
            if (s === 'EXPIRED') return st === 'EXPIRED' || st === 'expired';
            return st === s;
          });
        }

        if (params.stationId) {
          items = items.filter((l) => l.stationId === params.stationId || l.stationCode === params.stationId);
        }

        if (params.search) {
          const q = params.search.trim().toLowerCase();
          items = items.filter((l) => {
            return (
              (l.licenseCode && l.licenseCode.toLowerCase().includes(q)) ||
              (l.id && l.id.toLowerCase().includes(q)) ||
              (l.stationId && l.stationId.toLowerCase().includes(q)) ||
              (l.stationCode && l.stationCode.toLowerCase().includes(q)) ||
              (l.stationName && l.stationName.toLowerCase().includes(q)) ||
              (l.ownerName && l.ownerName.toLowerCase().includes(q))
            );
          });
        }

        const total = items.length;
        const page = params.pageNo ?? 0;
        const pageSize = params.pageSize ?? 10;
        const start = page * pageSize;
        const paginatedItems = items.slice(start, start + pageSize);

        return {
          items: paginatedItems,
          total,
          page,
          pageSize,
        };
      },
      async detail(licenseId: string) {
        await delay();
        const l = db.licenses.find((x) => x.id === licenseId || x.licenseCode === licenseId);
        if (!l) throw new Error(`Không tìm thấy giấy phép ${licenseId}`);
        return { ...l };
      },
      async statusEvents(licenseId: string) {
        await delay();
        const events = db.licenseStatusEvents[licenseId];
        if (events && events.length > 0) {
          return [...events];
        }
        const lic = db.licenses.find((x) => x.id === licenseId || x.licenseCode === licenseId);
        if (!lic) return [];

        const defaultEvents: LicenseStatusEventDto[] = [
          {
            id: `LSE-${licenseId}-1`,
            licenseId: lic.id,
            eventType: 'ISSUED',
            fromStatus: null,
            toStatus: lic.status === 'PENDING' ? 'PENDING' : 'ACTIVE',
            reason: 'Ghi nhận cấp License từ quản trị viên',
            actorType: 'USER',
            performedByName: lic.recordedByName || 'Quản trị hệ thống',
            performedAt: lic.createdAt || lic.startAt || new Date().toISOString(),
          },
        ];
        if (lic.status === 'SUSPENDED') {
          defaultEvents.push({
            id: `LSE-${licenseId}-2`,
            licenseId: lic.id,
            eventType: 'SUSPENDED',
            fromStatus: 'ACTIVE',
            toStatus: 'SUSPENDED',
            reason: 'Tạm ngưng quyền vận hành',
            actorType: 'USER',
            performedByName: 'Quản trị hệ thống',
            performedAt: new Date().toISOString(),
          });
        } else if (lic.status === 'CANCELLED') {
          defaultEvents.push({
            id: `LSE-${licenseId}-2`,
            licenseId: lic.id,
            eventType: 'CANCELLED',
            fromStatus: 'ACTIVE',
            toStatus: 'CANCELLED',
            reason: 'Hủy bỏ License',
            actorType: 'USER',
            performedByName: 'Quản trị hệ thống',
            performedAt: new Date().toISOString(),
          });
        }
        db.licenseStatusEvents[licenseId] = defaultEvents;
        return defaultEvents;
      },
      async recordRenewal(stationId, input) {
        await delay();
        const old = db.licenses.find((x) => x.stationId === stationId || x.stationCode === stationId);
        if (!old) throw new Error(`Không tìm thấy giấy phép cho trạm ${stationId}`);
        const plan = input?.plan || old.plan;
        const fee = plan === 'YEARLY' || (plan as any) === 'yearly' ? 5000000 : 500000;

        const isOldActive = old.status === 'ACTIVE' || old.status === 'active';
        const startAt = isOldActive ? old.expiresAt : new Date().toISOString();
        const startDateObj = new Date(startAt);
        const expDateObj = new Date(startDateObj);
        if (plan === 'YEARLY' || (plan as any) === 'yearly') {
          expDateObj.setFullYear(expDateObj.getFullYear() + 1);
        } else {
          expDateObj.setMonth(expDateObj.getMonth() + 1);
        }
        const expiresAt = expDateObj.toISOString();
        const daysLeft = plan === 'YEARLY' || (plan as any) === 'yearly' ? 365 : 30;
        const nextSeq = 1000 + db.licenses.length + 1;
        const newLicId = `lic-renew-${Date.now()}`;
        const newStatus = isOldActive ? 'PENDING' : 'ACTIVE';

        const newLic: License = {
          id: newLicId,
          licenseCode: `LIC-${String(nextSeq).padStart(6, '0')}`,
          stationId: old.stationId,
          stationCode: old.stationCode || old.stationId,
          stationName: old.stationName,
          ownerName: old.ownerName,
          plan,
          feeAmount: fee,
          startAt,
          expiresAt,
          status: newStatus,
          daysLeft,
          expiringSoon: false,
          priceVnd: fee,
          startDate: startAt.split('T')[0],
          expiryDate: expiresAt.split('T')[0],
          createdAt: new Date().toISOString(),
          recordedByName: 'Quản trị hệ thống',
        };

        db.licenses.unshift(newLic);
        db.licenseStatusEvents[newLicId] = [
          {
            id: `LSE-${newLicId}-1`,
            licenseId: newLicId,
            eventType: 'ISSUED',
            fromStatus: null,
            toStatus: newStatus,
            reason: `Ghi nhận gia hạn gói ${plan === 'YEARLY' ? 'Năm' : 'Tháng'} ngoài nền tảng`,
            actorType: 'USER',
            performedByName: 'Quản trị hệ thống',
            performedAt: new Date().toISOString(),
          },
        ];

        return { ...newLic };
      },
      async renew(licenseId: string, input) {
        await delay();
        const old = db.licenses.find((x) => x.id === licenseId || x.licenseCode === licenseId);
        if (!old) throw new Error(`Không tìm thấy giấy phép ${licenseId}`);
        return this.recordRenewal(old.stationId, input);
      },
      async suspend(stationId, licenseId, reason) {
        await delay();
        const l = db.licenses.find((x) => x.id === licenseId || x.licenseCode === licenseId);
        if (!l) throw new Error('Không tìm thấy license');
        const prevStatus = l.status;
        l.status = 'SUSPENDED';
        const st = db.allStations.find((s) => s.id === stationId) || db.approvalQueue.find((s) => s.id === stationId);
        if (st) st.licenseSubmitted = false;

        if (!db.licenseStatusEvents[l.id]) db.licenseStatusEvents[l.id] = [];
        db.licenseStatusEvents[l.id].unshift({
          id: `LSE-${Date.now()}`,
          licenseId: l.id,
          eventType: 'SUSPENDED',
          fromStatus: prevStatus,
          toStatus: 'SUSPENDED',
          reason: reason || 'Tạm ngưng quyền vận hành',
          actorType: 'USER',
          performedByName: 'Admin Hệ Thống (Lê Kiểm Soát)',
          performedAt: new Date().toISOString(),
        });

        return { ...l };
      },
      async activate(stationId, licenseId, reason) {
        await delay();
        const l = db.licenses.find((x) => x.id === licenseId || x.licenseCode === licenseId);
        if (!l) throw new Error('Không tìm thấy license');
        const prevStatus = l.status;
        l.status = 'ACTIVE';
        const st = db.allStations.find((s) => s.id === stationId) || db.approvalQueue.find((s) => s.id === stationId);
        if (st) st.licenseSubmitted = true;

        const isReactivation = prevStatus === 'SUSPENDED';
        const eventType = isReactivation ? 'REACTIVATED' : 'ACTIVATED';

        if (!db.licenseStatusEvents[l.id]) db.licenseStatusEvents[l.id] = [];
        db.licenseStatusEvents[l.id].unshift({
          id: `LSE-${Date.now()}`,
          licenseId: l.id,
          eventType,
          fromStatus: prevStatus,
          toStatus: 'ACTIVE',
          reason: reason || (isReactivation ? 'Khôi phục quyền vận hành' : null),
          actorType: isReactivation ? 'USER' : 'SYSTEM',
          performedByName: isReactivation ? 'Admin Hệ Thống (Lê Kiểm Soát)' : 'SYSTEM',
          performedAt: new Date().toISOString(),
        });

        return { ...l };
      },
      async cancel(stationId, licenseId, reason) {
        await delay();
        const l = db.licenses.find((x) => x.id === licenseId || x.licenseCode === licenseId);
        if (!l) throw new Error('Không tìm thấy license');
        const prevStatus = l.status;
        l.status = 'CANCELLED';
        const st = db.allStations.find((s) => s.id === stationId) || db.approvalQueue.find((s) => s.id === stationId);
        if (st) st.licenseSubmitted = false;

        if (!db.licenseStatusEvents[l.id]) db.licenseStatusEvents[l.id] = [];
        db.licenseStatusEvents[l.id].unshift({
          id: `LSE-${Date.now()}`,
          licenseId: l.id,
          eventType: 'CANCELLED',
          fromStatus: prevStatus,
          toStatus: 'CANCELLED',
          reason: reason || 'Hủy bỏ License vĩnh viễn',
          actorType: 'USER',
          performedByName: 'Admin Hệ Thống (Trần Quản Trị)',
          performedAt: new Date().toISOString(),
        });

        return { ...l };
      },
    },

    users: {
      async list(params = {}) {
        await delay();
        const q = (params.q ?? '').trim().toLowerCase();
        let rows = db.users.map(toAdminUser);
        if (params.role && params.role !== 'all') rows = rows.filter((u) => u.role === params.role);
        if (params.status && params.status !== 'all') rows = rows.filter((u) => u.status === params.status);
        if (q) rows = rows.filter((u) => u.displayName.toLowerCase().includes(q) || u.email.toLowerCase().includes(q));
        const page = params.page ?? 0;
        const pageSize = params.pageSize ?? 20;
        const start = page * pageSize;
        return { items: rows.slice(start, start + pageSize), total: rows.length, page, pageSize };
      },
      async summary(params = {}) {
        await delay();
        const q = (params.q ?? '').trim().toLowerCase();
        const roleScope = params.role && params.role !== 'all' ? params.role : undefined;
        const statusScope = params.status && params.status !== 'all' ? params.status : undefined;
        const all = db.users.map(toAdminUser);
        const inQRoleStatus = all.filter((u) => {
          if (roleScope && u.role !== roleScope) return false;
          if (statusScope && u.status !== statusScope) return false;
          if (q && !u.displayName.toLowerCase().includes(q) && !u.email.toLowerCase().includes(q)) return false;
          return true;
        });
        const byRole: Record<string, number> = { DRIVER: 0, OWNER: 0, ADMIN: 0, STAFF: 0, UNKNOWN: 0, CONFLICT: 0 };
        for (const u of inQRoleStatus) byRole[u.role] = (byRole[u.role] ?? 0) + 1;
        const inQRole = all.filter((u) => {
          if (roleScope && u.role !== roleScope) return false;
          if (q && !u.displayName.toLowerCase().includes(q) && !u.email.toLowerCase().includes(q)) return false;
          return true;
        });
        const byStatus: Record<string, number> = { ACTIVE: 0, SUSPENDED: 0 };
        for (const u of inQRole) byStatus[u.status] = (byStatus[u.status] ?? 0) + 1;
        return {
          totalProfiles: inQRoleStatus.length,
          byRole,
          byStatus,
          evaluatedAt: new Date().toISOString(),
        } satisfies AdminUserSummary;
      },
      async detail(profileId: string) {
        await delay();
        const u = db.users.find((x) => x.id === profileId);
        if (!u) throw new ApiError(404, 'PROFILE_003', 'Không tìm thấy người dùng');
        return toAdminUser(u);
      },
      async setStatus(profileId: string, input: AdminUserStatusRequest): Promise<AdminUserStatusResponse> {
        await delay();
        const u = db.users.find((x) => x.id === profileId);
        if (!u) throw new ApiError(404, 'PROFILE_003', 'Không tìm thấy người dùng');
        const role = u.role as AdminUserRole;
        if (role === 'ADMIN') throw new ApiError(403, 'USER_001', 'Không thể thao tác trên tài khoản quản trị');
        if (role === 'OWNER') throw new ApiError(403, 'USER_007', 'Tài khoản chủ trạm được quản lý ngoài ứng dụng');
        const current: AdminUserStatusValue = u.status === 'suspended' ? 'SUSPENDED' : 'ACTIVE';
        if (current === input.status) {
          return { profileId, status: current, version: 0, changed: false, commandId: input.commandId };
        }
        u.status = input.status === 'SUSPENDED' ? 'suspended' : 'active';
        return { profileId, status: input.status, version: 1, changed: true, commandId: input.commandId };
      },
    },

    staff: {
      async currentContext(): Promise<CurrentStaffContextResponse> {
        await delay(150);
        const as = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('as') : null;
        if (as === 'staff') {
          const active = db.stationStaff.find((s) => s.status === 'ACTIVE') || {
            assignmentId: 'ASG-1001',
            stationId: 'ST-1001',
            stationName: 'Trạm Hà Đông',
            status: 'ACTIVE' as StaffAssignmentStatus,
          };
          return {
            staff: true,
            assignmentId: active.assignmentId,
            assignmentStatus: 'ACTIVE',
            station: {
              id: active.stationId,
              stationCode: 'ST-1001',
              name: active.stationName,
            },
          };
        }
        return {
          staff: false,
          assignmentId: null,
          assignmentStatus: null,
          station: null,
        };
      },

      async list(stationId?: string, params?: { pageNo?: number; pageSize?: number; assignmentStatus?: StaffAssignmentStatus }) {
        await delay();
        // BR-ACC-05: owner sees assignments for their own stations only.
        return db.stationStaff
          .filter((s) => {
            if (stationId && s.stationId !== stationId) return false;
            if (!stationId && !db.ownerStationIds.includes(s.stationId)) return false;
            if (params?.assignmentStatus && s.status !== params.assignmentStatus) return false;
            if (!params?.assignmentStatus && s.status !== 'ACTIVE') return false;
            return true;
          })
          .sort((a, b) => (a.assignedAt < b.assignedAt ? 1 : -1));
      },

      async lookup(stationId: string, email: string) {
        await delay(250);
        const clean = email.trim().toLowerCase();
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(clean)) {
          return { exists: false, email: clean, assignable: false, status: 'NOT_FOUND' };
        }

        // Check if Owner's own email
        if (clean === 'demo-user-12@example.com' || clean === 'demo-user-13@example.com') {
          return {
            exists: true,
            email: clean,
            displayName: 'EVGo Co. (Vũ A.)',
            maskedPhone: '090****111',
            assignable: false,
            status: 'SELF_ASSIGNMENT',
          };
        }

        const user = db.users.find((u) => u.email.toLowerCase() === clean);
        if (!user) {
          return {
            exists: false,
            email: clean,
            assignable: false,
            status: 'NOT_FOUND',
          };
        }

        if (user.status === 'suspended') {
          return {
            exists: true,
            email: user.email,
            displayName: user.name,
            maskedPhone: '098****321',
            assignable: false,
            status: 'ACCOUNT_INACTIVE',
          };
        }

        if (user.role === 'ADMIN' || user.role === 'OWNER') {
          return {
            exists: true,
            email: user.email,
            displayName: user.name,
            maskedPhone: '098****888',
            assignable: false,
            status: 'ROLE_NOT_ALLOWED',
          };
        }

        // Check if already active at ANY station (V19 constraint: one active per user globally)
        const currentActive = db.stationStaff.find(
          (s) => (s.userId === user.id || s.email.toLowerCase() === clean) && s.status === 'ACTIVE',
        );
        if (currentActive) {
          return {
            exists: true,
            email: user.email,
            displayName: user.name,
            maskedPhone: currentActive.maskedPhone || '098****123',
            assignable: false,
            status: 'ALREADY_ASSIGNED',
          };
        }

        // Eligible user
        return {
          exists: true,
          email: user.email,
          displayName: user.name,
          maskedPhone: '098****567',
          assignable: true,
          status: 'ELIGIBLE',
        };
      },

      async assign(stationId: string, { email, note }: { email: string; note?: string }) {
        await delay();
        const clean = email.trim().toLowerCase();
        const station = db.ownerStations.find((s) => s.id === stationId);
        if (!station) throw new Error(`Không tìm thấy trạm ${stationId}`);

        const lookupResult = await this.lookup(stationId, clean);
        if (!lookupResult.assignable) {
          if (lookupResult.status === 'NOT_FOUND') {
            throw new Error('Tài khoản chưa tồn tại. Vui lòng yêu cầu nhân viên đăng ký tài khoản trước.');
          }
          if (lookupResult.status === 'SELF_ASSIGNMENT') {
            throw new Error('Bạn là chủ sở hữu trạm, không thể tự phân công làm nhân viên.');
          }
          if (lookupResult.status === 'ALREADY_ASSIGNED') {
            throw new Error('Nhân viên này hiện đang có nhiệm vụ tại một trạm khác hoặc chính trạm này.');
          }
          if (lookupResult.status === 'ROLE_NOT_ALLOWED') {
            throw new Error('Tài khoản có vai trò Quản trị hoặc Chủ trạm, không thể gán làm nhân viên trạm.');
          }
          if (lookupResult.status === 'ACCOUNT_INACTIVE') {
            throw new Error('Tài khoản này đang bị khóa hoặc tạm dừng hoạt động.');
          }
          throw new Error('Không thể phân công tài khoản này.');
        }

        const candidateUser = db.users.find((u) => u.email.toLowerCase() === clean);

        const member: StationStaffMember = {
          assignmentId: 'ASG-' + seq++,
          stationId,
          stationName: station.name,
          userId: candidateUser?.id || 'U-STAFF',
          displayName: lookupResult.displayName || clean,
          name: lookupResult.displayName || clean,
          email: lookupResult.email || clean,
          maskedPhone: lookupResult.maskedPhone || '098****000',
          status: 'ACTIVE',
          note: note?.trim() || undefined,
          assignedBy: 'U-2038',
          assignedAt: new Date().toISOString(),
          primaryRole: 'DRIVER',
          createdAt: new Date().toISOString().slice(0, 10),
        };

        db.stationStaff.unshift(member);
        return member;
      },

      async revoke(stationId: string, assignmentId: string) {
        await delay();
        const i = db.stationStaff.findIndex((s) => s.assignmentId === assignmentId && (!stationId || s.stationId === stationId));
        if (i < 0) throw new Error('Không tìm thấy phân công này');

        // Mark as REVOKED per lifecycle
        db.stationStaff[i].status = 'REVOKED';
        db.stationStaff[i].revokedAt = new Date().toISOString();
        db.stationStaff[i].revokedBy = 'U-2038';
        return db.stationStaff[i];
      },
    },

    staffOperations: {
      async overview(stationId): Promise<StaffStationOverview> {
        await delay(150);
        const station =
          db.ownerStations.find((s) => s.id === stationId) ||
          db.allStations.find((s) => s.id === stationId);
        if (!station) {
          throw staffError(409, 'STAFF_OP_003', 'Station is not available for this staff assignment');
        }
        const cps = db.chargePoints.filter((cp) => cp.stationId === stationId);
        const cpIds = new Set(cps.map((cp) => cp.id));
        return {
          stationId,
          name: station.name,
          address: station.address ?? '',
          operationalStatus: station.operationalStatus ?? 'OPERATING',
          chargePointCount: cps.length,
          connectorCount: db.connectors.filter((c) => cpIds.has(c.chargePointId)).length,
        };
      },

      async listChargePoints(stationId) {
        await delay();
        return db.chargePoints
          .filter((cp) => cp.stationId === stationId)
          .map<StaffChargePointItem>((cp) => ({
            id: cp.id,
            code: cp.chargePointCode ?? cp.id,
            name: cp.name,
            zoneLabel: cp.zoneLabel ?? null,
            provisioningStatus: cp.provisioningStatus,
            operationalStatus: cp.operationalStatus,
            version: mockVersion(cp.id),
          }));
      },

      async listConnectors(stationId, chargePointId) {
        await delay();
        const cp = db.chargePoints.find((x) => x.id === chargePointId && x.stationId === stationId);
        if (!cp) {
          throw staffError(409, 'STAFF_OP_003', 'Charge point is not part of this station');
        }
        return db.connectors
          .filter((c) => c.chargePointId === chargePointId)
          .map<StaffConnectorItem>((c) => ({
            id: c.id,
            code: c.connectorCode,
            connectorType: c.connectorType,
            runtimeStatus: c.runtimeStatus,
            version: mockVersion(c.id),
          }));
      },

      async changeChargePointStatus(stationId, chargePointId, input) {
        await delay(220);
        const cp = db.chargePoints.find((x) => x.id === chargePointId && x.stationId === stationId);
        if (!cp) {
          throw staffError(404, 'STAFF_OP_001', 'Equipment version has changed');
        }
        if (mockVersion(chargePointId) !== input.expectedVersion) {
          throw staffError(409, 'STAFF_OP_001', 'Equipment version has changed');
        }
        if (input.operationalStatus !== 'AVAILABLE' && !input.reason?.trim()) {
          throw staffError(400, 'STAFF_OP_005', 'A reason is required for this operation');
        }
        if (input.operationalStatus === cp.operationalStatus) {
          return {
            id: cp.id,
            code: cp.chargePointCode ?? cp.id,
            name: cp.name,
            zoneLabel: cp.zoneLabel ?? null,
            provisioningStatus: cp.provisioningStatus,
            operationalStatus: cp.operationalStatus,
            version: mockVersion(chargePointId),
          };
        }

        const connectorIds = new Set(
          db.connectors.filter((c) => c.chargePointId === chargePointId).map((c) => c.id),
        );
        const activeBooking = db.bookings.some(
          (b) =>
            connectorIds.has(b.connectorId) &&
            (b.status === 'confirmed' || b.status === 'checkedin' || b.status === 'charging'),
        );
        if (activeBooking) {
          throw staffError(
            409,
            'STAFF_OP_002',
            'Equipment has an active booking or charging session',
          );
        }

        pushStaffHistory('CHARGE_POINT', chargePointId, cp.operationalStatus, input.operationalStatus, input.reason ?? null);
        cp.operationalStatus = input.operationalStatus;
        return {
          id: cp.id,
          code: cp.chargePointCode ?? cp.id,
          name: cp.name,
          zoneLabel: cp.zoneLabel ?? null,
          provisioningStatus: cp.provisioningStatus,
          operationalStatus: cp.operationalStatus,
          version: bumpVersion(chargePointId),
        };
      },

      async changeConnectorStatus(stationId, chargePointId, connectorId, input) {
        await delay(220);
        const cp = db.chargePoints.find((x) => x.id === chargePointId && x.stationId === stationId);
        const connector = db.connectors.find(
          (x) => x.id === connectorId && x.chargePointId === chargePointId,
        );
        if (!cp || !connector) {
          throw staffError(409, 'STAFF_OP_003', 'Station or equipment is not available');
        }
        if (mockVersion(connectorId) !== input.expectedVersion) {
          throw staffError(409, 'STAFF_OP_001', 'Equipment version has changed');
        }
        if (input.runtimeStatus === 'IN_USE') {
          throw staffError(409, 'STAFF_OP_004', 'Equipment status transition is unavailable');
        }
        if (input.runtimeStatus !== 'AVAILABLE' && !input.reason?.trim()) {
          throw staffError(400, 'STAFF_OP_005', 'A reason is required for this operation');
        }
        if (input.runtimeStatus === connector.runtimeStatus) {
          return {
            id: connector.id,
            code: connector.connectorCode,
            connectorType: connector.connectorType,
            runtimeStatus: connector.runtimeStatus,
            version: mockVersion(connectorId),
          };
        }

        const activeBooking = db.bookings.some(
          (b) =>
            b.connectorId === connectorId &&
            (b.status === 'confirmed' || b.status === 'checkedin' || b.status === 'charging'),
        );
        if (activeBooking) {
          throw staffError(
            409,
            'STAFF_OP_002',
            'Equipment has an active booking or charging session',
          );
        }

        pushStaffHistory('CONNECTOR', connectorId, connector.runtimeStatus, input.runtimeStatus, input.reason ?? null);
        connector.runtimeStatus = input.runtimeStatus;
        return {
          id: connector.id,
          code: connector.connectorCode,
          connectorType: connector.connectorType,
          runtimeStatus: connector.runtimeStatus,
          version: bumpVersion(connectorId),
        };
      },

      async chargePointHistory(stationId, chargePointId, params = {}) {
        await delay(160);
        const rows = staffHistoryFor('CHARGE_POINT', chargePointId);
        const page = params.page ?? 0;
        const size = params.size ?? 20;
        return { items: rows.slice(page * size, (page + 1) * size), total: rows.length, page, pageSize: size };
      },

      async connectorHistory(stationId, chargePointId, connectorId, params = {}) {
        await delay(160);
        const incidentRows: StaffEquipmentHistoryItem[] = incidentHistoryEvents(connectorId).map((event) => ({
          id: event.id,
          dimension: 'CONNECTOR',
          fromStatus: event.fromStatus,
          toStatus: event.toStatus,
          reason: event.reason ?? null,
          incidentAction: event.incidentAction ?? null,
          incidentId: event.incidentId ?? null,
          incidentDetail: event.incidentDetail ?? null,
          actorType: 'OWNER',
          performedByDisplayName: event.performedByDisplayName ?? null,
          performedAt: event.performedAt,
        }));
        const rows = [...incidentRows, ...staffHistoryFor('CONNECTOR', connectorId)].sort((a, b) =>
          a.performedAt < b.performedAt ? 1 : -1,
        );
        const page = params.page ?? 0;
        const size = params.size ?? 20;
        return { items: rows.slice(page * size, (page + 1) * size), total: rows.length, page, pageSize: size };
      },

      async listBookings(stationId, params = {}) {
        await delay(200);
        const page = params.page ?? 0;
        const size = params.size ?? 20;
        let rows = db.bookings.filter((b) => b.stationId === stationId);
        if (params.connectorId) rows = rows.filter((b) => b.connectorId === params.connectorId);
        if (params.from) {
          const fromMs = new Date(params.from).getTime();
          if (!Number.isNaN(fromMs)) rows = rows.filter((b) => new Date(b.startAt).getTime() >= fromMs);
        }
        if (params.to) {
          const toMs = new Date(params.to).getTime();
          if (!Number.isNaN(toMs)) rows = rows.filter((b) => new Date(b.startAt).getTime() <= toMs);
        }
        rows = rows.sort((a, b) => (a.startAt < b.startAt ? 1 : -1));

        const items = rows.slice(page * size, (page + 1) * size).map<StaffOperationalBooking>((b) => ({
          bookingId: b.id,
          bookingCode: b.id,
          status: (b.status === 'checkedin' ? 'CHECKED_IN' : b.status.toUpperCase()) as ApiBookingStatus,
          cancellationReason: b.status === 'cancelled' ? 'DRIVER_CANCELLED' : null,
          stationId: b.stationId,
          connectorId: b.connectorId,
          connectorCode: b.connectorId,
          driverDisplayName: b.driverName,
          startAt: b.startAt,
          endAt: b.endAt,
          checkInDeadline: b.endAt,
          checkedInAt: b.paymentConfirmedAt ?? null,
        }));
        return { items, total: rows.length, page, pageSize: size };
      },
    },

    staffInvitations: {
      async invite(stationId, input) {
        await delay(220);
        invitationStation(stationId);
        const email = input.email.trim().toLowerCase();
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
          throw staffError(400, 'STAFF_INVITE_002', 'Email is already linked to an account or invitation');
        }
        const list = seedStaffInvitations();
        const open = list.find(
          (i) => i.stationId === stationId && i.email.toLowerCase() === email && i.status !== 'CANCELLED',
        );
        if (open) {
          throw staffError(409, 'STAFF_INVITE_002', 'Email is already linked to an account or invitation');
        }
        if (db.stationStaff.some((s) => s.email.toLowerCase() === email && s.status === 'ACTIVE')) {
          throw staffError(409, 'STAFF_INVITE_002', 'Email is already linked to an account or invitation');
        }

        const now = Date.now();
        const invitation: StaffInvitationResponse = {
          invitationId: 'INV-' + seq++,
          stationId,
          email,
          status: 'SENT',
          expiresAt: new Date(now + 7 * 86_400_000).toISOString(),
          sentAt: new Date(now).toISOString(),
          acceptedAt: null,
        };
        list.unshift(invitation);
        return { ...invitation };
      },

      async list(stationId, params = {}) {
        await delay(160);
        const page = params.page ?? 0;
        const size = params.size ?? 20;
        const rows = seedStaffInvitations()
          .filter((i) => i.stationId === stationId)
          .sort(
            (a, b) => String(b.sentAt ?? '').localeCompare(String(a.sentAt ?? '')),
          );
        return {
          items: rows.slice(page * size, (page + 1) * size).map((i) => ({ ...i })),
          total: rows.length,
          page,
          pageSize: size,
        };
      },

      async resend(stationId, invitationId) {
        await delay(200);
        const invitation = seedStaffInvitations().find(
          (i) => i.invitationId === invitationId && i.stationId === stationId,
        );
        if (!invitation) {
          throw staffError(404, 'STAFF_INVITE_001', 'Staff invitation was not found');
        }
        if (invitation.status === 'ACCEPTED' || invitation.status === 'CANCELLED') {
          throw staffError(409, 'STAFF_INVITE_003', 'Staff invitation is not available for this action');
        }
        const now = Date.now();
        invitation.status = 'SENT';
        invitation.sentAt = new Date(now).toISOString();
        invitation.expiresAt = new Date(now + 7 * 86_400_000).toISOString();
        return { ...invitation };
      },

      async cancel(stationId, invitationId) {
        await delay(200);
        const invitation = seedStaffInvitations().find(
          (i) => i.invitationId === invitationId && i.stationId === stationId,
        );
        if (!invitation) {
          throw staffError(404, 'STAFF_INVITE_001', 'Staff invitation was not found');
        }
        if (invitation.status === 'ACCEPTED' || invitation.status === 'CANCELLED') {
          throw staffError(409, 'STAFF_INVITE_003', 'Staff invitation is not available for this action');
        }
        invitation.status = 'CANCELLED';
        return { ...invitation };
      },

      async activate() {
        await delay(220);
        const invitation = seedStaffInvitations().find(
          (i) => i.status === 'SENT' || i.status === 'PENDING',
        );
        if (!invitation) {
          throw staffError(404, 'STAFF_INVITE_001', 'Staff invitation was not found');
        }
        invitationStation(invitation.stationId);
        invitation.status = 'ACCEPTED';
        invitation.acceptedAt = new Date().toISOString();
        return { ...invitation };
      },
    },

    pricing: {
      async get(stationId) {
        await delay();
        const base = structuredClone(db.pricingByStation[stationId] ?? db.pricing);
        if (!base.scheduleEffectiveFrom) {
          base.scheduleEffectiveFrom = '2026-08-15T08:00:00Z';
          base.scheduleStatus = 'ACTIVE';
        }
        if (base.version == null) {
          base.version = 1;
        }
        return base;
      },
      async save(stationId, config) {
        await delay();
        const now = new Date().toISOString();
        const prev = db.pricingByStation[stationId] ?? db.pricing;
        const currentVersion = prev?.version != null ? Number(prev.version) : 1;
        const updated = {
          ...structuredClone(config),
          scheduleEffectiveFrom: now,
          scheduleStatus: 'ACTIVE',
          version: currentVersion + 1,
        };
        db.pricingByStation[stationId] = updated;
        return structuredClone(updated);
      },
      async history(stationId) {
        await delay();
        const current = db.pricingByStation[stationId] ?? db.pricing;
        const currentFrom = current.scheduleEffectiveFrom || '2026-08-15T08:00:00Z';
        return [
          {
            scheduleId: `sched-${stationId}-1`,
            effectiveFrom: currentFrom,
            effectiveTo: null,
            status: 'ACTIVE',
            open24Hours: Boolean(current.open24Hours),
            hours: current.hours,
            changedByName: 'Nguyễn Văn Chủ Trạm',
            changedAt: currentFrom,
          },
          {
            scheduleId: `sched-${stationId}-0`,
            effectiveFrom: '2026-07-01T00:00:00Z',
            effectiveTo: currentFrom,
            status: 'EXPIRED',
            open24Hours: false,
            hours: current.hours,
            changedByName: 'Hệ thống khởi tạo',
            changedAt: '2026-07-01T00:00:00Z',
          },
        ];
      },
    },

    policies: {
      async docs() {
        await delay();
        return [...db.policyDocs];
      },
      async save(doc) {
        await delay();
        if (doc.id) {
          const d = db.policyDocs.find((x) => x.id === doc.id);
          if (!d) throw new Error(`Không tìm thấy tài liệu ${doc.id}`);
          d.category = doc.category;
          d.content = doc.content;
          d.updatedAt = '2026-06-28';
          return { ...d };
        }
        const d = { id: 'POL-' + String(db.policyDocs.length + 1).padStart(2, '0'), category: doc.category, content: doc.content, updatedAt: '2026-06-28' };
        db.policyDocs.push(d);
        return { ...d };
      },
      async remove(id) {
        await delay();
        const i = db.policyDocs.findIndex((x) => x.id === id);
        if (i >= 0) db.policyDocs.splice(i, 1);
      },
      async ask(question, locale = 'vi', conversationId) {
        await delay(650);
        // Toy retrieval: keyword match over the KB — the real thing is RAG server-side.
        const q = question.toLowerCase();
        const hit =
          db.policyDocs.find((d) => q.split(/\s+/).filter((w) => w.length > 3).some((w) => d.content.toLowerCase().includes(w))) ??
          db.policyDocs[0];
        const answerText = hit ? hit.content : (locale === 'en' ? 'No policy documents match your inquiry.' : 'Không tìm thấy chính sách phù hợp với câu hỏi.');
        const citations = hit ? [
          {
            documentId: hit.id,
            documentName: hit.category,
            segmentId: `seg-${hit.id}`,
            content: hit.content.slice(0, 160) + '...',
            score: 0.91,
          }
        ] : [];
        const effectiveConvoId = conversationId || 'convo-mock-' + Date.now();
        return {
          answer: answerText,
          text: answerText,
          locale: locale as 'vi' | 'en',
          messageId: 'mock-msg-' + Date.now(),
          conversationId: effectiveConvoId,
          citations,
          sources: hit ? [hit.id] : [],
        };
      },
      async conversations(lastId, limit = 20) {
        await delay(200);
        return {
          items: [
            {
              id: 'mock-conv-1',
              title: 'Hỏi về quy định hoàn tiền hủy đặt chỗ',
              createdAt: new Date(Date.now() - 3600000).toISOString(),
              updatedAt: new Date(Date.now() - 1800000).toISOString(),
            },
            {
              id: 'mock-conv-2',
              title: 'Quy trình giải quyết sự cố trụ sạc hỏng',
              createdAt: new Date(Date.now() - 86400000).toISOString(),
              updatedAt: new Date(Date.now() - 86400000).toISOString(),
            },
          ],
          hasMore: false,
          nextCursor: null,
        };
      },
      async messages(conversationId, firstId, limit = 20) {
        await delay(250);
        return {
          items: [
            {
              id: 'msg-mock-1',
              conversationId,
              query: 'Khách hủy đặt chỗ trong thời gian ân hạn thì xử lý thế nào?',
              answer: 'Theo quy định BKG-067, nếu khách hủy trong thời gian ân hạn (10 phút từ khi thanh toán thành công), hệ thống sẽ hoàn 100% giá gói.',
              status: 'normal',
              createdAt: new Date(Date.now() - 1800000).toISOString(),
              citations: [
                {
                  documentId: 'doc-cancel',
                  documentName: 'cancellation-and-refunds.vi.md',
                  segmentId: 'CR-01',
                  content: 'Trong thời gian ân hạn 10 phút, hoàn 100% nếu phiên chưa bắt đầu.',
                  score: 0.95,
                },
              ],
            },
          ],
          hasMore: false,
          nextCursor: null,
        };
      },
    },

    legalDocuments: {
      async list(params = {}) {
        await delay();
        const { search = '', docType, audience, locale } = params;
        const q = search.trim().toLowerCase();
        let rows = [...mockLegalDocs.filter((d) => d.active)];
        if (locale) rows = rows.filter((d) => d.locale === locale);
        if (docType) rows = rows.filter((d) => d.docType === docType);
        if (audience && audience !== 'ALL') {
          rows = rows.filter((d) => d.targetAudience === audience || d.targetAudience === 'ALL');
        }
        if (q) {
          rows = rows.filter(
            (d) =>
              d.title.toLowerCase().includes(q) ||
              (d.summary && d.summary.toLowerCase().includes(q)) ||
              d.slug.toLowerCase().includes(q) ||
              (d.keywords && d.keywords.some((k) => k.toLowerCase().includes(q))),
          );
          rows.sort((a, b) => {
            const aTitle = a.title.toLowerCase();
            const bTitle = b.title.toLowerCase();
            const aKwExact = a.keywords?.some((k) => k.toLowerCase() === q);
            const bKwExact = b.keywords?.some((k) => k.toLowerCase() === q);
            const aScore = aTitle === q ? 1 : aKwExact ? 2 : aTitle.includes(q) ? 3 : 4;
            const bScore = bTitle === q ? 1 : bKwExact ? 2 : bTitle.includes(q) ? 3 : 4;
            return aScore - bScore;
          });
        }
        return { items: rows, total: rows.length, page: 0, pageSize: rows.length };
      },
      async get(slug: string) {
        await delay();
        const doc = mockLegalDocs.find((d) => d.slug === slug && d.active);
        if (!doc) throw new Error(`Không tìm thấy tài liệu ${slug}`);
        return doc;
      },
      async adminList(params = {}) {
        await delay();
        const { search = '', docType, audience, active, locale } = params;
        const q = search.trim().toLowerCase();
        let rows = [...mockLegalDocs];
        if (locale) rows = rows.filter((d) => d.locale === locale);
        if (docType) rows = rows.filter((d) => d.docType === docType);
        if (audience) rows = rows.filter((d) => d.targetAudience === audience);
        if (active !== undefined) rows = rows.filter((d) => d.active === active);
        if (q) {
          rows = rows.filter(
            (d) =>
              d.title.toLowerCase().includes(q) ||
              (d.summary && d.summary.toLowerCase().includes(q)) ||
              d.slug.toLowerCase().includes(q) ||
              (d.keywords && d.keywords.some((k) => k.toLowerCase().includes(q))),
          );
          rows.sort((a, b) => {
            const aTitle = a.title.toLowerCase();
            const bTitle = b.title.toLowerCase();
            const aKwExact = a.keywords?.some((k) => k.toLowerCase() === q);
            const bKwExact = b.keywords?.some((k) => k.toLowerCase() === q);
            const aScore = aTitle === q ? 1 : aKwExact ? 2 : aTitle.includes(q) ? 3 : 4;
            const bScore = bTitle === q ? 1 : bKwExact ? 2 : bTitle.includes(q) ? 3 : 4;
            return aScore - bScore;
          });
        }
        return { items: rows, total: rows.length, page: 0, pageSize: rows.length };
      },
      async adminGet(id: string) {
        await delay();
        const doc = mockLegalDocs.find((d) => d.id === id);
        if (!doc) throw new Error(`Không tìm thấy tài liệu ${id}`);
        return doc;
      },
      async adminCreate(doc: any) {
        await delay();
        const newDoc: LegalDocumentDetail = {
          id: 'doc-' + (mockLegalDocs.length + 1),
          slug: doc.slug,
          docType: doc.docType,
          targetAudience: doc.targetAudience || 'ALL',
          title: doc.title,
          eyebrow: doc.eyebrow,
          summary: doc.summary,
          content: doc.content,
          version: doc.version || '1.0.0',
          locale: doc.locale || 'vi',
          keywords: doc.keywords || [],
          active: doc.active ?? true,
          effectiveFrom: doc.effectiveFrom || new Date().toISOString(),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        mockLegalDocs.unshift(newDoc);
        return newDoc;
      },
      async adminUpdate(id: string, doc: any) {
        await delay();
        const target = mockLegalDocs.find((d) => d.id === id);
        if (!target) throw new Error(`Không tìm thấy tài liệu ${id}`);
        Object.assign(target, doc, { updatedAt: new Date().toISOString() });
        return target;
      },
      async adminRemove(id: string) {
        await delay();
        const i = mockLegalDocs.findIndex((d) => d.id === id);
        if (i >= 0) mockLegalDocs.splice(i, 1);
      },
    },

    tickets: {
      async list(params = {}) {
        await delay();
        const { status = 'all', category = 'all', search = '', stationId = 'all', page = 0, pageSize = 10, role } = params;
        const q = search.trim().toLowerCase();
        let rows = scopedTickets();
        if (role === 'admin' && params.workstream === 'platform') {
          rows = rows.filter((tk) => !tk.stationId);
        } else if (role === 'owner' || scope.ownerView) {
          rows = rows.filter((tk) => tk.stationId && tk.category !== 'PAYMENT' && tk.category !== 'ACCOUNT' && tk.category !== 'OTHER');
        }
        if (status !== 'all') rows = rows.filter((tk) => tk.status === status);
        if (category !== 'all') rows = rows.filter((tk) => tk.category === category);
        if (stationId !== 'all') rows = rows.filter((tk) => tk.stationId === stationId);
        if (q) {
          rows = rows.filter(
            (tk) =>
              tk.id.toLowerCase().includes(q) ||
              tk.subject.toLowerCase().includes(q) ||
              tk.reporterName.toLowerCase().includes(q),
          );
        }
        rows = [...rows].sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
        return { items: rows.slice(page * pageSize, (page + 1) * pageSize), total: rows.length, page, pageSize };
      },
      async get(id, options) {
        await delay(150);
        const tk = db.tickets.find((x) => x.id === id);
        if (!tk) throw new Error(`Không tìm thấy ticket ${id}`);
        if (options?.role === 'owner' && (!tk.stationId || tk.category === 'PAYMENT' || tk.category === 'ACCOUNT' || tk.category === 'OTHER')) {
          const err: any = new Error('Bạn không có quyền truy cập hoặc thực hiện thao tác trên phiếu hỗ trợ này.');
          err.code = 'TKT_ACCESS_DENIED';
          err.status = 403;
          throw err;
        }
        return tk;
      },
      async messages(id, _options) {
        await delay(150);
        return [...(db.ticketMessages[id] ?? [])];
      },
      async summary(options) {
        await delay();
        let rows = scopedTickets();
        if (options?.role === 'admin') {
          rows = rows.filter((tk) => options.workstream === 'station' ? Boolean(tk.stationId) : !tk.stationId);
        } else if (options?.role === 'owner' || scope.ownerView) {
          rows = rows.filter((tk) => tk.stationId && tk.category !== 'PAYMENT' && tk.category !== 'ACCOUNT' && tk.category !== 'OTHER');
        }
        const byStatus = { open: 0, in_progress: 0, resolved: 0, closed: 0 } as Record<TicketStatus, number>;
        for (const tk of rows) byStatus[tk.status]++;
        return { total: rows.length, byStatus };
      },
      async reply(id, body) {
        await delay();
        const tk = db.tickets.find((x) => x.id === id);
        if (!tk) throw new Error(`Không tìm thấy ticket ${id}`);
        const now = new Date().toISOString();
        const reply: TicketMessage = {
          id: 'MSG-' + seq++,
          ticketId: id,
          authorId: '11111111-1111-1111-1111-111111111111',
          authorName: scope.ownerView ? 'Bạn' : 'Quản trị viên',
          authorRole: scope.ownerView ? 'station_staff' : 'platform_admin',
          body,
          createdAt: now,
        };
        (db.ticketMessages[id] ??= []).push(reply);
        tk.lastMessagePreview = body.slice(0, 120);
        tk.messageCount = (tk.messageCount ?? 0) + 1;
        tk.updatedAt = now;
        if (tk.status === 'open') tk.status = 'in_progress';
        return reply;
      },
      async claim(id, expectedVersion) {
        await delay();
        const tk = db.tickets.find((x) => x.id === id);
        if (!tk) throw new Error(`Không tìm thấy ticket ${id}`);
        tk.status = 'IN_PROGRESS';
        tk.assignedHandlerId = scope.ownerView ? 'user-staff-01' : 'user-admin-01';
        tk.assignedHandlerName = scope.ownerView ? 'Nhân viên trạm (Bạn)' : 'Quản trị viên (Bạn)';
        tk.version = (tk.version ?? 0) + 1;
        tk.updatedAt = new Date().toISOString();
        return { ...tk };
      },
      async assign(id, request) {
        await delay();
        const tk = db.tickets.find((x) => x.id === id);
        if (!tk) throw new Error(`Không tìm thấy ticket ${id}`);
        tk.status = 'IN_PROGRESS';
        tk.assignedHandlerId = request.handlerId;
        const staff = (db.stationStaff || []).find((s) => s.userId === request.handlerId || s.assignmentId === request.handlerId);
        tk.assignedHandlerName = staff?.displayName || staff?.name || 'Nhân viên chỉ định';
        tk.version = (tk.version ?? 0) + 1;
        tk.updatedAt = new Date().toISOString();
        return { ...tk };
      },
      async stationHandlers(id) {
        await delay();
        const tk = db.tickets.find((x) => x.id === id);
        if (!tk?.stationId) return [];
        return (db.stationStaff || [])
          .filter((staff) => staff.stationId === tk.stationId && String(staff.status).toUpperCase() === 'ACTIVE')
          .map((staff) => ({
            userId: staff.userId,
            displayName: staff.displayName || staff.name || staff.email,
            role: 'STAFF' as const,
          }));
      },
      async recordFinding(id, request) {
        await delay();
        const tk = db.tickets.find((x) => x.id === id);
        if (!tk) throw new Error(`Không tìm thấy ticket ${id}`);
        if (tk.status === 'CLOSED') throw new Error('Phiếu hỗ trợ đã đóng, không thể ghi kết luận');
        const finding = {
          findingId: 'FND-' + seq++,
          conclusion: request.conclusion,
          affectedAt: request.affectedAt,
          reason: request.reason,
          recordedAt: new Date().toISOString(),
          recordedBy: 'mock-user',
        };
        tk.findings = [...(tk.findings ?? []), finding];
        tk.version = (tk.version ?? 0) + 1;
        return { ...tk };
      },
      async resolve(id, request) {
        await delay();
        const tk = db.tickets.find((x) => x.id === id);
        if (!tk) throw new Error(`Không tìm thấy ticket ${id}`);
        const now = new Date();
        const autoCloseDate = new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000);
        tk.status = 'RESOLVED';
        tk.resolvedAt = now.toISOString();
        tk.autoCloseAt = autoCloseDate.toISOString();
        tk.resolutionCycle = (tk.resolutionCycle ?? 0) + 1;
        tk.resolutionReason = request.reason;
        tk.version = (tk.version ?? 0) + 1;
        tk.updatedAt = now.toISOString();
        return { ...tk };
      },
      async confirm(id, expectedVersion) {
        await delay();
        const tk = db.tickets.find((x) => x.id === id);
        if (!tk) throw new Error(`Không tìm thấy ticket ${id}`);
        tk.status = 'CLOSED';
        tk.closeReason = 'REPORTER_CONFIRMED';
        tk.closedAt = new Date().toISOString();
        tk.version = (tk.version ?? 0) + 1;
        tk.updatedAt = tk.closedAt;
        return { ...tk };
      },
      async reopen(id, request) {
        await delay();
        const tk = db.tickets.find((x) => x.id === id);
        if (!tk) throw new Error(`Không tìm thấy ticket ${id}`);
        tk.status = 'IN_PROGRESS';
        tk.autoCloseAt = null;
        tk.version = (tk.version ?? 0) + 1;
        tk.updatedAt = new Date().toISOString();
        return { ...tk };
      },
      async events(id) {
        await delay();
        const tk = db.tickets.find((x) => x.id === id);
        return [
          {
            id: 'EVT-01',
            ticketId: id,
            actorId: tk?.driverId || 'USR-01',
            actorName: tk?.driverName || 'Tài xế',
            actorKind: 'REPORTER',
            eventType: 'CLAIMED',
            fromStatus: 'OPEN',
            toStatus: 'IN_PROGRESS',
            resolutionCycle: 0,
            createdAt: tk?.createdAt || new Date().toISOString(),
          },
        ];
      },
      async kpis(stationId, params = {}) {
        await delay();
        return {
          stationId,
          periodFrom: params.from || new Date().toISOString(),
          periodTo: params.to || new Date().toISOString(),
          selfClaimedTickets: 12,
          assignedTickets: 5,
          resolvedTickets: 15,
          completedTickets: 14,
          reporterConfirmedCompletedTickets: 11,
          autoClosedCompletedTickets: 3,
        };
      },
      async setStatus(id, status, options) {
        await delay();
        const tk = db.tickets.find((x) => x.id === id);
        if (!tk) throw new Error(`Không tìm thấy ticket ${id}`);
        tk.status = status;
        if (options?.reason) tk.resolutionReason = options.reason;
        tk.version = (tk.version ?? 0) + 1;
        tk.updatedAt = new Date().toISOString();
        return { ...tk };
      },
      async reassign(id, stationName) {
        await delay();
        const tk = db.tickets.find((x) => x.id === id);
        if (!tk) throw new Error(`Không tìm thấy ticket ${id}`);
        const match = db.stationsDirectory.find((s) => s.name === stationName);
        tk.stationId = match?.id ?? tk.stationId;
        tk.stationName = match?.name ?? stationName;
        tk.updatedAt = new Date().toISOString();
        return { ...tk };
      },
      async escalate(id) {
        await delay();
        const tk = db.tickets.find((x) => x.id === id);
        if (!tk) throw new Error(`Không tìm thấy ticket ${id}`);
        tk.status = 'IN_PROGRESS';
        tk.assigneeName = 'Đội vận hành trung tâm';
        tk.updatedAt = new Date().toISOString();
        return { ...tk };
      },
    },

    ticketEscalations: {
      async summary() {
        await delay();
        const escalated = db.tickets.filter((t) => t.category === 'CHARGING_ISSUE').slice(0, 5);
        return {
          totalEscalated: escalated.length,
          pendingArbiter: escalated.length,
          unresponsive24hCount: Math.ceil(escalated.length / 2),
          disputedFindingCount: Math.floor(escalated.length / 2),
        };
      },
      async request(ticketId: string, payload: EscalateTicketPayload) {
        await delay();
        const escalation: TicketEscalation = {
          ticketId,
          requestedBy: 'user-current',
          requestedAt: new Date().toISOString(),
          reason: payload.reason,
        };
        reviewedEscalations.set(ticketId, escalation);
        return escalation;
      },
      async review(ticketId: string, payload: ReviewTicketEscalationPayload) {
        await delay();
        const ticket = db.tickets.find((item) => item.id === ticketId);
        if (ticket) ticket.status = payload.action === 'CLOSE_SUPPORT_CASE' ? 'CLOSED' : 'IN_PROGRESS';
        const escalation: TicketEscalation = {
          ticketId,
          requestedBy: reviewedEscalations.get(ticketId)?.requestedBy ?? 'user-current',
          requestedAt: reviewedEscalations.get(ticketId)?.requestedAt ?? new Date().toISOString(),
          reason: reviewedEscalations.get(ticketId)?.reason ?? 'Yêu cầu hỗ trợ cấp nền tảng',
          resolvedAt: new Date().toISOString(),
          resolvedBy: 'admin-current',
          resolutionType: payload.action,
          resolutionNote: payload.note,
          closureReason: payload.closureReason,
        };
        reviewedEscalations.set(ticketId, escalation);
        return escalation;
      },
      async get(ticketId: string) {
        await delay();
        const recorded = reviewedEscalations.get(ticketId);
        if (recorded) return recorded;
        return {
          ticketId,
          requestedBy: 'user-current',
          requestedAt: new Date().toISOString(),
          reason: 'Bất đồng quan điểm về sự cố trạm sạc',
        };
      },
      async adminQueue(params = {}) {
        await delay();
        const escalated = db.tickets.filter((t) => t.category === 'CHARGING_ISSUE').slice(0, 5);
        const items: TicketEscalation[] = escalated.map((t) => ({
          ticketId: t.id,
          requestedBy: t.driverName || 'driver-1',
          requestedAt: t.updatedAt,
          reason: 'Trạm từ chối xử lý sự cố lỗi sạc',
        }));
        const page = params.page ?? 0;
        const pageSize = params.pageSize ?? 20;
        return {
          items: items.slice(page * pageSize, (page + 1) * pageSize),
          total: items.length,
          page,
          pageSize,
        };
      },
      async adminEscalatedTickets(params = {}) {
        await delay();
        let rows = db.tickets.filter((t) => t.stationId);
        if (params.stationId) rows = rows.filter((t) => t.stationId === params.stationId);
        if (params.status) rows = rows.filter((t) => t.status === params.status);
        const page = params.page ?? 0;
        const pageSize = params.pageSize ?? 20;
        return {
          items: rows.slice(page * pageSize, (page + 1) * pageSize),
          total: rows.length,
          page,
          pageSize,
        };
      },

      async getRefundPolicyContext(ticketId: string, escalationId: string): Promise<AdminRefundPolicyContext> {
        await delay(100);
        const ticket = db.tickets.find((t) => t.id === ticketId);
        const bookingId = ticket?.bookingId || 'BKG-01';
        const b = db.bookings.find((x) => x.id === bookingId);
        const active = ticket?.status !== 'CLOSED';
        const paid = b ? b.status !== 'pending' : false;
        const shift = (iso: string | null | undefined, minutes: number): string | null => {
          if (!iso) return null;
          const d = new Date(iso);
          if (Number.isNaN(d.getTime())) return null;
          d.setMinutes(d.getMinutes() + minutes);
          const p = (n: number) => String(n).padStart(2, '0');
          return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
        };
        const hhmm = (iso: string | null | undefined): string | null => (iso ? iso.slice(11, 16) : null);
        const dossier: AdminBookingDossier | null = b
          ? {
              currency: 'VND',
              window: {
                startAt: b.startAt ?? null,
                endAt: b.endAt ?? null,
                durationMin: b.durationMin ?? 0,
              },
              snapshot: {
                stationName: b.stationName ?? null,
                stationAddress: null,
                chargePointCode: (b as any).connectorId ?? null,
                connectorCode: (b as any).connector ?? null,
              },
              policy: {
                version: 'booking-v4.9',
                cancellationGraceMin: 10,
                checkInCloseBeforeEndMin: 15,
                stationFailureRefundPercent: 100,
                voluntaryRefundPercent: 0,
              },
              timeline: {
                expiresAt: b.expiresAt ?? null,
                paymentConfirmedAt: b.paymentConfirmedAt ?? null,
                freeCancellationDeadline: b.freeCancellationDeadline ?? null,
                checkInDeadline: shift(b.startAt, 15),
                checkedInAt: b.status === 'checkedin' || b.status === 'charging' || b.status === 'completed'
                  ? shift(b.startAt, 2)
                  : null,
                chargingStartedAt: b.status === 'charging' || b.status === 'completed'
                  ? shift(b.startAt, 6)
                  : null,
                completedAt: b.status === 'completed' ? b.endAt ?? null : null,
                cancelledAt: b.status === 'cancelled'
                  ? shift(b.paymentConfirmedAt ?? b.createdAt, 5)
                  : null,
                cancellationReason: b.status === 'cancelled' ? 'DRIVER_CANCELLED' : null,
              },
              payment: paid
                ? {
                    status: b.refundVnd ? 'PARTIALLY_REFUNDED' : 'PAID',
                    amount: b.amountVnd,
                    paidAt: b.paymentConfirmedAt ?? null,
                    environment: 'SIMULATOR',
                    needsReconciliation: false,
                  }
                : { status: 'PENDING', amount: b.amountVnd, paidAt: null, environment: 'SIMULATOR', needsReconciliation: false },
              receipt: paid
                ? {
                    receiptId: `rcpt-${b.id}`,
                    transactionRef: `SIM-TX-${b.id.slice(-6)}`,
                    amount: b.amountVnd,
                    currency: 'VND',
                    receivedAt: b.paymentConfirmedAt ?? b.startAt ?? null,
                    classification: 'APPLIED',
                  }
                : null,
              priceLines: (b.priceLines ?? []).map((line) => ({
                label: `${hhmm(line.fromAt) ?? '?'}–${hhmm(line.toAt) ?? '?'}`,
                periodCode: line.rateKind,
                durationMin: Math.max(
                  0,
                  Math.round((new Date(line.toAt).getTime() - new Date(line.fromAt).getTime()) / 60000),
                ),
                amount: line.amountVnd,
              })),
            }
          : null;
        return {
          ticketId,
          ticketVersion: ticket?.version ?? 1,
          escalationId,
          active,
          bookingId,
          bookingCode: b ? ((b as any).code || b.id.toUpperCase()) : undefined,
          packageAmountVnd: b?.amountVnd ?? null,
          bookingVersion: 1,
          decisionVersion: 0,
          bookingStatus: (b?.status === 'checkedin' ? 'CHECKED_IN' : (b?.status || 'confirmed').toUpperCase()) as ApiBookingStatus,
          evaluatedAt: new Date().toISOString(),
          eligibleRefundAmountVnd: b?.amountVnd ?? 100000,
          reviewEligibility: {
            allowed: active,
            reason: active ? 'ELIGIBLE' : 'ESCALATION_NOT_ACTIVE',
          },
          grantEligibility: { allowed: active, reason: active ? 'ELIGIBLE' : 'ESCALATION_NOT_ACTIVE' },
          insufficientEligibility: { allowed: active, reason: active ? 'ELIGIBLE' : 'ESCALATION_NOT_ACTIVE' },
          latestDecision: null,
          refundSummary: null,
          historyDecisions: [],
          dossier,
        };
      },

      async reviewRefundPolicy(ticketId: string, escalationId: string, payload: AdminReviewRefundPolicyPayload, _idempotencyKey: string): Promise<AdminReviewRefundPolicyResponse> {
        await delay(200);
        const ticket = db.tickets.find((t) => t.id === ticketId);
        const bookingId = ticket?.bookingId || 'BKG-01';
        const b = db.bookings.find((x) => x.id === bookingId);
        const isGrant = payload.outcome === 'GRANT_FULL_REFUND';
        const totalAmount = b?.amountVnd ?? 100000;
        const decision: ServiceFailureDecisionSummary = {
          decisionId: 'DEC-' + seq++,
          sequenceNo: payload.expectedDecisionVersion + 1,
          kind: 'ADMIN_REVIEW_STATION_FAILURE',
          result: isGrant ? 'FULL_REFUND' : 'INSUFFICIENT_EVIDENCE',
          reason: payload.reason,
          decidedAt: new Date().toISOString(),
          affectedAt: payload.affectedAt,
          actorKind: 'ADMIN',
          actorDisplayName: 'Quản trị viên ChargeOps',
          refundId: isGrant ? 'REF-' + seq++ : null,
          amountVnd: isGrant ? totalAmount : 0,
          currency: 'VND',
        };
        return {
          ticketId,
          ticketVersion: payload.expectedVersion + 1,
          escalationId,
          bookingId,
          bookingVersion: payload.expectedBookingVersion,
          decisionVersion: payload.expectedDecisionVersion + 1,
          decision,
          refund: isGrant ? {
            refundId: decision.refundId!,
            amount: totalAmount,
            currency: 'VND',
            status: 'PENDING',
          } : null,
        };
      },
    },

    challenge: {
      async create(connectorId: string) {
        await delay(120);
        const token =
          typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
            ? crypto.randomUUID()
            : 'chk_' + Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
        return {
          challengeToken: token,
          expiresInSeconds: 60,
          connectorId,
          createdAt: new Date().toISOString(),
        };
      },
    },

    media: {
      async getImageKitAuth() {
        await delay();
        return {
          token: `mock-token-${Date.now()}`,
          expire: Math.floor(Date.now() / 1000) + 1800,
          signature: 'mock-sig-' + Math.random().toString(36).substring(2),
          publicKey: 'mock_public_key',
          urlEndpoint: 'https://ik.imagekit.io/chargeops',
        };
      },
    },

    notifications: {
      async list(params) {
        await delay(50);
        let items = [
          {
            id: 'notif-1',
            title: 'Cảnh báo quá nhiệt Trụ #CHG-02 (Cổng CCS2)',
            subtitle: 'Nhiệt độ đầu sạc vượt ngưỡng an toàn (68°C). Hệ thống đã tự động giảm công suất xuống 30 kW.',
            body: 'Nhiệt độ đầu sạc vượt ngưỡng an toàn (68°C). Hệ thống đã tự động giảm công suất xuống 30 kW.',
            createdAt: new Date(Date.now() - 2 * 60_000).toISOString(),
            time: '2 phút trước',
            severity: 'bad' as const,
            tone: 'bad' as const,
            category: 'alert' as const,
            read: false,
            stationName: 'Trạm Hà Đông (Hà Nội)',
            chargerId: 'CHG-02',
            metrics: { temperature: '68°C', powerKw: 30, voltage: '400V' },
            actionLabel: 'Xử lý sự cố ngay',
            primaryAction: { label: 'Kiểm tra trụ', actionUrl: '/chargers', actionType: 'link' as const, variant: 'destructive' as const },
          },
          {
            id: 'notif-2',
            title: 'Phiên sạc #CHG-9982 hoàn tất',
            subtitle: 'Tài xế Nguyễn Văn A (VinFast VF8 - 30H-889.12) vừa sạc xong 45.2 kWh.',
            body: 'Tài xế Nguyễn Văn A (VinFast VF8 - 30H-889.12) vừa sạc xong 45.2 kWh tại Trụ #01. Doanh thu: +248.600đ.',
            createdAt: new Date(Date.now() - 8 * 60_000).toISOString(),
            time: '8 phút trước',
            severity: 'good' as const,
            tone: 'good' as const,
            category: 'session' as const,
            read: false,
            stationName: 'Trạm Hà Đông (Hà Nội)',
            chargerId: 'CHG-01',
            metrics: { progressPct: 100, powerKw: 120, amount: '+248.600đ' },
            actionLabel: 'Xem hóa đơn',
            primaryAction: { label: 'Xem doanh thu', actionUrl: '/revenue', actionType: 'link' as const },
          },
          {
            id: 'notif-3',
            title: 'Phiên sạc đang diễn ra (Trụ #03)',
            subtitle: 'Đang nạp năng lượng cho xe Porsche Taycan (30G-771.88). Công suất đỉnh 180 kW.',
            body: 'Đang nạp năng lượng cho xe Porsche Taycan (30G-771.88). Đã đạt 68% pin.',
            createdAt: new Date(Date.now() - 15 * 60_000).toISOString(),
            time: '15 phút trước',
            severity: 'good' as const,
            tone: 'good' as const,
            category: 'session' as const,
            read: true,
            stationName: 'Trạm Cầu Giấy (Hà Nội)',
            chargerId: 'CHG-03',
            metrics: { progressPct: 68, powerKw: 180 },
            actionLabel: 'Theo dõi live',
            primaryAction: { label: 'Giám sát trạm', actionUrl: '/chargers', actionType: 'link' as const },
          },
          {
            id: 'notif-4',
            title: 'Vé hỗ trợ mới #TK-4029 từ tài xế',
            subtitle: 'Tài xế báo lỗi không tự động nhả cáp sạc tại Trụ #04 sau khi đã thanh toán.',
            body: 'Tài xế báo lỗi không tự động nhả cáp sạc tại Trụ #04 sau khi đã thanh toán.',
            createdAt: new Date(Date.now() - 32 * 60_000).toISOString(),
            time: '32 phút trước',
            severity: 'warn' as const,
            tone: 'warn' as const,
            category: 'ticket' as const,
            read: false,
            stationName: 'Trạm Hà Đông (Hà Nội)',
            chargerId: 'CHG-04',
            badge: 'Ưu tiên cao',
            actionLabel: 'Phản hồi vé',
            primaryAction: { label: 'Mở vé hỗ trợ', actionUrl: '/tickets', actionType: 'link' as const },
          },
          {
            id: 'notif-5',
            title: 'Giấy phép vận hành trạm sắp hết hạn',
            subtitle: 'Gói StationPro License của bạn còn 5 ngày sử dụng. Hãy gia hạn để tránh ngắt kết nối OCPP.',
            body: 'Gói StationPro License của bạn còn 5 ngày sử dụng. Hãy gia hạn để tránh ngắt kết nối OCPP.',
            createdAt: new Date(Date.now() - 60 * 60_000).toISOString(),
            time: '1 giờ trước',
            severity: 'warn' as const,
            tone: 'warn' as const,
            category: 'system' as const,
            read: true,
            badge: 'Hệ thống',
            actionLabel: 'Gia hạn gói',
            primaryAction: { label: 'Gia hạn ngay', actionUrl: '/license', actionType: 'link' as const },
          },
        ];
        if (params?.unread || params?.unreadOnly) {
          items = items.filter((n) => !n.read);
        }
        if (params?.category && params.category !== 'all') {
          items = items.filter((n) => n.category === params.category);
        }
        return {
          data: items,
          meta: {
            page: params?.page ?? 1,
            size: params?.size ?? items.length,
            totalElements: items.length,
            totalPages: 1,
            hasNextPage: false,
          },
        };
      },
      async unreadCount(_params) {
        await delay(30);
        return 3;
      },
      async markAsRead(_id: string, _params) {
        await delay(40);
      },
      async markAllAsRead(_params) {
        await delay(50);
      },
      async dismiss(_id: string, _params) {
        await delay(40);
      },
      async delete(_id: string, _params) {
        await delay(40);
      },
    },

    incidents: {
      async report(stationId, connectorId, req) {
        await delay();
        const connector = db.connectors.find((c) => c.id === connectorId);
        if (connector) {
          connector.runtimeStatus = 'OFFLINE';
          (connector as any).version = ((connector as any).version || req.expectedConnectorVersion || 1) + 1;
        }

        const toApiStatus = (st: string): ApiBookingStatus => {
          if (st === 'checkedin') return 'CHECKED_IN';
          return st.toUpperCase() as ApiBookingStatus;
        };

        const affectedBookingsList: AffectedIncidentBooking[] = db.bookings
          .filter((b) => {
            if (b.connectorId !== connectorId) return false;
            const apiSt = toApiStatus(b.status);
            return (
              apiSt === 'CHECKED_IN' ||
              apiSt === 'CHARGING' ||
              apiSt === 'CONFIRMED' ||
              apiSt === 'PENDING' ||
              new Date(b.endAt).getTime() >= new Date(req.occurredAt).getTime()
            );
          })
          .map((b) => {
            const apiSt = toApiStatus(b.status);
            const bVer = (b as any).version || 1;
            return {
              bookingId: b.id,
              snapshotStatus: apiSt,
              snapshotVersion: bVer,
              currentStatus: apiSt,
              currentVersion: bVer,
              safetyState:
                apiSt === 'CHECKED_IN' || apiSt === 'CHARGING'
                  ? 'AWAITING_SESSION_STOP'
                  : 'NO_ACTIVE_SESSION',
              resolvedAt: null,
              resolutionReason: null,
            };
          });

        const incidentId = 'inc-' + Date.now();
        const connVer = (connector as any)?.version || 1;
        const incident: ConnectorIncidentResponse = {
          incidentId,
          stationId,
          connectorId,
          status: 'OPEN',
          version: 1,
          connectorVersion: connVer,
          runtimeStatus: 'OFFLINE',
          reason: req.reason,
          occurredAt: req.occurredAt,
          reportedAt: new Date().toISOString(),
          recoveredAt: null,
          recoveryReason: null,
          affectedBookingIds: affectedBookingsList.map((x) => x.bookingId),
          handlingState: affectedBookingsList.some(
            (x) => x.safetyState === 'AWAITING_SESSION_STOP',
          )
            ? 'PENDING'
            : 'COMPLETED',
          affectedBookings: affectedBookingsList,
        };
        mockIncidents.set(incidentId, incident);
        return incident;
      },

      async get(_stationId, incidentId) {
        await delay();
        const inc = mockIncidents.get(incidentId);
        if (!inc) {
          throw new Error(`Không tìm thấy sự cố ${incidentId}`);
        }
        return inc;
      },

      async recover(_stationId, incidentId, req) {
        await delay();
        const inc = mockIncidents.get(incidentId);
        if (!inc) throw new Error(`Không tìm thấy sự cố ${incidentId}`);
        inc.status = 'RECOVERED';
        inc.recoveredAt = new Date().toISOString();
        inc.recoveryReason = req.reason;
        inc.version = (req.expectedVersion || inc.version) + 1;

        const hasOtherOpen = Array.from(mockIncidents.values()).some(
          (other) =>
            other.connectorId === inc.connectorId &&
            other.incidentId !== incidentId &&
            other.status === 'OPEN',
        );
        const connector = db.connectors.find((c) => c.id === inc.connectorId);
        if (connector && !hasOtherOpen) {
          connector.runtimeStatus = 'AVAILABLE';
          (connector as any).version = ((connector as any).version || 1) + 1;
          inc.connectorVersion = (connector as any).version;
          inc.runtimeStatus = 'AVAILABLE';
        }
        return inc;
      },

      async resolveSession(_stationId, incidentId, bookingId, req) {
        await delay();
        const inc = mockIncidents.get(incidentId);
        if (!inc) throw new Error(`Không tìm thấy sự cố ${incidentId}`);
        const aff = inc.affectedBookings.find((b) => b.bookingId === bookingId);
        if (!aff) throw new Error(`Booking ${bookingId} không thuộc snapshot sự cố ${incidentId}`);
        aff.safetyState = 'SESSION_RESOLVED';
        aff.resolvedAt = new Date().toISOString();
        aff.resolutionReason = req.reason;
        aff.currentStatus = 'COMPLETED';
        aff.currentVersion = (aff.currentVersion || 1) + 1;

        const targetBooking = db.bookings.find((b) => b.id === bookingId);
        if (targetBooking) {
          targetBooking.status = 'completed';
          (targetBooking as any).version = ((targetBooking as any).version || 1) + 1;
        }

        const stillPending = inc.affectedBookings.some(
          (b) => b.safetyState === 'AWAITING_SESSION_STOP',
        );
        inc.handlingState = stillPending ? 'PENDING' : 'COMPLETED';
        return inc;
      },
    },

    search: {
      async global(query, options) {
        await delay(150 + Math.random() * 150);
        const q = (query ?? '').trim().toLowerCase();
        if (q.length < 2) return [];
        const limit = Math.min(Math.max(options?.limit ?? 5, 1), 20);
        const match = (...values: Array<string | null | undefined>) =>
          values.some((v) => String(v ?? '').toLowerCase().includes(q));
        const groups: GlobalSearchGroup[] = [];
        const push = (type: GlobalSearchType, items: GlobalSearchHit[]) => {
          if (options?.type && options.type !== type) return;
          if (!items.length) return;
          groups.push({ type, items: items.slice(0, limit) });
        };
        const stationName = (id: string | null | undefined) =>
          db.allStations.find((s) => s.id === id)?.name ?? null;
        const stationHit = (s: { id: string; name: string; stationCode?: string; address?: string; addressLine?: string }) => ({
          id: s.id,
          title: s.name,
          subtitle: s.address ?? s.addressLine ?? null,
          badge: s.stationCode ?? null,
        });

        push('TICKET', scopedTickets()
          .filter((t) => match(t.subject, t.ticketCode, t.ticketNo, t.stationName, t.reporterName, t.id))
          .map((t) => ({
            id: t.id,
            title: t.subject,
            subtitle: t.stationName,
            badge: t.ticketCode ?? t.ticketNo ?? t.id.slice(0, 8),
          })));

        push('STATION', (scope.ownerView ? db.ownerStations : db.allStations)
          .filter((s) => match(s.name, s.stationCode, s.address, s.ownerName))
          .map(stationHit));

        // Mirror backend: APPROVAL/USER are admin-only; CHARGER is owner/staff-only.
        push('APPROVAL', db.approvalQueue
          .filter((s) => match(s.name, s.stationCode, s.address))
          .map(stationHit));

        if (scope.ownerView) {
          push('CHARGER', db.chargePoints
            .filter((cp) => db.ownerStationIds.includes(cp.stationId))
            .filter((cp) => match(cp.name, cp.chargePointCode, stationName(cp.stationId)))
            .map((cp) => ({
              id: cp.id,
              title: cp.name || cp.chargePointCode || cp.id,
              subtitle: stationName(cp.stationId),
              badge: cp.chargePointCode ?? null,
            })));
        }

        push('BOOKING', scopedBookings()
          .filter((b) => match((b as any).bookingCode, (b as any).code, b.stationName, b.driverName, b.id))
          .map((b) => ({
            id: b.id,
            title: (b as any).bookingCode || (b as any).code || b.stationName,
            subtitle: `${b.driverName} · ${b.startAt.slice(0, 10)}`,
            badge: b.id.slice(0, 8),
          })));

        push('LICENSE', db.licenses
          .filter((l) => !scope.ownerView || db.ownerStationIds.includes(l.stationId))
          .filter((l) => match(l.licenseCode, l.stationName, l.ownerName, l.plan))
          .map((l) => ({
            id: l.id,
            title: l.licenseCode ?? l.stationName ?? l.id,
            subtitle: l.stationName ?? null,
            badge: l.status,
          })));

        if (!scope.ownerView) {
          push('USER', db.users
            .filter((u) => match(u.name, u.email, u.role))
            .map((u) => ({ id: u.id, title: u.name, subtitle: u.email, badge: u.role })));
        }

        push('LEGAL_DOCUMENT', (scope.ownerView ? mockLegalDocs.filter((d) => d.active) : mockLegalDocs)
          .filter((d) => match(d.title, d.summary, d.slug))
          .map((d) => ({
            id: d.id,
            title: d.title,
            subtitle: d.summary ?? null,
            badge: d.docType.toLowerCase(),
          })));

        return groups;
      },
    },

    prohibitedTerms: {
      async list(params?: ProhibitedTermFilterParams): Promise<Page<ProhibitedTerm>> {
        await delay();
        let items = [...mockTerms];
        if (params?.q) {
          const q = params.q.toLowerCase().trim();
          items = items.filter(
            (t) => t.term.toLowerCase().includes(q) || (t.note && t.note.toLowerCase().includes(q)),
          );
        }
        if (params?.scope) {
          items = items.filter((t) => t.scopes.includes(params.scope!));
        }
        if (params?.enabled !== undefined) {
          items = items.filter((t) => t.enabled === params.enabled);
        }
        items.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

        const page = params?.page ?? 1;
        const size = params?.size ?? 20;
        const total = items.length;
        const start = (page - 1) * size;
        const pagedItems = items.slice(start, start + size);

        return {
          items: pagedItems,
          total,
          page,
          pageSize: size,
        };
      },

      async get(id: string): Promise<ProhibitedTerm> {
        await delay();
        const term = mockTerms.find((t) => t.id === id);
        if (!term) {
          throw new ApiError(404, 'MODERATION_NOT_FOUND', 'Prohibited term was not found.', 'error.moderation.notFound');
        }
        return term;
      },

      async create(payload: ProhibitedTermInput): Promise<ProhibitedTerm> {
        await delay();
        const normalized = payload.term.toLowerCase().trim();
        const exists = mockTerms.some(
          (t) => t.normalizedTerm === normalized && t.matchType === payload.matchType,
        );
        if (exists) {
          throw new ApiError(
            409,
            'MODERATION_DUPLICATE',
            'This term and match type already exist. Update the existing rule.',
            'error.moderation.duplicate',
          );
        }

        const now = new Date().toISOString();
        const newTerm: ProhibitedTerm = {
          id: `pt-${Date.now()}`,
          term: payload.term.trim(),
          normalizedTerm: normalized,
          matchType: payload.matchType,
          scopes: payload.scopes,
          enabled: payload.enabled,
          note: payload.note ?? null,
          version: 0,
          createdAt: now,
          updatedAt: now,
          createdBy: 'admin-current-user',
          updatedBy: 'admin-current-user',
        };

        mockTerms.unshift(newTerm);
        mockChanges.unshift({
          id: `change-${Date.now()}`,
          termId: newTerm.id,
          action: 'CREATE',
          actorId: 'admin-current-user',
          changedAt: now,
          beforeSnapshot: null,
          afterSnapshot: JSON.stringify(newTerm),
        });

        return newTerm;
      },

      async update(id: string, payload: ProhibitedTermUpdate): Promise<ProhibitedTerm> {
        await delay();
        const index = mockTerms.findIndex((t) => t.id === id);
        if (index === -1) {
          throw new ApiError(404, 'MODERATION_NOT_FOUND', 'Prohibited term was not found.', 'error.moderation.notFound');
        }

        const current = mockTerms[index];
        if (current.version !== payload.version) {
          throw new ApiError(
            409,
            'MODERATION_VERSION_CONFLICT',
            'The rule has changed. Reload and try again.',
            'error.moderation.versionConflict',
          );
        }

        const normalized = payload.term.toLowerCase().trim();
        const duplicate = mockTerms.some(
          (t) => t.id !== id && t.normalizedTerm === normalized && t.matchType === payload.matchType,
        );
        if (duplicate) {
          throw new ApiError(
            409,
            'MODERATION_DUPLICATE',
            'This term and match type already exist. Update the existing rule.',
            'error.moderation.duplicate',
          );
        }

        const now = new Date().toISOString();
        const beforeSnapshot = JSON.stringify(current);
        const updatedTerm: ProhibitedTerm = {
          ...current,
          term: payload.term.trim(),
          normalizedTerm: normalized,
          matchType: payload.matchType,
          scopes: payload.scopes,
          enabled: payload.enabled,
          note: payload.note ?? null,
          version: current.version + 1,
          updatedAt: now,
          updatedBy: 'admin-current-user',
        };

        mockTerms[index] = updatedTerm;
        mockChanges.unshift({
          id: `change-${Date.now()}`,
          termId: id,
          action: 'UPDATE',
          actorId: 'admin-current-user',
          changedAt: now,
          beforeSnapshot,
          afterSnapshot: JSON.stringify(updatedTerm),
        });

        return updatedTerm;
      },

      async updateStatus(id: string, payload: ProhibitedTermStatusUpdate): Promise<ProhibitedTerm> {
        await delay();
        const index = mockTerms.findIndex((t) => t.id === id);
        if (index === -1) {
          throw new ApiError(404, 'MODERATION_NOT_FOUND', 'Prohibited term was not found.', 'error.moderation.notFound');
        }

        const current = mockTerms[index];
        if (current.version !== payload.version) {
          throw new ApiError(
            409,
            'MODERATION_VERSION_CONFLICT',
            'The rule has changed. Reload and try again.',
            'error.moderation.versionConflict',
          );
        }

        const now = new Date().toISOString();
        const beforeSnapshot = JSON.stringify(current);
        const action = payload.enabled ? 'ENABLE' : 'DISABLE';
        const updatedTerm: ProhibitedTerm = {
          ...current,
          enabled: payload.enabled,
          version: current.version + 1,
          updatedAt: now,
          updatedBy: 'admin-current-user',
        };

        mockTerms[index] = updatedTerm;
        mockChanges.unshift({
          id: `change-${Date.now()}`,
          termId: id,
          action,
          actorId: 'admin-current-user',
          changedAt: now,
          beforeSnapshot,
          afterSnapshot: JSON.stringify(updatedTerm),
        });

        return updatedTerm;
      },

      async history(id: string, params?: { page?: number; size?: number }): Promise<Page<ProhibitedTermChange>> {
        await delay();
        const changes = mockChanges
          .filter((c) => c.termId === id)
          .sort((a, b) => new Date(b.changedAt).getTime() - new Date(a.changedAt).getTime());

        const page = params?.page ?? 1;
        const size = params?.size ?? 20;
        const total = changes.length;
        const start = (page - 1) * size;
        const paged = changes.slice(start, start + size);

        return {
          items: paged,
          total,
          page,
          pageSize: size,
        };
      },

      async check(payload: ProhibitedTermCheckRequest): Promise<ProhibitedTermCheckResult> {
        await delay();
        const text = payload.text ?? '';
        const normalizedText = text.toLowerCase();
        const activeRules = mockTerms.filter((t) => t.enabled && t.scopes.includes(payload.scope));

        const matches = activeRules
          .filter((rule) => {
            if (rule.matchType === 'EXACT') {
              return normalizedText.trim() === rule.normalizedTerm;
            }
            return normalizedText.includes(rule.normalizedTerm);
          })
          .map((rule) => ({
            id: rule.id,
            term: rule.term,
            matchType: rule.matchType,
          }));

        return {
          allowed: matches.length === 0,
          matches,
        };
      },
    },
  };
}

export type { Booking };

