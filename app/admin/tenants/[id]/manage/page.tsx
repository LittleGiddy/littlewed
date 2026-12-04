'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Building2, Search, Plus, RefreshCw, CheckCircle, XCircle,
  ArrowUpDown, Users, CreditCard, Settings, ToggleLeft, ToggleRight,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { confirmToast } from '@/lib/confirmToast';
import {
  AppButton,
  AppChip,
  AppEmptyState,
  AppInput,
  AppPageHeader,
  AppSelect,
  AppStat,
  AppTableShell,
  AppTableHead,
  AppTableTh,
  AppTableTd,
  AppToolbar,
  buttonClasses,
} from '@/components/ui';

interface Tenant {
  id: string;
  name: string;
  subdomain: string;
  plan: string;
  subscriptionStatus: string;
  credits: number;
  users: { id: string }[];
  createdAt: string;
  bypassPayment: boolean;
  testMode: boolean;
}

export default function AdminTenantManagePage() {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [sortField, setSortField] = useState('createdAt');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  const [updatingStatus, setUpdatingStatus] = useState<string | null>(null);

  const fetchTenants = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/tenants', { credentials: 'include' });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || `HTTP ${res.status}`);
      const data = await res.json();
      setTenants(Array.isArray(data) ? data : data.tenants || []);
    } catch (err: any) {
      toast.error(err.message || 'Failed to load tenants');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchTenants(); }, []);

  const toggleTenantStatus = async (tenantId: string, currentStatus: string) => {
    const newStatus = currentStatus === 'active' ? 'inactive' : 'active';
    const ok = await confirmToast({
      title: `${newStatus === 'active' ? 'Activate' : 'Deactivate'} this tenant?`,
      confirmText: newStatus === 'active' ? 'Activate' : 'Deactivate',
    });
    if (!ok) return;

    setUpdatingStatus(tenantId);
    try {
      const res = await fetch(`/api/admin/tenants/${tenantId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
        credentials: 'include',
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(`Tenant ${newStatus === 'active' ? 'activated' : 'deactivated'} successfully`);
        setTenants(prev => prev.map(t => t.id === tenantId ? { ...t, subscriptionStatus: newStatus } : t));
      } else {
        toast.error(data.error || 'Failed to update status');
      }
    } catch {
      toast.error('Network error');
    } finally {
      setUpdatingStatus(null);
    }
  };

  const filteredTenants = tenants
    .filter(t => {
      const matchesSearch = t.name.toLowerCase().includes(search.toLowerCase()) ||
                            t.subdomain.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = filterStatus === 'all' || t.subscriptionStatus === filterStatus;
      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => {
      const aVal = a[sortField as keyof Tenant];
      const bVal = b[sortField as keyof Tenant];
      if (typeof aVal === 'string' && typeof bVal === 'string') {
        return sortDirection === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
      }
      return sortDirection === 'asc' ? (aVal as number) - (bVal as number) : (bVal as number) - (aVal as number);
    });

  const handleSort = (field: string) => {
    if (sortField === field) setSortDirection(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortField(field); setSortDirection('asc'); }
  };

  const activeCount = tenants.filter(t => t.subscriptionStatus === 'active').length;
  const inactiveCount = tenants.filter(t => t.subscriptionStatus !== 'active').length;

  const sortButtonClass =
    'inline-flex items-center gap-1.5 min-h-11 -mx-2 px-2 text-[11px] font-semibold uppercase tracking-[0.6px] text-gray-400 hover:text-gray-600 transition-colors';

  return (
    <div className="space-y-8">
      <AppPageHeader
        eyebrow="Admin Panel"
        title="Tenant Management"
        description="Detailed control over individual tenants."
        actions={
          <Link href="/admin/tenants/new" className={buttonClasses({ variant: 'primary', size: 'md' })}>
            <Plus size={16} />
            New Tenant
          </Link>
        }
      />

      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <AppStat label="Total" value={tenants.length} icon={<Building2 size={18} />} tone="brand" />
        <AppStat label="Active" value={activeCount} icon={<CheckCircle size={18} />} tone="success" />
        <AppStat label="Inactive" value={inactiveCount} icon={<XCircle size={18} />} tone="danger" />
      </div>

      <AppToolbar>
        <div className="relative flex-1 min-w-[220px]">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
          <AppInput
            type="text"
            placeholder="Search tenants..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
        <AppSelect
          value={filterStatus}
          onChange={e => setFilterStatus(e.target.value)}
          aria-label="Filter by status"
          className="sm:w-40"
        >
          <option value="all">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </AppSelect>
        <AppButton
          variant="outline"
          onClick={fetchTenants}
          disabled={loading}
          icon={<RefreshCw size={14} className={loading ? 'animate-spin' : ''} />}
        >
          Refresh
        </AppButton>
      </AppToolbar>

      <AppTableShell>
        <table className="w-full min-w-[820px]">
          <AppTableHead>
            <AppTableTh>
              <button onClick={() => handleSort('name')} className={sortButtonClass}>
                Tenant <ArrowUpDown size={12} />
              </button>
            </AppTableTh>
            <AppTableTh>Subdomain</AppTableTh>
            <AppTableTh>
              <button onClick={() => handleSort('plan')} className={sortButtonClass}>
                Plan <ArrowUpDown size={12} />
              </button>
            </AppTableTh>
            <AppTableTh>Status</AppTableTh>
            <AppTableTh>Credits</AppTableTh>
            <AppTableTh>Users</AppTableTh>
            <AppTableTh align="right">Actions</AppTableTh>
          </AppTableHead>
          <tbody className="divide-y divide-gray-50">
            {loading ? (
              [...Array(5)].map((_, i) => (
                <tr key={i}>
                  <td colSpan={7} className="px-4 sm:px-5 py-4">
                    <div className="h-4 bg-gray-100 rounded-full animate-pulse w-3/4" />
                  </td>
                </tr>
              ))
            ) : filteredTenants.length === 0 ? (
              <tr>
                <td colSpan={7}>
                  <AppEmptyState
                    size="sm"
                    icon={<Building2 size={22} />}
                    title="No tenants found"
                    description="Try adjusting your search or filters."
                  />
                </td>
              </tr>
            ) : (
              filteredTenants.map((tenant) => (
                <tr key={tenant.id} className="hover:bg-gray-50/50 transition-colors">
                  <AppTableTd>
                    <div className="flex items-center gap-3">
                      <span className="w-9 h-9 rounded-tap bg-brand-soft text-brand grid place-items-center shrink-0">
                        <Building2 size={16} />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-gray-900 truncate">{tenant.name}</p>
                        {(tenant.bypassPayment || tenant.testMode) && (
                          <div className="flex flex-wrap items-center gap-1.5 mt-1">
                            {tenant.bypassPayment && (
                              <AppChip tone="warn" className="!px-1.5 !py-0.5 !text-[10px]">Bypass</AppChip>
                            )}
                            {tenant.testMode && (
                              <AppChip tone="neutral" className="!px-1.5 !py-0.5 !text-[10px]">Test</AppChip>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </AppTableTd>
                  <AppTableTd>
                    <span className="font-mono text-xs text-gray-500">{tenant.subdomain}</span>
                  </AppTableTd>
                  <AppTableTd>
                    <AppChip tone="neutral">{tenant.plan}</AppChip>
                  </AppTableTd>
                  <AppTableTd>
                    <AppChip tone={tenant.subscriptionStatus === 'active' ? 'success' : 'danger'}>
                      <span className={`w-1.5 h-1.5 rounded-full ${tenant.subscriptionStatus === 'active' ? 'bg-success' : 'bg-danger'}`} />
                      {tenant.subscriptionStatus === 'active' ? 'Active' : 'Inactive'}
                    </AppChip>
                  </AppTableTd>
                  <AppTableTd>
                    <div className="flex items-center gap-1.5 text-sm font-medium text-gray-700">
                      <CreditCard size={13} className="text-gray-400" />
                      {tenant.credits}
                    </div>
                  </AppTableTd>
                  <AppTableTd>
                    <div className="flex items-center gap-1.5 text-sm text-gray-500">
                      <Users size={13} className="text-gray-400" />
                      {tenant.users.length}
                    </div>
                  </AppTableTd>
                  <AppTableTd align="right">
                    <div className="flex items-center justify-end gap-2">
                      <Link
                        href={`/admin/tenants/${tenant.id}`}
                        className="inline-flex items-center gap-1.5 min-h-11 px-2 -mx-1 text-sm font-semibold text-brand hover:text-brand-dark transition-colors"
                      >
                        <Settings size={14} />
                        Manage
                      </Link>
                      <AppButton
                        size="sm"
                        variant="outline"
                        onClick={() => toggleTenantStatus(tenant.id, tenant.subscriptionStatus)}
                        disabled={updatingStatus === tenant.id}
                        loading={updatingStatus === tenant.id}
                        icon={
                          tenant.subscriptionStatus === 'active'
                            ? <ToggleRight size={14} />
                            : <ToggleLeft size={14} />
                        }
                        className={
                          tenant.subscriptionStatus === 'active'
                            ? 'text-danger border-danger-border hover:bg-danger-soft hover:text-danger hover:border-danger-border'
                            : 'text-success border-success-border hover:bg-success-soft hover:text-success hover:border-success-border'
                        }
                      >
                        {tenant.subscriptionStatus === 'active' ? 'Deactivate' : 'Activate'}
                      </AppButton>
                    </div>
                  </AppTableTd>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </AppTableShell>

      {!loading && tenants.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-gray-500">
          <span>Showing {filteredTenants.length} of {tenants.length} tenants</span>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-success" />
              {activeCount} active
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-danger" />
              {inactiveCount} inactive
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
