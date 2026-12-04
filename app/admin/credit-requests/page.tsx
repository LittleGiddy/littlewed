'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import {
  Coins, CheckCircle, XCircle, Clock, Building2,
  RefreshCw,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  AppButton,
  AppCard,
  AppChip,
  AppEmptyState,
  AppInput,
  AppPageHeader,
  AppStat,
} from '@/components/ui';
import type { AppChipTone } from '@/components/ui';

interface CreditRequest {
  id: string;
  tenantId: string;
  userId: string;
  requestedCredits: number;
  amountTZS: number;
  reason: string | null;
  status: string;
  reviewedBy: string | null;
  reviewedAt: string | null;
  grantedCredits: number | null;
  createdAt: string;
  tenant: { id: string; name: string; subdomain: string };
}

interface Summary {
  status: string;
  _count: { id: number };
  _sum: { requestedCredits: number | null };
}

export default function CreditRequestsPage() {
  const { data: session, status: sessionStatus } = useSession();
  const router = useRouter();
  const [requests, setRequests] = useState<CreditRequest[]>([]);
  const [summary, setSummary] = useState<Summary[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('PENDING');
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [grantAmounts, setGrantAmounts] = useState<Record<string, string>>({});

  useEffect(() => {
    if (sessionStatus === 'loading') return;
    if (!session || (session.user as any)?.role !== 'SUPER_ADMIN') {
      router.push('/login');
    }
  }, [session, sessionStatus, router]);

  const loadRequests = async () => {
    setLoading(true);
    try {
      const url = filter === 'ALL'
        ? '/api/admin/credit-requests'
        : `/api/admin/credit-requests?status=${filter}`;
      const res = await fetch(url, { credentials: 'include' });
      const data = await res.json();
      setRequests(data.requests || []);
      setSummary(data.summary || []);
    } catch {
      toast.error('Failed to load credit requests');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadRequests(); }, [filter]);

  const handleAction = async (requestId: string, action: 'approve' | 'reject') => {
    setProcessingId(requestId);
    try {
      const grantedCredits = action === 'approve'
        ? parseInt(grantAmounts[requestId] || '0', 10) || undefined
        : undefined;

      const res = await fetch('/api/admin/credits/grant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ requestId, action, grantedCredits }),
      });
      const data = await res.json();

      if (res.ok) {
        toast.success(action === 'approve'
          ? `Granted ${grantedCredits || 'requested'} credits`
          : 'Request rejected');
        loadRequests();
      } else {
        toast.error(data.error || 'Failed to process');
      }
    } catch {
      toast.error('Network error');
    } finally {
      setProcessingId(null);
    }
  };

  const statusTone = (status: string): AppChipTone => {
    switch (status) {
      case 'PENDING': return 'warn';
      case 'APPROVED': return 'success';
      case 'REJECTED': return 'danger';
      default: return 'neutral';
    }
  };

  const statusIcon = (status: string) => {
    switch (status) {
      case 'PENDING': return <Clock size={13} />;
      case 'APPROVED': return <CheckCircle size={13} />;
      case 'REJECTED': return <XCircle size={13} />;
      default: return null;
    }
  };

  const getSummaryCount = (status: string) => {
    const s = summary.find((x) => x.status === status);
    return s?._count?.id ?? 0;
  };

  const getSummaryCredits = (status: string) => {
    const s = summary.find((x) => x.status === status);
    return s?._sum?.requestedCredits ?? 0;
  };

  const summaryStats = [
    { status: 'PENDING', label: 'Pending', icon: <Clock size={18} />, tone: 'warn' as const },
    { status: 'APPROVED', label: 'Approved', icon: <CheckCircle size={18} />, tone: 'success' as const },
    { status: 'REJECTED', label: 'Rejected', icon: <XCircle size={18} />, tone: 'danger' as const },
    { status: 'ALL', label: 'Total', icon: <Coins size={18} />, tone: 'brand' as const },
  ];

  return (
    <div className="space-y-6">
      <AppPageHeader
        eyebrow="Admin"
        title="Credit Requests"
        description="Review and grant credits to tenants."
        actions={
          <AppButton
            variant="outline"
            onClick={loadRequests}
            disabled={loading}
            icon={<RefreshCw size={14} className={loading ? 'animate-spin' : ''} />}
          >
            Refresh
          </AppButton>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {summaryStats.map((item) => (
          <AppStat
            key={item.status}
            label={item.label}
            value={item.status === 'ALL' ? requests.length : getSummaryCount(item.status)}
            icon={item.icon}
            tone={item.tone}
            hint={item.status !== 'ALL' ? `${getSummaryCredits(item.status).toLocaleString()} credits` : undefined}
          />
        ))}
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
        {['PENDING', 'APPROVED', 'REJECTED', 'ALL'].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`inline-flex items-center min-h-11 px-4 rounded-tap text-sm font-semibold whitespace-nowrap transition-all border ${
              filter === f
                ? 'bg-brand text-white border-brand'
                : 'bg-white text-gray-500 border-gray-200 hover:border-brand/40 hover:text-brand'
            }`}
          >
            {f.charAt(0) + f.slice(1).toLowerCase()}
            <span className={`ml-1.5 text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
              filter === f ? 'bg-white/20' : 'bg-gray-100 text-gray-500'
            }`}>
              {f === 'ALL' ? requests.length : getSummaryCount(f)}
            </span>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <AppCard key={i} padded={false} className="p-4 sm:p-5">
              <div className="animate-pulse">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gray-100 rounded-tap" />
                  <div className="flex-1">
                    <div className="h-4 bg-gray-100 rounded w-1/3 mb-2" />
                    <div className="h-3 bg-gray-100 rounded w-1/2" />
                  </div>
                </div>
              </div>
            </AppCard>
          ))}
        </div>
      ) : requests.length === 0 ? (
        <AppCard padded={false}>
          <AppEmptyState
            icon={<Coins size={24} />}
            title="No requests found"
            description={filter === 'PENDING' ? 'No pending credit requests at the moment.' : `No ${filter.toLowerCase()} requests.`}
          />
        </AppCard>
      ) : (
        <div className="space-y-3">
          {requests.map((req) => (
            <motion.div
              key={req.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <AppCard padded={false} className="overflow-hidden">
                <div className="p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3">
                      <span className="w-10 h-10 rounded-tap bg-brand-soft flex items-center justify-center text-brand shrink-0">
                        <Coins size={18} />
                      </span>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-bold text-sm text-gray-900">{req.requestedCredits} credits</h3>
                          <AppChip tone={statusTone(req.status)} icon={statusIcon(req.status)}>
                            {req.status}
                          </AppChip>
                        </div>
                        <p className="text-xs text-gray-400 mt-0.5">
                          {req.tenant.name} ({req.tenant.subdomain})
                        </p>
                      </div>
                    </div>
                    <p className="text-xs text-gray-400 shrink-0">
                      {new Date(req.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-400 mb-3">
                    <span className="flex items-center gap-1"><Building2 size={12} /> {req.tenant.name}</span>
                    <span>Amount: <strong className="text-gray-700">{req.amountTZS.toLocaleString()} TZS</strong></span>
                    {req.grantedCredits != null && (
                      <span>Granted: <strong className="text-brand">{req.grantedCredits} credits</strong></span>
                    )}
                  </div>

                  {req.reason && (
                    <div className="bg-gray-50 rounded-tap px-3 py-2 mb-3">
                      <p className="text-xs text-gray-500"><strong>Reason:</strong> {req.reason}</p>
                    </div>
                  )}

                  {req.status === 'PENDING' && (
                    <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-gray-100">
                      <div className="flex items-center gap-1.5 mr-2">
                        <span className="text-[11px] font-bold text-gray-400">Grant:</span>
                        <AppInput
                          type="number"
                          min="1"
                          fieldClassName="w-24"
                          className="text-center font-bold"
                          value={grantAmounts[req.id] || req.requestedCredits}
                          onChange={(e) => setGrantAmounts((prev) => ({ ...prev, [req.id]: e.target.value }))}
                        />
                        <span className="text-[11px] text-gray-400">credits</span>
                      </div>
                      <AppButton
                        size="sm"
                        onClick={() => handleAction(req.id, 'approve')}
                        disabled={processingId === req.id}
                        loading={processingId === req.id}
                        icon={<CheckCircle size={13} />}
                      >
                        Approve
                      </AppButton>
                      <AppButton
                        size="sm"
                        variant="danger"
                        onClick={() => handleAction(req.id, 'reject')}
                        disabled={processingId === req.id}
                        icon={<XCircle size={13} />}
                      >
                        Reject
                      </AppButton>
                    </div>
                  )}
                </div>
              </AppCard>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
