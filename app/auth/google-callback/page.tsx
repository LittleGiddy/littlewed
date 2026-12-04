'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSession, signOut } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Building, AlertCircle, LogOut, Loader2 } from 'lucide-react';
import { AppButton, AppCard, AppInput } from '@/components/ui';

function GoogleCallbackInner() {
  const { data: session, status, update } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const intent = searchParams.get('intent') === 'login' ? 'login' : 'signup';

  const [phase, setPhase] = useState<'checking' | 'needsOrg' | 'redirecting'>('checking');
  const [orgName, setOrgName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (status === 'loading') return;

    if (!session?.user) {
      router.replace('/login');
      return;
    }

    let cancelled = false;

    (async () => {
      try {
        const res = await fetch('/api/auth/check-tenant', { credentials: 'include', cache: 'no-store' });
        const data = await res.json();
        if (cancelled) return;

        if (data.hasTenant) {
          setPhase('redirecting');
          if (data.role === 'SUPER_ADMIN') window.location.href = '/admin/dashboard';
          else if (data.role === 'STAFF') window.location.href = '/client/staff/dashboard';
          else window.location.href = '/client/dashboard';
        } else {
          setPhase('needsOrg');
        }
      } catch {
        if (!cancelled) setError('Could not verify your account. Please try again.');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [session, status, router]);

  const subdomainFromName = (value: string) =>
    value.trim().toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');

  const handleCreateOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgName.trim()) {
      setError('Please enter an organization name.');
      return;
    }
    if (!phone.trim()) {
      setError('Please enter your phone number.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/auth/complete-signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ businessName: orgName.trim(), subdomain: subdomainFromName(orgName), phone: phone.trim() }),
        credentials: 'include',
      });
      const data = await res.json();

      if (res.ok) {
        await update(); // refresh the JWT so it now carries the new tenant
        setPhase('redirecting');
        window.location.href = '/client/pending-activation';
      } else {
        setError(data.error || 'Failed to create your organization. Please try again.');
        setSubmitting(false);
      }
    } catch {
      setError('Network error. Please try again.');
      setSubmitting(false);
    }
  };

  if (phase === 'checking' || phase === 'redirecting' || status === 'loading') {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center bg-canvas px-4 py-10">
        <AppCard tone="raised" className="w-full max-w-md text-center p-8 sm:p-10">
          <Loader2 className="w-12 h-12 text-brand animate-spin mx-auto mb-5" aria-hidden="true" />
          <p className="text-[15px] text-muted">
            {phase === 'redirecting' ? 'Taking you to your dashboard…' : 'Checking your account…'}
          </p>
        </AppCard>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] flex items-center justify-center bg-canvas px-4 py-10">
      <AppCard tone="raised" className="w-full max-w-md text-center p-6 sm:p-10">
        <div className="w-16 h-16 rounded-card bg-brand/10 border border-brand/15 flex items-center justify-center text-brand mx-auto mb-4">
          <Building size={32} aria-hidden="true" />
        </div>
        <h2 className="font-display text-[22px] font-black text-ink mb-2 leading-tight">
          {intent === 'login' ? "Let's finish setting up your account" : 'Create your organization'}
        </h2>
        <p className="text-muted text-sm leading-relaxed mb-6">
          {intent === 'login' ? (
            <>
              We don&apos;t see an organization linked to <strong className="text-ink">{session?.user?.email}</strong> yet. Create one to
              continue - it only takes a second.
            </>
          ) : (
            <>
              You&apos;re signed in as <strong className="text-ink">{session?.user?.email}</strong>. Give your organization a name to finish
              creating your account.
            </>
          )}
        </p>

        <form onSubmit={handleCreateOrg} className="text-left space-y-4">
          <AppInput
            type="text"
            label="Organization Name"
            value={orgName}
            onChange={(e) => setOrgName(e.target.value)}
            placeholder="e.g., ABC Events"
            autoFocus
            disabled={submitting}
            autoComplete="organization"
            hint={
              orgName ? (
                <>
                  Your URL: <strong className="text-brand">{subdomainFromName(orgName)}.littlewed.co.tz</strong>
                </>
              ) : undefined
            }
          />

          <AppInput
            type="tel"
            label="Phone Number"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="e.g., +255 700 000 000"
            disabled={submitting}
            inputMode="tel"
            autoComplete="tel"
            className="tabular-nums"
            hint="We'll use this to reach you about your account and credit requests."
          />

          {error && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-tap border border-danger-border bg-danger-soft px-3.5 py-2.5 text-[13px] font-semibold text-danger"
            >
              <AlertCircle size={16} className="shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <AppButton
            type="submit"
            size="lg"
            fullWidth
            loading={submitting}
            loadingText="Creating…"
            disabled={!orgName.trim() || !phone.trim()}
          >
            Create Organization
          </AppButton>
        </form>

        <AppButton
          variant="ghost"
          size="sm"
          onClick={() => signOut({ callbackUrl: '/login' })}
          icon={<LogOut size={14} />}
          className="mt-4 text-gray-500"
        >
          Not you? Sign out
        </AppButton>
      </AppCard>
    </div>
  );
}

export default function GoogleCallbackPage() {
  return (
    <Suspense fallback={null}>
      <GoogleCallbackInner />
    </Suspense>
  );
}
