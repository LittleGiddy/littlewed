'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Mail, CheckCircle, Globe, Building, ArrowRight, TriangleAlert } from 'lucide-react';
import { signIn } from 'next-auth/react';
import { AppButton, AppField, AppInput, fieldClasses } from '@/components/ui';

function Logo({ size = 'default' }: { size?: 'default' | 'mobile' }) {
  return (
    <img
      src="/White Little Wed Logo.svg"
      alt="Little Wed"
      style={{
        display: 'block',
        width: size === 'mobile' ? '160px' : '100%',
        maxWidth: size === 'mobile' ? '160px' : '220px',
        height: 'auto',
      }}
    />
  );
}

export default function SignupPage() {
  const router = useRouter();
  const [step, setStep] = useState(0); // 0 = choose method, 1-3 = email flow
  const [form, setForm] = useState({
    business_name: '',
    subdomain: '',
    email: '',
    phone: '',
    password: '',
    name: '',
  });
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [focused, setFocused] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const set = (key: string, value: string) => {
    setForm(prev => ({
      ...prev,
      [key]: value,
      ...(key === 'business_name' ? {
        subdomain: value.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '')
      } : {})
    }));
  };

  const sendVerification = async () => {
    if (!form.email) { setError('Email is required'); return; }
    setLoading(true); setError('');
    try {
      const res = await fetch('/api/auth/send-verification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setStep(3);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  const verifyEmail = async () => {
    if (otp.length !== 6) { setError('Please enter the 6-digit code'); return; }
    setLoading(true); setError('');
    try {
      const res = await fetch('/api/auth/verify-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.email, otp }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      await handleSubmit();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    setLoading(true); setError('');
    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, emailVerified: true }),
      });
      const data = await res.json();
      if (res.ok) {
        router.push('/login?registered=true');
      } else {
        setError(data.error || 'Signup failed');
        setLoading(false);
      }
    } catch {
      setError('Network error. Please try again.');
      setLoading(false);
    }
  };

  // ── Google Sign-up handler ──
  // No localStorage hand-off anymore - the org name/subdomain is collected
  // AFTER Google auth completes, on /auth/google-callback. That's what
  // guarantees a Google user always ends up with a tenant before they can
  // reach a dashboard.
  const handleGoogleSignup = () => {
    setLoading(true);
    setError('');
    // Tell the signIn callback this is a SIGNUP attempt so a brand-new Google
    // account is created instead of being bounced to "No account related".
    document.cookie = 'lw_auth_intent=signup; path=/; max-age=600; samesite=lax';
    signIn('google', { callbackUrl: '/auth/google-callback?intent=signup' });
  };

  const isStep1Valid = form.business_name.trim() && form.subdomain.trim();
  const isStep2Valid = form.name.trim() && form.email.trim() && form.password.length >= 8;
  const isStep3Valid = otp.length === 6 && !loading;

  const features = [
    { icon: <Mail size={14} />, label: 'WhatsApp & SMS invitations' },
    { icon: <CheckCircle size={14} />, label: 'QR code check-in system' },
    { icon: <Globe size={14} />, label: 'Real-time guest dashboard' },
    { icon: <Building size={14} />, label: 'Custom invitation cards' },
  ];

  // Steps shown in the progress bar/dots exclude step 0 (the method choice)
  const progressStep = step === 0 ? 0 : step;
  const totalSteps = 3;
  const focusClass = (key: string) => (focused === key ? 'border-brand ring-4 ring-brand/10' : '');

  return (
    <div className="min-h-[100dvh] bg-canvas text-ink">
      <div className="flex min-h-[100dvh]">
        {/* Desktop left panel */}
        <aside className="relative hidden w-[420px] shrink-0 flex-col justify-between overflow-hidden bg-gradient-to-b from-brand via-brand-deep to-brand-deep px-10 py-12 lg:flex">
          <div className="pointer-events-none absolute -right-24 -top-24 h-[340px] w-[340px] rounded-full bg-white/[0.04] animate-pulse" />
          <div className="pointer-events-none absolute -bottom-20 -left-20 h-[280px] w-[280px] rounded-full bg-coral/[0.07] animate-pulse" />

          <div className="relative z-10 flex items-start">
            <Logo />
          </div>
          <div className="relative z-10">
            <div className="font-display text-4xl font-black leading-[1.15] tracking-tight text-white">
              Beautiful weddings,<br /><span className="text-coral">perfectly managed.</span>
            </div>
            <p className="mt-3.5 max-w-xs text-sm leading-relaxed text-white/60">
              Create your workspace and start managing guest lists, invitations, and check‑ins in minutes.
            </p>
          </div>
          <div className="relative z-10 flex flex-col gap-3">
            {features.map(({ icon, label }) => (
              <div className="flex items-center gap-3 text-[13.5px] font-medium text-white/75" key={label}>
                <div className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-[9px] border border-coral/25 bg-coral/[0.18] text-coral">
                  {icon}
                </div>
                <span>{label}</span>
              </div>
            ))}
          </div>
        </aside>

        {/* Right panel */}
        <main className="flex flex-1 items-center justify-center bg-canvas px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
          <div className="w-full max-w-[460px]">
            <div className="overflow-hidden rounded-card border border-gray-200/70 bg-white shadow-elev-3 lg:rounded-sheet">
              {/* Mobile hero */}
              <div className="relative overflow-hidden bg-gradient-to-b from-brand via-brand-deep to-brand-deep px-6 py-8 text-center lg:hidden">
                <div className="pointer-events-none absolute -right-16 -top-16 h-[220px] w-[220px] rounded-full bg-white/[0.04]" />
                <div className="pointer-events-none absolute -bottom-10 -left-10 h-[160px] w-[160px] rounded-full bg-coral/[0.07]" />
                <div className="relative z-10 mb-5 flex justify-center">
                  <Logo size="mobile" />
                </div>
                <div className="relative z-10 font-display text-2xl font-black leading-[1.2] text-white">
                  Beautiful weddings,<br /><span className="text-coral">perfectly managed.</span>
                </div>
                <p className="relative z-10 mx-auto mb-5 mt-2.5 max-w-[300px] text-[13px] leading-relaxed text-white/60">
                  Create your workspace and start managing guests, invitations, and check‑ins.
                </p>
                <div className="relative z-10 flex flex-wrap justify-center gap-1.5">
                  {features.map(({ icon, label }) => (
                    <div
                      key={label}
                      className="flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[11.5px] font-medium text-white/85"
                    >
                      <span className="text-coral">{icon}</span>
                      <span>{label}</span>
                    </div>
                  ))}
                </div>
              </div>

              {step > 0 && (
                <div className="h-1 bg-surface-2">
                  <div
                    className="h-full rounded-r-full bg-gradient-to-r from-brand to-coral transition-all duration-500 ease-soft"
                    style={{ width: step === 1 ? '33%' : step === 2 ? '66%' : '100%' }}
                  />
                </div>
              )}

              <div className="p-5 sm:p-7 lg:p-9">
                {step === 0 && (
                  <>
                    <div className="text-[11px] font-bold uppercase tracking-[1.5px] text-brand">Get Started</div>
                    <div className="mt-1.5 font-display text-2xl font-black tracking-tight text-ink">Create your account</div>
                    <p className="mb-6 mt-1 text-[13.5px] leading-relaxed text-muted">Choose how you&apos;d like to sign up. You&apos;ll set up your organization right after.</p>
                    {error && (
                      <div className="mb-4 flex items-start gap-2 rounded-tap border border-danger-border bg-danger-soft px-3.5 py-3 text-[13px] font-semibold text-danger">
                        <TriangleAlert size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                        <span>{error}</span>
                      </div>
                    )}

                    <AppButton
                      onClick={handleGoogleSignup}
                      variant="outline"
                      size="lg"
                      fullWidth
                      disabled={loading}
                      loading={loading}
                      loadingText="Redirecting…"
                      className="font-bold"
                      icon={
                        <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" aria-hidden="true">
                          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/>
                          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                          <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
                          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                        </svg>
                      }
                    >
                      Continue with Google
                    </AppButton>

                    <div className="my-5 flex items-center gap-3 text-[11px] font-semibold text-gray-400">
                      <span className="h-px flex-1 bg-gray-100" />
                      or
                      <span className="h-px flex-1 bg-gray-100" />
                    </div>

                    <AppButton
                      onClick={() => setStep(1)}
                      variant="outline"
                      size="lg"
                      fullWidth
                      disabled={loading}
                      icon={<Mail size={17} />}
                      className="font-bold text-brand"
                    >
                      Continue with Email
                    </AppButton>
                  </>
                )}

                {step === 1 && (
                  <>
                    <div className="text-[11px] font-bold uppercase tracking-[1.5px] text-brand">Step {step} of {totalSteps}</div>
                    <div className="mt-1.5 font-display text-2xl font-black tracking-tight text-ink">Your Workspace</div>
                    <p className="mb-6 mt-1 text-[13.5px] leading-relaxed text-muted">Set up your business profile and unique URL.</p>
                    {error && (
                      <div className="mb-4 flex items-start gap-2 rounded-tap border border-danger-border bg-danger-soft px-3.5 py-3 text-[13px] font-semibold text-danger">
                        <TriangleAlert size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                        <span>{error}</span>
                      </div>
                    )}

                    <div className="space-y-4">
                      <AppInput
                        label="Business Name"
                        value={form.business_name}
                        onChange={e => set('business_name', e.target.value)}
                        onFocus={() => setFocused('business_name')}
                        onBlur={() => setFocused(null)}
                        className={`h-12 ${focusClass('business_name')}`}
                        autoComplete="organization"
                      />

                      <div>
                        <div className="flex items-stretch overflow-hidden rounded-tap border border-gray-200 bg-white transition-all duration-150 ease-soft focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/10">
                          <div className="flex items-center whitespace-nowrap border-r border-gray-200 bg-surface-2 px-3 text-xs font-semibold text-gray-400">
                            littlewed.co.tz /
                          </div>
                          <input
                            aria-label="Subdomain"
                            className="h-12 min-w-0 flex-1 bg-white px-3 text-[15px] font-medium text-ink outline-none placeholder:text-gray-300"
                            placeholder="your-name"
                            value={form.subdomain}
                            onChange={e => set('subdomain', e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                            autoComplete="off"
                          />
                        </div>
                        {form.subdomain && (
                          <div className="mt-1.5 pl-1 text-[11px] text-gray-400">
                            Your URL: <strong className="text-brand">{form.subdomain}.littlewed.co.tz</strong>
                          </div>
                        )}
                      </div>
                    </div>

                    <AppButton
                      size="lg"
                      fullWidth
                      disabled={!isStep1Valid}
                      onClick={() => { setError(''); setStep(2); }}
                      iconRight={<ArrowRight size={16} />}
                      className="mt-5"
                    >
                      Continue
                    </AppButton>
                    <AppButton
                      variant="secondary"
                      size="lg"
                      fullWidth
                      onClick={() => setStep(0)}
                      className="mt-2.5"
                    >
                      ← Back
                    </AppButton>
                  </>
                )}

                {step === 2 && (
                  <>
                    <div className="text-[11px] font-bold uppercase tracking-[1.5px] text-brand">Step {step} of {totalSteps}</div>
                    <div className="mt-1.5 font-display text-2xl font-black tracking-tight text-ink">Your Account</div>
                    <p className="mb-6 mt-1 text-[13.5px] leading-relaxed text-muted">Create your login credentials.</p>
                    {error && (
                      <div className="mb-4 flex items-start gap-2 rounded-tap border border-danger-border bg-danger-soft px-3.5 py-3 text-[13px] font-semibold text-danger">
                        <TriangleAlert size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                        <span>{error}</span>
                      </div>
                    )}

                    <div className="space-y-4">
                      <AppInput
                        label="Full Name"
                        value={form.name}
                        onChange={e => set('name', e.target.value)}
                        onFocus={() => setFocused('name')}
                        onBlur={() => setFocused(null)}
                        className={`h-12 ${focusClass('name')}`}
                        autoComplete="name"
                      />
                      <AppInput
                        type="email"
                        label="Email Address"
                        value={form.email}
                        onChange={e => set('email', e.target.value)}
                        onFocus={() => setFocused('email')}
                        onBlur={() => setFocused(null)}
                        className={`h-12 ${focusClass('email')}`}
                        autoComplete="email"
                      />
                      <AppInput
                        type="tel"
                        label={<>Phone Number <span className="font-normal text-gray-400">(optional)</span></>}
                        placeholder="e.g., +255712345678"
                        value={form.phone}
                        onChange={e => set('phone', e.target.value)}
                        onFocus={() => setFocused('phone')}
                        onBlur={() => setFocused(null)}
                        className={`h-12 tabular-nums ${focusClass('phone')}`}
                        autoComplete="tel"
                        hint="Only used for administrative records - no verification."
                      />

                      <AppField label="Password" required>
                        {(fieldProps) => (
                          <div className="relative">
                            <input
                              {...fieldProps}
                              type={showPassword ? 'text' : 'password'}
                              className={`${fieldClasses} h-12 pr-12`}
                              value={form.password}
                              onChange={e => set('password', e.target.value)}
                              onFocus={() => setFocused('password')}
                              onBlur={() => setFocused(null)}
                              autoComplete="new-password"
                            />
                            <button
                              type="button"
                              className="absolute right-0.5 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-tap text-gray-400 transition-colors hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                              onClick={() => setShowPassword(s => !s)}
                              aria-label={showPassword ? 'Hide password' : 'Show password'}
                              tabIndex={-1}
                            >
                              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                            </button>
                            {form.password && (
                              <div className="mt-2 flex gap-1">
                                {[1, 2, 3, 4].map(i => {
                                  const strength = Math.min(4, Math.floor(form.password.length / 3));
                                  const colors = ['var(--color-danger)', 'var(--color-warn)', 'var(--color-success)', 'var(--color-brand)'];
                                  return (
                                    <div
                                      key={i}
                                      className="h-1 flex-1 rounded-full bg-gray-200 transition-colors duration-300"
                                      style={{ background: i <= strength ? colors[strength - 1] : undefined }}
                                    />
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        )}
                      </AppField>
                    </div>

                    <AppButton
                      size="lg"
                      fullWidth
                      loading={loading}
                      loadingText="Sending code…"
                      disabled={!isStep2Valid || loading}
                      onClick={sendVerification}
                      className="mt-5"
                    >
                      Verify Email →
                    </AppButton>
                    <AppButton
                      variant="secondary"
                      size="lg"
                      fullWidth
                      onClick={() => setStep(1)}
                      className="mt-2.5"
                    >
                      ← Back
                    </AppButton>
                  </>
                )}

                {step === 3 && (
                  <>
                    <div className="text-[11px] font-bold uppercase tracking-[1.5px] text-brand">Step {step} of {totalSteps}</div>
                    <div className="mt-1.5 font-display text-2xl font-black tracking-tight text-ink">Verify your email</div>
                    <p className="mb-6 mt-1 text-[13.5px] leading-relaxed text-muted">
                      We sent a 6‑digit code to <strong className="text-ink">{form.email}</strong>
                    </p>
                    {error && (
                      <div className="mb-4 flex items-start gap-2 rounded-tap border border-danger-border bg-danger-soft px-3.5 py-3 text-[13px] font-semibold text-danger">
                        <TriangleAlert size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                        <span>{error}</span>
                      </div>
                    )}

                    <AppInput
                      label="Verification Code"
                      value={otp}
                      onChange={e => setOtp(e.target.value)}
                      onFocus={() => setFocused('otp')}
                      onBlur={() => setFocused(null)}
                      maxLength={6}
                      placeholder="000000"
                      inputMode="numeric"
                      className={`h-12 text-center text-lg tabular-nums tracking-[0.5em] ${focusClass('otp')}`}
                    />

                    <AppButton
                      size="lg"
                      fullWidth
                      loading={loading}
                      loadingText="Verifying…"
                      disabled={!isStep3Valid}
                      onClick={verifyEmail}
                      className="mt-5"
                    >
                      Verify & Create Account
                    </AppButton>
                    <AppButton
                      variant="secondary"
                      size="lg"
                      fullWidth
                      onClick={() => setStep(2)}
                      className="mt-2.5"
                    >
                      ← Back to edit
                    </AppButton>
                    <div className="mt-3 text-center text-[11px] text-gray-400">
                      Didn&apos;t receive the code?{' '}
                      <button
                        onClick={sendVerification}
                        className="font-semibold text-brand hover:underline"
                      >
                        Resend
                      </button>
                    </div>
                  </>
                )}

                {step > 0 && (
                  <div className="mt-6 flex justify-center gap-1.5 border-t border-gray-100 pt-4">
                    <div className={`h-1.5 rounded-full transition-all duration-300 ${progressStep === 1 ? 'w-5 bg-brand' : 'w-1.5 bg-gray-200'}`} />
                    <div className={`h-1.5 rounded-full transition-all duration-300 ${progressStep === 2 ? 'w-5 bg-brand' : 'w-1.5 bg-gray-200'}`} />
                    <div className={`h-1.5 rounded-full transition-all duration-300 ${progressStep >= 3 ? 'w-5 bg-brand' : 'w-1.5 bg-gray-200'}`} />
                  </div>
                )}
              </div>
            </div>

            <div className="px-5 pb-4 pt-4 text-center text-[13px] text-muted">
              Already have an account? <a href="/login" className="font-bold text-brand hover:underline">Sign in</a>
            </div>

            <div className="flex flex-col gap-2.5 px-5 pb-8 lg:hidden">
              {features.map(({ icon, label }) => (
                <div className="flex items-center gap-2.5 text-[13px] font-medium text-gray-600" key={label}>
                  <div className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-[9px] border border-brand/10 bg-brand/[0.08] text-brand">
                    {icon}
                  </div>
                  <span>{label}</span>
                </div>
              ))}
            </div>

            <div className="px-6 pb-7 text-center text-[11px] font-medium leading-relaxed text-gray-400">
              <div>© 2026 <strong className="font-bold text-gray-400">LittleWed</strong>. All rights reserved.</div>
              <div>Managed by <strong className="font-bold text-gray-400">MAHIRI GLOBAL LTD</strong></div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
