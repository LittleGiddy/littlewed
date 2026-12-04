'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Building2, Mail, Lock, ArrowLeft, CheckCircle } from 'lucide-react';
import Link from 'next/link';
import {
  AppButton,
  AppCard,
  AppInput,
  AppPageHeader,
} from '@/components/ui';

export default function NewTenantPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: '', email: '', password: '', plan: 'BASIC' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/tenants', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        router.push('/admin/tenants');
      } else {
        const data = await res.json();
        setError(data.error || 'Failed to create tenant');
      }
    } catch {
      setError('Network error');
    } finally {
      setLoading(false);
    }
  };

  const plans = [
    { value: 'BASIC', label: 'Basic', description: '200 guests' },
    { value: 'PRO', label: 'Pro', description: '2,000 guests' },
    { value: 'ENTERPRISE', label: 'Enterprise', description: 'Unlimited guests' },
  ];

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <Link
        href="/admin/tenants"
        className="inline-flex items-center gap-1.5 min-h-11 -mx-2 px-2 text-sm font-semibold text-gray-500 hover:text-gray-700 transition-colors"
      >
        <ArrowLeft size={14} />
        Back to Tenants
      </Link>

      <AppPageHeader
        eyebrow="Tenants"
        title="Create Organisation"
        description="Set up a new tenant on the platform."
      />

      <AppCard padded={false} className="overflow-hidden">
        <div className="px-4 sm:px-5 py-4 border-b border-gray-100 flex items-center gap-3">
          <div className="w-9 h-9 rounded-tap bg-brand-soft flex items-center justify-center">
            <Building2 size={16} className="text-brand" />
          </div>
          <h2 className="text-[15px] font-semibold text-gray-900">Tenant Details</h2>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-5">
          {error && (
            <div className="p-3 bg-danger-soft border border-danger-border rounded-tap text-sm text-danger">
              {error}
            </div>
          )}

          <div className="relative">
            <Building2 size={16} className="absolute left-3.5 top-[42px] -translate-y-1/2 text-gray-400 pointer-events-none" />
            <AppInput
              label="Organisation Name"
              type="text"
              placeholder="e.g. Acme Events"
              value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })}
              required
              className="pl-10"
            />
          </div>

          <div className="relative">
            <Mail size={16} className="absolute left-3.5 top-[42px] -translate-y-1/2 text-gray-400 pointer-events-none" />
            <AppInput
              label="Admin Email"
              type="email"
              placeholder="admin@example.com"
              value={form.email}
              onChange={e => setForm({ ...form, email: e.target.value })}
              required
              className="pl-10"
            />
          </div>

          <div className="relative">
            <Lock size={16} className="absolute left-3.5 top-[42px] -translate-y-1/2 text-gray-400 pointer-events-none" />
            <AppInput
              label="Admin Password"
              type="password"
              placeholder="Minimum 8 characters"
              value={form.password}
              onChange={e => setForm({ ...form, password: e.target.value })}
              required
              minLength={8}
              className="pl-10"
            />
          </div>

          <div>
            <label className="block text-[13px] font-semibold text-gray-700 mb-1.5">Plan</label>
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              {plans.map(plan => (
                <button
                  key={plan.value}
                  type="button"
                  onClick={() => setForm({ ...form, plan: plan.value })}
                  className={`min-h-11 p-3 rounded-tap border-2 text-left transition-all ${
                    form.plan === plan.value
                      ? 'border-brand bg-brand-soft'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {form.plan === plan.value && <CheckCircle size={14} className="text-brand shrink-0" />}
                    <p className="text-sm font-semibold text-gray-900">{plan.label}</p>
                  </div>
                  <p className="text-xs text-gray-400 mt-0.5">{plan.description}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2">
            <AppButton
              type="submit"
              fullWidth
              loading={loading}
              icon={<Building2 size={16} />}
            >
              Create Organisation
            </AppButton>
          </div>
        </form>
      </AppCard>
    </div>
  );
}
