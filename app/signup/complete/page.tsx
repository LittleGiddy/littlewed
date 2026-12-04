// app/signup/complete/page.tsx
'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Loader2, Phone } from 'lucide-react';
import toast from 'react-hot-toast';
import { AppButton, AppCard, AppInput } from '@/components/ui';

export default function SignupCompletePage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [needsPhone, setNeedsPhone] = useState(false);

  useEffect(() => {
    if (status === 'loading') return;
    if (!session) {
      router.push('/login');
      return;
    }
    const businessName = localStorage.getItem('signup_business_name');
    const subdomain = localStorage.getItem('signup_subdomain');
    if (!businessName || !subdomain) {
      router.push('/client/dashboard');
      return;
    }
    queueMicrotask(() => setNeedsPhone(true));
  }, [session, status, router]);

  const completeSignup = async (phoneNumber: string) => {
    setSubmitting(true);
    try {
      const businessName = localStorage.getItem('signup_business_name');
      const subdomain = localStorage.getItem('signup_subdomain');
      const res = await fetch('/api/auth/complete-signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ businessName, subdomain, phone: phoneNumber }),
        credentials: 'include',
      });
      const data = await res.json();
      if (res.ok) {
        localStorage.removeItem('signup_business_name');
        localStorage.removeItem('signup_subdomain');
        toast.success('Organization created successfully!');
        router.push('/client/pending-activation');
      } else {
        toast.error(data.error || 'Failed to create organization');
        router.push('/signup');
      }
    } catch (error) {
      console.error('Signup complete error:', error);
      toast.error('Network error. Please try again.');
      router.push('/signup');
    } finally {
      setSubmitting(false);
    }
  };

  if (status === 'loading') {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center bg-canvas px-4">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-brand animate-spin mx-auto mb-4" aria-hidden="true" />
          <p className="text-sm text-muted">Completing sign up...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] flex items-center justify-center bg-canvas px-4 py-10">
      <AppCard tone="raised" padded={false} className="w-full max-w-md p-6 sm:p-8">
        <div className="w-14 h-14 rounded-card bg-brand text-white flex items-center justify-center mx-auto mb-4 shadow-brand-sm">
          {submitting ? (
            <Loader2 className="w-7 h-7 animate-spin" aria-hidden="true" />
          ) : (
            <Phone className="w-7 h-7" aria-hidden="true" />
          )}
        </div>
        <h1 className="font-display text-2xl font-black text-ink text-center leading-tight">Almost there</h1>
        <p className="text-sm text-muted text-center mt-1.5 mb-6 leading-relaxed">
          One last step: add your phone number so we can reach you about your account.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!phone.trim()) {
              toast.error('Please enter your phone number');
              return;
            }
            completeSignup(phone.trim());
          }}
          className="space-y-4"
          aria-busy={needsPhone && submitting}
        >
          <AppInput
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="e.g., +255 700 000 000"
            aria-label="Phone number"
            inputMode="tel"
            autoComplete="tel"
            className="text-center text-base tabular-nums h-12"
          />
          <AppButton
            type="submit"
            size="lg"
            fullWidth
            loading={submitting}
            loadingText="Finish Creating My Organization"
            disabled={!phone.trim()}
            className="tabular-nums"
          >
            Finish Creating My Organization
          </AppButton>
        </form>
      </AppCard>
    </div>
  );
}
