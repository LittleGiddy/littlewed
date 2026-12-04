'use client';
import { useEffect, useState } from 'react';
import {
  Send,
  RefreshCw,
  MessageCircle,
  Phone,
  CheckCircle,
  Clock,
  Trash2,
  Edit2,
  Check,
  X,
  Users,
  Loader2,
  SearchX,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { confirmToast, isMassDelete } from '@/lib/confirmToast';
import {
  AppPageHeader,
  AppStat,
  AppChip,
  AppButton,
  AppCard,
  AppEmptyState,
  AppTableShell,
  AppTableHead,
  AppTableTh,
  AppTableTd,
  fieldClasses,
} from '@/components/ui';

interface Guest {
  id: string;
  name: string;
  phone: string;
  routingChannel: string;
  invitationSentAt: string | null;
  checkedIn: boolean;
  event: {
    id: string;
    name: string;
    date: string;
  };
}

interface Event {
  id: string;
  name: string;
}

export default function GuestsPage() {
  const [guests, setGuests] = useState<Guest[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterEvent, setFilterEvent] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterChannel, setFilterChannel] = useState('');
  const [resending, setResending] = useState<Set<string>>(new Set());
  const [deleting, setDeleting] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [editing, setEditing] = useState<{ id: string; field: 'name' | 'phone' } | null>(null);
  const [editValue, setEditValue] = useState('');

  const fetchData = async () => {
    setLoading(true);
    try {
      const [guestsRes, eventsRes] = await Promise.all([
        fetch(`/api/invitations?eventId=${filterEvent}&status=${filterStatus}&channel=${filterChannel}`, {
          credentials: 'include',
        }),
        fetch('/api/events', { credentials: 'include' }),
      ]);
      const guestsData = await guestsRes.json();
      const eventsData = await eventsRes.json();
      setGuests(guestsData);
      setEvents(eventsData);
      setSelected(new Set());
    } catch {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [filterEvent, filterStatus, filterChannel]);

  const toggleSelect = (id: string) => {
    const newSet = new Set(selected);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setSelected(newSet);
  };

  const toggleSelectAll = () => {
    if (selected.size === guests.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(guests.map(g => g.id)));
    }
  };

  const bulkSend = async () => {
    if (selected.size === 0) {
      toast.error('Select at least one guest');
      return;
    }
    const ids = Array.from(selected);
    const ok = await confirmToast({
      title: `Send invitations to ${ids.length} guest${ids.length > 1 ? 's' : ''}?`,
      confirmText: 'Send',
    });
    if (!ok) return;

    const targets = ids.map(id => guests.find(g => g.id === id)).filter((g): g is Guest => !!g);
    setResending(new Set(ids));
    let success = 0;
    let failed = 0;
    for (const guest of targets) {
      try {
        const res = await fetch('/api/invitations/send-whatsapp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ guestId: guest.id, eventId: guest.event.id }),
          credentials: 'include',
        });
        if (res.ok) success++;
        else failed++;
      } catch {
        failed++;
      }
    }
    toast.success(`Sent to ${success} guest${success > 1 ? 's' : ''}${failed > 0 ? `, ${failed} failed` : ''}`);
    setSelected(new Set());
    setResending(new Set());
    fetchData();
  };

  const bulkDelete = async () => {
    if (selected.size === 0) {
      toast.error('Select at least one guest');
      return;
    }
    const ids = Array.from(selected);
    const mass = isMassDelete(ids.length, guests.length);
    const ok = await confirmToast({
      title: `Delete ${ids.length} selected guest${ids.length > 1 ? 's' : ''}?`,
      message: mass
        ? 'This permanently deletes every selected guest and cannot be undone.'
        : 'This cannot be undone.',
      confirmText: 'Delete',
      danger: true,
      requireText: mass ? 'DELETE' : undefined,
    });
    if (!ok) return;

    setDeleting(true);
    try {
      const res = await fetch('/api/guests/bulk-delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ guestIds: ids }),
        credentials: 'include',
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(`Deleted ${data.count} guest${data.count > 1 ? 's' : ''}`);
        setSelected(new Set());
        fetchData();
      } else {
        toast.error(data.error || 'Failed to delete');
      }
    } catch {
      toast.error('Network error');
    } finally {
      setDeleting(false);
    }
  };

  const resendInvitation = async (guest: Guest) => {
    const ok = await confirmToast({ title: 'Resend invitation to this guest?', confirmText: 'Resend' });
    if (!ok) return;
    setResending(new Set([guest.id]));
    try {
      const res = await fetch('/api/invitations/send-whatsapp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ guestId: guest.id, eventId: guest.event.id }),
        credentials: 'include',
      });
      if (res.ok) {
        toast.success('Invitation resent');
        fetchData();
      } else {
        const data = await res.json();
        toast.error(data.error || 'Failed to resend');
      }
    } catch {
      toast.error('Network error');
    } finally {
      setResending(new Set());
    }
  };

  const startEditing = (guest: Guest, field: 'name' | 'phone') => {
    setEditing({ id: guest.id, field });
    setEditValue(field === 'name' ? guest.name : guest.phone);
  };

  const saveEdit = async (guest: Guest) => {
    if (!editValue.trim()) {
      toast.error('Value cannot be empty');
      return;
    }
    try {
      const res = await fetch(`/api/guests/${guest.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [editing!.field]: editValue.trim() }),
        credentials: 'include',
      });
      if (res.ok) {
        toast.success('Guest updated');
        fetchData();
        setEditing(null);
        setEditValue('');
      } else {
        const data = await res.json();
        toast.error(data.error || 'Update failed');
      }
    } catch {
      toast.error('Network error');
    }
  };

  const cancelEdit = () => {
    setEditing(null);
    setEditValue('');
  };

  const deleteGuest = async (guestId: string) => {
    const ok = await confirmToast({
      title: 'Delete this guest?',
      message: 'This action cannot be undone.',
      confirmText: 'Delete',
      danger: true,
    });
    if (!ok) return;
    try {
      const res = await fetch(`/api/guests/${guestId}`, { method: 'DELETE', credentials: 'include' });
      if (res.ok) {
        toast.success('Guest deleted');
        fetchData();
      } else {
        const data = await res.json();
        toast.error(data.error || 'Delete failed');
      }
    } catch {
      toast.error('Network error');
    }
  };

  const getStatus = (guest: Guest) => {
    if (guest.checkedIn) return { label: 'Checked In', tone: 'success' as const, icon: <CheckCircle size={14} /> };
    if (guest.invitationSentAt) return { label: 'Sent', tone: 'brand' as const, icon: <Send size={14} /> };
    return { label: 'Pending', tone: 'warn' as const, icon: <Clock size={14} /> };
  };

  const stats = {
    total: guests.length,
    pending: guests.filter(g => !g.invitationSentAt).length,
    sent: guests.filter(g => g.invitationSentAt && !g.checkedIn).length,
    checkedIn: guests.filter(g => g.checkedIn).length,
  };

  const isResending = (id: string) => resending.has(id);

  const renderGuestItem = (guest: Guest) => {
    const status = getStatus(guest);
    const isSelected = selected.has(guest.id);
    const isEditingName = editing?.id === guest.id && editing?.field === 'name';
    const isEditingPhone = editing?.id === guest.id && editing?.field === 'phone';

    const editControls = (
      <>
        <button
          onClick={() => saveEdit(guest)}
          className="grid h-8 w-8 place-items-center rounded-tap text-success transition hover:bg-success-soft"
          aria-label="Save"
          type="button"
        >
          <Check size={16} />
        </button>
        <button
          onClick={cancelEdit}
          className="grid h-8 w-8 place-items-center rounded-tap text-danger transition hover:bg-danger-soft"
          aria-label="Cancel"
          type="button"
        >
          <X size={16} />
        </button>
      </>
    );

    return (
      <div key={guest.id}>
        {/* Mobile Card */}
        <AppCard padded={false} className="mb-2.5 p-4 sm:hidden">
          <div className="flex items-start gap-2.5">
            <input
              type="checkbox"
              checked={isSelected}
              onChange={() => toggleSelect(guest.id)}
              className="mt-1 h-4 w-4 shrink-0 rounded border-gray-300 accent-brand focus:ring-brand/40"
            />
            <div className="min-w-0 flex-1">
              {isEditingName ? (
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    className="w-full rounded-tap border border-gray-200 px-2.5 py-1.5 text-sm focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
                    autoFocus
                  />
                  {editControls}
                </div>
              ) : (
                <span className="text-[15px] font-semibold text-gray-900">{guest.name}</span>
              )}
              {isEditingPhone ? (
                <div className="mt-1 flex items-center gap-1">
                  <input
                    type="text"
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    className="w-full rounded-tap border border-gray-200 px-2.5 py-1.5 text-sm focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
                    autoFocus
                  />
                  {editControls}
                </div>
              ) : (
                <div className="mt-0.5 font-mono text-xs text-gray-400">{guest.phone}</div>
              )}
            </div>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <AppChip
              tone={guest.routingChannel === 'whatsapp' ? 'whatsapp' : 'neutral'}
              icon={guest.routingChannel === 'whatsapp' ? <MessageCircle size={11} /> : <Phone size={11} />}
            >
              {guest.routingChannel === 'whatsapp' ? 'WhatsApp' : 'SMS'}
            </AppChip>
            <AppChip tone={status.tone} icon={status.icon}>
              {status.label}
            </AppChip>
            <span className="text-[11px] text-gray-400">
              {guest.invitationSentAt ? new Date(guest.invitationSentAt).toLocaleString() : 'Not sent'}
            </span>
          </div>

          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 text-xs text-gray-500">
            <span className="font-medium">{guest.event.name}</span>
            <span className="text-gray-400">{new Date(guest.event.date).toLocaleDateString()}</span>
          </div>

          <div className="mt-3 flex items-center justify-between gap-2 border-t border-gray-100 pt-3">
            <AppButton
              variant={guest.invitationSentAt ? 'outline' : 'primary'}
              size="sm"
              className="flex-1"
              onClick={() => resendInvitation(guest)}
              disabled={isResending(guest.id)}
              loading={isResending(guest.id)}
            >
              {guest.invitationSentAt ? 'Resend Invitation' : 'Send Invitation'}
            </AppButton>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                onClick={() => startEditing(guest, 'name')}
                className="grid h-11 w-11 place-items-center rounded-tap border border-gray-200 text-brand transition hover:bg-brand-soft"
                title="Edit name"
                type="button"
              >
                <Edit2 size={15} />
              </button>
              <button
                onClick={() => startEditing(guest, 'phone')}
                className="grid h-11 w-11 place-items-center rounded-tap border border-gray-200 text-brand transition hover:bg-brand-soft"
                title="Edit phone"
                type="button"
              >
                <Phone size={15} />
              </button>
              <button
                onClick={() => deleteGuest(guest.id)}
                className="grid h-11 w-11 place-items-center rounded-tap border border-danger-border text-danger transition hover:bg-danger-soft"
                title="Delete guest"
                type="button"
              >
                <Trash2 size={15} />
              </button>
            </div>
          </div>
        </AppCard>

        {/* Desktop Table Row */}
        <tr className="hidden transition-colors hover:bg-gray-50/60 sm:table-row">
          <AppTableTd className="w-10">
            <input
              type="checkbox"
              checked={isSelected}
              onChange={() => toggleSelect(guest.id)}
              className="h-4 w-4 rounded border-gray-300 accent-brand focus:ring-brand/40"
            />
          </AppTableTd>
          <AppTableTd>
            {isEditingName ? (
              <div className="flex items-center gap-1">
                <input
                  type="text"
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  className="w-full rounded-tap border border-gray-200 px-2.5 py-1.5 text-sm focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
                  autoFocus
                />
                {editControls}
              </div>
            ) : (
              <div>
                <div className="font-semibold text-gray-900">{guest.name}</div>
                {isEditingPhone ? (
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      className="w-full rounded-tap border border-gray-200 px-2.5 py-1.5 text-sm focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
                      autoFocus
                    />
                    {editControls}
                  </div>
                ) : (
                  <div className="font-mono text-xs text-gray-500">{guest.phone}</div>
                )}
              </div>
            )}
          </AppTableTd>
          <AppTableTd>
            <div className="text-sm font-medium text-gray-800">{guest.event.name}</div>
            <div className="text-xs text-gray-400">{new Date(guest.event.date).toLocaleDateString()}</div>
          </AppTableTd>
          <AppTableTd>
            <AppChip
              tone={guest.routingChannel === 'whatsapp' ? 'whatsapp' : 'neutral'}
              icon={guest.routingChannel === 'whatsapp' ? <MessageCircle size={11} /> : <Phone size={11} />}
            >
              {guest.routingChannel === 'whatsapp' ? 'WhatsApp' : 'SMS'}
            </AppChip>
          </AppTableTd>
          <AppTableTd className="tabular-nums text-gray-500">
            {guest.invitationSentAt ? new Date(guest.invitationSentAt).toLocaleString() : '—'}
          </AppTableTd>
          <AppTableTd>
            <AppChip tone={status.tone} icon={status.icon}>
              {status.label}
            </AppChip>
          </AppTableTd>
          <AppTableTd align="right">
            <div className="flex items-center justify-end gap-1">
              <button
                onClick={() => startEditing(guest, 'name')}
                className="grid h-9 w-9 place-items-center rounded-tap text-brand transition hover:bg-brand-soft"
                title="Edit name"
                type="button"
              >
                <Edit2 size={15} />
              </button>
              <button
                onClick={() => startEditing(guest, 'phone')}
                className="grid h-9 w-9 place-items-center rounded-tap text-brand transition hover:bg-brand-soft"
                title="Edit phone"
                type="button"
              >
                <Edit2 size={15} />
              </button>
              <button
                onClick={() => deleteGuest(guest.id)}
                className="grid h-9 w-9 place-items-center rounded-tap text-danger transition hover:bg-danger-soft"
                title="Delete guest"
                type="button"
              >
                <Trash2 size={15} />
              </button>
              <AppButton
                variant={guest.invitationSentAt ? 'outline' : 'primary'}
                size="sm"
                className="ml-1.5"
                onClick={() => resendInvitation(guest)}
                disabled={isResending(guest.id)}
                loading={isResending(guest.id)}
              >
                {guest.invitationSentAt ? 'Resend' : 'Send Now'}
              </AppButton>
            </div>
          </AppTableTd>
        </tr>
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-6xl">
      <AppPageHeader
        eyebrow="Guest Management"
        title={<>All <span className="text-coral">Guests</span></>}
        description="View and manage all your guests across events."
        actions={
          <AppButton variant="outline" onClick={fetchData} icon={<RefreshCw size={15} />}>
            Refresh
          </AppButton>
        }
      />

      <div className="mt-6 grid grid-cols-2 gap-3 sm:mt-8 lg:grid-cols-4">
        <AppStat label="Total Guests" value={stats.total} icon={<Users size={18} />} tone="brand" />
        <AppStat label="Pending" value={stats.pending} icon={<Clock size={18} />} tone="warn" />
        <AppStat label="Sent" value={stats.sent} icon={<Send size={18} />} tone="brand" />
        <AppStat label="Checked In" value={stats.checkedIn} icon={<CheckCircle size={18} />} tone="success" />
      </div>

      <div className="mt-5 rounded-card border border-gray-200/80 bg-white p-3 shadow-elev-1 sm:mt-6 sm:p-4">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <select
            className={`${fieldClasses} pr-8`}
            value={filterEvent}
            onChange={e => setFilterEvent(e.target.value)}
            aria-label="Filter by event"
          >
            <option value="">All Events</option>
            {events.map(e => (
              <option key={e.id} value={e.id}>{e.name}</option>
            ))}
          </select>
          <select
            className={`${fieldClasses} pr-8`}
            value={filterStatus}
            onChange={e => setFilterStatus(e.target.value)}
            aria-label="Filter by status"
          >
            <option value="">All Status</option>
            <option value="pending">Pending</option>
            <option value="sent">Sent</option>
            <option value="checked_in">Checked In</option>
          </select>
          <select
            className={`${fieldClasses} pr-8`}
            value={filterChannel}
            onChange={e => setFilterChannel(e.target.value)}
            aria-label="Filter by channel"
          >
            <option value="">All Channels</option>
            <option value="whatsapp">WhatsApp</option>
            <option value="sms">SMS</option>
          </select>
        </div>
      </div>

      {selected.size > 0 && (
        <AppCard tone="tinted" padded={false} className="mt-4 flex flex-wrap items-center gap-2.5 p-3 sm:p-3.5">
          <span className="mr-auto text-sm font-semibold tabular-nums text-brand">{selected.size} selected</span>
          <AppButton variant="outline" size="sm" onClick={toggleSelectAll}>
            Deselect All
          </AppButton>
          <AppButton
            variant="primary"
            size="sm"
            onClick={bulkSend}
            disabled={resending.size > 0 || deleting}
            loading={resending.size > 0}
            icon={<Send size={14} />}
          >
            Send Selected
          </AppButton>
          <AppButton
            variant="danger"
            size="sm"
            onClick={bulkDelete}
            disabled={deleting || resending.size > 0}
            loading={deleting}
            icon={<Trash2 size={14} />}
          >
            Delete Selected
          </AppButton>
        </AppCard>
      )}

      <div className="mt-5">
        <AppTableShell>
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-16 text-sm text-gray-400">
              <Loader2 size={18} className="animate-spin text-brand" /> Loading guests…
            </div>
          ) : guests.length === 0 ? (
            <AppEmptyState
              icon={<SearchX size={24} />}
              title="No guests found"
              description="Add guests to your events to see them here."
            />
          ) : (
            <>
              <div className="max-h-[560px] overflow-y-auto p-3 sm:hidden">
                {guests.map(renderGuestItem)}
              </div>

              <div className="hidden sm:block">
                <table className="w-full text-sm">
                  <AppTableHead>
                    <AppTableTh className="w-10">
                      <input
                        type="checkbox"
                        checked={selected.size === guests.length && guests.length > 0}
                        onChange={toggleSelectAll}
                        className="h-4 w-4 rounded border-gray-300 accent-brand focus:ring-brand/40"
                        aria-label="Select all guests"
                      />
                    </AppTableTh>
                    <AppTableTh>Guest</AppTableTh>
                    <AppTableTh>Event</AppTableTh>
                    <AppTableTh>Channel</AppTableTh>
                    <AppTableTh>Sent Date</AppTableTh>
                    <AppTableTh>Status</AppTableTh>
                    <AppTableTh align="right">Actions</AppTableTh>
                  </AppTableHead>
                  <tbody className="divide-y divide-gray-100">
                    {guests.map(renderGuestItem)}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </AppTableShell>
      </div>
    </div>
  );
}
