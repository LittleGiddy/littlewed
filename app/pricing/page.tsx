'use client';

import { useState, useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import Link from 'next/link';
import {
  Menu, X, Wand, Mail, Bell, CheckCircle2, ShieldCheck,
  MessageCircle, Phone, Users, LayoutDashboard, ArrowRight, HeartHandshake
} from 'lucide-react';
import { buttonClasses } from '@/components/ui';

const formatTZS = (n: number) => n.toLocaleString('en-TZ');

function useInView<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || inView) return;
    const obs = new IntersectionObserver(
      entries => {
        if (entries[0]?.isIntersecting) {
          setInView(true);
          obs.disconnect();
        }
      },
      { threshold: 0.12 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [inView]);

  return { ref, inView };
}

function Reveal({
  children,
  delay = 0,
  className = '',
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const { ref, inView } = useInView<HTMLDivElement>();
  return (
    <div
      ref={ref}
      className={`transition-all duration-500 ease-soft motion-reduce:transition-none ${inView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'} ${className}`.trim()}
      style={delay ? { transitionDelay: `${delay}s` } : undefined}
    >
      {children}
    </div>
  );
}

export default function PricingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth > 768) setMobileMenuOpen(false);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const plans = [
    {
      slug: 'wedding',
      badge: 'Most Popular',
      title: 'Wedding Owners',
      tagline: 'For couples and families planning their own wedding.',
      price: 1500,
      unit: 'per guest',
      features: [
        'Unlimited invitation cards (WhatsApp, SMS, print)',
        'QR code check-in with live guest list',
        'Guest management & RSVP tracking',
        'Reminder messages to your guests',
        'Thanks cards after the event',
        'Free support throughout',
      ],
      cta: 'Plan My Wedding',
    },
    {
      slug: 'planner',
      badge: null,
      title: 'Event Planners',
      tagline: 'For professionals who plan weddings at scale.',
      price: 500,
      unit: 'per invite',
      features: [
        'Everything in Wedding Owners',
        'Manage multiple events & clients',
        'Staff accounts for on-the-day teams',
        'Bulk invitations & guest imports',
        'Client dashboards & reports',
        'Priority support',
      ],
      cta: 'Start With Events',
    },
  ];

  const services = [
    {
      icon: <MessageCircle size={20} />,
      title: 'Smart Invitations',
      desc: 'Send beautiful invitations over WhatsApp and SMS with live delivery tracking, so you know every guest was reached.',
    },
    {
      icon: <LayoutDashboard size={20} />,
      title: 'Live Guest Dashboard',
      desc: 'Track RSVPs, manage your guest list, and add guests in seconds from one clean dashboard.',
    },
    {
      icon: <Users size={20} />,
      title: 'QR Check-in',
      desc: 'Scan QR codes at the door with a phone or staff device. The guest list updates in real time.',
    },
    {
      icon: <Bell size={20} />,
      title: 'Reminders & Thanks',
      desc: 'Send polite reminder messages before the event and heartfelt thank-you cards after - to the guests who attended.',
    },
    {
      icon: <Mail size={20} />,
      title: 'Email Notifications',
      desc: 'Get important updates and alerts delivered straight to your inbox and notifications in the app.',
    },
    {
      icon: <ShieldCheck size={20} />,
      title: 'Secure & Reliable',
      desc: 'Your guest information is kept private and protected. Built for peace of mind on your big day.',
    },
  ];

  return (
    <div className="min-h-dvh bg-canvas text-ink font-sans">
      <header className="sticky top-0 z-40 border-b border-gray-200/60 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5 shrink-0" aria-label="LittleWed home">
            <img src="/Little Wed Logo.svg" alt="LittleWed" className="h-8 w-auto sm:h-9" />
          </Link>
          <nav className="hidden md:flex items-center gap-6">
            <Link href="/login" className="text-sm font-semibold text-gray-600 hover:text-brand transition-colors">Login</Link>
            <Link href="/pricing" className="text-sm font-semibold text-brand">Pricing</Link>
            <Link href="/signup" className={buttonClasses({ variant: 'primary', size: 'md' })}>Get Started</Link>
          </nav>
          <button
            className="md:hidden inline-flex h-11 w-11 items-center justify-center rounded-tap text-brand hover:bg-brand-soft transition-colors"
            onClick={() => setMobileMenuOpen(o => !o)}
            aria-label="Toggle menu"
            aria-expanded={mobileMenuOpen}
            aria-controls="pricing-mobile-menu"
          >
            {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
        {mobileMenuOpen && (
          <nav id="pricing-mobile-menu" className="md:hidden border-t border-gray-100 bg-white px-4 py-3 shadow-elev-2 animate-fade-rise">
            <div className="mx-auto flex max-w-6xl flex-col gap-1">
              <Link href="/login" className="rounded-tap px-3 py-3 text-sm font-semibold text-gray-700 hover:bg-brand-soft hover:text-brand transition-colors" onClick={() => setMobileMenuOpen(false)}>Login</Link>
              <Link href="/pricing" className="rounded-tap px-3 py-3 text-sm font-semibold text-brand bg-brand-soft" onClick={() => setMobileMenuOpen(false)}>Pricing</Link>
              <Link href="/signup" className={buttonClasses({ variant: 'primary', size: 'md', fullWidth: true, className: 'mt-2' })} onClick={() => setMobileMenuOpen(false)}>Get Started</Link>
            </div>
          </nav>
        )}
      </header>

      <section className="relative overflow-hidden px-4 pt-14 pb-10 sm:px-6 sm:pt-20 sm:pb-14">
        <div className="pointer-events-none absolute -top-24 -left-16 h-72 w-72 rounded-full bg-brand/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -right-10 h-64 w-64 rounded-full bg-coral/15 blur-3xl" />
        <div className="relative mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-brand/15 bg-white px-4 py-2 text-[13px] font-bold text-brand shadow-elev-1">
            <HeartHandshake size={15} className="shrink-0" />
            Simple, fair pricing
          </span>
          <h1 className="mt-6 font-display text-3xl font-black leading-[1.1] tracking-tight text-gray-900 sm:text-5xl">
            Beautiful weddings &amp; events, <span className="text-coral">without surprise fees</span>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-gray-500 sm:text-lg">
            Pay per guest or per invite. No subscription traps - just the tools you need to
            invite, manage, and check in your guests.
          </p>
        </div>
      </section>

      <section className="mx-auto grid max-w-5xl grid-cols-1 gap-5 px-4 sm:px-6 md:grid-cols-2 md:gap-6">
        {plans.map((plan, i) => {
          const featured = plan.slug === 'wedding';
          return (
            <Reveal
              key={plan.slug}
              delay={0.06 + i * 0.08}
              className={`relative flex flex-col rounded-card border bg-white p-6 shadow-elev-1 transition-shadow duration-200 hover:shadow-elev-3 sm:p-7 ${featured ? 'border-coral/40 ring-1 ring-coral/20' : 'border-gray-200/80'}`}
            >
              {plan.badge && (
                <span className="absolute -top-3 left-6 inline-flex items-center rounded-full bg-coral px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.5px] text-white shadow-sm">
                  {plan.badge}
                </span>
              )}
              <p className="text-[11px] font-extrabold uppercase tracking-[1.2px] text-brand">
                {plan.slug === 'wedding' ? 'Wedding Owners' : 'Event Planners'}
              </p>
              <h2 className="mt-2 text-2xl font-black tracking-tight text-gray-900">{plan.title}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-gray-500">{plan.tagline}</p>
              <div className="mt-5 flex items-baseline gap-2">
                <span className="self-start pt-2 text-sm font-bold text-brand">TZS</span>
                <span className="text-4xl font-black tracking-tight text-gray-900 sm:text-5xl">{formatTZS(plan.price)}</span>
                <span className="text-sm text-gray-400">/ {plan.unit}</span>
              </div>
              <ul className="mt-6 flex-1 space-y-3">
                {plan.features.map(f => (
                  <li key={f} className="flex items-start gap-3 text-sm leading-relaxed text-gray-700">
                    <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-brand" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <Link
                href="/signup"
                className={buttonClasses({
                  variant: featured ? 'primary' : 'outline',
                  size: 'lg',
                  fullWidth: true,
                  className: 'mt-7',
                })}
              >
                <span>{plan.cta}</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </Reveal>
          );
        })}
      </section>

      <section className="mx-auto mt-20 max-w-6xl px-4 sm:mt-24 sm:px-6">
        <Reveal>
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <p className="text-[11px] font-extrabold uppercase tracking-[1.5px] text-brand">What you get</p>
            <h2 className="mt-2 font-display text-2xl font-black tracking-tight text-gray-900 sm:text-4xl">Everything you need, in one place</h2>
            <p className="mt-3 text-sm leading-relaxed text-gray-500 sm:text-base">
              From the invitation to the thank-you card, LittleWed handles the guest experience end to end.
            </p>
          </div>
        </Reveal>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 sm:gap-5">
          {services.map((s, i) => (
            <Reveal key={s.title} delay={i * 0.05}>
              <div className="h-full rounded-card border border-gray-200/80 bg-white p-5 shadow-elev-1 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-elev-2 sm:p-6">
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-tap bg-brand-soft text-brand">
                  {s.icon}
                </div>
                <h3 className="text-base font-bold text-gray-900">{s.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-gray-500">{s.desc}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-16 sm:px-6 sm:py-20">
        <Reveal>
          <div className="relative overflow-hidden rounded-blob bg-linear-to-br from-brand to-brand-deep px-6 py-10 text-center text-white shadow-elev-3 sm:px-10 sm:py-12">
            <div className="pointer-events-none absolute -top-16 right-0 h-56 w-56 rounded-full bg-white/5 blur-2xl" />
            <div className="pointer-events-none absolute -bottom-20 -left-10 h-56 w-56 rounded-full bg-coral/20 blur-3xl" />
            <div className="relative">
              <h2 className="font-display text-2xl font-black tracking-tight sm:text-4xl">Ready to get started?</h2>
              <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-white/80 sm:text-base">
                Create your account in minutes and invite your first guest today.
              </p>
              <div className="mt-7 flex justify-center">
                <Link
                  href="/signup"
                  className={buttonClasses({
                    variant: 'primary',
                    size: 'lg',
                    className: 'bg-coral text-white hover:bg-[#f25547] active:bg-[#e04a3d] shadow-none',
                  })}
                >
                  <Wand size={16} aria-hidden="true" />
                  <span>Get Started Free</span>
                </Link>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      <footer className="border-t border-gray-200/80 bg-white/60">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-6 text-center sm:flex-row sm:px-6 sm:text-left">
          <div className="flex flex-wrap items-center justify-center gap-1.5 text-xs text-gray-500 sm:justify-start">
            <span>&copy; {new Date().getFullYear()}</span>
            <strong className="font-bold text-brand">LittleWed</strong>
            <span className="text-coral" aria-hidden="true">&hearts;</span>
            <span>by <strong className="font-semibold text-gray-700">MAHIRI GLOBAL LTD</strong></span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-xs font-medium text-gray-500">
            <Link href="/about" className="hover:text-brand transition-colors">About</Link>
            <span className="text-gray-300" aria-hidden="true">|</span>
            <Link href="/pricing" className="hover:text-brand transition-colors">Pricing</Link>
            <span className="text-gray-300" aria-hidden="true">|</span>
            <Link href="/privacy-policy" className="hover:text-brand transition-colors">Privacy</Link>
            <span className="text-gray-300" aria-hidden="true">|</span>
            <Link href="/data-deletion" className="hover:text-brand transition-colors">Data Deletion</Link>
            <span className="text-gray-300" aria-hidden="true">|</span>
            <span className="inline-flex items-center gap-1.5">
              <Phone size={12} aria-hidden="true" />
              +255 702 529 514
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
