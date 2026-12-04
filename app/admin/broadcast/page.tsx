'use client';

import { useRef, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { Megaphone, Send, FileUp, X, Users, Mail } from 'lucide-react';
import {
  AppButton,
  AppCard,
  AppInput,
  AppPageHeader,
  AppStat,
  AppTextarea,
} from '@/components/ui';

const AUDIENCES = [
  { value: 'all', label: 'All users', desc: 'Every active wedding owner and staff account' },
  { value: 'clients', label: 'Wedding owners', desc: 'Only CLIENT (owner) accounts' },
  { value: 'staff', label: 'Staff', desc: 'Only STAFF accounts' },
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function BroadcastPage() {
  const { data: session, status: sessionStatus } = useSession();
  const router = useRouter();
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [audience, setAudience] = useState('all');
  const [mode, setMode] = useState<'users' | 'external'>('users');
  const [externalText, setExternalText] = useState('');
  const [fileName, setFileName] = useState('');
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<{ userCount: number; externalCount?: number; emailed: number; failedEmails: number } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (sessionStatus === 'loading') return null;
  if (!session || (session.user as any)?.role !== 'SUPER_ADMIN') {
    router.push('/login');
    return null;
  }

  const parseExternalEmails = (raw: string): { valid: string[]; invalid: number } => {
    const tokens = raw
      .split(/[,\n;\t]+/)
      .map(t => t.trim().toLowerCase())
      .filter(t => t.length > 0);
    const valid = Array.from(new Set(tokens.filter(t => EMAIL_RE.test(t))));
    const invalid = tokens.length - valid.length;
    return { valid, invalid };
  };

  const validatedEmails = parseExternalEmails(externalText);

  const handleFileUpload = (file: File) => {
    const name = file.name.toLowerCase();
    if (!name.endsWith('.csv') && !name.endsWith('.txt')) {
      toast.error('Please upload a .csv or .txt file');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      if (!text.trim()) {
        toast.error('File is empty');
        return;
      }
      setFileName(file.name);
      setExternalText(prev => (prev.trim() ? prev.trim() + '\n' : '') + text.trim());
      toast.success('Emails loaded from file');
    };
    reader.readAsText(file);
  };

  const handleSend = async () => {
    if (!subject.trim() || !message.trim()) {
      toast.error('Subject and message are required');
      return;
    }
    if (mode === 'external' && validatedEmails.valid.length === 0) {
      toast.error('Paste or import at least one valid email address');
      return;
    }
    setSending(true);
    setResult(null);
    try {
      const res = await fetch('/api/admin/broadcast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(
          mode === 'external'
            ? { subject, message, externalEmails: validatedEmails.valid }
            : { subject, message, audience }
        ),
      });
      const data = await res.json();
      if (res.ok) {
        setResult({
          userCount: data.userCount || 0,
          externalCount: data.externalCount,
          emailed: data.emailed || 0,
          failedEmails: data.failedEmails || 0,
        });
        toast.success(
          mode === 'external'
            ? `Broadcast sent to ${data.externalCount || 0} email${(data.externalCount || 0) === 1 ? '' : 's'}`
            : `Broadcast sent to ${data.userCount || 0} user${(data.userCount || 0) === 1 ? '' : 's'}`
        );
        setSubject('');
        setMessage('');
        if (mode === 'external') setExternalText('');
      } else {
        toast.error(data.error || 'Failed to send broadcast');
      }
    } catch {
      toast.error('Network error');
    } finally {
      setSending(false);
    }
  };

  const modeClass = (isActive: boolean) =>
    `text-left rounded-tap border px-4 py-3 min-h-11 transition-colors ${
      isActive ? 'border-brand bg-brand-soft' : 'border-gray-200 hover:border-gray-300'
    }`;

  return (
    <div className="space-y-6">
      <AppPageHeader
        eyebrow="Admin Panel"
        title="Broadcast"
        description="Notify owners and staff by email, in-app, and push notification."
      />

      <AppCard padded={false} className="max-w-2xl overflow-hidden">
        <div className="px-4 sm:px-5 py-4 border-b border-gray-100 flex items-center gap-3">
          <div className="w-10 h-10 rounded-tap bg-brand-soft flex items-center justify-center text-brand">
            <Megaphone size={20} />
          </div>
          <div>
            <h2 className="text-[15px] font-semibold text-gray-900">Send Broadcast</h2>
            <p className="text-xs text-gray-400">Reaches owners and staff through every channel.</p>
          </div>
        </div>

        <div className="p-4 sm:p-6 space-y-5">
          <div>
            <label className="block text-[13px] font-semibold text-gray-700 mb-1.5">Recipients</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-lg">
              <button
                type="button"
                onClick={() => setMode('users')}
                className={modeClass(mode === 'users')}
              >
                <p className={`text-sm font-semibold flex items-center gap-1.5 ${mode === 'users' ? 'text-brand' : 'text-gray-800'}`}>
                  <Users size={15} /> Platform accounts
                </p>
                <p className="text-xs text-gray-400 mt-0.5">Owners and staff (email, in-app, push)</p>
              </button>
              <button
                type="button"
                onClick={() => setMode('external')}
                className={modeClass(mode === 'external')}
              >
                <p className={`text-sm font-semibold flex items-center gap-1.5 ${mode === 'external' ? 'text-brand' : 'text-gray-800'}`}>
                  <Mail size={15} /> External email list
                </p>
                <p className="text-xs text-gray-400 mt-0.5">Paste or import emails (bulk marketing, email only)</p>
              </button>
            </div>
          </div>

          {mode === 'users' && (
            <div>
              <label className="block text-[13px] font-semibold text-gray-700 mb-1.5">Audience</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {AUDIENCES.map((a) => (
                  <button
                    key={a.value}
                    type="button"
                    onClick={() => setAudience(a.value)}
                    className={modeClass(audience === a.value)}
                  >
                    <p className={`text-sm font-semibold ${audience === a.value ? 'text-brand' : 'text-gray-800'}`}>{a.label}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{a.desc}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {mode === 'external' && (
            <div>
              <AppTextarea
                label="External email list"
                value={externalText}
                onChange={(e) => { setExternalText(e.target.value); if (fileName) setFileName(''); }}
                rows={6}
                placeholder={'Paste one email per line (or comma-separated)...\ne.g. guest1@example.com, guest2@example.com'}
              />
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.txt"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileUpload(file);
                  e.target.value = '';
                }}
              />
              <div className="flex flex-wrap items-center gap-3 mt-2">
                <AppButton
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  icon={<FileUp size={14} />}
                >
                  Import .csv / .txt
                </AppButton>
                {fileName && (
                  <span className="inline-flex items-center gap-1 text-xs text-gray-500">
                    <span className="font-medium text-brand">{fileName}</span>
                    <button onClick={() => { setFileName(''); }} className="p-1 rounded text-gray-400 hover:bg-gray-100" title="Clear file name">
                      <X size={12} />
                    </button>
                  </span>
                )}
                {externalText.trim() && (
                  <span className={`text-xs ${validatedEmails.invalid > 0 ? 'text-danger' : 'text-gray-400'}`}>
                    {validatedEmails.valid.length} valid email{validatedEmails.valid.length === 1 ? '' : 's'}
                    {validatedEmails.invalid > 0 ? `, ${validatedEmails.invalid} ignored` : ''}
                  </span>
                )}
              </div>
            </div>
          )}

          <AppInput
            label="Subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="e.g. Scheduled maintenance this weekend"
          />

          <div>
            <AppTextarea
              label="Message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={5}
              placeholder="Write your announcement here..."
            />
            <p className="text-xs text-gray-400 mt-1.5">
              {mode === 'external'
                ? 'Emails are sent from admin@littlewed.co.tz. External lists receive email only (no in-app or push).'
                : 'Sent as an email from admin@littlewed.co.tz, plus an in-app notification and push alert.'}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <AppButton
              onClick={handleSend}
              disabled={sending}
              loading={sending}
              icon={<Send size={16} />}
            >
              Send Broadcast
            </AppButton>
          </div>
        </div>
      </AppCard>

      {result && (
        <AppCard className="max-w-2xl">
          <h3 className="text-[15px] font-semibold text-gray-900 mb-3">Broadcast Result</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <AppStat
              label={mode === 'external' ? 'Recipients' : 'Users notified'}
              value={mode === 'external' ? result.externalCount ?? 0 : result.userCount}
              tone="neutral"
            />
            <AppStat label="Emails sent" value={result.emailed} tone="brand" />
            <AppStat label="Email failures" value={result.failedEmails} tone="danger" />
          </div>
        </AppCard>
      )}
    </div>
  );
}
