import React, { useState, useEffect, useRef } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { motion } from 'framer-motion';
import { 
  Navigation,
  BatteryFull,
  BatteryWarning,
  Search,
  CheckCircle2,
  ArrowRight,
  Menu,
  X,
} from 'lucide-react';
import ContactModal from '@/components/landing/ContactModal';
import CoreTelemetrySection from '@/components/landing/CoreTelemetrySection';
import HowItWorksSection from '@/components/landing/HowItWorksSection';

// Dynamically load interactive hero map with SSR turned off
const LandingHeroMap = dynamic(() => import('@/components/landing/LandingHeroMap'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[460px] bg-white rounded-2xl border border-slate-200/90 shadow-sm flex flex-col items-center justify-center gap-3">
      <div className="w-8 h-8 border-2 border-slate-300 border-t-slate-800 rounded-full animate-spin" />
      <span className="text-xs font-mono text-slate-500">Initializing BGC &amp; Makati live fleet telemetry...</span>
    </div>
  ),
});

const LandingStoppageMap = dynamic(() => import('@/components/landing/LandingStoppageMap'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full min-h-[260px] bg-slate-100 rounded-xl flex items-center justify-center">
      <div className="w-6 h-6 border-2 border-slate-300 border-t-blue-600 rounded-full animate-spin" />
    </div>
  ),
});

const LandingOfflineDriverMap = dynamic(() => import('@/components/landing/LandingOfflineDriverMap'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full min-h-[260px] bg-slate-100 rounded-xl flex items-center justify-center">
      <div className="w-6 h-6 border-2 border-slate-300 border-t-slate-600 rounded-full animate-spin" />
    </div>
  ),
});

import LandingAnalyticsChart from '@/components/landing/LandingAnalyticsChart';

// Scroll reveal component for silky slide-up entrances
function ScrollReveal({
  children,
  delay = 0,
  className = '',
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  const [isVisible, setIsVisible] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.02 }
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transform transition-all duration-700 ease-out ${
        isVisible
          ? 'opacity-100 translate-y-0'
          : 'opacity-0 translate-y-12'
      } ${className}`}
    >
      {children}
    </div>
  );
}

// Kinetic word-by-word animation variants for the hero section
const HERO_WORDS = ['Track', 'every', 'driver', 'and', 'every', 'liter.'];

const heroContainerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.12,
    },
  },
};

const heroWordVariants = {
  hidden: {
    opacity: 0,
    y: 32,
    filter: 'blur(8px)',
  },
  visible: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: {
      type: 'spring',
      damping: 16,
      stiffness: 120,
    },
  },
};

export default function LandingPage() {
  const [isContactOpen, setIsContactOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const preventsScrollRef = useRef<HTMLDivElement>(null);
  const [activePreventsIdx, setActivePreventsIdx] = useState(0);
  const [isPreventsPaused, setIsPreventsPaused] = useState(false);
  const [isPreventsInView, setIsPreventsInView] = useState(false);

  useEffect(() => {
    const el = preventsScrollRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => setIsPreventsInView(entry.isIntersecting),
      { threshold: 0.25 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isPreventsInView || isPreventsPaused) return;
    const timer = setInterval(() => {
      if (window.innerWidth >= 1024) return;
      setActivePreventsIdx((prev) => {
        const next = (prev + 1) % 3;
        const el = preventsScrollRef.current;
        const child = el?.children[next] as HTMLElement | undefined;
        if (el && child) {
          el.scrollTo({ left: child.offsetLeft - 16, behavior: 'smooth' });
        }
        return next;
      });
    }, 7000);
    return () => clearInterval(timer);
  }, [isPreventsInView, isPreventsPaused, activePreventsIdx]);

  const handlePreventsScroll = () => {
    const el = preventsScrollRef.current;
    if (!el) return;
    const children = Array.from(el.children) as HTMLElement[];
    if (children.length === 0) return;
    const scrollLeft = el.scrollLeft;
    let closest = 0;
    let minDiff = Infinity;
    children.forEach((child, idx) => {
      const diff = Math.abs(child.offsetLeft - el.offsetLeft - scrollLeft);
      if (diff < minDiff) {
        minDiff = diff;
        closest = idx;
      }
    });
    setActivePreventsIdx(closest);
  };

  const scrollToPreventsCard = (idx: number) => {
    const el = preventsScrollRef.current;
    if (!el) return;
    const child = el.children[idx] as HTMLElement | undefined;
    if (child) {
      el.scrollTo({ left: child.offsetLeft - 16, behavior: 'smooth' });
      setActivePreventsIdx(idx);
    }
  };

  return (
    <div className="min-h-screen bg-[#f1f5f9] text-slate-900 selection:bg-slate-900 selection:text-white flex flex-col">
      <Head>
        <title>TripSync | Real-Time Fleet &amp; Fuel Telemetry</title>
        <meta 
          name="description" 
          content="Track your drivers and fuel consumption in a few clicks. Real-time highway tracking, automated trip scheduling, and instantaneous stoppage and GPS blackout alerts for modern fleets." 
        />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" type="image/png" href="/logo-circle-light.png" />
        <link rel="apple-touch-icon" href="/logo-circle-light.png" />
      </Head>

      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-[#f1f5f9]/85 backdrop-blur-md border-b border-slate-300/80">
        <div className="max-w-[1440px] 2xl:max-w-[1600px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-3">
          {/* Brand Logo */}
          <Link href="/" className="flex items-center gap-2.5 sm:gap-3 group shrink-0">
            <div className="w-8 h-8 rounded-full bg-white border border-slate-200/90 flex items-center justify-center p-1.5 shadow-2xs group-hover:border-slate-300 transition-all">
              <img 
                src="/logo-icon.png" 
                alt="TripSync Logo" 
                className="w-full h-full object-contain"
              />
            </div>
            <span className="text-lg sm:text-xl font-extrabold tracking-tight text-slate-950 group-hover:text-slate-800 transition-colors">
              TripSync
            </span>
          </Link>

          {/* Navigation Links & Action */}
          <div className="flex items-center gap-3 sm:gap-6 lg:gap-8">
            <nav className="hidden md:flex items-center gap-6 lg:gap-8 text-sm font-medium text-slate-600">
              <a 
                href="#why-tripsync" 
                className="hover:text-slate-950 transition-colors cursor-pointer"
              >
                Why TripSync
              </a>
              <a 
                href="#features" 
                className="hover:text-slate-950 transition-colors cursor-pointer"
              >
                Features
              </a>
              <a 
                href="#how-it-works" 
                className="hover:text-slate-950 transition-colors cursor-pointer"
              >
                How it Works
              </a>
            </nav>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsContactOpen(true)}
                className="px-3.5 sm:px-4 py-2 bg-slate-950 hover:bg-slate-800 text-white font-semibold text-xs sm:text-sm rounded-lg shadow-2xs transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap"
              >
                Schedule a Demo
              </button>

              <button
                type="button"
                onClick={() => setIsMobileMenuOpen((prev) => !prev)}
                className="md:hidden p-2 text-slate-700 hover:text-slate-950 hover:bg-slate-200/70 rounded-lg transition-colors cursor-pointer"
                aria-label={isMobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={isMobileMenuOpen}
              >
                {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Navigation Dropdown */}
        {isMobileMenuOpen && (
          <div className="md:hidden border-t border-slate-300/70 bg-[#f1f5f9]/95 backdrop-blur-md px-4 py-3 space-y-1">
            <a
              href="#why-tripsync"
              onClick={() => setIsMobileMenuOpen(false)}
              className="block px-3 py-2.5 rounded-lg text-sm font-semibold text-slate-700 hover:text-slate-950 hover:bg-white/70 transition-colors"
            >
              Why TripSync
            </a>
            <a
              href="#features"
              onClick={() => setIsMobileMenuOpen(false)}
              className="block px-3 py-2.5 rounded-lg text-sm font-semibold text-slate-700 hover:text-slate-950 hover:bg-white/70 transition-colors"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              onClick={() => setIsMobileMenuOpen(false)}
              className="block px-3 py-2.5 rounded-lg text-sm font-semibold text-slate-700 hover:text-slate-950 hover:bg-white/70 transition-colors"
            >
              How it Works
            </a>
            <div className="pt-2 border-t border-slate-200/80 flex gap-2">
              <Link
                href="/auth/active-drivers"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex-1 text-center px-3 py-2.5 rounded-lg bg-[#059669] text-white text-sm font-bold"
              >
                Try the Demo
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Main Hero Section */}
      <main className="flex-1 overflow-x-clip">
        <section className="bg-[#f1f5f9] pt-10 sm:pt-16 lg:pt-24 pb-10 sm:pb-14 lg:pb-16 relative overflow-visible">
          {/* Subtle dashed logistics route network with navigation arrowheads */}
          <div className="absolute inset-0 pointer-events-none select-none overflow-hidden" aria-hidden="true">
            <svg
              className="w-full h-full"
              viewBox="0 0 1920 800"
              preserveAspectRatio="xMidYMid slice"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                {/* Outlined navigation pointer arrowhead (same slate color as lines) */}
                <marker
                  id="nav-arrow"
                  viewBox="0 0 24 24"
                  refX="19"
                  refY="12"
                  markerWidth="24"
                  markerHeight="24"
                  markerUnits="userSpaceOnUse"
                  orient="auto"
                >
                  <path
                    d="M 3.5 4 L 20.5 12 L 3.5 20 L 8.5 12 Z"
                    fill="#f1f5f9"
                    stroke="#94a3b8"
                    strokeWidth="1.8"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    strokeOpacity="0.2"
                  />
                </marker>
              </defs>

              {/* Route 1 — Long upper sweep across top */}
              <path
                d="M -80 95 C 320 25, 760 120, 1240 60 S 1580 35, 1790 85"
                fill="none"
                stroke="#94a3b8"
                strokeWidth="1.6"
                strokeDasharray="24 10"
                strokeOpacity="0.12"
                markerEnd="url(#nav-arrow)"
              />
              {/* Route 2 — Mid-left sweep behind hero copy */}
              <path
                d="M -100 225 C 110 155, 260 285, 470 215"
                fill="none"
                stroke="#94a3b8"
                strokeWidth="1.5"
                strokeDasharray="22 9"
                strokeOpacity="0.1"
                markerEnd="url(#nav-arrow)"
              />
              {/* Route 3 — Lower-left sweep below hero CTA */}
              <path
                d="M -80 510 C 140 440, 320 570, 560 485"
                fill="none"
                stroke="#94a3b8"
                strokeWidth="1.5"
                strokeDasharray="22 10"
                strokeOpacity="0.11"
                markerEnd="url(#nav-arrow)"
              />
              {/* Route 4 — Long diagonal down the left margin */}
              <path
                d="M 70 -30 C 160 180, 230 460, 410 690"
                fill="none"
                stroke="#94a3b8"
                strokeWidth="1.3"
                strokeDasharray="20 10"
                strokeOpacity="0.09"
                markerEnd="url(#nav-arrow)"
              />
              {/* Route 5 — Long sweep along bottom strip */}
              <path
                d="M -60 725 C 380 655, 880 770, 1420 715"
                fill="none"
                stroke="#94a3b8"
                strokeWidth="1.4"
                strokeDasharray="24 10"
                strokeOpacity="0.1"
                markerEnd="url(#nav-arrow)"
              />
              {/* Route 6 — Right-edge sweeping route */}
              <path
                d="M 1180 -30 C 1440 120, 1690 280, 1845 480"
                fill="none"
                stroke="#94a3b8"
                strokeWidth="1.3"
                strokeDasharray="20 9"
                strokeOpacity="0.09"
                markerEnd="url(#nav-arrow)"
              />
            </svg>
          </div>

          <div className="max-w-[1440px] 2xl:max-w-[1600px] mx-auto px-4 sm:px-8 relative z-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-8 xl:gap-10 items-start">
              {/* Hero Left Content */}
              <div className="lg:col-span-4 xl:col-span-3 2xl:col-span-3 flex flex-col z-10">
                <motion.h1
                  variants={heroContainerVariants}
                  initial="hidden"
                  animate="visible"
                  className="text-4xl sm:text-5xl lg:text-[42px] xl:text-[46px] 2xl:text-[50px] font-black tracking-[-0.035em] leading-[1.04]"
                >
                  {HERO_WORDS.map((word, i) => {
                    // "every liter." (last two words) get the green highlight
                    const isHighlight = i >= 4;
                    return (
                      <span key={i} className="inline-block overflow-hidden mr-[0.24em] last:mr-0 pb-1">
                        <motion.span
                          variants={heroWordVariants}
                          className={`inline-block will-change-transform ${isHighlight ? 'text-[#059669]' : 'text-[#0F172A]'}`}
                        >
                          {word}
                        </motion.span>
                      </span>
                    );
                  })}
                </motion.h1>

                <motion.p
                  initial={{ opacity: 0, y: 16, filter: 'blur(4px)' }}
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                  transition={{ delay: 0.62, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                  className="mt-6 text-sm sm:text-base lg:text-[15px] xl:text-base text-[#64748B] leading-relaxed font-normal"
                >
                  Live GPS trip tracking, route-based fuel estimation, and real-time stop and GPS-off detection — built for freight fleets.
                </motion.p>

                {/* Action Buttons */}
                <motion.div
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.82, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                  className="mt-8 flex flex-wrap items-center gap-3 sm:gap-4"
                >
                  <Link
                    href="/auth/active-drivers"
                    className="flex-1 sm:flex-initial px-5 sm:px-6 py-3.5 bg-[#059669] hover:bg-[#047857] text-white font-bold text-xs sm:text-sm rounded-lg shadow-sm hover:shadow-md active:scale-[0.98] transition-all duration-150 inline-flex items-center justify-center cursor-pointer whitespace-nowrap"
                  >
                    Try the Demo
                  </Link>

                  <button
                    onClick={() => setIsContactOpen(true)}
                    className="flex-1 sm:flex-initial px-5 sm:px-6 py-3.5 bg-white hover:bg-slate-50 text-[#0F172A] font-semibold text-xs sm:text-sm rounded-lg border border-slate-200 shadow-sm hover:shadow-md active:scale-[0.98] transition-all duration-150 inline-flex items-center justify-center cursor-pointer whitespace-nowrap"
                  >
                    Contact us
                  </button>
                </motion.div>
              </div>

              {/* Hero Right: Live Interactive Leaflet Map */}
              <motion.div
                initial={{ opacity: 0, y: 35, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ delay: 0.35, duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
                className="lg:col-span-8 xl:col-span-9 2xl:col-span-9 w-full relative z-20"
              >
                <div className="w-full shadow-[0_28px_70px_-12px_rgba(15,23,42,0.26),0_10px_24px_-6px_rgba(15,23,42,0.14)] rounded-2xl ring-1 ring-slate-300/80 overflow-hidden bg-white">
                  <LandingHeroMap />
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Section 2: What Our Software Prevents */}
        <section id="why-tripsync" className="scroll-mt-16 border-t border-slate-300/80 bg-[#e8eef5] pt-12 sm:pt-14 lg:pt-16 pb-16 sm:pb-28">
          <div className="max-w-7xl mx-auto px-4 sm:px-8">
            {/* Section Header */}
            <div className="max-w-2xl mb-10 sm:mb-18">
              <h2 className="text-2xl sm:text-4xl lg:text-[42px] font-extrabold text-slate-950 tracking-[-0.03em]">
                What TripSync <span className="text-[#059669]">Prevents</span>
              </h2>
              <p className="mt-3 text-sm sm:text-lg text-slate-600 leading-relaxed">
                Unscheduled stops, disabled GPS, and padded fuel requests rarely announce themselves. TripSync catches them on the first trip—before they become a pattern.
              </p>
            </div>

            {/* Horizontal snap-scroll deck with next-card peek on mobile/tablet, vertical stack on lg+ */}
            <div
              ref={preventsScrollRef}
              onScroll={handlePreventsScroll}
              onTouchStart={() => setIsPreventsPaused(true)}
              onTouchEnd={() => setTimeout(() => setIsPreventsPaused(false), 4000)}
              onMouseEnter={() => setIsPreventsPaused(true)}
              onMouseLeave={() => setIsPreventsPaused(false)}
              className="flex lg:block overflow-x-auto lg:overflow-visible snap-x snap-mandatory scroll-px-4 sm:scroll-px-8 -mx-4 px-4 sm:-mx-8 sm:px-8 lg:mx-0 lg:px-0 gap-4 sm:gap-6 lg:gap-0 lg:space-y-14 pb-4 lg:pb-0 scrollbar-hide items-stretch"
            >
              {/* Card 1: Unauthorized Stoppages */}
              <ScrollReveal delay={0} className="w-[86vw] sm:w-[80vw] max-w-[560px] lg:max-w-none lg:w-full shrink-0 snap-start flex">
                <div className="w-full h-full flex flex-col justify-between rounded-2xl sm:rounded-3xl bg-white border border-slate-200/80 p-4 sm:p-8 lg:p-10 relative overflow-hidden shadow-[0_6px_20px_-3px_rgba(15,23,42,0.14),0_3px_8px_rgba(15,23,42,0.08)] hover:shadow-[0_18px_38px_-4px_rgba(15,23,42,0.24),0_6px_14px_rgba(15,23,42,0.10)] transition-shadow duration-300 ease-out">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 lg:gap-12 items-center flex-1">
                    {/* Left: Authentic Active Drivers App Embed (No floating pills) */}
                    <div className="lg:col-span-7">
                      {/* App Window Frame (Styled exactly like /auth/active-drivers) */}
                      <div className="rounded-2xl bg-white border border-slate-200 shadow-md overflow-hidden text-slate-900">
                        {/* App Header Bar (Matches /auth/active-drivers header) */}
                        <div className="bg-white border-b border-slate-200 px-3.5 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-2">
                          <div className="min-w-0">
                            <h3 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight flex items-center gap-2">
                              <Navigation className="w-4 h-4 text-blue-600 shrink-0" />
                              Active Drivers Map
                            </h3>
                            <p className="hidden sm:block text-[11px] text-slate-500 mt-0.5">
                              Real-time locations of all currently active trips.
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 sm:gap-2 bg-blue-50 text-blue-700 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg font-semibold text-[11px] sm:text-xs border border-blue-100 shadow-2xs shrink-0">
                            <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
                            3 Online &bull; 3 Active Trips
                          </div>
                        </div>

                        {/* Map & Roster Split Layout (Matches /auth/active-drivers) */}
                        <div className="p-3 sm:p-4 bg-slate-50 flex flex-col md:flex-row gap-3.5">
                          {/* Live Leaflet Map Area */}
                          <div className="w-full md:flex-1 h-48 sm:h-60 md:h-72 bg-slate-100 rounded-xl shadow-xs border border-slate-200 relative overflow-hidden shrink-0 pointer-events-none select-none">
                            <LandingStoppageMap />
                          </div>

                          {/* Driver Roster Sidebar (Matches /auth/active-drivers Driver Roster) */}
                          <div className="w-full md:w-60 bg-white rounded-xl shadow-xs border border-slate-200 p-3 flex flex-col justify-between">
                            <div>
                              <h4 className="font-bold text-slate-800 text-xs mb-2">Driver Roster</h4>
                              <div className="relative mb-2">
                                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-400" />
                                <input
                                  type="text"
                                  readOnly
                                  value="Juan Dela Cruz"
                                  className="w-full pl-7 pr-2 py-1 bg-slate-50 border border-slate-200 rounded-md text-[11px] text-slate-700 font-medium"
                                />
                              </div>

                              {/* Driver Card (Matches active-drivers selected state) */}
                              <div className="w-full text-left p-2.5 rounded-xl bg-blue-50/80 border border-blue-300 ring-1 ring-blue-400 shadow-xs flex items-start gap-2.5">
                                <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
                                  J
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center justify-between">
                                    <h5 className="font-semibold text-slate-900 text-xs truncate">Juan Dela Cruz</h5>
                                    <span className="text-[9px] font-bold text-rose-600 bg-rose-50 border border-rose-100 px-1 py-0.5 rounded">
                                      0 km/h
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1 text-[10px] font-medium text-rose-600 mt-0.5">
                                    <span className="h-1.5 w-1.5 rounded-full bg-rose-500 animate-pulse"></span>
                                    Stopped (48m)
                                  </div>
                                  <p className="text-[10px] text-slate-500 truncate mt-1">
                                    Manila &rarr; Calamba
                                  </p>
                                </div>
                                <div className="flex flex-col items-center text-[9px] font-bold px-1 py-0.5 rounded text-emerald-700 bg-emerald-50 border border-emerald-200">
                                  <BatteryFull className="w-3 h-3" />
                                  <span>84%</span>
                                </div>
                              </div>
                            </div>

                            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400 mt-2">
                              <span>Updated 14:32</span>
                              <span className="text-blue-600 font-semibold hover:underline cursor-pointer">
                                Details &rarr;
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Right: Text Description */}
                    <div className="lg:col-span-5 flex flex-col justify-center">
                      <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-950 tracking-tight leading-snug">
                        Unscheduled stops flagged before your admin even calls
                      </h3>

                      <p className="mt-4 text-sm sm:text-base text-slate-600 leading-relaxed">
                        When a truck sits stationary or crawls along a route, it surfaces on your live map immediately — not hours later back at the depot. TripSync tracks live stop duration and logs every stoppage with exact coordinates and timestamps for post-trip review.
                      </p>

                      <div className="mt-6 flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-rose-700">
                        <CheckCircle2 className="w-4 h-4 text-rose-600 shrink-0" />
                        <span>Live stop &amp; slow-movement flags with exact timestamps and map pins</span>
                      </div>
                    </div>
                  </div>
                </div>
              </ScrollReveal>


              {/* Card 2: GPS Signal Cutoffs & Tampering */}
              <ScrollReveal delay={100} className="w-[86vw] sm:w-[80vw] max-w-[560px] lg:max-w-none lg:w-full shrink-0 snap-start flex">
                <div className="w-full h-full flex flex-col justify-between rounded-2xl sm:rounded-3xl bg-white border border-slate-200/80 p-4 sm:p-8 lg:p-10 relative overflow-hidden shadow-[0_6px_20px_-3px_rgba(15,23,42,0.14),0_3px_8px_rgba(15,23,42,0.08)] hover:shadow-[0_18px_38px_-4px_rgba(15,23,42,0.24),0_6px_14px_rgba(15,23,42,0.10)] transition-shadow duration-300 ease-out">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 lg:gap-12 items-center flex-1">
                    {/* Left: Content */}
                    <div className="lg:col-span-5 flex flex-col justify-center order-2 lg:order-1">
                      <h3 className="text-xl sm:text-3xl font-extrabold text-slate-950 tracking-tight leading-snug">
                        Know when a unit goes dark — and why
                      </h3>

                      <p className="mt-3 sm:mt-4 text-sm sm:text-base text-slate-600 leading-relaxed">
                        Low battery, signal drops, and disabled GPS look different on your map. TripSync monitors live connectivity, device battery, and GPS status together — flagging offline units and GPS-off events within a minute, not after the truck shows up at the depot.
                      </p>

                      <div className="mt-5 sm:mt-6 flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-amber-800">
                        <CheckCircle2 className="w-4 h-4 text-amber-600 shrink-0" />
                        <span>Last known coordinates, battery level &amp; GPS-off duration preserved on every trip</span>
                      </div>
                    </div>

                    {/* Right: Authentic Active Drivers Map App Embed (GPS Disconnect / Offline state) */}
                    <div className="lg:col-span-7 order-1 lg:order-2">
                      {/* App Window Frame (Styled exactly like /auth/active-drivers) */}
                      <div className="rounded-2xl bg-white border border-slate-200 shadow-md overflow-hidden text-slate-900">
                        {/* App Header Bar (Matches /auth/active-drivers header) */}
                        <div className="bg-white border-b border-slate-200 px-3.5 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-2">
                          <div className="min-w-0">
                            <h3 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight flex items-center gap-2">
                              <Navigation className="w-4 h-4 text-blue-600 shrink-0" />
                              Active Drivers Map
                            </h3>
                            <p className="hidden sm:block text-[11px] text-slate-500 mt-0.5">
                              Real-time locations of all currently active trips.
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 sm:gap-2 bg-slate-100 text-slate-700 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg font-semibold text-[11px] sm:text-xs border border-slate-200 shadow-2xs shrink-0">
                            <span className="h-2 w-2 rounded-full bg-slate-400"></span>
                            2 Online &bull; 1 Offline
                          </div>
                        </div>

                        {/* Map & Roster Split Layout (Matches /auth/active-drivers) */}
                        <div className="p-3 sm:p-4 bg-slate-50 flex flex-col md:flex-row gap-3.5">
                          {/* Live Leaflet Map Area (Offline Driver at Last Known Coordinates) */}
                          <div className="w-full md:flex-1 h-48 sm:h-60 md:h-72 bg-slate-100 rounded-xl shadow-xs border border-slate-200 relative overflow-hidden shrink-0 pointer-events-none select-none">
                            <LandingOfflineDriverMap />
                          </div>

                          {/* Driver Roster Sidebar (Matches /auth/active-drivers Driver Roster with Offline State) */}
                          <div className="w-full md:w-60 bg-white rounded-xl shadow-xs border border-slate-200 p-3 flex flex-col justify-between">
                            <div>
                              <h4 className="font-bold text-slate-800 text-xs mb-2">Driver Roster</h4>
                              <div className="relative mb-2">
                                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-400" />
                                <input
                                  type="text"
                                  readOnly
                                  value="Arnel Mendoza"
                                  className="w-full pl-7 pr-2 py-1 bg-slate-50 border border-slate-200 rounded-md text-[11px] text-slate-700 font-medium"
                                />
                              </div>

                              {/* Driver Card (Matches active-drivers selected offline state) */}
                              <div className="w-full text-left p-2.5 rounded-xl bg-slate-50/90 border border-slate-300 ring-1 ring-slate-400 shadow-xs flex items-start gap-2.5">
                                <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
                                  A
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center justify-between">
                                    <h5 className="font-semibold text-slate-900 text-xs truncate">Arnel Mendoza</h5>
                                    <span className="text-[9px] font-bold text-slate-500 bg-slate-100 border border-slate-200 px-1 py-0.5 rounded">
                                      Offline
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1 text-[10px] font-medium text-slate-500 mt-0.5">
                                    <span className="h-1.5 w-1.5 rounded-full bg-slate-400"></span>
                                    Offline
                                  </div>
                                  <p className="text-[10px] text-slate-500 truncate mt-1">
                                    Manila &rarr; Batangas
                                  </p>
                                </div>
                                <div className="flex flex-col items-center text-[9px] font-bold px-1 py-0.5 rounded text-rose-700 bg-rose-50 border border-rose-200">
                                  <BatteryWarning className="w-3 h-3" />
                                  <span>18%</span>
                                </div>
                              </div>
                            </div>

                            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400 mt-2">
                              <span>Last seen 4m ago</span>
                              <span className="text-blue-600 font-semibold hover:underline cursor-pointer">
                                Details &rarr;
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </ScrollReveal>


              {/* Card 3: Fuel Bleed & Siphon Loss */}
              <ScrollReveal delay={100} className="w-[86vw] sm:w-[80vw] max-w-[560px] lg:max-w-none lg:w-full shrink-0 snap-start flex">
                <div className="w-full h-full flex flex-col justify-between rounded-2xl sm:rounded-3xl bg-white border border-slate-200/80 p-4 sm:p-8 lg:p-10 relative overflow-hidden shadow-[0_6px_20px_-3px_rgba(15,23,42,0.14),0_3px_8px_rgba(15,23,42,0.08)] hover:shadow-[0_18px_38px_-4px_rgba(15,23,42,0.24),0_6px_14px_rgba(15,23,42,0.10)] transition-shadow duration-300 ease-out">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 lg:gap-12 items-center flex-1">
                    {/* Left: Authentic Analytics Chart Embed matching demo site */}
                    <div className="lg:col-span-7">
                      <LandingAnalyticsChart />
                    </div>

                    {/* Right: Text Description */}
                    <div className="lg:col-span-5 flex flex-col justify-center">
                      <h3 className="text-xl sm:text-3xl font-extrabold text-slate-950 tracking-tight leading-snug">
                        The numbers don't lie — fuel requests might
                      </h3>

                      <p className="mt-3 sm:mt-4 text-sm sm:text-base text-slate-600 leading-relaxed">
                        TripSync benchmarks every trip's fuel request against route-based consumption estimates — factoring in distance, vehicle specs, and load weight. When fuel requested doesn't match the route, the gap stands out on your dashboard with vehicle, driver, and trip data attached.
                      </p>

                      <div className="mt-5 sm:mt-6 flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-emerald-800">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>Fuel requested, consumption &amp; mileage analytics — broken down by vehicle and driver</span>
                      </div>
                    </div>
                  </div>
                </div>
              </ScrollReveal>
            </div>

            {/* Mobile/Tablet Deck Progress Dots */}
            <div className="mt-4 flex lg:hidden items-center justify-center gap-2">
              {['Stoppages', 'GPS Off', 'Fuel Bleed'].map((label, idx) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => scrollToPreventsCard(idx)}
                  aria-label={`View ${label}`}
                  className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                    activePreventsIdx === idx
                      ? 'w-7 bg-[#059669]'
                      : 'w-2 bg-slate-300 hover:bg-slate-400'
                  }`}
                />
              ))}
            </div>
          </div>
        </section>

        {/* Section 3: Core Fleet Telemetry Features (Stripe-style card grid) */}
        <CoreTelemetrySection />

        {/* Section 4: How It Works (App + Browser Zero-Hardware Setup) */}
        <HowItWorksSection />

        {/* Section 5: Bottom Call To Action */}
        <section className="py-14 sm:py-28 bg-[#f1f5f9] border-t border-slate-300/80">
          <div className="max-w-5xl mx-auto px-4 sm:px-8">
            <div className="rounded-2xl sm:rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-14 lg:p-16 text-center shadow-[0_4px_16px_-2px_rgba(15,23,42,0.10),0_2px_4px_rgba(15,23,42,0.06)]">
              <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-950 tracking-[-0.03em]">
                Ready to streamline your fleet operations?
              </h2>
              <p className="mt-3 sm:mt-3.5 text-sm sm:text-base text-slate-500 max-w-xl mx-auto leading-relaxed">
                Try the live admin dashboard or speak with our logistics solutions team.
              </p>

              <div className="mt-7 sm:mt-8 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 sm:gap-4">
                <Link
                  href="/auth/active-drivers"
                  className="px-6 py-3.5 bg-slate-950 hover:bg-slate-800 text-white font-semibold text-sm rounded-lg shadow-sm hover:shadow active:scale-[0.98] transition-all duration-150 cursor-pointer inline-flex items-center justify-center"
                >
                  Try the Demo
                </Link>

                <button
                  onClick={() => setIsContactOpen(true)}
                  className="px-6 py-3.5 bg-white hover:bg-slate-50 text-slate-800 font-semibold text-sm rounded-lg border border-slate-200 shadow-2xs active:scale-[0.98] transition-all duration-150 cursor-pointer inline-flex items-center justify-center"
                >
                  Contact us
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-300/80 bg-[#e8eef5] py-8 sm:py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4 text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 sm:gap-3">
            <div className="w-7 h-7 rounded-full bg-white border border-slate-200 flex items-center justify-center p-1 shadow-2xs">
              <img src="/logo-icon.png" alt="TripSync Logo" className="w-full h-full object-contain" />
            </div>
            <span className="font-bold text-slate-800 text-sm tracking-tight">TripSync</span>
            <span className="hidden sm:inline text-slate-300">|</span>
            <span className="text-slate-500">Real-Time Fleet &amp; Fuel Telemetry</span>
          </div>

          <div className="flex items-center gap-6">
            <span>&copy; {new Date().getFullYear()} TripSync. All rights reserved.</span>
          </div>
        </div>
      </footer>

      {/* Contact Sales / Support Dialog Modal */}
      <ContactModal 
        isOpen={isContactOpen} 
        onClose={() => setIsContactOpen(false)} 
      />
    </div>
  );
}
