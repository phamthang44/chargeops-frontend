import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { IconAlertTriangle, IconBolt, IconCheck, QrCodeRenderer } from '@chargeops/ui';
import { formatVnd, type Connector, type Station } from '@chargeops/api';
import { RadialCountdown } from './RadialCountdown';

export type SimulatorScreenState =
  | 'AVAILABLE'
  | 'CHECKED_IN'
  | 'CHARGING'
  | 'COMPLETED'
  | 'FAULTED'
  | 'OFFLINE';

export interface PhysicalKioskScreenProps {
  /** Active Station details. */
  station: Station | null;
  /** Active Connector details. */
  connector: Connector | null;
  /** Current dynamic challenge token. */
  challengeToken: string | null;
  /** Seconds remaining until token expiry. */
  remainingSeconds: number;
  /** Loading state for token fetching. */
  loadingToken: boolean;
  /** Trigger manual token refresh. */
  onRefreshChallenge: () => void;
  /** Current screen operational state. */
  screenState: SimulatorScreenState;
  /** Change state handler. */
  onStateChange: (nextState: SimulatorScreenState) => void;
  /** Optional driver name / booking ID for checked-in or charging simulation. */
  driverName?: string;
  bookingCode?: string;
}

export function PhysicalKioskScreen({
  station,
  connector,
  challengeToken,
  remainingSeconds,
  loadingToken,
  onRefreshChallenge,
  screenState,
  onStateChange,
  driverName = 'Nguyễn Văn Tài',
  bookingCode = 'BK-2026-9812',
}: PhysicalKioskScreenProps) {
  const { t } = useTranslation('simulator');
  // Live clock
  const [timeStr, setTimeStr] = useState(() => new Date().toLocaleTimeString('vi-VN'));
  const [copied, setCopied] = useState(false);
  const [copiedUuid, setCopiedUuid] = useState(false);

  // Live charging simulation telemetry
  const [chargingSeconds, setChargingSeconds] = useState(0);
  const [soc, setSoc] = useState(32); // Battery State of Charge %
  const [currentPower, setCurrentPower] = useState(connector?.powerKw || 120);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeStr(new Date().toLocaleTimeString('vi-VN'));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Charging telemetry ticker
  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;
    if (screenState === 'CHARGING') {
      interval = setInterval(() => {
        setChargingSeconds((s) => s + 1);
        setSoc((prevSoc) => {
          if (prevSoc >= 100) return 100;
          return prevSoc + 0.15; // Increments over time
        });
        // Slight natural power oscillation
        const base = connector?.powerKw || 120;
        const jitter = (Math.random() - 0.5) * 4;
        setCurrentPower(Math.max(10, Math.min(base, Number((base - 2 + jitter).toFixed(1)))));
      }, 1000);
    } else {
      setChargingSeconds(0);
      setSoc(32);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [screenState, connector?.powerKw]);

  const deliveredKwh = Number(((chargingSeconds * (currentPower / 3600))).toFixed(2));
  const estimatedCostVnd = Math.round(deliveredKwh * 3850);

  const copyToken = () => {
    if (!challengeToken) return;
    navigator.clipboard.writeText(challengeToken);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const powerKw = connector?.powerKw || 120;
  const connectorType = connector?.connectorType || 'CCS2';
  const connectorCode = connector?.connectorCode || 'C-01';
  const chargePointCode = connector?.chargePointCode || 'CP-01';
  const chargePointName = connector?.chargePointName || `Trụ ${chargePointCode}`;
  const connectorName = connector?.name || `Trụ ${chargePointCode} · Cổng ${connectorCode}`;
  const connectorUuid = connector?.id || '';
  const stationName = station?.name || 'Trạm Sạc ChargeOps Central';
  const stationCode = station?.stationCode || '';
  const addressLine = station?.addressLine || station?.address || 'Hà Nội, Việt Nam';
  const isRedisToken = Boolean(
    challengeToken &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(challengeToken),
  );

  return (
    <div className="relative mx-auto flex w-full max-w-[1020px] flex-col overflow-hidden rounded-[2.2rem] bg-gradient-to-b from-[#0a0f14] via-[#05090c] to-[#020507] p-2.5 shadow-[0_25px_70px_rgba(0,0,0,0.85),inset_0_1px_1px_rgba(255,255,255,0.15)] text-white select-none antialiased">
      {/* Machined Outer Frame Bezel */}
      <div className="relative flex flex-col overflow-hidden rounded-[1.8rem] border border-white/10 bg-[#070b0e] p-6 sm:p-8 backdrop-blur-2xl">
        
        {/* Subtle Ambient Background Mesh Orbs */}
        <div className="pointer-events-none absolute -top-24 -left-24 h-96 w-96 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-cyan-500/10 blur-3xl" />

        {/* 1. Kiosk Top Bar */}
        <header className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-emerald-600 shadow-[0_0_20px_rgba(16,185,129,0.4)]">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="13 2 4 14 11 14 10 22 20 9 13 9 13 2" />
              </svg>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-bold tracking-tight text-white">ChargeOps</span>
                <span className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10.5px] font-semibold tracking-wider text-emerald-400 uppercase">
                  {t('kiosk.brandTerminal', 'Terminal 4.0')}
                </span>
                {stationCode && (
                  <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[11.5px] tabular-nums text-slate-400 border border-slate-700">
                    {stationCode}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 font-medium truncate max-w-xs sm:max-w-md">{stationName}</p>
            </div>
          </div>

          {/* Center Hardware Pill - Displays Station / Charge Point / Connector clearly */}
          <div className="flex flex-wrap items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-1.5 backdrop-blur-md">
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-200">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
              <span>{t('kiosk.stationPill.charger', 'Trụ:')} <strong className="tabular-nums text-white text-xs bg-slate-800 px-1.5 py-0.5 rounded border border-white/10 font-bold">{chargePointCode}</strong></span>
              <span className="text-emerald-500/40">·</span>
              <span>{t('kiosk.stationPill.connector', 'Cổng:')} <strong className="tabular-nums text-emerald-400 text-sm font-bold">{connectorCode}</strong></span>
            </div>
            <span className="text-emerald-500/40">|</span>
            <span className="text-xs font-semibold text-emerald-300">{connectorType} · {powerKw} kW</span>
          </div>

          {/* Right Clock & Diagnostic */}
          <div className="flex items-center gap-4 text-right">
            <div>
              <div className=" text-base font-bold text-slate-200 tabular-nums">{timeStr}</div>
              <div className="flex items-center justify-end gap-1.5 text-[11px] text-slate-400 font-medium">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-400" />
                <span>{t('kiosk.clockDiagnostic', '4G LTE · 32°C')}</span>
              </div>
            </div>
          </div>
        </header>

        {/* 2. Main Screen Area Based on Simulator ScreenState */}
        <main className="relative z-10 my-6 flex min-h-[460px] flex-col items-center justify-center">
          
          {/* STATE: AVAILABLE / READY (Dynamic QR Challenge Display) */}
          {screenState === 'AVAILABLE' && (
            <div className="flex w-full flex-col items-center gap-7 py-2">
              
              {/* Header Directive */}
              <div className="text-center max-w-xl mx-auto">
                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-emerald-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  {t('kiosk.ready.badge', 'Sẵn sàng phục vụ · Dynamic QR Check-in')}
                </div>
                <h1 className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight text-white leading-tight">
                  {t('kiosk.ready.title', 'Quét mã QR để Check-in & Bắt đầu Sạc')}
                </h1>
                <p className="mt-1.5 text-sm text-slate-400 leading-relaxed">
                  {t('kiosk.ready.desc', 'Mã QR bảo mật sinh động theo thời gian thực, tự động đổi sau mỗi 60 giây.')}
                </p>
              </div>

              {/* Central Dynamic QR Code Stage */}
              <div className="flex flex-col lg:flex-row items-center justify-center gap-8 lg:gap-12 w-full max-w-2xl mx-auto">
                
                {/* Left: QR Display Frame with Sci-fi Targeting Brackets */}
                <div className="relative group">
                  {/* Subtle Glow aura */}
                  <div className="absolute -inset-2 rounded-[2rem] bg-gradient-to-r from-emerald-500/20 to-cyan-500/20 opacity-75 blur-xl group-hover:opacity-100 transition-opacity duration-700" />
                  
                  {/* Outer Frame */}
                  <div className="relative flex flex-col items-center rounded-2xl border border-white/20 bg-slate-900/90 p-5 shadow-2xl backdrop-blur-xl">
                    
                    {/* Targeting Corner Brackets */}
                    <div className="absolute -top-1.5 -left-1.5 h-5 w-5 border-t-2 border-l-2 border-emerald-400 rounded-tl-lg" />
                    <div className="absolute -top-1.5 -right-1.5 h-5 w-5 border-t-2 border-r-2 border-emerald-400 rounded-tr-lg" />
                    <div className="absolute -bottom-1.5 -left-1.5 h-5 w-5 border-b-2 border-l-2 border-emerald-400 rounded-bl-lg" />
                    <div className="absolute -bottom-1.5 -right-1.5 h-5 w-5 border-b-2 border-r-2 border-emerald-400 rounded-br-lg" />

                    {/* QR Code Container */}
                    <div className="relative flex h-[210px] w-[210px] items-center justify-center rounded-xl bg-white p-3 shadow-inner overflow-hidden">
                      {loadingToken ? (
                        <div className="flex flex-col items-center gap-2 text-slate-700">
                          <div className="h-8 w-8 animate-spin rounded-full border-3 border-slate-300 border-t-emerald-500" />
                          <span className="text-xs font-medium">{t('kiosk.ready.generating', 'Đang tải mã...') }</span>
                        </div>
                      ) : remainingSeconds === 0 ? (
                        <div className="flex flex-col items-center justify-center text-center p-3 gap-2 bg-slate-900/95 absolute inset-0 z-20 backdrop-blur-sm">
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-500/20 text-amber-400">
                            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                              <circle cx="12" cy="12" r="10" />
                              <polyline points="12 6 12 12 16 14" />
                            </svg>
                          </div>
                          <span className="text-xs font-bold text-white leading-tight">
                            {t('kiosk.ready.expired', 'Mã QR đã hết hạn')}
                          </span>
                          <p className="text-[10px] text-slate-400 leading-tight">
                            {t('kiosk.ready.expiredDesc', 'Bấm nút dưới để tạo mã mới khi cần check-in')}
                          </p>
                          <button
                            type="button"
                            onClick={onRefreshChallenge}
                            className="mt-1 flex items-center gap-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white shadow-md transition-all cursor-pointer"
                          >
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="23 4 23 10 17 10" />
                              <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
                            </svg>
                            {t('kiosk.ready.generateNew', 'Tạo mã mới')}
                          </button>
                        </div>
                      ) : challengeToken ? (
                        <QrCodeRenderer
                          value={challengeToken}
                          size={186}
                          fgColor="#0A0F14"
                          bgColor="#FFFFFF"
                          quietZone={2}
                        />
                      ) : (
                        <div className="text-center text-xs text-slate-500 font-medium">{t('kiosk.ready.noQr', 'Chưa có mã QR')}</div>
                      )}
                    </div>

                    {/* Hardware Connector Label underneath QR */}
                    <div className="mt-3 flex flex-col gap-1.5 w-full px-1 border-t border-white/10 pt-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-1.5">
                          <span className="h-2 w-2 rounded-full bg-emerald-400" />
                          <span className="text-[11px] text-slate-400">{t('kiosk.ready.chargerLabel', 'Trụ:')}</span>
                          <span className="tabular-nums font-bold text-white bg-slate-800 px-1.5 py-0.5 rounded text-xs border border-white/10">
                            {chargePointCode}
                          </span>
                          <span className="text-[11px] text-slate-400 ml-1">{t('kiosk.ready.connectorLabel', 'Cổng:')}</span>
                          <span className="tabular-nums font-bold text-emerald-400 text-sm">
                            {connectorCode}
                          </span>
                        </div>
                        <span className="text-xs font-semibold text-slate-300">
                          {connectorType} · {powerKw} kW
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-300 truncate font-medium">
                        {connectorName}
                      </div>
                      {connectorUuid ? (
                        <div className="flex items-center justify-between text-[11.5px] text-slate-400 tabular-nums bg-black/40 rounded-lg px-2 py-1 border border-white/5">
                          <span className="truncate max-w-[130px]" title={connectorUuid}>
                            UUID: {connectorUuid.slice(0, 8)}...{connectorUuid.slice(-4)}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(connectorUuid);
                              setCopiedUuid(true);
                              setTimeout(() => setCopiedUuid(false), 2000);
                            }}
                            className="inline-flex items-center gap-1 text-emerald-400 hover:text-emerald-300 cursor-pointer font-sans text-[10px] font-semibold px-1.5 py-0.5 rounded bg-white/10 hover:bg-white/20 transition-all"
                            title={t('kiosk.ready.copyIdTitle', 'Sao chép UUID để dán vào tìm kiếm hoặc kiểm tra')}
                          >
                            {copiedUuid ? (
                              <>
                                <IconCheck size={11} strokeWidth={2.4} aria-hidden />
                                {t('kiosk.ready.copiedId', 'Đã chép')}
                              </>
                            ) : (
                              t('kiosk.ready.copyId', 'Chép ID')
                            )}
                          </button>
                        </div>
                      ) : null}
                    </div>
                  </div>
                </div>

                {/* Right: Radial Countdown & Quick Actions */}
                <div className="flex flex-col items-center lg:items-start gap-4">
                  <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-md w-full sm:w-auto">
                    <RadialCountdown
                      totalSeconds={60}
                      remainingSeconds={remainingSeconds}
                      size={88}
                      strokeWidth={6}
                      onRefresh={onRefreshChallenge}
                    />
                    <div className="flex flex-col">
                      <span className="text-sm font-bold text-white">{t('kiosk.ready.validityTitle', 'Thời gian hiệu lực')}</span>
                      <span className="text-xs text-slate-400 leading-snug">{t('kiosk.ready.validityDesc', 'Tự động làm mới khi hết hạn')}</span>
                      <button
                        type="button"
                        onClick={onRefreshChallenge}
                        className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:text-emerald-300 transition-colors cursor-pointer"
                      >
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="23 4 23 10 17 10" />
                          <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
                        </svg>
                        {t('kiosk.ready.refreshNow', 'Làm mới mã ngay')}
                      </button>
                    </div>
                  </div>

                  {/* Token Status Badge */}
                  <div className="flex items-center gap-1.5 text-xs">
                    {remainingSeconds === 0 ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/30 text-xs font-semibold">
                        <span className="h-2 w-2 rounded-full bg-rose-400" />
                        {t('kiosk.ready.expiredBadge', 'Mã QR đã hết hạn - Hãy bấm tạo lại')}
                      </span>
                    ) : isRedisToken ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-xs font-semibold">
                        <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                        {t('kiosk.ready.redisValid', 'Mã hợp lệ từ Backend Redis')}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 text-xs font-semibold" title="Token cục bộ chưa lưu vào Redis">
                        <span className="h-2 w-2 rounded-full bg-amber-400" />
                        {t('kiosk.ready.localFallback', 'Mã cục bộ (Cần kết nối Backend)')}
                      </span>
                    )}
                  </div>

                  {/* Token Inspector & Copy Button (Helpful for test environment) */}
                  <div className="flex flex-col gap-1.5 w-full max-w-[280px]">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span>{t('kiosk.ready.challengeCode', 'Mã Challenge:')}</span>
                      {copied && <span className="text-emerald-400 font-bold">{t('kiosk.ready.copied', 'Đã sao chép!')}</span>}
                    </div>
                    <div className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs tabular-nums text-slate-300">
                      <span className="truncate flex-1">
                        {challengeToken || t('kiosk.ready.generating', 'Đang tạo token...')}
                      </span>
                      <button
                        type="button"
                        onClick={copyToken}
                        className="rounded-md bg-white/10 px-2 py-0.5 text-[11px] font-sans font-medium text-white hover:bg-white/20 transition-all cursor-pointer"
                        title="Sao chép để dán vào driver test"
                      >
                        {t('kiosk.ready.copy', 'Copy')}
                      </button>
                    </div>
                  </div>
                </div>

              </div>

              {/* 3 Step Visual Guidance Cards */}
              <div className="grid w-full grid-cols-1 md:grid-cols-3 gap-3.5 pt-3">
                <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-3.5 backdrop-blur-sm">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400 font-bold text-sm">
                    1
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white">{t('kiosk.ready.step1Title', 'Quét mã QR')}</h4>
                    <p className="text-[11px] text-slate-400">{t('kiosk.ready.step1Desc', 'Dùng app ChargeOps quét mã')}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-3.5 backdrop-blur-sm">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cyan-500/20 text-cyan-400 font-bold text-sm">
                    2
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white">{t('kiosk.ready.step2Title', 'Cắm súng sạc')}</h4>
                    <p className="text-[11px] text-slate-400">{t('kiosk.ready.step2Desc', 'Rút súng và cắm chặt vào xe')}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-3.5 backdrop-blur-sm">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-500/20 text-purple-400 font-bold text-sm">
                    3
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white">{t('kiosk.ready.step3Title', 'Tự động sạc')}</h4>
                    <p className="text-[11px] text-slate-400">{t('kiosk.ready.step3Desc', 'Theo dõi thông số trên màn hình')}</p>
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* STATE: CHECKED_IN (Driver Checked In Successfully) */}
          {screenState === 'CHECKED_IN' && (
            <div className="flex w-full flex-col items-center justify-center gap-6 py-6 text-center animate-fadeIn">
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-emerald-500/20 border-2 border-emerald-400 shadow-[0_0_30px_rgba(16,185,129,0.4)]">
                <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#10B981" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>

              <div>
                <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-3 py-1 text-xs font-semibold text-emerald-400 uppercase tracking-wider">
                  {t('kiosk.checkedIn.badge', 'Check-in hợp lệ · Driver Verified')}
                </span>
                <h2 className="mt-3 text-2xl sm:text-3xl font-bold text-white tracking-tight">
                  {t('kiosk.checkedIn.welcome', { name: driverName, defaultValue: `Xin chào, ${driverName}!` })}
                </h2>
                <p className="mt-1 tabular-nums text-xs text-slate-400">
                  {t('kiosk.checkedIn.bookingCodeLabel', 'Mã đặt chỗ:')} <span className="text-white font-semibold">{bookingCode}</span> · {t('kiosk.checkedIn.connectorLabel', 'Súng:')} <span className="text-emerald-400">{connectorCode}</span>
                </p>
              </div>

              <div className="max-w-[480px] rounded-2xl border border-white/15 bg-white/5 p-6 backdrop-blur-md">
                <div className="flex items-center justify-center gap-3 text-emerald-400 font-semibold text-sm">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
                    <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
                  </svg>
                  {t('kiosk.checkedIn.plugPrompt', 'Vui lòng cắm súng sạc vào cổng sạc của xe')}
                </div>
                <p className="mt-2 text-xs text-slate-400 leading-relaxed">
                  {t('kiosk.checkedIn.plugDesc', 'Sau khi cắm súng sạc, hệ thống sẽ tự động bắt đầu cấp nguồn sau 5 giây.')}
                </p>

                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => onStateChange('CHARGING')}
                    className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-6 py-2.5 text-xs font-bold text-white shadow-lg shadow-emerald-500/30 hover:bg-emerald-400 transition-all active:scale-95 cursor-pointer"
                  >
                    <IconBolt size={14} aria-hidden />
                    {t('kiosk.checkedIn.simulatePlugIn', 'Giả lập: Đã cắm súng sạc (Bắt đầu sạc)')}
                  </button>
                  <button
                    type="button"
                    onClick={() => onStateChange('AVAILABLE')}
                    className="rounded-full bg-white/10 px-4 py-2.5 text-xs font-medium text-slate-300 hover:bg-white/20 transition-all cursor-pointer"
                  >
                    {t('kiosk.checkedIn.cancelReturn', 'Hủy & Về màn hình chờ')}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STATE: CHARGING (Live Fast Charging Dashboard) */}
          {screenState === 'CHARGING' && (
            <div className="flex w-full flex-col gap-6 py-2 animate-fadeIn">
              
              {/* Charging Status Strip */}
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-5 py-3">
                <div className="flex items-center gap-3">
                  <div className="h-3 w-3 rounded-full bg-emerald-400 animate-ping" />
                  <span className="text-xs font-bold tracking-wide text-emerald-400 uppercase">
                    {t('kiosk.charging.badge', { type: connectorType, defaultValue: `Đang sạc nhanh DC · ${connectorType}` })}
                  </span>
                </div>
                <div className="tabular-nums text-xs text-slate-300">
                  {t('kiosk.charging.driverLabel', 'Tài xế:')} <strong className="text-white font-sans">{driverName}</strong> ({bookingCode})
                </div>
              </div>

              {/* Main Telemetry Gauges */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                
                {/* 1. Large Power Output Gauge */}
                <div className="md:col-span-2 flex flex-col justify-between rounded-2xl border border-white/10 bg-slate-900/80 p-6 backdrop-blur-xl">
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      {t('kiosk.charging.powerGauge', 'Công suất tức thời (Power)')}
                    </span>
                    <div className="mt-2 flex items-baseline gap-2">
                      <span className=" text-5xl font-bold tracking-tight text-emerald-400 tabular-nums">
                        {currentPower}
                      </span>
                      <span className="text-lg font-bold text-slate-300">kW</span>
                    </div>
                  </div>

                  {/* Animated Wave / Power pulse bar */}
                  <div className="mt-4 flex items-center gap-1.5 h-10 w-full overflow-hidden rounded-xl bg-black/40 px-3">
                    {Array.from({ length: 24 }).map((_, i) => (
                      <div
                        key={i}
                        className="flex-1 rounded-full bg-emerald-500/80 transition-all duration-300"
                        style={{
                          height: `${Math.max(20, Math.sin((chargingSeconds + i) * 0.5) * 80 + 20)}%`,
                          opacity: 0.4 + (i / 24) * 0.6,
                        }}
                      />
                    ))}
                  </div>
                  <div className="mt-2 flex items-center justify-between text-xs text-slate-400 tabular-nums">
                    <span>{t('kiosk.charging.voltage', 'Điện áp: 418 V')}</span>
                    <span>{t('kiosk.charging.current', { current: Math.round((currentPower * 1000) / 418), defaultValue: `Dòng điện: ${Math.round((currentPower * 1000) / 418)} A` })}</span>
                  </div>
                </div>

                {/* 2. Battery State of Charge (SoC) */}
                <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-slate-900/80 p-6 text-center backdrop-blur-xl">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    {t('kiosk.charging.batterySoc', 'Mức pin xe (SoC)')}
                  </span>
                  <div className="relative my-3 flex h-28 w-28 items-center justify-center">
                    <svg width="110" height="110" className="transform -rotate-90">
                      <circle cx="55" cy="55" r="45" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="8" />
                      <circle
                        cx="55"
                        cy="55"
                        r="45"
                        fill="none"
                        stroke="#10B981"
                        strokeWidth="8"
                        strokeDasharray={2 * Math.PI * 45}
                        strokeDashoffset={2 * Math.PI * 45 * (1 - Math.min(1, soc / 100))}
                        strokeLinecap="round"
                        className="transition-all duration-500"
                      />
                    </svg>
                    <span className="absolute text-2xl font-bold text-white tabular-nums">
                      {Math.round(soc)}%
                    </span>
                  </div>
                  <span className="text-xs text-slate-400">{t('kiosk.charging.targetSoc', 'Mục tiêu: 80%')}</span>
                </div>

                {/* 3. Energy & Duration Stats */}
                <div className="flex flex-col justify-between rounded-2xl border border-white/10 bg-slate-900/80 p-6 backdrop-blur-xl">
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      {t('kiosk.charging.energyDelivered', 'Điện năng tiêu thụ')}
                    </span>
                    <div className="mt-1 text-2xl font-bold text-white tabular-nums">
                      {deliveredKwh} <span className="text-xs text-slate-400 font-sans font-normal">kWh</span>
                    </div>
                  </div>

                  <div className="mt-3 border-t border-white/10 pt-3">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      {t('kiosk.charging.chargingDuration', 'Thời gian đã sạc')}
                    </span>
                    <div className="mt-1 text-xl font-bold text-cyan-400 tabular-nums">
                      {Math.floor(chargingSeconds / 60)
                        .toString()
                        .padStart(2, '0')}
                        :
                      {(chargingSeconds % 60).toString().padStart(2, '0')}
                    </div>
                  </div>

                  <div className="mt-3 border-t border-white/10 pt-3">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      {t('kiosk.charging.totalCost', 'Tổng chi phí')}
                    </span>
                    <div className="mt-1 text-base font-bold text-emerald-400 tabular-nums">
                      {formatVnd(estimatedCostVnd)}
                    </div>
                  </div>
                </div>

              </div>

              {/* Stop Charging Button */}
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => onStateChange('COMPLETED')}
                  className="rounded-full bg-rose-600/90 hover:bg-rose-500 px-6 py-2.5 text-xs font-bold text-white shadow-lg shadow-rose-600/30 transition-all active:scale-95 flex items-center gap-2 cursor-pointer"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                    <rect x="4" y="4" width="16" height="16" rx="2" />
                  </svg>
                  {t('kiosk.charging.stopSession', 'Kết thúc phiên sạc')}
                </button>
              </div>

            </div>
          )}

          {/* STATE: COMPLETED (Session Summary Receipt) */}
          {screenState === 'COMPLETED' && (
            <div className="flex w-full flex-col items-center justify-center gap-6 py-6 text-center animate-fadeIn">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-cyan-500/20 border-2 border-cyan-400 text-cyan-400 shadow-[0_0_25px_rgba(6,182,212,0.4)]">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>

              <div>
                <h2 className="text-2xl font-bold text-white tracking-tight">{t('kiosk.completed.title', 'Phiên Sạc Hoàn Tất')}</h2>
                <p className="text-xs text-slate-400 mt-1">{t('kiosk.completed.thankYou', 'Cảm ơn bạn đã sử dụng dịch vụ sạc ChargeOps!')}</p>
              </div>

              {/* Receipt Summary Card */}
              <div className="w-full max-w-[420px] rounded-2xl border border-white/15 bg-white/5 p-6 backdrop-blur-md text-left">
                <div className="space-y-3 tabular-nums text-xs">
                  <div className="flex justify-between border-b border-white/10 pb-2">
                    <span className="text-slate-400 font-sans">{t('kiosk.completed.bookingCodeLabel', 'Mã đặt chỗ:')}</span>
                    <span className="text-white font-bold">{bookingCode}</span>
                  </div>
                  <div className="flex justify-between border-b border-white/10 pb-2">
                    <span className="text-slate-400 font-sans">{t('kiosk.completed.totalEnergy', 'Tổng điện năng:')}</span>
                    <span className="text-emerald-400 font-bold tabular-nums">{deliveredKwh || 18.5} kWh</span>
                  </div>
                  <div className="flex justify-between border-b border-white/10 pb-2">
                    <span className="text-slate-400 font-sans">{t('kiosk.completed.chargingDuration', 'Thời gian sạc:')}</span>
                    <span className="text-white font-bold tabular-nums">{Math.max(1, Math.floor(chargingSeconds / 60))} {t('kiosk.completed.minutesUnit', 'phút')}</span>
                  </div>
                  <div className="flex justify-between pt-1 text-sm">
                    <span className="text-slate-300 font-sans font-bold">{t('kiosk.completed.totalCost', 'Tổng thanh toán:')}</span>
                    <span className="text-emerald-400 font-bold tabular-nums">{formatVnd(estimatedCostVnd || 71225)}</span>
                  </div>
                </div>

                <div className="mt-6 flex flex-col gap-3">
                  <div className="flex items-center justify-center gap-2 rounded-xl bg-amber-500/10 border border-amber-500/20 p-3 text-xs text-amber-300 text-center font-medium">
                    <IconAlertTriangle size={14} className="shrink-0" aria-hidden />
                    {t('kiosk.completed.unhookNotice', 'Vui lòng rút súng sạc và gác lại đúng vị trí trên trụ sạc.')}
                  </div>
                  <button
                    type="button"
                    onClick={() => onStateChange('AVAILABLE')}
                    className="w-full rounded-full bg-emerald-500 py-3 text-xs font-bold text-white hover:bg-emerald-400 transition-all active:scale-95 shadow-lg shadow-emerald-500/25 cursor-pointer"
                  >
                    {t('kiosk.completed.finishBtn', 'Hoàn tất & Về màn hình chờ')}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STATE: FAULTED / OFFLINE (Maintenance & Out of Order Screen) */}
          {(screenState === 'FAULTED' || screenState === 'OFFLINE') && (
            <div className="flex w-full flex-col items-center justify-center gap-6 py-12 text-center animate-fadeIn">
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-rose-500/20 border-2 border-rose-500 text-rose-500 shadow-[0_0_30px_rgba(244,63,94,0.4)]">
                <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
              </div>

              <div>
                <span className="rounded-full bg-rose-500/15 border border-rose-500/30 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-rose-400">
                  {screenState === 'FAULTED' ? t('kiosk.faulted.faultedBadge', 'Trụ sạc báo lỗi (Faulted)') : t('kiosk.faulted.offlineBadge', 'Tạm ngưng hoạt động (Offline)')}
                </span>
                <h2 className="mt-3 text-2xl sm:text-3xl font-bold text-white tracking-tight">
                  {t('kiosk.faulted.unavailableTitle', 'Cổng sạc tạm thời không khả dụng')}
                </h2>
                <p className="mt-1.5 text-xs text-slate-400 max-w-[480px] leading-relaxed">
                  {screenState === 'FAULTED'
                    ? t('kiosk.faulted.faultedDesc', 'Phát hiện sự cố kỹ thuật tại đầu nối CCS2. Kỹ thuật viên đang xử lý.')
                    : t('kiosk.faulted.offlineDesc', 'Cổng sạc đang trong lịch bảo trì định kỳ của trạm.')}
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-xs text-slate-300 tabular-nums">
                {t('kiosk.faulted.hotline', 'Hotline hỗ trợ 24/7:')} <strong className="text-white font-sans">1900 6868</strong>
              </div>

              <button
                type="button"
                onClick={() => onStateChange('AVAILABLE')}
                className="mt-2 rounded-full bg-white/10 hover:bg-white/20 px-6 py-2.5 text-xs font-medium text-white transition-all cursor-pointer"
              >
                {t('kiosk.faulted.restoreBtn', 'Khôi phục trạng thái sẵn sàng')}
              </button>
            </div>
          )}

        </main>

        {/* 3. Kiosk Bottom Footer */}
        <footer className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-300">{t('kiosk.footer.addressLabel', 'Địa chỉ trạm:')}</span>
            <span>{addressLine}</span>
          </div>
          <div className="flex items-center gap-3">
            <span>{t('kiosk.footer.fwVersion', 'Phiên bản FW: 2.4.0-release')}</span>
            <span className="text-white/20">·</span>
            <span>{t('kiosk.footer.statusLabel', 'Trạng thái:')} <strong className="text-emerald-400">{t('kiosk.footer.online', 'Trực tuyến')}</strong></span>
          </div>
        </footer>

      </div>
    </div>
  );
}
