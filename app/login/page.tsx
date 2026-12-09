'use client';

import { signIn } from 'next-auth/react';
import { useCallback, useEffect, useState } from 'react';
import { Eye, EyeOff, ArrowRight, MessageCircle, ScanLine, LayoutDashboard, FileHeart, Menu, X, Heart, AlertCircle } from 'lucide-react';
import Link from 'next/link';
import { AppButton, buttonClasses } from '@/components/ui';

function Logo({ size = 'default' }: { size?: 'default' | 'mobile' }) {
  return (
    <img
      src="/Little Wed Logo.svg"
      alt="Little Wed"
      style={{
        display: 'block',
        width: size === 'mobile' ? '100px' : '132px',
        height: 'auto',
      }}
    />
  );
}

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);
  const [isInactiveUser, setIsInactiveUser] = useState(false);
  const [userNotFound, setUserNotFound] = useState(false);

  // Hero carousel content
  const heroSlides = [
    {
      image: '/Gemini_Generated_Image_shs33shs33shs33s.png',
      badge: 'For Couples & Planners',
      titleLine1: 'Weddings,',
      titleHighlight: 'Beautifully Managed',
      sub: 'Send invitations, track RSVPs, and check guests in all from one simple dashboard.',
      mobileSub: 'Invitations, RSVPs, and check-in - all in one place.',
    },
    {
      image: '/Gemini_Generated_Image_shs33shs33shs33s.png',
      badge: 'Invitations',
      titleLine1: 'Every guest,',
      titleHighlight: 'perfectly invited',
      sub: 'Reach every guest instantly with custom WhatsApp, SMS, and printable invitation cards.',
      mobileSub: 'Custom invitations sent over WhatsApp & SMS.',
    },
    {
      image: '/Gemini_Generated_Image_shs33shs33shs33s.png',
      badge: 'On The Day',
      titleLine1: 'Check-in,',
      titleHighlight: 'without the chaos',
      sub: 'Scan a QR code at the door and watch your guest list update in real time.',
      mobileSub: 'QR check-in that updates your guest list live.',
    },
  ];

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) return;

    const id = setInterval(() => {
      setActiveSlide((s) => (s + 1) % heroSlides.length);
    }, 6000);

    return () => clearInterval(id);
  }, [heroSlides.length]);

  // ─── Route the user after a confirmed session ─────────────────────────
  const routeAfterAuth = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/check-tenant', {
        credentials: 'include',
        cache: 'no-store',
      });
      const data = await res.json();

      console.log('[Login] routeAfterAuth data:', data);

      if (!data.authenticated) {
        setError('Something went wrong signing you in. Please try again.');
        setLoading(false);
        return;
      }

      if (data.role === 'SUPER_ADMIN') {
        window.location.href = '/admin/dashboard';
        return;
      }

      // No organization yet means onboarding was never finished (Google signup),
      // so send them to finish it instead of showing "pending activation".
      if (!data.hasTenant) {
        window.location.href = '/auth/google-callback?intent=login';
        return;
      }

      // ✅ Check if user is inactive (pending activation) - never blocks SUPER_ADMIN
      if (data.isActive === false) {
        setError('Your account is pending activation. Please contact support or wait for a super admin to activate your account.');
        setIsInactiveUser(true);
        setLoading(false);
        return;
      }

      if (data.role === 'STAFF') {
        window.location.href = '/client/staff/dashboard';
      } else {
        window.location.href = '/client/dashboard';
      }
    } catch {
      setError('Failed to check your account status. Please try again.');
      setLoading(false);
    }
  }, []);

  // ─── Check for error parameters on mount ──────────────────────────────
  useEffect(() => {
    const applyUrlState = () => {
      const urlParams = new URLSearchParams(window.location.search);
      const errorParam = urlParams.get('error');
      const fromGoogle = urlParams.get('from');

      if (errorParam === 'UserNotFound') {
        setError('No account related, create one?');
        setUserNotFound(true);
        setIsInactiveUser(false);
        setLoading(false);
        return;
      }

      if (errorParam === 'AccessDenied') {
        setError('Your account is pending activation. Please contact support or wait for a super admin to activate your account.');
        setIsInactiveUser(true);
        setLoading(false);
      }

      if (errorParam === 'SessionExpired') {
        setError('You were signed out because your account signed in on another device.');
        setLoading(false);
      }

      // If coming back from Google sign-in, check status
      if (fromGoogle === 'google') {
        routeAfterAuth();
      }
    };

    queueMicrotask(applyUrlState);
  }, [routeAfterAuth]);

  // ─── Handle credential sign-in ─────────────────────────────────────────
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please enter both email and password.');
      return;
    }
    setLoading(true);
    setError('');
    setIsInactiveUser(false);
    setUserNotFound(false);
    try {
      // Talk to the credentials endpoint directly instead of next-auth/react's
      // signIn(). The helper can silently navigate to an error/signin URL on
      // certain failures, which then poisons the next attempt until a reload.
      // Handling the request ourselves keeps the user on /login and leaves no
      // stale `?error=` params behind.
      const csrfRes = await fetch('/api/auth/csrf', {
        credentials: 'include',
        cache: 'no-store',
      });
      const { csrfToken } = await csrfRes.json();

      const res = await fetch('/api/auth/callback/credentials', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          csrfToken,
          email,
          password,
          callbackUrl: `${window.location.origin}/login`,
          json: 'true',
        }).toString(),
      });

      const data = await res.json().catch(() => ({}));
      const authError = data?.url
        ? new URL(data.url, window.location.origin).searchParams.get('error')
        : null;

      if (res.ok && !authError) {
        // Strip any leftover error/query state before continuing.
        if (window.location.search) {
          window.history.replaceState(null, '', '/login');
        }
        if (email === 'super@littlewed.com') {
          window.location.href = '/admin/dashboard';
          return;
        }
        await routeAfterAuth();
      } else {
        window.history.replaceState(null, '', '/login');
        setError('Invalid email or password. Please try again.');
        setLoading(false);
      }
    } catch {
      window.history.replaceState(null, '', '/login');
      setError('A network error occurred. Please try again.');
      setLoading(false);
    }
  };

  // ─── Handle Google sign-in ─────────────────────────────────────────────
  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError('');
    setIsInactiveUser(false);
    setUserNotFound(false);
    // Tell the signIn callback this is a LOGIN attempt, not a signup.
    document.cookie = 'lw_auth_intent=login; path=/; max-age=600; samesite=lax';
    try {
      await signIn('google', {
        callbackUrl: '/login?from=google',
      });
    } catch (error) {
      console.error('[Login] Google sign-in error:', error);
      setError('Failed to sign in with Google. Please try again.');
      setLoading(false);
    }
  };

  const navLinks = [
    { href: '/about', label: 'About', slug: 'about' },
    { href: '/pricing', label: 'Pricing', slug: 'pricing' },
  ];

  const features = [
    { icon: <MessageCircle size={14} />, label: 'WhatsApp & SMS invitations' },
    { icon: <ScanLine size={14} />, label: 'QR code check-in system' },
    { icon: <LayoutDashboard size={14} />, label: 'Real-time guest dashboard' },
    { icon: <FileHeart size={14} />, label: 'Custom invitation cards' },
  ];

  const slide = heroSlides[activeSlide];
  const fieldBase =
    'h-12 w-full rounded-tap border bg-white px-3.5 text-[16px] font-medium text-ink transition-all duration-150 ease-soft focus:outline-none focus:ring-4 disabled:bg-surface-2 disabled:text-gray-400 disabled:cursor-not-allowed';

  return (
    <div className="min-h-[100dvh] bg-canvas text-ink">
      <div className="flex min-h-[100dvh] lg:h-[100dvh] lg:overflow-hidden">
        {/* ── Desktop left panel ── */}
        <aside className="relative hidden shrink-0 overflow-hidden bg-brand-deep lg:flex lg:w-[42%] lg:max-w-[520px] lg:min-w-[400px]">
          {heroSlides.map((s, i) => (
            <img
              key={s.image + i}
              src={s.image}
              alt=""
              className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${
                i === activeSlide ? 'opacity-100' : 'opacity-0'
              }`}
              fetchPriority={i === 0 ? 'high' : undefined}
              loading={i === 0 ? 'eager' : 'lazy'}
            />
          ))}

          <div className="absolute inset-0 z-[1] bg-gradient-to-t from-brand-deep/95 via-brand/60 to-transparent" />
          <div className="absolute inset-0 z-[1] bg-[radial-gradient(ellipse_at_20%_50%,var(--color-coral),transparent_60%)] opacity-10" />

          <div className="absolute left-0 right-0 top-0 z-[3] flex items-center justify-between gap-3 px-8 pt-8 xl:px-12">
            <Logo />
            <div className="flex items-center gap-3">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="inline-flex min-h-11 items-center rounded-tap px-2 text-[13px] font-semibold text-white/85 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  {link.label}
                </Link>
              ))}
              <Link
                href="/signup"
                className="inline-flex min-h-11 items-center rounded-full bg-white px-5 text-[13px] font-bold text-brand transition-all hover:bg-coral hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                Get Started
              </Link>
            </div>
          </div>

          <div className="relative z-[2] flex h-full flex-col justify-end px-8 pb-20 pt-28 xl:px-12 xl:pb-28">
            <div key={activeSlide} className="animate-fade-rise">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-white/90 backdrop-blur">
                <Heart size={12} fill="currentColor" className="text-coral" />
                {slide.badge}
              </div>
              <h1 className="mb-3 font-display text-[clamp(26px,3.4vh,40px)] font-black leading-[1.12] tracking-tight text-white">
                {slide.titleLine1}
                <br />
                <span className="bg-gradient-to-br from-coral/70 to-coral bg-clip-text text-transparent">
                  {slide.titleHighlight}
                </span>
              </h1>
              <p className="min-h-11 max-w-[320px] text-sm leading-relaxed text-white/85">{slide.sub}</p>
            </div>

            <div className="mt-5 flex flex-col gap-2">
              {features.map(({ icon, label }) => (
                <div className="flex items-center gap-3 text-[12.5px] font-medium text-white/75" key={label}>
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-coral/20 bg-coral/15 text-coral">
                    {icon}
                  </div>
                  <span>{label}</span>
                </div>
              ))}
            </div>

            <div className="mt-6 flex items-center gap-1.5">
              {heroSlides.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  className="group flex h-6 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  onClick={() => setActiveSlide(i)}
                  aria-label={`Show slide ${i + 1} of ${heroSlides.length}`}
                  aria-current={i === activeSlide}
                >
                  <span
                    className={`h-1 rounded-full transition-all duration-300 ${
                      i === activeSlide ? 'w-8 bg-coral' : 'w-5 bg-white/30 group-hover:bg-white/50'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* ── Right panel ── */}
        <main className="flex flex-1 flex-col items-center justify-center overflow-y-auto bg-canvas px-4 py-6 sm:px-8 lg:px-10 lg:py-10">
          <div className="flex w-full max-w-[440px] flex-col items-center">
            <div className="relative mb-3 flex w-full items-center justify-between lg:hidden">
              <div className="flex items-center">
                <Logo />
              </div>

              <div className="hidden gap-5 sm:flex">
                {navLinks.map((link) => (
                  <Link key={link.href} href={link.href} className="inline-flex min-h-11 items-center text-[13.5px] font-semibold text-gray-600 hover:text-brand">
                    {link.label}
                  </Link>
                ))}
                <Link href="/signup" className="inline-flex min-h-11 items-center rounded-full bg-brand px-5 text-[13.5px] font-semibold text-white">
                  Get Started
                </Link>
              </div>

              <button
                className="flex h-11 w-11 items-center justify-center rounded-tap text-brand transition-colors hover:bg-brand/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand sm:hidden"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
                aria-expanded={mobileMenuOpen}
              >
                {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
              </button>

              <div
                className={`${
                  mobileMenuOpen ? 'flex' : 'hidden'
                } absolute left-0 right-0 top-full z-50 mt-2 flex-col gap-1 rounded-card border border-gray-200/70 bg-white p-2 shadow-elev-3 sm:hidden`}
              >
                {navLinks.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="flex min-h-11 items-center rounded-tap px-4 text-[13.5px] font-semibold text-gray-600 hover:bg-brand/5 hover:text-brand"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    {link.label}
                  </Link>
                ))}
                <Link
                  href="/signup"
                  className="mt-1 flex min-h-11 items-center justify-center rounded-tap bg-brand px-4 text-[13.5px] font-semibold text-white"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Get Started
                </Link>
              </div>
            </div>

            <div className="w-full overflow-hidden rounded-card border border-gray-200/70 bg-white shadow-elev-3 lg:rounded-sheet">
              <div className="relative overflow-hidden lg:hidden">
                <div className="relative flex min-h-[190px] flex-col items-center justify-center text-center">
                  {heroSlides.map((s, i) => (
                    <img
                      key={s.image + i}
                      src={s.image}
                      alt=""
                      className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${
                        i === activeSlide ? 'opacity-100' : 'opacity-0'
                      }`}
                      loading={i === 0 ? 'eager' : 'lazy'}
                    />
                  ))}
                  <div className="absolute inset-0 bg-gradient-to-b from-brand-deep/50 via-brand/85 to-brand-deep/95" />
                  <div className="relative z-10 w-full px-5 py-6">
                    <div className="mb-1.5 font-display text-[clamp(21px,5.2vw,25px)] font-black leading-[1.18] text-white">
                      {slide.titleLine1}
                      <br />
                      <span className="text-coral">{slide.titleHighlight}</span>
                    </div>
                    <p className="mx-auto mb-3 min-h-[34px] max-w-xs text-[12.5px] leading-relaxed text-white/75">{slide.mobileSub}</p>
                    <div className="flex flex-wrap justify-center gap-1.5">
                      {features.slice(0, 2).map(({ icon, label }) => (
                        <div
                          key={label}
                          className="flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white/85"
                        >
                          <span className="text-coral">{icon}</span>
                          <span>{label}</span>
                        </div>
                      ))}
                    </div>
                    <div className="mt-3 flex justify-center gap-1.5">
                      {heroSlides.map((_, i) => (
                        <button
                          key={i}
                          type="button"
                          className="group flex h-6 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                          onClick={() => setActiveSlide(i)}
                          aria-label={`Show slide ${i + 1} of ${heroSlides.length}`}
                          aria-current={i === activeSlide}
                        >
                          <span
                            className={`h-[3px] rounded-full transition-all duration-300 ${
                              i === activeSlide ? 'w-6 bg-coral' : 'w-4 bg-white/30 group-hover:bg-white/50'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="h-1 bg-gradient-to-r from-brand to-coral sm:h-1.5 lg:h-1.5" />

              <div className="p-5 sm:p-7 lg:p-8">
                <div className="text-[10.5px] font-bold uppercase tracking-[1.5px] text-brand">Welcome back</div>
                <div className="mt-1 font-display text-xl font-black tracking-tight text-ink lg:text-2xl">Sign in to your account</div>
                <p className="mb-4 mt-1 text-[12.5px] leading-relaxed text-muted lg:text-[13.5px]">Enter your credentials to access your dashboard.</p>

                {error && (
                  <div
                    className="mb-3.5 flex items-start gap-2 rounded-tap border border-danger-border bg-danger-soft px-3.5 py-2.5 text-[12.5px] font-semibold text-danger animate-fade-in"
                    role="alert"
                    aria-live="assertive"
                    data-inactive={isInactiveUser || undefined}
                  >
                    <AlertCircle size={16} className="shrink-0" aria-hidden="true" />
                    <span>{error}</span>
                  </div>
                )}

                {userNotFound && (
                  <div className="mb-3.5">
                    <a href="/signup" className={buttonClasses({ fullWidth: true, size: 'lg', className: 'no-underline' })}>
                      Sign Up <ArrowRight size={16} />
                    </a>
                  </div>
                )}

                <form onSubmit={handleSubmit} noValidate>
                  <div className="relative mb-3.5">
                    <label
                      className={`pointer-events-none absolute left-3.5 z-10 bg-white px-1 font-medium transition-all duration-200 ${
                        emailFocused || email
                          ? 'top-0 -translate-y-1/2 text-[10.5px] font-bold uppercase tracking-[0.3px] text-brand'
                          : 'top-1/2 -translate-y-1/2 text-[14px] text-gray-400'
                      }`}
                      htmlFor="email"
                    >
                      Email address
                    </label>
                    <input
                      id="email"
                      type="email"
                      className={`${fieldBase} ${
                        error
                          ? 'border-danger focus:border-danger focus:ring-danger/10'
                          : 'border-gray-200 focus:border-brand focus:ring-brand/10'
                      }`}
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      onFocus={() => setEmailFocused(true)}
                      onBlur={() => setEmailFocused(false)}
                      autoComplete="email"
                      disabled={loading}
                      aria-invalid={!!error}
                    />
                  </div>

                  <div className="relative mb-1">
                    <label
                      className={`pointer-events-none absolute left-3.5 z-10 bg-white px-1 font-medium transition-all duration-200 ${
                        passwordFocused || password
                          ? 'top-0 -translate-y-1/2 text-[10.5px] font-bold uppercase tracking-[0.3px] text-brand'
                          : 'top-1/2 -translate-y-1/2 text-[14px] text-gray-400'
                      }`}
                      htmlFor="password"
                    >
                      Password
                    </label>
                    <input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      className={`${fieldBase} pr-14 ${
                        error
                          ? 'border-danger focus:border-danger focus:ring-danger/10'
                          : 'border-gray-200 focus:border-brand focus:ring-brand/10'
                      }`}
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      onFocus={() => setPasswordFocused(true)}
                      onBlur={() => setPasswordFocused(false)}
                      autoComplete="current-password"
                      disabled={loading}
                      aria-invalid={!!error}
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
                  </div>

                  <div className="mb-4 flex justify-end">
                    <Link
                      href="/forgot-password"
                      className="inline-flex min-h-9 items-center text-xs font-semibold text-brand transition-opacity hover:opacity-70"
                    >
                      Forgot password?
                    </Link>
                  </div>

                  <AppButton
                    type="submit"
                    size="lg"
                    fullWidth
                    loading={loading}
                    loadingText="Signing in…"
                    iconRight={<ArrowRight size={16} />}
                  >
                    Sign In
                  </AppButton>
                </form>

                <div className="my-4 flex items-center gap-3 text-[11px] font-semibold text-gray-400">
                  <span className="h-px flex-1 bg-gray-100" />
                  or
                  <span className="h-px flex-1 bg-gray-100" />
                </div>

                <AppButton
                  onClick={handleGoogleSignIn}
                  variant="outline"
                  size="lg"
                  fullWidth
                  disabled={loading}
                  className="text-[13.5px] font-semibold"
                  icon={
                    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" aria-hidden="true">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" />
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" />
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                    </svg>
                  }
                >
                  Continue with Google
                </AppButton>
              </div>

              <div className="border-t border-gray-100 bg-surface-2 px-5 py-4 text-center text-[12.5px] text-muted sm:px-7 lg:px-8">
                Don&apos;t have an account?{' '}
                <a href="/signup" className="font-bold text-brand hover:underline">
                  Create one
                </a>
              </div>
            </div>

            <div className="mt-5 flex w-full flex-wrap items-center justify-center gap-x-4 gap-y-2 border-t border-gray-200/70 pt-4 text-center">
              <div className="flex flex-wrap items-center justify-center gap-1.5 text-[11.5px] font-medium text-gray-400">
                <span>© 2026</span>
                <strong className="font-bold text-brand">LittleWed</strong>
                <span className="text-coral">♥</span>
                <span>
                  by <strong className="font-bold text-gray-500">MAHIRI GLOBAL LTD</strong>
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11.5px]">
                <Link href="/about" className="inline-flex min-h-8 items-center font-medium text-gray-400 transition-colors hover:text-brand">
                  About
                </Link>
                <span className="text-gray-300">|</span>
                <Link href="/pricing" className="inline-flex min-h-8 items-center font-medium text-gray-400 transition-colors hover:text-brand">
                  Pricing
                </Link>
                <span className="text-gray-300">|</span>
                <Link href="/privacy-policy" className="inline-flex min-h-8 items-center font-medium text-gray-400 transition-colors hover:text-brand">
                  Privacy
                </Link>
                <span className="text-gray-300">|</span>
                <Link href="/data-deletion" className="inline-flex min-h-8 items-center font-medium text-gray-400 transition-colors hover:text-brand">
                  Data Deletion
                </Link>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
