// app/client/pending-activation/page.tsx
'use client';

import { useSession } from 'next-auth/react';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Clock, AlertCircle, Mail, LogOut, RefreshCw } from 'lucide-react';
import { signOut } from 'next-auth/react';
import { AppButton, AppChip } from '@/components/ui';

export default function PendingActivationPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  // If user becomes active, redirect to dashboard
  useEffect(() => {
    const checkActivation = async () => {
      if (status === 'loading') return;
      
      if (!session) {
        router.push('/login');
        return;
      }

      // Check if user is now active
      try {
        const res = await fetch('/api/auth/check-tenant', {
          credentials: 'include',
          cache: 'no-store',
        });
        const data = await res.json();

        // If user is now active, redirect to dashboard
        if (data.isActive === true) {
          router.push('/client/dashboard');
        }
      } catch (error) {
        console.error('Error checking activation status:', error);
      }
    };

    checkActivation();
    // Poll every 10 seconds to check if activated
    const interval = setInterval(checkActivation, 10000);
    return () => clearInterval(interval);
  }, [session, status, router]);

  const userEmail = session?.user?.email || 'your email';
  const userName = session?.user?.name || 'User';

  if (status === 'loading') {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center bg-canvas px-4">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-brand border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-sm text-muted">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] bg-canvas flex items-center justify-center p-4 py-8 sm:py-12">
      <div className="w-full max-w-md">
        <div className="h-1.5 bg-gradient-to-r from-brand-600 via-coral to-brand rounded-t-card" />

        <div className="bg-white rounded-b-card border border-gray-200/80 shadow-elev-2 overflow-hidden">
          <div className="p-6 sm:p-8 text-center">
            <div className="relative w-20 h-20 sm:w-24 sm:h-24 mx-auto mb-6">
              <div className="absolute inset-0 rounded-full border-2 border-brand/10 animate-ping" />
              <div className="absolute inset-[-6px] rounded-full border-2 border-coral/15 animate-pulse" />
              <div className="relative w-full h-full rounded-full bg-gradient-to-br from-brand-600 to-brand-deep flex items-center justify-center shadow-brand">
                <Clock className="w-9 h-9 sm:w-10 sm:h-10 text-white" />
              </div>
            </div>

            <AppChip
              tone="warn"
              className="gap-2 px-3.5 py-1.5 mb-4 text-[11px] font-bold uppercase tracking-wider"
            >
              <span className="w-2 h-2 rounded-full bg-warn animate-pulse" />
              Pending Approval
            </AppChip>

            <h1 className="font-display text-2xl sm:text-3xl font-black text-ink mb-2 leading-tight">
              Account <span className="text-coral">Pending</span>
            </h1>

            <p className="text-muted text-sm mb-2">
              Hi <strong className="text-ink">{userName}</strong>, your account is awaiting approval from an administrator.
            </p>
            <p className="text-gray-400 text-sm mb-6">
              You&apos;ll receive a notification as soon as your account is activated.
            </p>

            <div className="inline-flex max-w-full items-center gap-2 bg-brand/10 border border-brand/20 rounded-full px-4 py-2 text-sm font-semibold text-brand mb-6">
              <Mail className="w-4 h-4 shrink-0" />
              <span className="truncate">{userEmail}</span>
            </div>

            <div className="bg-warn-soft border border-warn-border rounded-tap p-4 text-left flex items-start gap-3 mb-6">
              <div className="w-8 h-8 rounded-lg bg-warn-soft0/10 flex items-center justify-center shrink-0">
                <AlertCircle className="w-4 h-4 text-warn" />
              </div>
              <div>
                <p className="text-sm font-semibold text-warn">What happens next?</p>
                <p className="text-sm text-warn/90 mt-0.5 tabular-nums">
                  A super administrator will review and activate your account. This usually takes 24-48 hours.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-center gap-2 text-xs text-gray-400 mb-6">
              <RefreshCw size={12} className="text-brand" />
              <span>This page automatically refreshes to check your status</span>
            </div>

            <div className="space-y-3">
              <AppButton
                variant="secondary"
                size="lg"
                fullWidth
                icon={<LogOut className="w-4 h-4" />}
                onClick={() => signOut({ redirect: true, callbackUrl: '/login' })}
              >
                Sign Out
              </AppButton>

              <AppButton
                variant="outline"
                size="lg"
                fullWidth
                icon={<Clock className="w-4 h-4" />}
                onClick={() => window.location.reload()}
              >
                Check Status Now
              </AppButton>
            </div>

            <p className="text-xs text-gray-400 mt-6">
              Think this is a mistake?{' '}
              <a href="mailto:support@littlewed.com" className="text-brand font-semibold hover:underline">
                Contact support
              </a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
