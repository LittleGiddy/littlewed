'use client';

import { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import {
  Users, Search, Download, Share2, ArrowLeft, Loader2,
  CheckCircle, Clock, MessageCircle, Phone
} from 'lucide-react';
import toast from 'react-hot-toast';
import { phoneMatches } from '@/lib/phone';
import { AppButton, AppCard, AppPageHeader, AppEmptyState } from '@/components/ui';

interface Guest {
  id: string;
  name: string;
  phone: string;
  routingChannel: string;
  checkedIn: boolean;
  eventId: string;
  event?: { name: string };
}

export default function BackupGuestsPage() {
  const [guests, setGuests] = useState<Guest[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 25;

  useEffect(() => {
    const fetchGuests = async () => {
      setLoading(true);
      try {
        const res = await fetch('/api/guests/all', { credentials: 'include' });
        if (res.ok) {
          const data = await res.json();
          setGuests(data.guests || []);
        } else {
          toast.error('Failed to load guests');
        }
      } catch {
        toast.error('Network error');
      } finally {
        setLoading(false);
      }
    };
    fetchGuests();
  }, []);

  const filtered = useMemo(() => {
    if (!search.trim()) return guests;
    const term = search.trim().toLowerCase();
    return guests.filter(g =>
      g.name.toLowerCase().includes(term) ||
      phoneMatches(g.phone, term) ||
      (g.event?.name?.toLowerCase().includes(term))
    );
  }, [guests, search]);

  const totalPages = Math.ceil(filtered.length / pageSize);
  const paginated = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  const goToPage = (page: number) => {
    if (page < 1 || page > totalPages) return;
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const exportCSV = () => {
    const headers = ['Name', 'Phone', 'Channel', 'Checked In', 'Event'];
    const rows = filtered.map(g => [
      g.name,
      g.phone || '',
      g.routingChannel === 'whatsapp' ? 'WhatsApp' : 'SMS',
      g.checkedIn ? 'Yes' : 'No',
      g.event?.name || 'Unknown',
    ]);
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `guests-backup-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filtered.length} guests`);
  };

  const sharePage = async () => {
    const url = window.location.href;
    const shareData = {
      title: 'Guest Database',
      text: 'Check out the guest database for all events.',
      url: url,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
        toast.success('Shared successfully!');
      } catch (error: unknown) {
        if (!(error instanceof Error) || error.name !== 'AbortError') {
          toast.error('Share cancelled or failed');
        }
      }
    } else {
      try {
        await navigator.clipboard.writeText(url);
        toast.success('Link copied to clipboard!');
      } catch {
        toast.error('Failed to copy link');
      }
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-3">
        <Loader2 size={32} className="animate-spin text-brand" />
        <p className="text-sm text-gray-500">Loading all guests...</p>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 pb-10">
      <Link href="/client/dashboard" className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand bg-brand-soft border border-brand/20 rounded-tap px-3.5 py-2 transition hover:bg-brand-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand mb-4">
        <ArrowLeft size={14} /> Dashboard
      </Link>

      <AppPageHeader
        eyebrow="Guests"
        title="Guest Database"
        description={`All guests across all events - ${guests.length} total`}
        className="mb-6"
        actions={(
          <>
            <AppButton variant="primary" onClick={exportCSV} disabled={filtered.length === 0} icon={<Download size={16} />}>
              Export CSV
            </AppButton>
            <AppButton variant="outline" onClick={sharePage} icon={<Share2 size={16} />}>
              Share
            </AppButton>
          </>
        )}
      />

      <div className="relative mb-5">
        <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" aria-hidden="true" />
        <input
          type="text"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }}
          placeholder="Search by name, phone, or event..."
          aria-label="Search guests"
          className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-tap bg-white shadow-elev-1 focus:outline-none focus:border-brand focus:ring-4 focus:ring-brand/10 text-sm transition-all duration-150 ease-soft"
        />
      </div>

      <div className="flex flex-wrap gap-2 text-xs sm:text-sm text-gray-600 mb-4">
        <span className="bg-white border border-gray-200 px-3 py-1.5 rounded-full shadow-elev-1">Total: <span className="font-semibold text-gray-900 tabular-nums">{guests.length}</span></span>
        <span className="bg-success-soft text-success border border-success-border px-3 py-1.5 rounded-full flex items-center gap-1.5">
          <CheckCircle size={14} /> Checked In: <span className="font-semibold tabular-nums">{guests.filter(g => g.checkedIn).length}</span>
        </span>
        <span className="bg-warn-soft text-warn border border-warn-border px-3 py-1.5 rounded-full flex items-center gap-1.5">
          <Clock size={14} /> Pending: <span className="font-semibold tabular-nums">{guests.filter(g => !g.checkedIn).length}</span>
        </span>
        {search && <span className="bg-brand-soft text-brand border border-brand/15 px-3 py-1.5 rounded-full">Filtered: <span className="font-semibold tabular-nums">{filtered.length}</span></span>}
      </div>

      {paginated.length === 0 ? (
        <AppCard>
          <AppEmptyState
            icon={<Users size={28} />}
            title="No guests found"
            description={search ? 'Try a different name, phone number, or event.' : 'Guests from your events will appear here.'}
            action={search ? <AppButton variant="outline" onClick={() => setSearch('')}>Clear search</AppButton> : undefined}
          />
        </AppCard>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {paginated.map(guest => (
            <AppCard key={guest.id} padded={false} className="p-4">
              <div className="min-w-0">
                <p className="font-semibold text-gray-900 truncate">{guest.name}</p>
                <div className="flex items-center gap-2 text-xs text-gray-500 mt-1">
                  <span className="truncate">{guest.phone || 'No phone'}</span>
                  <span aria-hidden="true">•</span>
                  <span className={`inline-flex items-center gap-1 shrink-0 ${guest.checkedIn ? 'text-success' : 'text-warn'}`}>
                    {guest.checkedIn ? <CheckCircle size={12} /> : <Clock size={12} />}
                    {guest.checkedIn ? 'Checked in' : 'Pending'}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                  {guest.routingChannel === 'whatsapp' ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-success bg-success-soft border border-success-border px-2 py-0.5 rounded-full">
                      <MessageCircle size={10} /> WhatsApp
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-gray-600 bg-gray-100 border border-gray-200 px-2 py-0.5 rounded-full">
                      <Phone size={10} /> SMS
                    </span>
                  )}
                  <span className="text-[10px] text-gray-500 bg-gray-50 border border-gray-200 px-2 py-0.5 rounded-full truncate max-w-[10rem]">
                    {guest.event?.name || 'Unknown event'}
                  </span>
                </div>
              </div>
            </AppCard>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mt-6 pt-4 border-t border-gray-200">
          <span className="text-sm text-gray-500">
            Showing {((currentPage - 1) * pageSize) + 1} - {Math.min(currentPage * pageSize, filtered.length)} of {filtered.length}
          </span>
          <div className="flex items-center gap-2">
            <AppButton variant="outline" size="sm" onClick={() => goToPage(currentPage - 1)} disabled={currentPage === 1}>
              Previous
            </AppButton>
            <span className="px-2 text-sm font-semibold text-gray-700 tabular-nums min-w-[3.5rem] text-center">
              {currentPage} / {totalPages}
            </span>
            <AppButton variant="outline" size="sm" onClick={() => goToPage(currentPage + 1)} disabled={currentPage === totalPages}>
              Next
            </AppButton>
          </div>
        </div>
      )}
    </div>
  );
}

