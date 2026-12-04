'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import {
  FileText, Download, Search, RefreshCw, Building2,
  Calendar, Users, UserCheck, Mail, Loader2, AlertCircle,
  TrendingUp,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  AppButton,
  AppChip,
  AppEmptyState,
  AppInput,
  AppPageHeader,
  AppStat,
  AppTableShell,
  AppTableHead,
  AppTableTh,
  AppTableTd,
  AppToolbar,
} from '@/components/ui';

interface TenantReport {
  id: string;
  name: string;
  plan: string;
  totalEvents: number;
  totalGuests: number;
  checkedIn: number;
  invitationsSent: number;
  credits: number;
}

interface ReportsData {
  totalTenants: number;
  totalEvents: number;
  totalGuests: number;
  checkedIn: number;
  invitationsSent: number;
  tenants: TenantReport[];
}

export default function AdminReportsPage() {
  const { data: session, status: sessionStatus } = useSession();
  const router = useRouter();
  const [data, setData] = useState<ReportsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [exporting, setExporting] = useState<string | null>(null);
  const reportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (sessionStatus === 'loading') return;
    if (!session || (session.user as any)?.role !== 'SUPER_ADMIN') {
      router.push('/login');
    }
  }, [session, sessionStatus, router]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/reports', { credentials: 'include' });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || `HTTP ${res.status}`);
      const json = await res.json();
      const tenants: TenantReport[] = (json.tenants || []).sort(
        (a: TenantReport, b: TenantReport) => b.totalEvents - a.totalEvents
      );
      setData({ ...json, tenants });
    } catch (err: any) {
      toast.error(err.message || 'Failed to load reports');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const filteredTenants = (data?.tenants || []).filter(
    t => t.name.toLowerCase().includes(search.toLowerCase()) ||
         t.plan.toLowerCase().includes(search.toLowerCase())
  );

  const maxGuests = Math.max(...filteredTenants.map(t => t.totalGuests), 1);

  const exportExcel = async () => {
    setExporting('excel');
    try {
      const XLSX = await import('xlsx');
      const wsData = [
        ['Tenant', 'Plan', 'Events', 'Guests', 'Checked In', 'Invitations', 'Credits'],
        ...filteredTenants.map(t => [
          t.name, t.plan, t.totalEvents, t.totalGuests, t.checkedIn, t.invitationsSent, t.credits,
        ]),
      ];
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.aoa_to_sheet(wsData);
      ws['!cols'] = [
        { wch: 25 }, { wch: 12 }, { wch: 10 }, { wch: 10 },
        { wch: 12 }, { wch: 14 }, { wch: 10 },
      ];
      XLSX.utils.book_append_sheet(wb, ws, 'Reports');
      XLSX.writeFile(wb, `admin-reports-${new Date().toISOString().slice(0, 10)}.xlsx`);
      toast.success('Excel exported');
    } catch {
      toast.error('Failed to export Excel');
    } finally {
      setExporting(null);
    }
  };

  const exportPDF = async () => {
    if (!reportRef.current) return;
    setExporting('pdf');
    try {
      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
        import('html2canvas'),
        import('jspdf'),
      ]);
      const canvas = await html2canvas(reportRef.current, { scale: 2, useCORS: true });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('l', 'mm', 'a4');
      const pdfW = pdf.internal.pageSize.getWidth();
      const pdfH = (canvas.height * pdfW) / canvas.width;
      pdf.addImage(imgData, 'PNG', 0, 0, pdfW, pdfH);
      pdf.save(`admin-reports-${new Date().toISOString().slice(0, 10)}.pdf`);
      toast.success('PDF exported');
    } catch {
      toast.error('Failed to export PDF');
    } finally {
      setExporting(null);
    }
  };

  const exportWord = async () => {
    setExporting('word');
    try {
      const docx = await import('docx');
      const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
        WidthType, HeadingLevel } = docx;

      const headerCell = (text: string) =>
        new TableCell({
          children: [new Paragraph({ children: [new TextRun({ text, bold: true, size: 20, color: 'FFFFFF' })] })],
          shading: { fill: '0D4B4B' },
          width: { size: 14, type: WidthType.PERCENTAGE },
        });

      const dataCell = (text: string) =>
        new TableCell({
          children: [new Paragraph({ children: [new TextRun({ text, size: 20 })] })],
          width: { size: 14, type: WidthType.PERCENTAGE },
        });

      const doc = new Document({
        sections: [{
          children: [
            new Paragraph({
              heading: HeadingLevel.HEADING_1,
              children: [new TextRun({ text: 'Admin Reports', bold: true, size: 32, color: '0D4B4B' })],
              spacing: { after: 200 },
            }),
            new Paragraph({
              children: [
                new TextRun({ text: `Generated: ${new Date().toLocaleDateString()}`, size: 20, color: '666666' }),
              ],
              spacing: { after: 300 },
            }),
            new Paragraph({
              children: [
                new TextRun({ text: `Total Tenants: ${data?.totalTenants ?? 0}  |  `, bold: true, size: 22 }),
                new TextRun({ text: `Total Events: ${data?.totalEvents ?? 0}  |  `, bold: true, size: 22 }),
                new TextRun({ text: `Total Guests: ${data?.totalGuests ?? 0}`, bold: true, size: 22 }),
              ],
              spacing: { after: 400 },
            }),
            new Table({
              rows: [
                new TableRow({
                  children: [
                    headerCell('Tenant'), headerCell('Plan'), headerCell('Events'),
                    headerCell('Guests'), headerCell('Checked In'), headerCell('Invitations'),
                    headerCell('Credits'),
                  ],
                }),
                ...filteredTenants.map(t =>
                  new TableRow({
                    children: [
                      dataCell(t.name), dataCell(t.plan), dataCell(String(t.totalEvents)),
                      dataCell(String(t.totalGuests)), dataCell(String(t.checkedIn)),
                      dataCell(String(t.invitationsSent)), dataCell(String(t.credits)),
                    ],
                  })
                ),
              ],
              width: { size: 100, type: WidthType.PERCENTAGE },
            }),
          ],
        }],
      });

      const blob = await Packer.toBlob(doc);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `admin-reports-${new Date().toISOString().slice(0, 10)}.docx`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Word exported');
    } catch {
      toast.error('Failed to export Word');
    } finally {
      setExporting(null);
    }
  };

  if (sessionStatus === 'loading' || (!data && loading)) {
    return (
      <div className="flex items-center justify-center py-32">
        <Loader2 size={28} className="animate-spin text-brand" />
      </div>
    );
  }

  if (!data && !loading) {
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-4">
        <div className="w-14 h-14 rounded-blob bg-danger-soft flex items-center justify-center">
          <AlertCircle size={24} className="text-danger" />
        </div>
        <p className="text-sm font-semibold text-gray-900">Failed to load reports</p>
        <AppButton onClick={fetchData}>Retry</AppButton>
      </div>
    );
  }

  const summaryCards = [
    { label: 'Total Tenants', value: data!.totalTenants, icon: <Building2 size={18} />, tone: 'brand' as const },
    { label: 'Total Events', value: data!.totalEvents, icon: <Calendar size={18} />, tone: 'info' as const },
    { label: 'Total Guests', value: data!.totalGuests, icon: <Users size={18} />, tone: 'neutral' as const },
    { label: 'Checked In', value: data!.checkedIn, icon: <UserCheck size={18} />, tone: 'success' as const },
    { label: 'Invitations Sent', value: data!.invitationsSent, icon: <Mail size={18} />, tone: 'warn' as const },
  ];

  return (
    <div className="space-y-8">
      <AppPageHeader
        eyebrow="Admin Panel"
        title="Reports"
        description="Platform-wide analytics across all tenants."
        actions={
          <>
            <AppButton
              variant="outline"
              onClick={exportPDF}
              disabled={!!exporting}
              loading={exporting === 'pdf'}
              icon={<FileText size={14} />}
            >
              PDF
            </AppButton>
            <AppButton
              variant="outline"
              onClick={exportExcel}
              disabled={!!exporting}
              loading={exporting === 'excel'}
              icon={<Download size={14} />}
            >
              Excel
            </AppButton>
            <AppButton
              variant="outline"
              onClick={exportWord}
              disabled={!!exporting}
              loading={exporting === 'word'}
              icon={<FileText size={14} />}
            >
              Word
            </AppButton>
          </>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
        {summaryCards.map(card => (
          <AppStat
            key={card.label}
            label={card.label}
            value={card.value.toLocaleString()}
            icon={card.icon}
            tone={card.tone}
          />
        ))}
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
        <AppButton
          variant="outline"
          onClick={fetchData}
          disabled={loading}
          icon={<RefreshCw size={14} className={loading ? 'animate-spin' : ''} />}
        >
          Refresh
        </AppButton>
      </AppToolbar>

      <div ref={reportRef}>
        <AppTableShell>
          <table className="w-full min-w-[980px]">
            <AppTableHead>
              <AppTableTh>Tenant</AppTableTh>
              <AppTableTh>Plan</AppTableTh>
              <AppTableTh>Events</AppTableTh>
              <AppTableTh>Guests</AppTableTh>
              <AppTableTh>Checked In</AppTableTh>
              <AppTableTh>Invitations</AppTableTh>
              <AppTableTh>Credits</AppTableTh>
              <AppTableTh>Guest Distribution</AppTableTh>
            </AppTableHead>
            <tbody className="divide-y divide-gray-50">
              {loading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i}>
                    <td colSpan={8} className="px-4 sm:px-5 py-4">
                      <div className="h-4 bg-gray-100 rounded-full animate-pulse w-3/4" />
                    </td>
                  </tr>
                ))
              ) : filteredTenants.length === 0 ? (
                <tr>
                  <td colSpan={8}>
                    <AppEmptyState
                      size="sm"
                      icon={<Building2 size={22} />}
                      title="No tenants found"
                      description="Try adjusting your search."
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
                        <p className="text-sm font-semibold text-gray-900 truncate max-w-[200px]">{tenant.name}</p>
                      </div>
                    </AppTableTd>
                    <AppTableTd>
                      <AppChip tone="neutral">{tenant.plan}</AppChip>
                    </AppTableTd>
                    <AppTableTd>
                      <div className="flex items-center gap-1.5 text-sm font-medium text-gray-700">
                        <Calendar size={13} className="text-gray-400" />
                        {tenant.totalEvents}
                      </div>
                    </AppTableTd>
                    <AppTableTd>
                      <div className="flex items-center gap-1.5 text-sm font-medium text-gray-700">
                        <Users size={13} className="text-gray-400" />
                        {tenant.totalGuests}
                      </div>
                    </AppTableTd>
                    <AppTableTd>
                      <div className="flex items-center gap-1.5 text-sm font-medium text-gray-700">
                        <UserCheck size={13} className="text-success" />
                        {tenant.checkedIn}
                      </div>
                    </AppTableTd>
                    <AppTableTd>
                      <div className="flex items-center gap-1.5 text-sm font-medium text-gray-700">
                        <Mail size={13} className="text-coral" />
                        {tenant.invitationsSent}
                      </div>
                    </AppTableTd>
                    <AppTableTd>
                      <span className="text-sm font-semibold text-brand">{tenant.credits}</span>
                    </AppTableTd>
                    <AppTableTd>
                      <div className="w-full max-w-[160px]">
                        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-brand to-brand/70 rounded-full transition-all duration-500"
                            style={{ width: `${Math.max((tenant.totalGuests / maxGuests) * 100, 2)}%` }}
                          />
                        </div>
                        <p className="text-[10px] text-gray-400 mt-1">{tenant.totalGuests.toLocaleString()} guests</p>
                      </div>
                    </AppTableTd>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </AppTableShell>
      </div>

      {!loading && data && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-gray-500">
          <span>Showing {filteredTenants.length} of {data.tenants.length} tenants</span>
          <span className="flex items-center gap-1.5 text-xs text-gray-400">
            <TrendingUp size={12} />
            Sorted by most active (events)
          </span>
        </div>
      )}
    </div>
  );
}
