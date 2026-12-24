'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  BellOff, CheckCircle, XCircle, Info, AlertTriangle,
  CheckCheck, Trash2, RefreshCw, ChevronRight,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  AppButton,
  AppCard,
  AppChip,
  AppEmptyState,
  AppPageHeader,
  AppSegmentedControl,
  AppSkeletonList,
} from '@/components/ui';

interface Notification {
  id: string;
  title: string;
  message: string | null;
  type: string;
  isRead: boolean;
  link: string | null;
  createdAt: string;
}

const TYPE_STYLE: Record<string, { icon: 'success' | 'warning' | 'alert' | 'info'; cls: string; bg: string }> = {
  success: { icon: 'success', cls: 'text-success', bg: 'bg-success-soft' },
  warning: { icon: 'warning', cls: 'text-warn', bg: 'bg-warn-soft' },
  alert: { icon: 'alert', cls: 'text-danger', bg: 'bg-danger-soft' },
  CREDIT_GRANTED: { icon: 'success', cls: 'text-brand', bg: 'bg-brand-soft' },
  CREDIT_REQUEST: { icon: 'warning', cls: 'text-warn', bg: 'bg-warn-soft' },
  CREDIT_REJECTED: { icon: 'alert', cls: 'text-danger', bg: 'bg-danger-soft' },
  GUEST_EDIT_REQUEST: { icon: 'warning', cls: 'text-warn', bg: 'bg-warn-soft' },
  info: { icon: 'info', cls: 'text-brand', bg: 'bg-brand-soft' },
};

function TypeIcon({ type }: { type: string }) {
  const st = TYPE_STYLE[type]?.icon || 'info';
  switch (st) {
    case 'success': return <CheckCircle size={16} />;
    case 'warning': return <AlertTriangle size={16} />;
    case 'alert': return <XCircle size={16} />;
    default: return <Info size={16} />;
  }
}

export default function NotificationsPage() {
  const router = useRouter();
  const [all, setAll] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'all' | 'unread'>('all');

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch('/api/notifications?all=1', { credentials: 'include' });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setAll(data.notifications || []);
    } catch {
      toast.error('Failed to load notifications');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  const unread = all.filter((n) => !n.isRead);
  const list = tab === 'unread' ? unread : all;

  const refresh = () => {
    setLoading(true);
    void fetchData();
  };

  const markRead = async (n: Notification) => {
    if (n.isRead) return;
    try {
      await fetch(`/api/notifications/${n.id}/read`, { method: 'PATCH', credentials: 'include' });
      setAll((prev) => prev.map((x) => (x.id === n.id ? { ...x, isRead: true } : x)));
    } catch { /* ignore */ }
  };

  const open = (n: Notification) => {
    void markRead(n);
    if (n.link) router.push(n.link);
  };

  const markAllRead = async () => {
    try {
      await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ all: true }),
        credentials: 'include',
      });
      setAll((prev) => prev.map((x) => ({ ...x, isRead: true })));
      toast.success('All notifications marked as read');
    } catch {
      toast.error('Failed to update notifications');
    }
  };

  const clearRead = async () => {
    try {
      await fetch('/api/notifications', { method: 'DELETE', credentials: 'include' });
      setAll((prev) => prev.filter((x) => !x.isRead));
      toast.success('Cleared read notifications');
    } catch {
      toast.error('Failed to clear notifications');
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-5">
      <AppPageHeader
        eyebrow="Inbox"
        title="Notifications"
        description="All your updates in one place."
        actions={
          <>
            <AppButton
              variant="outline"
              size="sm"
              icon={<RefreshCw size={14} className={loading ? 'animate-spin' : ''} />}
              onClick={refresh}
            >
              Refresh
            </AppButton>
            {unread.length > 0 && (
              <AppButton
                variant="secondary"
                size="sm"
                icon={<CheckCheck size={14} />}
                onClick={() => void markAllRead()}
              >
                Mark all read
              </AppButton>
            )}
            {all.some((n) => n.isRead) && (
              <AppButton
                variant="outline"
                size="sm"
                icon={<Trash2 size={14} />}
                onClick={() => void clearRead()}
                className="hover:text-danger hover:border-danger-border"
              >
                Clear read
              </AppButton>
            )}
          </>
        }
      />

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <AppSegmentedControl
          label="Filter notifications"
          value={tab}
          onChange={setTab}
          fullWidth={false}
          className="w-full sm:w-72"
          options={[
            { value: 'all', label: 'All', badge: all.length },
            { value: 'unread', label: 'Unread', badge: unread.length },
          ]}
        />
        {unread.length > 0 ? <AppChip tone="brand">{unread.length} new</AppChip> : null}
      </div>

      {loading ? (
        <AppSkeletonList count={4} />
      ) : list.length === 0 ? (
        <AppCard padded={false}>
          <AppEmptyState
            icon={<BellOff size={24} />}
            title="All caught up"
            description={`No ${tab === 'unread' ? 'unread ' : ''}notifications right now.`}
          />
        </AppCard>
      ) : (
        <AppCard padded={false} className="overflow-hidden divide-y divide-gray-100">
          {list.map((n) => {
            const st = TYPE_STYLE[n.type] || TYPE_STYLE.info;
            return (
              <button
                key={n.id}
                type="button"
                onClick={() => open(n)}
                className={`w-full text-left px-4 sm:px-5 py-4 flex items-start gap-3.5 transition-colors duration-150 focus-visible:bg-brand-50 ${
                  n.isRead ? 'bg-white hover:bg-gray-50' : 'bg-brand-50/40 hover:bg-brand-50'
                }`}
              >
                <span className={`w-10 h-10 rounded-tap shrink-0 mt-0.5 flex items-center justify-center ${st.bg} ${st.cls}`}>
                  <TypeIcon type={n.type} />
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <p className={`text-sm leading-snug ${n.isRead ? 'text-gray-700 font-medium' : 'text-gray-900 font-bold'}`}>
                      {n.title}
                    </p>
                    {!n.isRead && <span className="w-2 h-2 rounded-full bg-brand shrink-0 mt-1.5" aria-label="Unread" />}
                  </div>
                  {n.message && <p className="text-[13px] text-gray-500 mt-1 leading-relaxed">{n.message}</p>}
                  <p className="text-[11px] text-gray-400 mt-1.5">{new Date(n.createdAt).toLocaleString()}</p>
                </div>
                {n.link && <ChevronRight size={16} className="text-gray-300 shrink-0 mt-3" />}
              </button>
            );
          })}
        </AppCard>
      )}
    </div>
  );
}
