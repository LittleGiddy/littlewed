'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft, Users, Calendar, CreditCard, Settings, UserCog,
  Clock, Mail, Phone, Search, RefreshCw, ToggleLeft, ToggleRight, Save,
  Trash2, ExternalLink, DollarSign, BarChart3, Activity, AlertTriangle,
  Send, FileDown, FileSpreadsheet, FileText,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { confirmToast } from '@/lib/confirmToast';
import { phoneMatches } from '@/lib/phone';
import Papa from 'papaparse';
import { jsPDF } from 'jspdf';
import {
  AppButton,
  AppCard,
  AppCardTitle,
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
} from '@/components/ui';
import type { AppChipTone } from '@/components/ui';

type Tab = 'overview' | 'events' | 'staff' | 'guests' | 'settings';

interface TenantDetails {
  id: string;
  name: string;
  subdomain: string;
  plan: string;
  status: string;
  subscriptionStatus: string;
  credits: number;
  creditsEnabled: boolean;
  maxGuests: number;
  simpleEventMode: boolean;
  bypassPayment: boolean;
  testMode: boolean;
  adminEmail: string;
  createdAt: string;
  stats: {
    totalUsers: number;
    totalEvents: number;
    totalTransactions: number;
    totalGuests: number;
    activeEvents: number;
    staffCount: number;
    clientCount: number;
    totalRevenue: number;
  };
  events: any[];
  staff: any[];
  clients: any[];
  transactions: any[];
}

export default function TenantDetailPage() {
  const params = useParams();
  const router = useRouter();
  const tenantId = params.id as string;

  const [tab, setTab] = useState<Tab>('overview');
  const [tenant, setTenant] = useState<TenantDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [guestSearch, setGuestSearch] = useState('');
  const [guestEventFilter, setGuestEventFilter] = useState('all');
  const [guests, setGuests] = useState<any[]>([]);
  const [loadingGuests, setLoadingGuests] = useState(false);
  const [settingsForm, setSettingsForm] = useState<any>({});

  const fetchTenant = useCallback(async () => {
    try {
      const res = await fetch(`/api/admin/tenants/${tenantId}/details`, { credentials: 'include' });
      if (!res.ok) throw new Error('Failed to load tenant');
      const data = await res.json();
      setTenant(data);
      setSettingsForm({
        plan: data.plan,
        maxGuests: data.maxGuests,
        credits: data.credits,
        simpleEventMode: data.simpleEventMode,
        bypassPayment: data.bypassPayment,
        testMode: data.testMode,
        creditsEnabled: data.creditsEnabled,
        subscriptionStatus: data.subscriptionStatus,
        adminEmail: data.adminEmail || '',
      });
    } catch {
      toast.error('Failed to load tenant details');
    } finally {
      setLoading(false);
    }
  }, [tenantId]);

  const fetchGuests = useCallback(async () => {
    setLoadingGuests(true);
    try {
      const url = guestEventFilter !== 'all'
        ? `/api/admin/tenants/${tenantId}/guests?eventId=${guestEventFilter}`
        : `/api/admin/tenants/${tenantId}/guests`;
      const res = await fetch(url, { credentials: 'include' });
      if (!res.ok) throw new Error('Failed to load guests');
      setGuests(await res.json());
    } catch {
      toast.error('Failed to load guests');
    } finally {
      setLoadingGuests(false);
    }
  }, [tenantId, guestEventFilter]);

  useEffect(() => { fetchTenant(); }, [fetchTenant]);
  useEffect(() => { if (tab === 'guests') fetchGuests(); }, [tab, fetchGuests]);

  const saveSettings = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/tenants/${tenantId}/settings`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settingsForm),
        credentials: 'include',
      });
      if (res.ok) {
        toast.success('Settings saved');
        fetchTenant();
      } else {
        const data = await res.json();
        toast.error(data.error || 'Failed to save');
      }
    } catch {
      toast.error('Network error');
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async () => {
    const newStatus = tenant?.subscriptionStatus === 'active' ? 'inactive' : 'active';
    try {
      const res = await fetch(`/api/admin/tenants/${tenantId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
        credentials: 'include',
      });
      if (res.ok) { toast.success(`Tenant ${newStatus}`); fetchTenant(); }
      else { const data = await res.json().catch(() => null); toast.error(data?.error || 'Failed to update status'); }
    } catch { toast.error('Network error'); }
  };

  const toggleCredits = async () => {
    const enable = tenant?.creditsEnabled === false;
    const ok = await confirmToast({
      title: enable ? `Enable credits for "${tenant?.name}"?` : `Disable credits for "${tenant?.name}"?`,
      message: enable
        ? 'The tenant will regain access to credit-funded features (adding/importing guests, reminders, thanks cards).'
        : 'They will no longer have credits: adding/importing guests, reminders and thanks cards will be blocked. This overrides Bypass Payment.',
      confirmText: enable ? 'Enable' : 'Disable',
      danger: !enable,
    });
    if (!ok) return;
    try {
      const res = await fetch(`/api/admin/tenants/${tenantId}/settings`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ creditsEnabled: enable }),
        credentials: 'include',
      });
      if (res.ok) { toast.success(enable ? 'Credits enabled' : 'Credits disabled'); fetchTenant(); }
      else { const data = await res.json().catch(() => null); toast.error(data?.error || 'Failed to update credits'); }
    } catch { toast.error('Network error'); }
  };

  const deleteTenant = async () => {
    const ok = await confirmToast({
      title: `Delete "${tenant?.name}"?`,
      message: 'This action cannot be undone. It will delete the tenant and ALL its data.',
      confirmText: 'Delete',
      danger: true,
    });
    if (!ok) return;
    try {
      const res = await fetch(`/api/admin/tenants/${tenantId}/delete`, { method: 'POST', credentials: 'include' });
      if (res.ok) { toast.success('Tenant deleted'); router.push('/admin/tenants'); }
      else { const data = await res.json().catch(() => null); toast.error(data?.error || 'Failed to delete tenant'); }
    } catch { toast.error('Network error'); }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 bg-gray-100 rounded-full w-48 animate-pulse" />
        <div className="h-64 bg-gray-100 rounded-card animate-pulse" />
      </div>
    );
  }

  if (!tenant) return <div className="text-center py-12 text-gray-500">Tenant not found</div>;

  const s = tenant.stats;
  const filteredGuests = guests.filter(g => {
    if (!guestSearch) return true;
    const q = guestSearch.toLowerCase();
    return g.name?.toLowerCase().includes(q) || phoneMatches(g.phone, guestSearch) || g.email?.toLowerCase().includes(q) || g.cardNumber?.includes(guestSearch);
  });

  const downloadBlob = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filteredGuests.length} guests`);
  };

  const exportFilename = (ext: string) => {
    const safe = (v?: string) => (v || '').replace(/[^a-z0-9]+/gi, '_').replace(/^_+|_+$/g, '').toLowerCase();
    const eventPart = guestEventFilter !== 'all'
      ? '_' + safe(tenant.events.find(e => e.id === guestEventFilter)?.name)
      : '';
    return `guests_${safe(tenant.name)}${eventPart}_${new Date().toISOString().slice(0, 10)}.${ext}`;
  };

  const exportCSV = () => {
    const rows = filteredGuests.map(g => ({
      Name: g.name || '',
      Email: g.email || '',
      Phone: g.phone || '',
      'On WhatsApp': g.onWhatsApp ? 'Yes' : 'No',
      'Guest Type': g.guestType || '',
      Event: g.event?.name || '',
      'Event Date': g.event?.date ? new Date(g.event.date).toLocaleDateString() : '',
      'RSVP Status': g.attending || '',
      'Checked In': g.checkedIn ? 'Yes' : 'No',
      'Checked In At': g.checkedInAt ? new Date(g.checkedInAt).toLocaleString() : '',
      'Card Number': g.cardNumber || '',
      Channel: g.routingChannel || '',
      'Invitation Sent At': g.invitationSentAt ? new Date(g.invitationSentAt).toLocaleString() : '',
      'Invitation Delivered At': g.invitationDeliveredAt ? new Date(g.invitationDeliveredAt).toLocaleString() : '',
      'Invitation Opened At': g.invitationOpenedAt ? new Date(g.invitationOpenedAt).toLocaleString() : '',
      'Thanks Card Sent At': g.thanksSentAt ? new Date(g.thanksSentAt).toLocaleString() : '',
      'Reminders Sent': g.reminderCount || 0,
      'Delivered Messages': g.deliveredMessages || 0,
      'Total Messages': g.totalMessages || 0,
    }));
    const csv = Papa.unparse(rows);
    downloadBlob(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' }), exportFilename('csv'));
  };

  const escapeVCard = (v?: string) => (v || '').replace(/([\\;,])/g, '\\$1').replace(/\r?\n/g, '\\n');

  const exportVCard = () => {
    const cards = filteredGuests.map(g => {
      const parts = [
        'BEGIN:VCARD',
        'VERSION:3.0',
        `FN:${escapeVCard(g.name)}`,
        `N:${escapeVCard(g.name)};;;`,
        `ORG:${escapeVCard(tenant.name)}`,
      ];
      if (g.email) parts.push(`EMAIL;TYPE=INTERNET:${escapeVCard(g.email)}`);
      if (g.phone) parts.push(`TEL;TYPE=CELL:${escapeVCard(g.phone)}`);
      const note = [`Event: ${g.event?.name || ''}`, `Card#: ${g.cardNumber || ''}`].join(' | ');
      parts.push(`NOTE:${escapeVCard(note)}`, 'END:VCARD');
      return parts.join('\r\n');
    });
    downloadBlob(new Blob([cards.join('\r\n')], { type: 'text/vcard' }), exportFilename('vcf'));
  };

  const exportPDF = () => {
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 10;
    const cols = ['#', 'Name', 'Phone', 'Email', 'Event', 'Status', 'Card', 'Delivery'];
    const colWidths = [8, 38, 32, 48, 55, 26, 22, 30];
    const tableWidth = colWidths.reduce((a, b) => a + b, 0);
    const lineHeight = 6;
    let y = 16;

    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.text(`Guest List \u2014 ${tenant.name}${tenant.subdomain ? ` (${tenant.subdomain})` : ''}`, margin, y);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    y += 5;
    const eventLabel = guestEventFilter !== 'all'
      ? tenant.events.find(e => e.id === guestEventFilter)?.name || ''
      : 'All events';
    doc.text(`${eventLabel} \u2014 ${filteredGuests.length} guest${filteredGuests.length === 1 ? '' : 's'}`, margin, y);
    y += 6;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    let x = margin;
    cols.forEach((c, i) => { doc.text(c, x + 1, y + 4); x += colWidths[i]; });
    doc.setDrawColor(120);
    doc.line(margin, y + 5, margin + tableWidth, y + 5);
    y += 7;

    const fit = (s: string, w: number) => {
      let out = s || '';
      while (out && doc.getTextWidth(out) > w) out = out.slice(0, -1);
      return out || '\u2013';
    };

    doc.setFont('helvetica', 'normal');
    filteredGuests.forEach((g, idx) => {
      if (y > pageHeight - margin) {
        doc.addPage('a4', 'landscape');
        y = margin + 6;
      }
      const status = g.checkedIn ? 'Checked in' : g.attending || 'Pending';
      const delivery = g.totalMessages ? `${g.deliveredMessages || 0}/${g.totalMessages}` : '\u2013';
      const cells = [
        String(idx + 1),
        fit(g.name || '', colWidths[1] - 2),
        g.phone || '',
        fit(g.email || '', colWidths[3] - 2),
        fit(g.event?.name || '', colWidths[4] - 2),
        status,
        g.cardNumber || '\u2013',
        delivery,
      ];
      x = margin;
      cells.forEach((c, i) => { doc.text(c, x + 1, y); x += colWidths[i]; });
      y += lineHeight;
    });

    const pageCount = doc.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(7);
      doc.setFont('helvetica', 'normal');
      doc.text(`Page ${i} of ${pageCount}`, pageWidth - margin, pageHeight - 4, { align: 'right' });
    }
    doc.save(exportFilename('pdf'));
  };

  const tabTone = (status: string): AppChipTone => {
    switch (status) {
      case 'ACTIVE': return 'success';
      case 'LIVE': return 'brand';
      case 'DRAFT': return 'neutral';
      case 'EXPIRED': return 'danger';
      default: return 'neutral';
    }
  };

  const transactionTone = (status: string): AppChipTone => {
    switch (status) {
      case 'COMPLETED': return 'success';
      case 'PENDING': return 'warn';
      default: return 'danger';
    }
  };

  const guestStatusTone = (g: any): AppChipTone => {
    if (g.checkedIn) return 'success';
    if (g.attending === 'attending') return 'brand';
    if (g.attending === 'declined') return 'danger';
    return 'neutral';
  };

  const tabs: { key: Tab; label: string; icon: any; count?: number }[] = [
    { key: 'overview', label: 'Overview', icon: BarChart3 },
    { key: 'events', label: 'Events', icon: Calendar, count: s.totalEvents },
    { key: 'staff', label: 'Staff', icon: UserCog, count: s.staffCount },
    { key: 'guests', label: 'Guests', icon: Users, count: s.totalGuests },
    { key: 'settings', label: 'Settings', icon: Settings },
  ];

  const overviewStats = [
    { label: 'Users', value: s.totalUsers, icon: <Users size={18} />, tone: 'info' as const },
    { label: 'Events', value: s.totalEvents, icon: <Calendar size={18} />, tone: 'brand' as const },
    { label: 'Guests', value: s.totalGuests, icon: <Users size={18} />, tone: 'neutral' as const },
    { label: 'Staff', value: s.staffCount, icon: <UserCog size={18} />, tone: 'warn' as const },
    { label: 'Active Events', value: s.activeEvents, icon: <Activity size={18} />, tone: 'success' as const },
    {
      label: 'Credits',
      value: tenant.creditsEnabled ? tenant.credits : 0,
      icon: <CreditCard size={18} />,
      tone: tenant.creditsEnabled ? 'brand' as const : 'danger' as const,
    },
    { label: 'Revenue', value: `${(s.totalRevenue / 1000).toFixed(0)}k`, icon: <DollarSign size={18} />, tone: 'success' as const },
    { label: 'Pending Events', value: tenant.events.filter((e: any) => e.status === 'PENDING').length, icon: <Clock size={18} />, tone: 'warn' as const },
  ];

  return (
    <div className="space-y-6">
      <Link href="/admin/tenants" className="inline-flex items-center gap-1.5 min-h-11 -mx-2 px-2 text-sm font-semibold text-gray-500 hover:text-gray-700 transition-colors">
        <ArrowLeft size={14} /> Back to Tenants
      </Link>

      <AppPageHeader
        eyebrow="Tenant"
        title={tenant.name}
        description={`${tenant.subdomain} · ${tenant.plan} plan`}
        actions={
          <>
            <AppButton
              variant={tenant.subscriptionStatus === 'active' ? 'secondary' : 'danger'}
              size="sm"
              onClick={toggleStatus}
              icon={tenant.subscriptionStatus === 'active' ? <ToggleRight size={14} /> : <ToggleLeft size={14} />}
            >
              {tenant.subscriptionStatus === 'active' ? 'Active' : 'Inactive'}
            </AppButton>
            <AppButton
              variant={tenant.creditsEnabled ? 'outline' : 'primary'}
              size="sm"
              onClick={toggleCredits}
              className={tenant.creditsEnabled ? 'text-danger border-danger-border hover:bg-danger-soft hover:text-danger hover:border-danger-border' : ''}
              icon={tenant.creditsEnabled ? <ToggleRight size={14} /> : <ToggleLeft size={14} />}
            >
              {tenant.creditsEnabled ? 'Disable Credits' : 'Enable Credits'}
            </AppButton>
            <AppButton
              variant="danger"
              size="sm"
              onClick={deleteTenant}
              icon={<Trash2 size={14} />}
            >
              Delete
            </AppButton>
          </>
        }
      />

      <div className="border-b border-gray-200">
        <nav className="flex gap-0 overflow-x-auto">
          {tabs.map(t => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`flex items-center gap-2 min-h-11 px-4 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap ${
                tab === t.key
                  ? 'border-brand text-brand'
                  : 'border-transparent text-gray-400 hover:text-gray-600 hover:border-gray-300'
              }`}
            >
              <t.icon size={16} />
              {t.label}
              {t.count !== undefined && (
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                  tab === t.key ? 'bg-brand/10 text-brand' : 'bg-gray-100 text-gray-500'
                }`}>{t.count}</span>
              )}
            </button>
          ))}
        </nav>
      </div>

      {tab === 'overview' && (
        <div className="space-y-6">
          {!tenant.creditsEnabled && (
            <div className="flex items-start gap-3 bg-danger-soft border border-danger-border rounded-card px-4 py-3">
              <AlertTriangle size={18} className="text-danger flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-danger">Credits disabled</p>
                <p className="text-xs text-danger/80 mt-0.5">This tenant has no credits and cannot use credit-funded features (adding/importing guests, reminders, thanks cards). This overrides Bypass Payment.</p>
              </div>
            </div>
          )}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            {overviewStats.map(stat => (
              <AppStat
                key={stat.label}
                label={stat.label}
                value={stat.value}
                icon={stat.icon}
                tone={stat.tone}
              />
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
            <AppCard padded={false} className="overflow-hidden">
              <div className="px-4 sm:px-5 py-4 border-b border-gray-100 flex items-center justify-between gap-3">
                <h3 className="text-[15px] font-semibold text-gray-900">Users ({s.totalUsers})</h3>
                <span className="text-xs text-gray-400">{s.clientCount} clients, {s.staffCount} staff</span>
              </div>
              <div className="max-h-64 overflow-y-auto">
                {tenant.clients.map(c => (
                  <div key={c.id} className="px-4 sm:px-5 py-3 border-b border-gray-50 last:border-0 flex items-center gap-3 hover:bg-gray-50/50">
                    <div className="w-8 h-8 rounded-full bg-brand flex items-center justify-center text-white text-xs font-bold shrink-0">{c.name?.charAt(0)?.toUpperCase()}</div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-900 truncate">{c.name}</p>
                      <p className="text-xs text-gray-400 truncate">{c.email}</p>
                    </div>
                    <AppChip tone={c.isActive ? 'success' : 'warn'}>
                      {c.isActive ? 'Active' : 'Pending'}
                    </AppChip>
                  </div>
                ))}
                {tenant.staff.map(member => (
                  <div key={member.id} className="px-4 sm:px-5 py-3 border-b border-gray-50 last:border-0 flex items-center gap-3 hover:bg-gray-50/50">
                    <div className="w-8 h-8 rounded-full bg-gray-500 flex items-center justify-center text-white text-xs font-bold shrink-0">{member.name?.charAt(0)?.toUpperCase()}</div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-900 truncate">{member.name}</p>
                      <p className="text-xs text-gray-400 truncate">{member.email}</p>
                    </div>
                    <AppChip tone="neutral">Staff</AppChip>
                  </div>
                ))}
              </div>
            </AppCard>

            <AppCard padded={false} className="overflow-hidden">
              <div className="px-4 sm:px-5 py-4 border-b border-gray-100 flex items-center justify-between gap-3">
                <AppCardTitle title="Recent Events" />
                <button onClick={() => setTab('events')} className="text-xs font-semibold text-brand hover:text-brand-dark transition-colors min-h-11 px-2 -mx-2">View all</button>
              </div>
              <div className="max-h-64 overflow-y-auto">
                {tenant.events.slice(0, 5).map(e => (
                  <Link key={e.id} href={`/admin/events/${e.id}`} className="px-4 sm:px-5 py-3 border-b border-gray-50 last:border-0 flex items-center gap-3 hover:bg-gray-50/50">
                    <div className="w-8 h-8 rounded-tap bg-brand-soft flex items-center justify-center text-brand shrink-0"><Calendar size={14} /></div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-900 truncate">{e.name}</p>
                      <p className="text-xs text-gray-400">{e.guestCount} guests &middot; {new Date(e.date).toLocaleDateString()}</p>
                    </div>
                    <AppChip tone={tabTone(e.status)}>{e.status}</AppChip>
                  </Link>
                ))}
                {tenant.events.length === 0 && (
                  <p className="px-5 py-8 text-center text-sm text-gray-400">No events yet</p>
                )}
              </div>
            </AppCard>
          </div>

          <AppCard padded={false} className="overflow-hidden">
            <div className="px-4 sm:px-5 py-4 border-b border-gray-100">
              <h3 className="text-[15px] font-semibold text-gray-900">Recent Transactions</h3>
            </div>
            {tenant.transactions.length === 0 ? (
              <AppEmptyState size="sm" title="No transactions" />
            ) : (
              <AppTableShell className="rounded-none border-0 shadow-none">
                <table className="w-full min-w-[560px]">
                  <AppTableHead>
                    <AppTableTh>Type</AppTableTh>
                    <AppTableTh>Amount</AppTableTh>
                    <AppTableTh>Status</AppTableTh>
                    <AppTableTh>Date</AppTableTh>
                  </AppTableHead>
                  <tbody className="divide-y divide-gray-50">
                    {tenant.transactions.map(t => (
                      <tr key={t.id} className="hover:bg-gray-50/50">
                        <AppTableTd>
                          <span className="text-sm font-medium text-gray-700">{t.type.replace('_', ' ')}</span>
                        </AppTableTd>
                        <AppTableTd>
                          <span className="text-sm font-semibold text-gray-900">{t.amount.toLocaleString()} TZS</span>
                        </AppTableTd>
                        <AppTableTd>
                          <AppChip tone={transactionTone(t.status)}>{t.status}</AppChip>
                        </AppTableTd>
                        <AppTableTd>
                          <span className="text-xs text-gray-500">{new Date(t.createdAt).toLocaleDateString()}</span>
                        </AppTableTd>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </AppTableShell>
            )}
          </AppCard>
        </div>
      )}

      {tab === 'events' && (
        <div className="space-y-4">
          {tenant.events.length === 0 ? (
            <AppCard padded={false}>
              <AppEmptyState
                icon={<Calendar size={24} />}
                title="No events"
                description="This tenant has no events yet."
              />
            </AppCard>
          ) : (
            tenant.events.map(e => (
              <Link key={e.id} href={`/admin/events/${e.id}`} className="group block">
                <AppCard interactive className="hover:border-brand/30">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3 min-w-0">
                      <span className="w-10 h-10 rounded-tap bg-brand-soft flex items-center justify-center text-brand group-hover:bg-brand/10 transition-colors shrink-0">
                        <Calendar size={18} />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-gray-900">{e.name}</p>
                        <p className="text-xs text-gray-400 mt-0.5">{e.guestCount} guests &middot; {new Date(e.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</p>
                        {e.hostFamily && <p className="text-xs text-gray-400 mt-0.5">{e.hostFamily}</p>}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <AppChip tone={tabTone(e.status)}>{e.status}</AppChip>
                      <ExternalLink size={14} className="text-gray-300 group-hover:text-brand transition-colors" />
                    </div>
                  </div>
                </AppCard>
              </Link>
            ))
          )}
        </div>
      )}

      {tab === 'staff' && (
        <AppTableShell
          header={
            <div>
              <h3 className="text-[15px] font-semibold text-gray-900">Staff</h3>
              <p className="text-xs text-gray-400 mt-0.5">Staff accounts assigned to this tenant</p>
            </div>
          }
        >
          {tenant.staff.length === 0 ? (
            <AppEmptyState
              icon={<UserCog size={24} />}
              title="No staff members"
              description="Staff accounts will appear here."
            />
          ) : (
            <table className="w-full min-w-[640px]">
              <AppTableHead>
                <AppTableTh>Staff Member</AppTableTh>
                <AppTableTh>Email</AppTableTh>
                <AppTableTh>Joined</AppTableTh>
                <AppTableTh>Activity</AppTableTh>
              </AppTableHead>
              <tbody className="divide-y divide-gray-50">
                {tenant.staff.map(member => (
                  <tr key={member.id} className="hover:bg-gray-50/50 transition-colors">
                    <AppTableTd>
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-brand flex items-center justify-center text-white text-sm font-bold shrink-0">{member.name?.charAt(0)?.toUpperCase()}</div>
                        <span className="text-sm font-semibold text-gray-900">{member.name}</span>
                      </div>
                    </AppTableTd>
                    <AppTableTd>{member.email}</AppTableTd>
                    <AppTableTd>
                      <span className="text-xs text-gray-500">{new Date(member.createdAt).toLocaleDateString()}</span>
                    </AppTableTd>
                    <AppTableTd>
                      <span className="text-xs text-gray-400">No activity data</span>
                    </AppTableTd>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </AppTableShell>
      )}

      {tab === 'guests' && (
        <div className="space-y-4">
          <AppToolbar>
            <div className="relative flex-1 min-w-[220px]">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
              <AppInput
                type="text"
                placeholder="Search by name, phone, email, or card #..."
                value={guestSearch}
                onChange={e => setGuestSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <AppSelect
              value={guestEventFilter}
              onChange={e => setGuestEventFilter(e.target.value)}
              aria-label="Filter by event"
              className="sm:w-48"
            >
              <option value="all">All Events</option>
              {tenant.events.map(e => (
                <option key={e.id} value={e.id}>{e.name}</option>
              ))}
            </AppSelect>
            <AppButton
              variant="outline"
              onClick={fetchGuests}
              disabled={loadingGuests}
              icon={<RefreshCw size={14} className={loadingGuests ? 'animate-spin' : ''} />}
            >
              Refresh
            </AppButton>
            <div className="flex items-center gap-2 sm:ml-auto">
              <span className="text-xs text-gray-400 hidden sm:block">{filteredGuests.length} guest{filteredGuests.length === 1 ? '' : 's'}</span>
              <div className="flex items-center gap-1.5 bg-white border border-gray-200 rounded-tap p-1">
                <AppButton
                  variant="ghost"
                  size="sm"
                  onClick={exportCSV}
                  disabled={filteredGuests.length === 0}
                  title="Export CSV"
                  aria-label="Export CSV"
                  icon={<FileSpreadsheet size={15} />}
                  className="text-gray-600 hover:text-brand hover:bg-brand-soft"
                />
                <AppButton
                  variant="ghost"
                  size="sm"
                  onClick={exportVCard}
                  disabled={filteredGuests.length === 0}
                  title="Export vCard"
                  aria-label="Export vCard"
                  icon={<FileText size={15} />}
                  className="text-gray-600 hover:text-brand hover:bg-brand-soft"
                />
                <AppButton
                  variant="ghost"
                  size="sm"
                  onClick={exportPDF}
                  disabled={filteredGuests.length === 0}
                  title="Export PDF"
                  aria-label="Export PDF"
                  icon={<FileDown size={15} />}
                  className="text-gray-600 hover:text-brand hover:bg-brand-soft"
                />
              </div>
            </div>
          </AppToolbar>

          <AppTableShell
            footer={
              !loadingGuests && filteredGuests.length > 50 ? (
                <p className="text-xs text-gray-400 text-center">Showing 50 of {filteredGuests.length} guests</p>
              ) : undefined
            }
          >
            <table className="w-full min-w-[820px]">
              <AppTableHead>
                <AppTableTh>Guest</AppTableTh>
                <AppTableTh>Event</AppTableTh>
                <AppTableTh>Contact</AppTableTh>
                <AppTableTh>Status</AppTableTh>
                <AppTableTh>Delivery</AppTableTh>
                <AppTableTh>Card</AppTableTh>
              </AppTableHead>
              <tbody className="divide-y divide-gray-50">
                {loadingGuests ? (
                  [...Array(3)].map((_, i) => (
                    <tr key={i}><td colSpan={6} className="px-4 sm:px-5 py-4"><div className="h-4 bg-gray-100 rounded-full animate-pulse w-1/2" /></td></tr>
                  ))
                ) : filteredGuests.length === 0 ? (
                  <tr>
                    <td colSpan={6}>
                      <AppEmptyState size="sm" icon={<Users size={22} />} title="No guests found" />
                    </td>
                  </tr>
                ) : (
                  filteredGuests.slice(0, 50).map(g => (
                    <tr key={g.id} className="hover:bg-gray-50/50 transition-colors">
                      <AppTableTd>
                        <div>
                          <p className="text-sm font-semibold text-gray-900">{g.name}</p>
                          <p className="text-[11px] text-gray-400">{g.guestType} &middot; {g.routingChannel}</p>
                        </div>
                      </AppTableTd>
                      <AppTableTd>
                        <span className="text-xs text-gray-500">{g.event?.name}</span>
                      </AppTableTd>
                      <AppTableTd>
                        <div className="text-xs text-gray-500 space-y-0.5">
                          {g.phone && <div className="flex items-center gap-1"><Phone size={10} />{g.phone}</div>}
                          {g.email && <div className="flex items-center gap-1"><Mail size={10} />{g.email}</div>}
                        </div>
                      </AppTableTd>
                      <AppTableTd>
                        <AppChip tone={guestStatusTone(g)}>
                          {g.checkedIn ? 'Checked In' : g.attending || 'Pending'}
                        </AppChip>
                      </AppTableTd>
                      <AppTableTd>
                        <div className="flex items-center gap-1 text-xs text-gray-500">
                          <Send size={10} className={g.invitationSentAt ? 'text-success' : 'text-gray-300'} />
                          {g.deliveredMessages}/{g.totalMessages} delivered
                        </div>
                      </AppTableTd>
                      <AppTableTd>
                        <span className="text-xs font-mono text-gray-500">{g.cardNumber || '-'}</span>
                      </AppTableTd>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </AppTableShell>
        </div>
      )}

      {tab === 'settings' && (
        <AppCard padded={false} className="overflow-hidden">
          <div className="px-4 sm:px-5 py-4 border-b border-gray-100 flex items-center gap-3">
            <div className="w-9 h-9 rounded-tap bg-brand-soft flex items-center justify-center"><Settings size={16} className="text-brand" /></div>
            <h3 className="text-[15px] font-semibold text-gray-900">Tenant Settings</h3>
          </div>
          <div className="p-4 sm:p-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
              <AppSelect
                label="Plan"
                value={settingsForm.plan}
                onChange={e => setSettingsForm({ ...settingsForm, plan: e.target.value })}
              >
                <option value="BASIC">Basic</option>
                <option value="PRO">Pro</option>
                <option value="ENTERPRISE">Enterprise</option>
              </AppSelect>
              <AppInput
                label="Max Guests"
                type="number"
                value={settingsForm.maxGuests}
                onChange={e => setSettingsForm({ ...settingsForm, maxGuests: parseInt(e.target.value) || 0 })}
              />
              <AppInput
                label="Credits"
                type="number"
                value={settingsForm.credits}
                onChange={e => setSettingsForm({ ...settingsForm, credits: parseInt(e.target.value) || 0 })}
              />
              <AppSelect
                label="Subscription"
                value={settingsForm.subscriptionStatus}
                onChange={e => setSettingsForm({ ...settingsForm, subscriptionStatus: e.target.value })}
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="cancelled">Cancelled</option>
              </AppSelect>
            </div>

            <div className="border-t border-gray-100 pt-5">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Notifications</p>
              <AppInput
                label="Admin Email for Credit Requests"
                type="email"
                value={settingsForm.adminEmail || ''}
                onChange={e => setSettingsForm({ ...settingsForm, adminEmail: e.target.value })}
                placeholder="admin@example.com"
                hint="Receives email notifications when users request credits."
              />
            </div>

            <div className="border-t border-gray-100 pt-5">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Feature Toggles</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  { key: 'simpleEventMode', label: 'Simple Event Mode', desc: 'Simplified event creation' },
                  { key: 'bypassPayment', label: 'Bypass Payment', desc: 'Skip payment requirements' },
                  { key: 'testMode', label: 'Test Mode', desc: 'Run in test/sandbox mode' },
                  { key: 'creditsEnabled', label: 'Credits Enabled', desc: 'Uncheck to disable credits - blocks adding/importing guests, reminders & thanks cards', critical: true },
                ].map(f => (
                  <button key={f.key} onClick={() => setSettingsForm({ ...settingsForm, [f.key]: !settingsForm[f.key] })}
                    className={`min-h-11 p-4 rounded-tap border-2 text-left transition-all ${
                      (f as any).critical
                        ? settingsForm[f.key]
                          ? 'border-brand bg-brand-soft'
                          : 'border-danger-border bg-danger-soft'
                        : settingsForm[f.key] ? 'border-brand bg-brand-soft' : 'border-gray-200 hover:border-gray-300'
                    }`}>
                    <div className="flex items-center gap-2 mb-1">
                      {settingsForm[f.key]
                        ? <ToggleRight size={18} className="text-brand" />
                        : <ToggleLeft size={18} className={(f as any).critical ? 'text-danger' : 'text-gray-400'} />}
                      <span className={`text-sm font-semibold ${(f as any).critical && !settingsForm[f.key] ? 'text-danger' : 'text-gray-900'}`}>{f.label}</span>
                    </div>
                    <p className={`text-xs ${(f as any).critical && !settingsForm[f.key] ? 'text-danger' : 'text-gray-400'}`}>{f.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <AppButton
                onClick={saveSettings}
                disabled={saving}
                loading={saving}
                icon={<Save size={16} />}
              >
                Save Changes
              </AppButton>
            </div>
          </div>
        </AppCard>
      )}
    </div>
  );
}
