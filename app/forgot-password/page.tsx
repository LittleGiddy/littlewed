'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Mail, CheckCircle, Shield, KeyRound, AlertCircle, Info } from 'lucide-react';
import Link from 'next/link';
import { AppButton, AppInput, buttonClasses } from '@/components/ui';

function Logo() {
  return (
    <img
      src="/White Little Wed Logo.svg"
      alt="Little Wed"
      className="block h-auto w-[150px] sm:w-[180px]"
    />
  );
}

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [focused, setFocused] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [isGoogleUser, setIsGoogleUser] = useState(false);

  // ─── Step 1: Send OTP ──────────────────────────────────────────────────
  const handleSendOtp = async () => {
    if (!email) {
      setError('Email required');
      return;
    }
    setLoading(true);
    setError('');
    setSuccess('');
    setError('');
    setIsGoogleUser(false);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();
      
      if (!res.ok) {
        // Check if it's a Google-only account
        if (data.googleAccount) {
          setIsGoogleUser(true);
          setError('This email is linked to a Google account. You can set a password to also sign in with email.');
          return;
        }
        throw new Error(data.error || 'Something went wrong');
      }
      
      // Always show success message (even if email doesn't exist)
      setIsGoogleUser(data.googleAccount || false);
      setSuccess('If an account exists with this email, we\'ve sent a verification code.');
      setStep(2);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  // ─── Step 2: Verify OTP ───────────────────────────────────────────────
  const handleVerifyOtp = async () => {
    if (!otp || otp.length !== 6) {
      setError('Please enter the 6-digit OTP');
      return;
    }
    
    setLoading(true);
    setError('');
    setSuccess('');
    
    try {
      const res = await fetch('/api/auth/verify-reset-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          email: email.trim(), 
          otp: otp 
        }),
      });
      const data = await res.json();
      
      if (!res.ok) throw new Error(data.error || 'Invalid or expired OTP');
      
      // Store reset token for the next step
      setResetToken(data.resetToken);
      setSuccess('OTP verified! Now set your new password.');
      setStep(3);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  // ─── Step 3: Reset Password ───────────────────────────────────────────
  const handleResetPassword = async () => {
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }
    
    setLoading(true);
    setError('');
    setSuccess('');
    
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          email: email.trim(), 
          resetToken: resetToken,
          newPassword 
        }),
      });
      const data = await res.json();
      
      if (!res.ok) throw new Error(data.error || 'Reset failed');
      
      const successMessage = isGoogleUser 
        ? 'Password set successfully! You can now sign in with email or Google.'
        : 'Password reset successful! Redirecting to login...';
      
      setSuccess(successMessage);
      setTimeout(() => router.push('/login'), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  const focusClass = (key: string) => (focused === key ? 'ring-4 ring-brand/10 border-brand' : '');

  return (
    <div className="min-h-[100dvh] bg-canvas text-ink">
      <div className="flex min-h-[100dvh]">
        {/* Left panel */}
        <aside className="relative hidden w-[420px] shrink-0 flex-col justify-between overflow-hidden bg-gradient-to-b from-brand via-brand-deep to-brand-deep px-10 py-12 lg:flex">
          <div className="pointer-events-none absolute -right-24 -top-24 h-[340px] w-[340px] rounded-full bg-white/[0.04] animate-pulse" />
          <div className="pointer-events-none absolute -bottom-20 -left-20 h-[280px] w-[280px] rounded-full bg-coral/[0.07] animate-pulse" />

          <div className="relative z-10">
            <Logo />
          </div>
          <div className="relative z-10">
            <div className="font-display text-4xl font-black leading-[1.15] tracking-tight text-white">
              Beautiful weddings,<br /><span className="text-coral">perfectly managed.</span>
            </div>
            <p className="mt-3.5 max-w-xs text-sm leading-relaxed text-white/60">
              Reset your password and get back to managing your events.
            </p>
          </div>
          <div className="relative z-10 flex flex-col gap-3">
            <div className="flex items-center gap-3 text-[13.5px] font-medium text-white/75">
              <div className="flex h-[27px] w-[27px] shrink-0 items-center justify-center rounded-lg border border-coral/25 bg-coral/[0.18] text-coral"><Mail size={13} /></div>
              <span>WhatsApp &amp; SMS invitations</span>
            </div>
            <div className="flex items-center gap-3 text-[13.5px] font-medium text-white/75">
              <div className="flex h-[27px] w-[27px] shrink-0 items-center justify-center rounded-lg border border-coral/25 bg-coral/[0.18] text-coral"><CheckCircle size={13} /></div>
              <span>QR code check-in system</span>
            </div>
            <div className="flex items-center gap-3 text-[13.5px] font-medium text-white/75">
              <div className="flex h-[27px] w-[27px] shrink-0 items-center justify-center rounded-lg border border-coral/25 bg-coral/[0.18] text-coral"><Shield size={13} /></div>
              <span>Secure &amp; private</span>
            </div>
            <div className="flex items-center gap-3 text-[13.5px] font-medium text-white/75">
              <div className="flex h-[27px] w-[27px] shrink-0 items-center justify-center rounded-lg border border-coral/25 bg-coral/[0.18] text-coral"><KeyRound size={13} /></div>
              <span>Password recovery</span>
            </div>
          </div>
        </aside>

        {/* Right panel */}
        <main className="flex flex-1 items-center justify-center bg-canvas px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
          <div className="w-full max-w-[460px]">
            <div className="overflow-hidden rounded-card border border-gray-200/70 bg-white shadow-elev-3 lg:rounded-sheet">
              <div className="relative overflow-hidden bg-gradient-to-b from-brand via-brand-deep to-brand-deep px-6 py-8 text-center lg:hidden">
                <div className="pointer-events-none absolute -right-16 -top-16 h-[220px] w-[220px] rounded-full bg-white/[0.04]" />
                <div className="pointer-events-none absolute -bottom-10 -left-10 h-[160px] w-[160px] rounded-full bg-coral/[0.07]" />
                <div className="relative z-10 mb-4 flex justify-center"><Logo /></div>
                <div className="relative z-10 font-display text-2xl font-black leading-[1.2] text-white">
                  Reset <span className="text-coral">Password</span>
                </div>
                <p className="relative z-10 mx-auto mt-2 max-w-[300px] text-[13px] leading-relaxed text-white/60">
                  Enter your email to receive a reset code.
                </p>
              </div>

              <div className="p-5 sm:p-7 lg:p-9">
                {step === 1 ? (
                  <>
                    <div className="font-display text-2xl font-black tracking-tight text-ink sm:text-[28px]">Forgot password?</div>
                    <p className="mb-6 mt-2 text-[13.5px] leading-relaxed text-muted">Enter your email address and we&apos;ll send you a code to reset your password.</p>
                    
                    {error && (
                      <div className="mb-4 flex items-start gap-2 rounded-tap border border-danger-border bg-danger-soft px-3.5 py-3 text-[13px] font-semibold text-danger">
                        <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                        <span>{error}</span>
                        {error.includes('Google account') && (
                          <Link href="/login" className="ml-1 text-sm font-bold text-brand hover:underline">
                            Sign in with Google →
                          </Link>
                        )}
                      </div>
                    )}
                    {success && (
                      <div className="mb-4 flex items-center gap-2 rounded-tap border border-success-border bg-success-soft px-3.5 py-3 text-[13px] font-semibold text-success">
                        <CheckCircle size={16} className="shrink-0" aria-hidden="true" />
                        <span>{success}</span>
                      </div>
                    )}
                    
                    <AppInput
                      type="email"
                      label="Email Address"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      onFocus={() => setFocused('email')}
                      onBlur={() => setFocused(null)}
                      className={`h-12 ${focusClass('email')}`}
                      autoComplete="email"
                    />
                    <AppButton
                      size="lg"
                      fullWidth
                      loading={loading}
                      loadingText="Sending..."
                      disabled={loading}
                      onClick={handleSendOtp}
                      className="mt-5"
                    >
                      Send Reset Code
                    </AppButton>
                    <Link
                      href="/login"
                      className={buttonClasses({ variant: 'secondary', size: 'lg', fullWidth: true, className: 'mt-2.5 no-underline' })}
                    >
                      ← Back to Login
                    </Link>
                  </>
                ) : step === 2 ? (
                  <>
                    <div className="font-display text-2xl font-black tracking-tight text-ink sm:text-[28px]">
                      {isGoogleUser ? 'Set Your Password' : 'Verify Code'}
                    </div>
                    <p className="mb-6 mt-2 text-[13.5px] leading-relaxed text-muted">
                      {isGoogleUser ? (
                        <>Enter the code sent to <strong className="text-ink">{email}</strong> to set a password for your Google account.</>
                      ) : (
                        <>Enter the 6-digit code sent to <strong className="text-ink">{email}</strong>.</>
                      )}
                    </p>

                    {isGoogleUser && (
                      <div className="mb-4 flex items-start gap-2.5 rounded-tap border border-brand/20 bg-brand-50 px-3.5 py-3 text-[13px] leading-relaxed text-brand-deep">
                        <Info size={18} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
                        <div>
                          <strong>Google Account:</strong> After setting a password, you&apos;ll be able to sign in with <strong>either Google or email/password</strong>.
                        </div>
                      </div>
                    )}

                    {!isGoogleUser && (
                      <div className="mb-4 rounded-tap border-l-4 border-coral bg-brand-50 px-3.5 py-3 text-[13px] leading-relaxed text-brand-deep">
                        💡 <strong className="text-brand">Google user?</strong> If you signed up with Google, you can still set a password here to use both sign-in methods.
                      </div>
                    )}

                    {error && (
                      <div className="mb-4 flex items-start gap-2 rounded-tap border border-danger-border bg-danger-soft px-3.5 py-3 text-[13px] font-semibold text-danger">
                        <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                        <span>{error}</span>
                      </div>
                    )}
                    {success && (
                      <div className="mb-4 flex items-center gap-2 rounded-tap border border-success-border bg-success-soft px-3.5 py-3 text-[13px] font-semibold text-success">
                        <CheckCircle size={16} className="shrink-0" aria-hidden="true" />
                        <span>{success}</span>
                      </div>
                    )}

                    <AppInput
                      label="Verification Code"
                      value={otp}
                      onChange={e => setOtp(e.target.value.slice(0, 6))}
                      onFocus={() => setFocused('otp')}
                      onBlur={() => setFocused(null)}
                      maxLength={6}
                      placeholder="000000"
                      type="text"
                      inputMode="numeric"
                      className={`h-12 text-center text-lg tabular-nums tracking-[0.5em] ${focusClass('otp')}`}
                    />

                    <AppButton
                      size="lg"
                      fullWidth
                      loading={loading}
                      loadingText="Verifying..."
                      disabled={loading}
                      onClick={handleVerifyOtp}
                      className="mt-5"
                    >
                      Verify Code
                    </AppButton>
                    <AppButton
                      variant="secondary"
                      size="lg"
                      fullWidth
                      onClick={() => { setStep(1); setError(''); setSuccess(''); }}
                      className="mt-2.5"
                    >
                      ← Back to email
                    </AppButton>
                  </>
                ) : (
                  <>
                    <div className="font-display text-2xl font-black tracking-tight text-ink sm:text-[28px]">
                      {isGoogleUser ? 'Set Your Password' : 'New Password'}
                    </div>
                    <p className="mb-6 mt-2 text-[13.5px] leading-relaxed text-muted">
                      {isGoogleUser ? (
                        <>Create a password for your Google account. You&apos;ll be able to sign in with either method.</>
                      ) : (
                        <>Create a new password for your account.</>
                      )}
                    </p>

                    {error && (
                      <div className="mb-4 flex items-start gap-2 rounded-tap border border-danger-border bg-danger-soft px-3.5 py-3 text-[13px] font-semibold text-danger">
                        <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                        <span>{error}</span>
                      </div>
                    )}
                    {success && (
                      <div className="mb-4 flex items-center gap-2 rounded-tap border border-success-border bg-success-soft px-3.5 py-3 text-[13px] font-semibold text-success">
                        <CheckCircle size={16} className="shrink-0" aria-hidden="true" />
                        <span>{success}</span>
                      </div>
                    )}

                    <div className="space-y-4">
                      <AppInput
                        type={showPassword ? 'text' : 'password'}
                        label="New Password"
                        value={newPassword}
                        onChange={e => setNewPassword(e.target.value)}
                        onFocus={() => setFocused('newPassword')}
                        onBlur={() => setFocused(null)}
                        className={`h-12 ${focusClass('newPassword')}`}
                        autoComplete="new-password"
                      />
                      <AppInput
                        type={showPassword ? 'text' : 'password'}
                        label="Confirm Password"
                        value={confirmPassword}
                        onChange={e => setConfirmPassword(e.target.value)}
                        onFocus={() => setFocused('confirmPassword')}
                        onBlur={() => setFocused(null)}
                        className={`h-12 ${focusClass('confirmPassword')}`}
                        autoComplete="new-password"
                      />
                    </div>

                    <div className="mb-4 mt-2 flex justify-end">
                      <button
                        onClick={() => setShowPassword(!showPassword)}
                        className="inline-flex min-h-9 items-center text-xs font-semibold text-brand hover:underline"
                      >
                        {showPassword ? 'Hide' : 'Show'} passwords
                      </button>
                    </div>

                    <AppButton
                      size="lg"
                      fullWidth
                      loading={loading}
                      loadingText="Resetting..."
                      disabled={loading}
                      onClick={handleResetPassword}
                    >
                      {isGoogleUser ? 'Set Password' : 'Reset Password'}
                    </AppButton>
                    <AppButton
                      variant="secondary"
                      size="lg"
                      fullWidth
                      onClick={() => { setStep(2); setError(''); setSuccess(''); }}
                      className="mt-2.5"
                    >
                      ← Back to verification
                    </AppButton>
                  </>
                )}
              </div>
            </div>
            <div className="px-5 pb-4 pt-4 text-center text-[13px] text-muted">
              Remember your password? <a href="/login" className="font-bold text-brand hover:underline">Sign in</a>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
