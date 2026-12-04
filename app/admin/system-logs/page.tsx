'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity, AlertTriangle, CheckCircle2, Loader2, RefreshCw,
  Search, ShieldAlert, Tag, XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  AppButton,
  AppChip,
  AppEmptyState,
  AppPageHeader,
  AppStat,
  AppTableShell,
  AppTableHead,
  AppTableTh,
  AppTableTd,
} from '@/components/ui';
import type { AppChipTone } from '@/components/ui';

interface SystemLogTenant {
  id: string;
  name: string;
  subdomain: string;
}

interface SystemLogEntry {
  id: string;
  type: string;
  level: string;
  message: string;
  details: unknown;
  createdAt: string;
  tenant: SystemLogTenant | null;
}

const LEVEL_STYLE: Record<string, { label: string; tone: AppChipTone }> = {
  ERROR: { label: 'Error', tone: 'danger' },
  WARN: { label: 'Warning', tone: 'warn' },
  INFO: { label: 'Info', tone: 'brand' },
};

const TYPE_STYLE: Record<string, { label: string; tone: AppChipTone }> = {
  card_generation: { label: 'Card Generation', tone: 'neutral' },
  send: { label: 'Send', tone: 'danger' },
  technical: { label: 'Technical', tone: 'neutral' },
};

export default function AdminSystemLogsPage() {
  const [logs, setLogs] = useState<SystemLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [filterType, setFilterType] = useState('');
  const [filterLevel, setFilterLevel] = useState('');
  const [summaries, setSummaries] = useState<Record<string, number>>({});
  const [failure24h, setFailure24h] = useState(0);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const loadedRef = useRef<Set<string>>(new Set());

  const failureCount =
    (summaries.card_generation || 0) + (summaries.send || 0) + (summaries.technical || 0);

  const buildUrl = (cursor = '') => {
    const params = new URLSearchParams();
    if (filterType) params.set('type', filterType);
    if (filterLevel) params.set('level', filterLevel);
    if (cursor) params.set('cursor', cursor);
    params.set('take', '50');
    return `/api/admin/system-logs?${params.toString()}`;
  };

  const load = useCallback(async (reset = true) => {
    if (reset) setLoading(true); else setLoadingMore(true);
    try {
      const res = await fetch(buildUrl(reset ? '' : (nextCursor || '')), { credentials: 'include' });
      if (!res.ok) throw new Error();
      const data = await res.json();
      const seen = new Set<string>(loadedRef.current);
      const fresh = (data.logs as SystemLogEntry[]).filter((l) => {
        if (seen.has(l.id)) return false;
        seen.add(l.id);
        return true;
      });
      setLogs((prev) => (reset ? fresh : [...prev, ...fresh]));
      loadedRef.current = seen;
      setSummaries(data.summaries || {});
      setFailure24h(data.failure24h || 0);
      setNextCursor(data.nextCursor || null);
    } catch {
      toast.error(reset ? 'Failed to load system logs' : 'Failed to load more');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterType, filterLevel, nextCursor]);

  const applyFilters = () => {
    setLogs([]);
    setNextCursor(null);
    loadedRef.current = new Set();
  };

  const refresh = () => {
    setLogs([]);
    setNextCursor(null);
    setLoading(true);
    load(true);
  };

  useEffect(() => { applyFilters(); }, [filterType, filterLevel]);

  useEffect(() => {
    setLoading(true);
    load(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterType, filterLevel]);

  const chip = (value: string, label: string, active: boolean, onClick: () => void, count?: number) => (
    <button
      key={value || label}
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 min-h-11 px-3 rounded-full text-xs font-semibold transition border ${
        active ? 'bg-brand text-white border-brand' : 'bg-white text-gray-600 border-gray-200 hover:border-brand/40 hover:text-brand'
      }`}
    >
      {label}
      {(count ?? 0) > 0 && <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${active ? 'bg-white/20' : 'bg-gray-100'}`}>{count}</span>}
    </button>
  );

  const cards = [
    { label: 'Failures (24h)', value: failure24h, icon: <ShieldAlert size={18} />, tone: 'danger' as const },
    { label: 'Card Generation', value: summaries.card_generation || 0, icon: <Tag size={18} />, tone: 'warn' as const },
    { label: 'Send Failures', value: summaries.send || 0, icon: <XCircle size={18} />, tone: 'danger' as const },
    { label: 'Total Failures', value: failureCount, icon: <AlertTriangle size={18} />, tone: 'danger' as const },
    { label: 'Total Logs', value: Object.values(summaries).reduce((a, b) => a + b, 0), icon: <Activity size={18} />, tone: 'info' as const },
  ];

  return (
    <div className="space-y-6">
      <AppPageHeader
        eyebrow="Monitoring"
        title="System Logs"
        description="Card generation and send failures across all tenants - for spotting technical issues."
        actions={
          <AppButton
            variant="outline"
            onClick={refresh}
            icon={<RefreshCw size={14} className={loading ? 'animate-spin' : ''} />}
          >
            Refresh
          </AppButton>
        }
      />

      {failure24h > 0 && (
        <div className="flex items-start gap-3 bg-danger-soft border border-danger-border rounded-card px-4 py-3">
          <AlertTriangle size={18} className="text-danger flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-danger">
              {failure24h} technical failure{failure24h > 1 ? 's' : ''} in the last 24 hours
            </p>
            <p className="text-xs text-danger/80 mt-0.5">Review the logs below to identify card generation problems, provider issues or affected tenants.</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 sm:gap-4">
        {cards.map((c) => (
          <AppStat key={c.label} label={c.label} value={c.value.toLocaleString()} icon={c.icon} tone={c.tone} />
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider mr-1">Type:</span>
        {chip('', 'All', filterType === '', () => setFilterType(''), Object.values(summaries).reduce((a, b) => a + b, 0))}
        {chip('card_generation', 'Card Generation', filterType === 'card_generation', () => setFilterType('card_generation'), summaries.card_generation)}
        {chip('send', 'Send', filterType === 'send', () => setFilterType('send'), summaries.send)}
        {chip('technical', 'Technical', filterType === 'technical', () => setFilterType('technical'), summaries.technical)}
        <span className="w-px h-6 bg-gray-200 mx-1 hidden sm:block" />
        <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider mr-1">Level:</span>
        {chip('', 'All', filterLevel === '', () => setFilterLevel(''))}
        {chip('ERROR', 'Error', filterLevel === 'ERROR', () => setFilterLevel('ERROR'))}
        {chip('WARN', 'Warning', filterLevel === 'WARN', () => setFilterLevel('WARN'))}
        {chip('INFO', 'Info', filterLevel === 'INFO', () => setFilterLevel('INFO'))}
      </div>

      <AppTableShell
        header={
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-[15px] font-semibold text-gray-900">Log entries</h2>
              <p className="text-xs text-gray-400 mt-0.5">Newest first</p>
            </div>
            <div className="flex items-center gap-2">
              {(summaries.card_generation || 0) > 0 && (
                <AppChip tone="neutral">{summaries.card_generation} card failures</AppChip>
              )}
              <AppChip tone="brand">{logs.length} shown</AppChip>
            </div>
          </div>
        }
      >
        <table className="w-full min-w-[780px] text-sm">
          <AppTableHead>
            <AppTableTh>Level</AppTableTh>
            <AppTableTh>Type</AppTableTh>
            <AppTableTh>Tenant</AppTableTh>
            <AppTableTh>Message</AppTableTh>
            <AppTableTh align="right">Time</AppTableTh>
          </AppTableHead>
          <tbody className="divide-y divide-gray-50">
            {logs.map((log) => {
              const lv = LEVEL_STYLE[log.level] || { label: log.level, tone: 'neutral' as AppChipTone };
              const ty = TYPE_STYLE[log.type] || { label: log.type, tone: 'neutral' as AppChipTone };
              return (
                <tr key={log.id} className="hover:bg-gray-50/60 align-top">
                  <AppTableTd>
                    <AppChip tone={lv.tone}>
                      <span className="w-1.5 h-1.5 rounded-full bg-current" />
                      {lv.label}
                    </AppChip>
                  </AppTableTd>
                  <AppTableTd>
                    <AppChip tone={ty.tone}>{ty.label}</AppChip>
                  </AppTableTd>
                  <AppTableTd>
                    {log.tenant ? (
                      <div>
                        <p className="text-sm font-semibold text-gray-800">{log.tenant.name}</p>
                        <p className="text-[11px] text-gray-400 font-mono">{log.tenant.subdomain}</p>
                      </div>
                    ) : (
                      <span className="text-xs text-gray-400">-</span>
                    )}
                  </AppTableTd>
                  <AppTableTd>
                    <p className={`text-xs ${log.level === 'ERROR' ? 'text-danger' : log.level === 'WARN' ? 'text-warn' : 'text-gray-600'} break-words`}>
                      {log.message}
                    </p>
                    {(log.details !== undefined && log.details !== null) && (
                      <pre className="mt-1 text-[10px] text-gray-400 font-mono whitespace-pre-wrap max-w-md overflow-hidden">
                        {typeof log.details === 'string' ? log.details : JSON.stringify(log.details)}
                      </pre>
                    )}
                  </AppTableTd>
                  <AppTableTd align="right">
                    <span className="text-xs text-gray-500 whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString()}
                    </span>
                  </AppTableTd>
                </tr>
              );
            })}
            {!loading && logs.length === 0 && (
              <tr>
                <td colSpan={5}>
                  <AppEmptyState
                    size="sm"
                    icon={<Search size={22} />}
                    title="No system logs match this filter"
                  />
                </td>
              </tr>
            )}
            {loading && (
              <tr>
                <td colSpan={5} className="px-4 sm:px-5 py-16 text-center">
                  <div className="inline-flex items-center gap-2 text-gray-400">
                    <Loader2 size={18} className="animate-spin" />
                    <span className="text-sm font-medium">Loading logs...</span>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
        {nextCursor && !loading ? (
          <div className="px-4 sm:px-5 py-3 border-t border-gray-100 flex justify-center">
            <AppButton
              variant="outline"
              onClick={() => load(false)}
              disabled={loadingMore}
              loading={loadingMore}
              icon={<RefreshCw size={14} />}
            >
              Load more
            </AppButton>
          </div>
        ) : null}
      </AppTableShell>

      <div className="flex items-start gap-2 text-xs text-gray-400">
        <CheckCircle2 size={14} className="text-gray-300 flex-shrink-0 mt-0.5" />
        <p>
          System logs capture card generation and send failures that don&apos;t reach Message Logs.
          Message delivery failures (per provider callback) are tracked separately under Message Logs.
        </p>
      </div>
    </div>
  );
}
