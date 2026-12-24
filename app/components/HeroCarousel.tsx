'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, Zap, QrCode, Users } from 'lucide-react';
import { useReducedMotion } from '@/lib/motion';

const slides = [
  {
    id: 1,
    title: 'Plan the Perfect Wedding',
    description: 'Manage guest lists, invitations, and check-ins all in one place.',
    image: 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?w=1200&h=500&fit=crop',
    cta: 'Get Started',
  },
  {
    id: 2,
    title: 'Effortless Guest Management',
    description: 'Track RSVPs, send reminders, and check in guests with QR codes.',
    image: 'https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?w=1200&h=500&fit=crop',
    cta: 'Explore',
  },
  {
    id: 3,
    title: 'Beautiful Invitation Cards',
    description: 'Design custom invitation cards and send them via WhatsApp or SMS.',
    image: 'https://images.unsplash.com/photo-1532712932145-1d5fbe6cda9b?w=1200&h=500&fit=crop',
    cta: 'Design Now',
  },
];

export function HeroCarousel() {
  const [current, setCurrent] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (!isAutoPlaying || reducedMotion) return;
    const interval = setInterval(() => {
      setCurrent((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => clearInterval(interval);
  }, [isAutoPlaying, reducedMotion]);

  const goTo = (index: number) => {
    setCurrent(index);
    setIsAutoPlaying(false);
    setTimeout(() => setIsAutoPlaying(true), 5000);
  };

  const prev = () => {
    setCurrent((prev) => (prev - 1 + slides.length) % slides.length);
    setIsAutoPlaying(false);
    setTimeout(() => setIsAutoPlaying(true), 5000);
  };

  const next = () => {
    setCurrent((prev) => (prev + 1) % slides.length);
    setIsAutoPlaying(false);
    setTimeout(() => setIsAutoPlaying(true), 5000);
  };

  return (
    <div className="relative w-full h-[280px] sm:h-[320px] md:h-[360px] overflow-hidden rounded-card bg-brand-deep shadow-elev-2">
      {slides.map((slide, index) => (
        <div
          key={slide.id}
          className={`absolute inset-0 transition-opacity duration-700 ease-soft motion-reduce:transition-none ${
            index === current ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
          aria-hidden={index !== current}
        >
          <Image
            src={slide.image}
            alt={slide.title}
            fill
            className="object-cover"
            priority={index === 0}
            sizes="(max-width: 768px) 100vw, 1200px"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-brand-deep/90 via-brand-deep/55 to-brand-deep/10" />
          <div className="absolute inset-0 flex items-center">
            <div className="max-w-2xl px-5 sm:px-8 md:px-12">
              <p className="text-[11px] font-bold uppercase tracking-[1.5px] text-white/70 mb-2">LittleWed</p>
              <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-black text-white leading-tight tracking-tight">
                {slide.title}
              </h2>
              <p className="mt-2.5 text-white/80 text-sm md:text-base max-w-md leading-relaxed">
                {slide.description}
              </p>
              <button
                type="button"
                className="mt-5 inline-flex h-11 items-center gap-2 px-5 bg-white text-brand font-bold rounded-tap text-sm hover:bg-brand-50 active:bg-brand-100 transition-colors duration-150 ease-soft shadow-elev-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                {slide.cta}
                <span aria-hidden="true">&rarr;</span>
              </button>
            </div>
          </div>
        </div>
      ))}

      <button
        onClick={prev}
        className="absolute left-3 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/15 backdrop-blur-sm text-white border border-white/15 hover:bg-white/25 active:bg-white/30 transition-colors duration-150 ease-soft z-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        aria-label="Previous slide"
        type="button"
      >
        <ChevronLeft size={20} aria-hidden="true" />
      </button>
      <button
        onClick={next}
        className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/15 backdrop-blur-sm text-white border border-white/15 hover:bg-white/25 active:bg-white/30 transition-colors duration-150 ease-soft z-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        aria-label="Next slide"
        type="button"
      >
        <ChevronRight size={20} aria-hidden="true" />
      </button>

      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 z-10">
        {slides.map((_, index) => (
          <button
            key={index}
            onClick={() => goTo(index)}
            className={`h-2.5 rounded-full transition-all duration-200 ease-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
              index === current ? 'w-7 bg-white' : 'w-2.5 bg-white/40 hover:bg-white/65'
            }`}
            aria-label={`Go to slide ${index + 1}`}
            aria-current={index === current ? 'true' : undefined}
            type="button"
          />
        ))}
      </div>

      <div className="absolute bottom-12 right-5 hidden md:flex gap-2 z-10">
        <div className="flex items-center gap-1.5 bg-white/10 backdrop-blur-sm text-white/85 text-xs font-medium px-3 py-1.5 rounded-full border border-white/15">
          <Zap size={12} aria-hidden="true" /> Smart Planning
        </div>
        <div className="flex items-center gap-1.5 bg-white/10 backdrop-blur-sm text-white/85 text-xs font-medium px-3 py-1.5 rounded-full border border-white/15">
          <QrCode size={12} aria-hidden="true" /> QR Check-in
        </div>
        <div className="flex items-center gap-1.5 bg-white/10 backdrop-blur-sm text-white/85 text-xs font-medium px-3 py-1.5 rounded-full border border-white/15">
          <Users size={12} aria-hidden="true" /> Guest Management
        </div>
      </div>
    </div>
  );
}
