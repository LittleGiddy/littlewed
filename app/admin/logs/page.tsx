'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity, AlertTriangle, CheckCircle2, Clock, Loader2, MessageCircle,
  Phone, RefreshCw, Search, ShieldAlert, XCircle,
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

interface LogGuest {
  id: string;
  name: string;
  phone: string;
  event: { id: string; name: string; tenant: { id: string; name: string; subdomain: string } };
}

interface LogEntry {
  id: string;
  type: string;
  status: string;
  error: string | null;
  rawData: unknown;
  createdAt: string;
  guest: LogGuest | null;
}

const STATUS_STYLE: Record<string, { label: string; tone: AppChipTone }> = {
  SENT: { label: 'Sent', tone: 'brand' },
  PENDING: { label: 'Pending', tone: 'warn' },
  DELIVERED: { label: 'Delivered', tone: 'success' },
  FAILED: { label: 'Failed', tone: 'danger' },
  REJECTED: { label: 'Rejected', tone: 'danger' },
};

const TYPE_STYLE: Record<string, { label: string; tone: AppChipTone; icon: 'wa' | 'sms' }> = {
  WHATSAPP: { label: 'WhatsApp', tone: 'brand', icon: 'wa' },
  SMS: { label: 'SMS', tone: 'neutral', icon: 'sms' },
};

export default function AdminLogsPage() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [filterStatus, setFilterStatus] = useState('');
  const [filterChannel, setFilterChannel] = useState('');
  const [summary, setSummary] = useState<Record<string, number>>({});
  const [failure24h, setFailure24h] = useState(0);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const loadedRef = useRef<Set<string>>(new Set());

  const failed = (summary.FAILED || 0) + (summary.REJECTED || 0);
  const delivered = summary.DELIVERED || 0;
  const sent = summary.SENT || 0;
  const pending = summary.PENDING || 0;

  const buildUrl = (cursor = '') => {
    const params = new URLSearchParams();
    if (filterStatus) params.set('status', filterStatus);
    if (filterChannel) params.set('channel', filterChannel);
    if (cursor) params.set('cursor', cursor);
    params.set('take', '50');
    return `/api/admin/message-logs?${params.toString()}`;
  };

  const load = useCallback(async (reset = true) => {
    if (reset) setLoading(true); else setLoadingMore(true);
    try {
      const res = await fetch(buildUrl(reset ? '' : (nextCursor || '')), { credentials: 'include' });
      if (!res.ok) throw new Error();
      const data = await res.json();
      const seen = new Set<string>(loadedRef.current);
      const fresh = (data.logs as LogEntry[]).filter((l) => {
        if (seen.has(l.id)) return false;
        seen.add(l.id);
        return true;
      });
      setLogs((prev) => (reset ? fresh : [...prev, ...fresh]));
      loadedRef.current = seen;
      setSummary(data.summary || {});
      setFailure24h(data.failure24h || 0);
      setNextCursor(data.nextCursor || null);
    } catch {
      toast.error(reset ? 'Failed to load message logs' : 'Failed to load more');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterStatus, filterChannel, nextCursor]);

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

  // Load only when filter changes
  useEffect(() => { applyFilters(); }, [filterStatus, filterChannel]);

  useEffect(() => {
    setLoading(true);
    load(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterStatus, filterChannel]);

  const statusBtn = (value: string, label: string, count: number | undefined, active: boolean) => (
    <button
      key={value || 'all'}
      onClick={() => setFilterStatus(value)}
      className={`inline-flex items-center gap-1.5 min-h-11 px-3 rounded-full text-xs font-semibold transition border ${
        active ? 'bg-brand text-white border-brand' : 'bg-white text-gray-600 border-gray-200 hover:border-brand/40 hover:text-brand'
      }`}
    >
      {label}
      {(count ?? 0) > 0 && <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${active ? 'bg-white/20' : 'bg-gray-100'}`}>{count}</span>}
    </button>
  );

  const cards = [
    { label: 'Failed (24h)', value: failure24h, icon: <ShieldAlert size={18} />, tone: 'danger' as const },
    { label: 'Total Failed', value: failed, icon: <XCircle size={18} />, tone: 'danger' as const },
    { label: 'Delivered', value: delivered, icon: <CheckCircle2 size={18} />, tone: 'success' as const },
    { label: 'Pending', value: pending, icon: <Clock size={18} />, tone: 'warn' as const },
    { label: 'Sent', value: sent, icon: <Activity size={18} />, tone: 'brand' as const },
  ];

  return (
    <div className="space-y-6">
      <AppPageHeader
        eyebrow="Monitoring"
        title="Message Logs"
        description="Track delivery and message failures across tenants to spot and fix issues."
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
              {failure24h} message{failure24h > 1 ? 's' : ''} failed in the last 24 hours
            </p>
            <p className="text-xs text-danger/80 mt-0.5">Review the failed logs below to identify problematic tenants, invalid numbers or API issues.</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 sm:gap-4">
        {cards.map((c) => (
          <AppStat key={c.label} label={c.label} value={c.value.toLocaleString()} icon={c.icon} tone={c.tone} />
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider mr-1">Status:</span>
        {statusBtn('', 'All', undefined, filterStatus === '')}
        {statusBtn('FAILED', 'Failed', summary.FAILED, filterStatus === 'FAILED')}
        {statusBtn('REJECTED', 'Rejected', summary.REJECTED, filterStatus === 'REJECTED')}
        {statusBtn('DELIVERED', 'Delivered', summary.DELIVERED, filterStatus === 'DELIVERED')}
        {statusBtn('PENDING', 'Pending', summary.PENDING, filterStatus === 'PENDING')}
        {statusBtn('SENT', 'Sent', summary.SENT, filterStatus === 'SENT')}
        <span className="w-px h-6 bg-gray-200 mx-1 hidden sm:block" />
        <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider mr-1">Channel:</span>
        {[
          { v: '', l: 'All' },
          { v: 'WHATSAPP', l: 'WhatsApp' },
          { v: 'SMS', l: 'SMS' },
        ].map((ch) => (
          <button
            key={ch.v}
            onClick={() => setFilterChannel(ch.v)}
            className={`inline-flex items-center min-h-11 px-3 rounded-full text-xs font-semibold transition border ${
              filterChannel === ch.v ? 'bg-brand text-white border-brand' : 'bg-white text-gray-600 border-gray-200 hover:border-brand/40 hover:text-brand'
            }`}
          >
            {ch.l}
          </button>
        ))}
      </div>

      <AppTableShell
        header={
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-[15px] font-semibold text-gray-900">Log entries</h2>
              <p className="text-xs text-gray-400 mt-0.5">Newest first</p>
            </div>
            <AppChip tone="brand">{logs.length} shown</AppChip>
          </div>
        }
      >
        <table className="w-full min-w-[860px] text-sm">
          <AppTableHead>
            <AppTableTh>Channel</AppTableTh>
            <AppTableTh>Status</AppTableTh>
            <AppTableTh>Tenant</AppTableTh>
            <AppTableTh>Guest</AppTableTh>
            <AppTableTh>Error</AppTableTh>
            <AppTableTh align="right">Time</AppTableTh>
          </AppTableHead>
          <tbody className="divide-y divide-gray-50">
            {logs.map((log) => {
              const st = STATUS_STYLE[log.status] || { label: log.status, tone: 'neutral' as AppChipTone };
              const ty = TYPE_STYLE[log.type] || { label: log.type, tone: 'neutral' as AppChipTone, icon: 'sms' as const };
              return (
                <tr key={log.id} className="hover:bg-gray-50/60 align-top">
                  <AppTableTd>
                    <AppChip tone={ty.tone} icon={ty.icon === 'wa' ? <MessageCircle size={12} /> : <Phone size={12} />}>
                      {ty.label}
                    </AppChip>
                  </AppTableTd>
                  <AppTableTd>
                    <AppChip tone={st.tone}>
                      <span className="w-1.5 h-1.5 rounded-full bg-current" />
                      {st.label}
                    </AppChip>
                  </AppTableTd>
                  <AppTableTd>
                    {log.guest?.event?.tenant ? (
                      <div>
                        <p className="text-sm font-semibold text-gray-800">{log.guest.event.tenant.name}</p>
                        <p className="text-[11px] text-gray-400 font-mono">{log.guest.event.tenant.subdomain}</p>
                      </div>
                    ) : (
                      <span className="text-xs text-gray-400">-</span>
                    )}
                  </AppTableTd>
                  <AppTableTd>
                    {log.guest ? (
                      <div>
                        <p className="text-sm font-medium text-gray-800">{log.guest.name}</p>
                        <p className="text-[11px] text-gray-400 font-mono">{log.guest.phone}</p>
                        <p className="text-[11px] text-gray-400">{log.guest.event?.name}</p>
                      </div>
                    ) : (
                      <span className="text-xs text-gray-400">-</span>
                    )}
                  </AppTableTd>
                  <AppTableTd>
                    {log.error ? (
                      <p className={`text-xs ${log.status === 'FAILED' || log.status === 'REJECTED' ? 'text-danger' : 'text-gray-600'} break-words`}>{log.error}</p>
                    ) : (
                      <span className="text-xs text-gray-300">-</span>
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
                <td colSpan={6}>
                  <AppEmptyState
                    size="sm"
                    icon={<Search size={22} />}
                    title="No message logs match this filter"
                  />
                </td>
              </tr>
            )}
            {loading && (
              <tr>
                <td colSpan={6} className="px-4 sm:px-5 py-16 text-center">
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
    </div>
  );
}
