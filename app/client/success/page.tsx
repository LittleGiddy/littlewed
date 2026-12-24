'use client';
import { useSearchParams } from 'next/navigation';
import { CheckCircle } from 'lucide-react';
import { AppButton, AppCard } from '@/components/ui';

export default function CheckInSuccess() {
  const searchParams = useSearchParams();
  const name = searchParams.get('name') || 'Guest';

  return (
    <div className="min-h-screen bg-canvas flex items-center justify-center p-4">
      <AppCard className="max-w-md w-full text-center py-10 px-6">
        <div className="w-16 h-16 rounded-full bg-success-soft text-success flex items-center justify-center mx-auto mb-5 ring-8 ring-success-soft/60">
          <CheckCircle className="w-8 h-8" />
        </div>
        <p className="text-[11px] font-bold tracking-[1.5px] text-brand uppercase mb-2">Checked in</p>
        <h1 className="font-display text-2xl sm:text-3xl font-black text-gray-900 leading-tight">Welcome, {name}!</h1>
        <p className="text-gray-500 mt-2 text-sm leading-relaxed">You have been checked in successfully.</p>
        <div className="mt-6 flex justify-center">
          <a href="/client/dashboard" className="inline-flex h-11 items-center justify-center rounded-tap bg-brand-soft px-4 text-sm font-semibold text-brand border border-brand/15 hover:bg-brand-100 transition-colors">
            Go to dashboard
          </a>
        </div>
      </AppCard>
    </div>
  );
}

