import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useApi, type OwnerAiAgentPrompt, type OwnerAiAgentTool } from '@chargeops/api';
import {
  Banner,
  Card,
  IconCheck,
  IconChevronDown,
  IconCopy,
  IconLock,
  IconX,
  PageHeader,
  SegmentedControl,
  Select,
  Skeleton,
  type SelectOption,
} from '@chargeops/ui';

const MCP_URL = import.meta.env.VITE_OWNER_MCP_URL?.trim() ?? '';
const OAUTH_CLIENT_ID = import.meta.env.VITE_OWNER_MCP_OAUTH_CLIENT_ID?.trim() ?? '';
const MCP_ENABLED = import.meta.env.VITE_OWNER_MCP_ENABLED?.trim().toLowerCase() === 'true';

type Provider = 'claude' | 'codex';
type StepId = 'add' | 'login' | 'verify';

const DOCS_URL: Record<Provider, string> = {
  claude: 'https://code.claude.com/docs/en/mcp',
  codex: 'https://developers.openai.com/codex/mcp/',
};

const QUESTIONS = [
  { id: 'q1', category: 'briefing' },
  { id: 'q2', category: 'equipment' },
  { id: 'q3', category: 'station' },
  { id: 'q4', category: 'trend' },
  { id: 'q5', category: 'maintenance' },
] as const;

/** Reading order for owners: overview, then stations, then drill-down. Unknown tools keep server order at the end. */
const TOOL_ORDER = [
  'get_owner_operations_summary',
  'list_owner_stations',
  'get_owner_station_detail',
  'list_owner_equipment_attention',
  'get_owner_activity',
];

function sortTools(tools: OwnerAiAgentTool[]): OwnerAiAgentTool[] {
  const rank = (name: string) => {
    const index = TOOL_ORDER.indexOf(name);
    return index === -1 ? TOOL_ORDER.length : index;
  };
  return [...tools].sort((a, b) => rank(a.name) - rank(b.name));
}

const FOCUS_RING ='focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-owner/40';

function isMcpEndpoint(value: string) {
  try {
    const url = new URL(value);
    const isLocalDevelopmentEndpoint =
      import.meta.env.DEV &&
      url.protocol === 'http:' &&
      (url.hostname === 'localhost' || url.hostname === '127.0.0.1');

    return (
      (url.protocol === 'https:' || isLocalDevelopmentEndpoint) &&
      url.pathname.replace(/\/+$/, '') === '/mcp' &&
      !url.username &&
      !url.password &&
      !url.search &&
      !url.hash
    );
  } catch {
    return false;
  }
}

function connectionCommands(provider: Provider): Record<StepId, string> {
  if (provider === 'codex') {
    return {
      add: 'codex mcp add chargeops --url ' + MCP_URL + ' --oauth-client-id ' + OAUTH_CLIENT_ID,
      login: 'codex mcp login chargeops',
      verify: 'codex mcp list',
    };
  }
  return {
    add:
      'claude mcp add --transport http --client-id ' +
      OAUTH_CLIENT_ID +
      ' --callback-port 8766 chargeops ' +
      MCP_URL,
    login: 'claude mcp login chargeops',
    verify: 'claude mcp get chargeops',
  };
}

function useCopy() {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = useCallback(async (key: string, text: string) => {
    setFailed(false);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      setFailed(true);
    }
  }, []);

  return { copiedKey, failed, copy };
}

function CopyButton({
  copied,
  disabled,
  onCopy,
  label,
  doneLabel,
  tone = 'light',
}: {
  copied: boolean;
  disabled?: boolean;
  onCopy: () => void;
  label: string;
  doneLabel: string;
  tone?: 'light' | 'dark';
}) {
  const style =
    tone === 'dark'
      ? 'text-white/85 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50'
      : 'border border-line bg-surface text-ink hover:bg-canvas disabled:cursor-not-allowed disabled:text-muted ' +
        FOCUS_RING;
  return (
    <button
      type="button"
      onClick={onCopy}
      disabled={disabled}
      className={'inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-semibold transition-colors ' + style}
    >
      {copied ? <IconCheck size={14} /> : <IconCopy size={14} />}
      <span aria-live="polite">{copied ? doneLabel : label}</span>
    </button>
  );
}

function SectionHeading({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div>
      <h2 className="text-[16px] font-semibold text-ink">{title}</h2>
      {subtitle && <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-muted">{subtitle}</p>}
    </div>
  );
}

export function OwnerAgentsSetup() {
  const { t, i18n } = useTranslation('owner');
  const api = useApi();
  const { copiedKey, failed, copy } = useCopy();
  const [provider, setProvider] = useState<Provider>('claude');
  const [stationCode, setStationCode] = useState('');
  const ready = MCP_ENABLED && isMcpEndpoint(MCP_URL) && /^[A-Za-z0-9._-]+$/.test(OAUTH_CLIENT_ID);
  const commands = connectionCommands(provider);

  const stations = useQuery({
    queryKey: ['owner-agents', 'stations'],
    queryFn: async () => {
      const response = (await api.stations.mine({ pageNo: 1, pageSize: 100 })) as any;
      const items: any[] = Array.isArray(response) ? response : response?.items ?? [];
      return items.filter((station) => station?.stationCode);
    },
  });
  // Poll only while waiting for the first connection so step 3 confirms itself; stop once connected.
  const connection = useQuery({
    queryKey: ['owner-agents', 'connection'],
    queryFn: () => api.aiAgents.connection(),
    refetchInterval: (query) => (ready && !query.state.data?.lastInitializedAt ? 10_000 : false),
  });
  const lastConnected = connection.data?.lastInitializedAt ?? null;
  const connectedAt = lastConnected
    ? new Intl.DateTimeFormat(i18n.language.startsWith('en') ? 'en-US' : 'vi-VN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(lastConnected))
    : null;
  const showConnection = Boolean(lastConnected) || (ready && connection.isSuccess);

  const catalog = useQuery({
    queryKey: ['owner-agents', 'catalog'],
    queryFn: () => api.aiAgents.catalog(),
    staleTime: 5 * 60 * 1000,
  });

  const stationOptions = useMemo<SelectOption[]>(
    () =>
      (stations.data ?? []).map((station: any) => ({
        value: station.stationCode as string,
        label: station.name + ' · ' + station.stationCode,
      })),
    [stations.data],
  );
  const activeCode = stationCode || stationOptions[0]?.value || t('agents.ask.stationPlaceholder');

  const steps: StepId[] = ['add', 'login', 'verify'];

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title={t('agents.title')} subtitle={t('agents.subtitle')} />

      {!ready && (
        <div className="[&>div]:mb-0">
          <Banner
            status="warning"
            title={t('agents.notReadyTitle')}
            description={t('agents.notReadyDescription')}
          />
        </div>
      )}

      {showConnection && (
        <div
          role="status"
          className={
            'border-l-2 py-0.5 pl-4 ' + (lastConnected ? 'border-owner-deep' : 'border-line')
          }
        >
          <p className="text-[14px] font-semibold text-ink">
            {lastConnected
              ? t('agents.status.connectedTitle') + ' · ' + t('agents.status.connectedAt', { time: connectedAt })
              : t('agents.status.pendingTitle')}
          </p>
          <p className="mt-0.5 max-w-2xl text-[13px] leading-relaxed text-muted">
            {lastConnected ? t('agents.status.connectedNote') : t('agents.status.pendingNote')}
          </p>
        </div>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Card className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline p-4 sm:p-5">
            <div>
              <h2 className="text-[16px] font-semibold text-ink">{t('agents.connect.title')}</h2>
              <p className="mt-1 text-[13px] text-muted">{t('agents.connect.subtitle')}</p>
            </div>
            <div role="group" aria-label={t('agents.connect.providerLabel')}>
              <SegmentedControl
                accent="owner"
                active={provider}
                onChange={setProvider}
                segments={[
                  { key: 'claude', label: 'Claude Code' },
                  { key: 'codex', label: 'Codex' },
                ]}
              />
            </div>
          </div>

          <ol className="p-4 sm:p-5">
            {steps.map((step, index) => {
              const last = index === steps.length - 1;
              const key = provider + ':' + step;
              return (
                <li
                  key={step}
                  className={
                    'relative grid grid-cols-[28px_minmax(0,1fr)] gap-x-3 ' +
                    (last
                      ? ''
                      : 'pb-6 after:absolute after:bottom-0 after:left-[13.5px] after:top-8 after:w-px after:bg-hairline')
                  }
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-owner-soft text-[12px] font-semibold text-owner-deep">
                    {lastConnected ? <IconCheck size={14} /> : index + 1}
                  </span>
                  <div className="min-w-0 pt-0.5">
                    <h3 className="text-[14px] font-semibold text-ink">{t('agents.connect.steps.' + step + '.title')}</h3>
                    <p className="mt-1 text-[13px] leading-relaxed text-body">
                      {t('agents.connect.steps.' + step + '.body')}
                    </p>
                    {ready && (
                      <div className="mt-3 flex flex-col gap-1 rounded-xl bg-night py-2.5 pl-3.5 pr-2.5 sm:flex-row sm:items-start sm:gap-2">
                        <pre className="min-w-0 flex-1 overflow-x-auto whitespace-pre-wrap py-1 font-mono text-[12.5px] leading-relaxed text-white [overflow-wrap:anywhere]">
                          {commands[step]}
                        </pre>
                        <div className="self-end sm:self-auto">
                          <CopyButton
                            tone="dark"
                            copied={copiedKey === key}
                            onCopy={() => void copy(key, commands[step])}
                            label={t('agents.connect.copy')}
                            doneLabel={t('agents.connect.copied')}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>

          {!ready && (
            <p className="mx-4 mb-4 rounded-lg bg-canvas px-3.5 py-3 text-[13px] text-muted sm:mx-5 sm:mb-5">
              {t('agents.connect.placeholder')}
            </p>
          )}
          {failed && (
            <p role="status" className="mx-4 mb-4 text-[13px] text-bad sm:mx-5">
              {t('agents.connect.copyFailed')}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-hairline px-4 py-3.5 sm:px-5">
            <span className="text-[12.5px] text-muted">{t('agents.connect.providerNote.' + provider)}</span>
            <a
              href={DOCS_URL[provider]}
              target="_blank"
              rel="noreferrer"
              className={'rounded text-[12.5px] font-semibold text-owner-deep underline underline-offset-2 ' + FOCUS_RING}
            >
              {t('agents.connect.docs.' + provider)}
            </a>
          </div>
        </Card>

        <Card className="p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-owner-soft text-owner-deep">
                <IconLock size={16} />
              </span>
              <h2 className="text-[15px] font-semibold text-ink">{t('agents.scope.title')}</h2>
            </div>
            <span className="rounded-full bg-owner-soft px-2.5 py-0.5 text-[11.5px] font-semibold text-owner-deep">
              {t('agents.scope.readOnly')}
            </span>
          </div>

          <h3 className="mt-5 text-[12px] font-semibold text-muted">{t('agents.scope.canTitle')}</h3>
          <ul className="mt-2.5 space-y-2.5">
            {(['c1', 'c2', 'c3', 'c4'] as const).map((item) => (
              <li key={item} className="flex gap-2.5 text-[13px] leading-relaxed text-body">
                <IconCheck size={15} className="mt-[3px] shrink-0 text-owner-deep" />
                <span>{t('agents.scope.can.' + item)}</span>
              </li>
            ))}
          </ul>

          <h3 className="mt-5 border-t border-hairline pt-5 text-[12px] font-semibold text-muted">
            {t('agents.scope.cannotTitle')}
          </h3>
          <ul className="mt-2.5 space-y-2.5">
            {(['n1', 'n2', 'n3', 'n4'] as const).map((item) => (
              <li key={item} className="flex gap-2.5 text-[13px] leading-relaxed text-body">
                <IconX size={15} className="mt-[3px] shrink-0 text-muted" />
                <span>{t('agents.scope.cannot.' + item)}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHeading title={t('agents.ask.title')} subtitle={t('agents.ask.subtitle')} />
          {stationOptions.length > 0 && (
            <label className="flex w-full flex-col gap-1.5 sm:w-72">
              <span className="text-[12px] font-medium text-muted">{t('agents.ask.stationLabel')}</span>
              <Select
                accent="owner"
                value={stationCode || stationOptions[0].value}
                onChange={setStationCode}
                options={stationOptions}
                searchable={stationOptions.length > 6}
                aria-label={t('agents.ask.stationLabel')}
              />
            </label>
          )}
        </div>
        <ul className="divide-y divide-hairline rounded-card border border-line bg-surface">
          {QUESTIONS.map((question) => {
            const text = t('agents.ask.questions.' + question.id, { code: activeCode });
            const key = 'ask:' + question.id;
            return (
              <li key={question.id} className="flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-start sm:gap-4">
                <span className="w-24 shrink-0 text-[12px] font-medium text-muted sm:pt-[3px]">
                  {t('agents.ask.categories.' + question.category)}
                </span>
                <p className="min-w-0 flex-1 text-[14px] leading-relaxed text-ink">{text}</p>
                <CopyButton
                  copied={copiedKey === key}
                  onCopy={() => void copy(key, text)}
                  label={t('agents.connect.copy')}
                  doneLabel={t('agents.connect.copied')}
                />
              </li>
            );
          })}
        </ul>
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading title={t('agents.tools.title')} subtitle={t('agents.tools.subtitle')} />
        {catalog.isLoading && (
          <div className="space-y-px overflow-hidden rounded-card border border-line">
            {[0, 1, 2].map((row) => (
              <div key={row} className="space-y-2 bg-surface px-4 py-4">
                <Skeleton className="h-4 w-48" />
                <Skeleton className="h-3.5 w-full max-w-lg" />
              </div>
            ))}
          </div>
        )}
        {catalog.isError && (
          <div className="flex items-center gap-3 rounded-card border border-line bg-surface px-4 py-3.5 text-[13px] text-body">
            <span>{t('agents.tools.loadError')}</span>
            <button
              type="button"
              onClick={() => void catalog.refetch()}
              className={'rounded text-[13px] font-semibold text-owner-deep underline underline-offset-2 ' + FOCUS_RING}
            >
              {t('agents.tools.retry')}
            </button>
          </div>
        )}
        {catalog.data && (
          <>
            <ul className="divide-y divide-hairline rounded-card border border-line bg-surface">
              {sortTools(catalog.data.tools).map((tool) => (
                <ToolRow key={tool.name} tool={tool} />
              ))}
            </ul>

            {catalog.data.prompts.length > 0 && (
              <div className="mt-2 flex flex-col gap-3">
                <div>
                  <h3 className="text-[14px] font-semibold text-ink">{t('agents.tools.promptsTitle')}</h3>
                  <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-muted">
                    {t('agents.tools.promptsHint')}
                  </p>
                </div>
                <ul className="divide-y divide-hairline rounded-card border border-line bg-surface">
                  {catalog.data.prompts.map((prompt) => (
                    <PromptRow
                      key={prompt.name}
                      prompt={prompt}
                      provider={provider}
                      stationCode={activeCode}
                      copied={copiedKey === 'prompt:' + prompt.name}
                      onCopy={(text) => void copy('prompt:' + prompt.name, text)}
                    />
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading title={t('agents.help.title')} />
        <div className="divide-y divide-hairline rounded-card border border-line bg-surface">
          {(['auth', 'forbidden', 'rate', 'stale', 'unknownStation'] as const).map((item) => (
            <details key={item} className="group">
              <summary
                className={
                  'flex cursor-pointer list-none items-center justify-between gap-3 rounded-card px-4 py-3.5 text-[14px] font-medium text-ink marker:hidden [&::-webkit-details-marker]:hidden ' +
                  FOCUS_RING
                }
              >
                {t('agents.help.items.' + item + '.q')}
                <IconChevronDown
                  size={16}
                  className="shrink-0 text-muted transition-transform duration-150 group-open:rotate-180"
                />
              </summary>
              <p className="max-w-3xl px-4 pb-4 text-[13px] leading-relaxed text-body">
                {t('agents.help.items.' + item + '.a')}
              </p>
            </details>
          ))}
        </div>
      </section>

      <p className="max-w-3xl text-[12.5px] leading-relaxed text-muted">{t('agents.connectionNote')}</p>
    </div>
  );
}

function ToolRow({ tool }: { tool: OwnerAiAgentTool }) {
  const { t } = useTranslation('owner');
  const base = 'agents.tools.items.' + tool.name;
  return (
    <li className="px-4 py-3.5">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <div className="flex items-center gap-2.5">
          <h3 className="text-[14px] font-semibold text-ink">{t(base + '.title', { defaultValue: tool.name })}</h3>
          {!tool.readOnly && (
            <span className="rounded-full bg-warn-soft px-2 py-0.5 text-[11px] font-semibold text-warn-deep">
              {t('agents.tools.writes')}
            </span>
          )}
        </div>
        <code className="font-mono text-[11.5px] text-muted">{tool.name}</code>
      </div>
      <p className="mt-1 max-w-3xl text-[13px] leading-relaxed text-body">{t(base + '.description', { defaultValue: '' })}</p>
      <p className="mt-1 text-[12.5px] text-muted">{t(base + '.limit', { defaultValue: '' })}</p>
      <p className="mt-2 text-[12.5px] text-muted">
        {tool.arguments.length === 0 ? (
          t('agents.tools.none')
        ) : (
          <>
            {t('agents.tools.arguments')}:{' '}
            {tool.arguments.map((arg, index) => (
              <span key={arg.name}>
                {index > 0 && ' · '}
                <code className="font-mono text-[12px] text-body">{arg.name}</code>{' '}
                ({arg.required ? t('agents.tools.required') : t('agents.tools.optional')})
              </span>
            ))}
          </>
        )}
      </p>
    </li>
  );
}

function PromptRow({
  prompt,
  provider,
  stationCode,
  copied,
  onCopy,
}: {
  prompt: OwnerAiAgentPrompt;
  provider: Provider;
  stationCode: string;
  copied: boolean;
  onCopy: (text: string) => void;
}) {
  const { t } = useTranslation('owner');
  const base = 'agents.tools.prompts.' + prompt.name;
  const slash =
    '/mcp__chargeops__' +
    prompt.name +
    prompt.arguments.map((arg) => ' ' + (arg.name === 'stationCode' ? stationCode : '<' + arg.name + '>')).join('');
  return (
    <li className="flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
      <div className="min-w-0">
        <h4 className="text-[14px] font-semibold text-ink">{t(base + '.title', { defaultValue: prompt.name })}</h4>
        <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-body">{t(base + '.description', { defaultValue: '' })}</p>
      </div>
      {provider === 'claude' && (
        <div className="flex min-w-0 shrink-0 items-center gap-2">
          <code className="min-w-0 break-all rounded-md bg-canvas px-2 py-1 font-mono text-[11.5px] text-body">{slash}</code>
          <CopyButton
            copied={copied}
            onCopy={() => onCopy(slash)}
            label={t('agents.connect.copy')}
            doneLabel={t('agents.connect.copied')}
          />
        </div>
      )}
    </li>
  );
}
