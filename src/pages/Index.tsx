import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, ArrowUpRight, Sparkles, Zap, Shield, ShieldCheck, BarChart3,
  Wallet as WalletIcon, Shuffle, Activity, Check, FileText, Lock, Mail,
  CircleHelp, Code2, Menu, X, ChevronDown, Eye, Heart, MessageCircle,
  Users, Headphones, Layers, Rocket, CreditCard, Bot, Clock, MousePointerClick,
  Flame, Play, Crown, LayoutGrid
} from 'lucide-react';
import { PageMeta } from '@/components/seo/PageMeta';
import logo from '@/assets/logo.jpg';
import { useAuth } from '@/hooks/useAuth';

/**
 * OrganicSMM Pro — Premium landing (Neon Growth).
 * Deep AMOLED black, electric purple glassmorphism, floating pill nav,
 * cinematic hero with CSS/SVG phone visual. Reference-style layout per
 * Noah's direction (23:45 IST): OTT Subscriptions, YouTube, Telegram,
 * Facebook and X are shown as in the reference image; the Phone Numbers
 * & OTPs card was removed per Noah (23:46 IST). Real catalogue services
 * exist for Instagram (57) and TikTok (18) only.
 */

/* ---------- Brand icons (official Simple Icons glyphs, inline SVG) ---------- */
const InstagramBrandIcon = ({ className = '' }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077" />
  </svg>
);

const TikTokBrandIcon = ({ className = '' }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" />
  </svg>
);

const YouTubeBrandIcon = ({ className = '' }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
  </svg>
);

const TelegramBrandIcon = ({ className = '' }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
  </svg>
);

const FacebookBrandIcon = ({ className = '' }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z" />
  </svg>
);

const XBrandIcon = ({ className = '' }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z" />
  </svg>
);

/* ---------- Scroll-reveal wrapper ---------- */
function Reveal({ children, className = '', delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { threshold: 0.1, rootMargin: '0px 0px -40px 0px' },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return (
    <div ref={ref} style={{ transitionDelay: `${delay}ms` }} className={`reveal ${visible ? 'is-visible' : ''} ${className}`}>
      {children}
    </div>
  );
}

/* ---------- Component-scoped CSS (keyframes, fonts, utilities) ---------- */
const landingStyles = `
  .font-display { font-family: 'Space Grotesk', 'Plus Jakarta Sans', system-ui, sans-serif; }
  .font-body { font-family: 'Plus Jakarta Sans', system-ui, sans-serif; }
  html { scroll-behavior: smooth; }
  .metallic {
    background: linear-gradient(180deg, #ffffff 25%, #eceaf6 55%, #a49fc0 100%);
    -webkit-background-clip: text; background-clip: text; color: transparent;
  }
  .grad-text {
    background: linear-gradient(90deg, #c084fc, #e879f9, #818cf8, #c084fc);
    background-size: 220% auto;
    -webkit-background-clip: text; background-clip: text; color: transparent;
    animation: gradShift 6s linear infinite;
  }
  @keyframes gradShift { to { background-position: 220% center; } }
  .reveal { opacity: 0; transform: translateY(26px); transition: opacity .8s ease, transform .8s cubic-bezier(.22,1,.36,1); }
  .reveal.is-visible { opacity: 1; transform: translateY(0); }
  @keyframes floaty { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-12px); } }
  .animate-floaty { animation: floaty 6s ease-in-out infinite; }
  .animate-floaty-slow { animation: floaty 9s ease-in-out infinite; }
  @keyframes spinSlow { to { transform: rotate(360deg); } }
  .animate-spin-slow { animation: spinSlow 28s linear infinite; }
  .animate-spin-slower { animation: spinSlow 44s linear infinite reverse; }
  @keyframes marquee { to { transform: translateX(-50%); } }
  .marquee-track { display: flex; width: max-content; animation: marquee 26s linear infinite; }
  .marquee:hover .marquee-track { animation-play-state: paused; }
  @keyframes barGrow { from { transform: scaleY(0); } to { transform: scaleY(1); } }
  .bar-grow { transform-origin: bottom; animation: barGrow 1.1s cubic-bezier(.22,1,.36,1) both; }
  @keyframes heroLine { from { opacity: 0; transform: translateY(34px); } to { opacity: 1; transform: translateY(0); } }
  .hero-line { opacity: 0; animation: heroLine .9s cubic-bezier(.22,1,.36,1) forwards; }
  @keyframes drawLine { to { stroke-dashoffset: 0; } }
  .draw-underline { stroke-dasharray: 1; stroke-dashoffset: 1; animation: drawLine 1.1s .9s ease forwards; }
  @keyframes pulseDot { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: .45; transform: scale(.8); } }
  .pulse-dot { animation: pulseDot 1.8s ease-in-out infinite; }
  @keyframes glowPulse { 0%, 100% { opacity: .55; } 50% { opacity: 1; } }
  .glow-pulse { animation: glowPulse 4s ease-in-out infinite; }
  .btn-primary { transition: transform .25s ease, box-shadow .25s ease, filter .25s ease; }
  .btn-primary:hover { transform: translateY(-2px); filter: brightness(1.08); box-shadow: 0 12px 44px -8px rgba(168,85,247,.65), 0 0 0 1px rgba(216,180,254,.35); }
  .btn-primary:active { transform: translateY(0) scale(.98); }
  .glass-card { transition: transform .35s cubic-bezier(.22,1,.36,1), border-color .35s ease, box-shadow .35s ease, background-color .35s ease; }
  .glass-card:hover { transform: translateY(-6px); border-color: rgba(192,132,252,.45); box-shadow: 0 24px 60px -20px rgba(147,51,234,.5); }
  @media (prefers-reduced-motion: reduce) {
    html { scroll-behavior: auto; }
    *, *::before, *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important; transition-duration: .01ms !important; }
    .reveal { opacity: 1 !important; transform: none !important; }
    .hero-line { opacity: 1 !important; }
    .draw-underline { stroke-dashoffset: 0 !important; }
  }
`;

const Index = () => {
  const { user } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [platformsOpen, setPlatformsOpen] = useState(false);
  const [activeNav, setActiveNav] = useState('Home');
  const [faqOpen, setFaqOpen] = useState<number | null>(0);
  const glowRef = useRef<HTMLDivElement>(null);
  const visualRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  /* Cursor-following ambient glow (pointer devices only, cheap ref mutation) */
  const handleMouseMove = (e: React.MouseEvent) => {
    const el = glowRef.current;
    if (el) el.style.transform = `translate(${e.clientX - 320}px, ${e.clientY - 320}px)`;
  };

  /* Mouse parallax on the hero visual (disabled on touch / reduced motion) */
  const handleHeroMouse = (e: React.MouseEvent) => {
    const el = visualRef.current;
    if (!el) return;
    if (window.matchMedia('(pointer: coarse)').matches) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - (r.left + r.width / 2)) / r.width;
    const y = (e.clientY - (r.top + r.height / 2)) / r.height;
    el.style.transform = `perspective(1100px) rotateY(${x * 7}deg) rotateX(${-y * 7}deg)`;
  };
  const resetHeroMouse = () => {
    if (visualRef.current) visualRef.current.style.transform = 'perspective(1100px) rotateY(0deg) rotateX(0deg)';
  };

  const navLinkCls = (name: string) =>
    `rounded-full px-4 py-2 text-sm font-medium transition-all duration-200 ${
      activeNav === name
        ? 'bg-purple-500/25 text-white shadow-[inset_0_0_0_1px_rgba(192,132,252,0.4)]'
        : 'text-white/70 hover:text-white hover:bg-white/5'
    }`;

  return (
    <div
      onMouseMove={handleMouseMove}
      className="font-body min-h-screen w-full bg-[#050505] text-white overflow-x-hidden selection:bg-purple-500/30 antialiased"
    >
      <style>{landingStyles}</style>
      <PageMeta
        title="OrganicSMM Pro — The Digital Growth Marketplace"
        description="All-in-one digital growth platform for social media engagement, OTT subscriptions and account support — Instagram, TikTok, YouTube, Telegram, Facebook and X. Wallet, UPI & crypto payments, live order tracking."
        canonicalPath="/"
        breadcrumbs={[{ name: 'Home', path: '/' }]}
      />

      {/* Cursor glow */}
      <div aria-hidden className="pointer-events-none fixed left-0 top-0 z-0 hidden [@media(pointer:fine)]:block">
        <div
          ref={glowRef}
          className="h-[640px] w-[640px] rounded-full opacity-[0.13]"
          style={{ background: 'radial-gradient(circle, #a855f7 0%, #6d28d9 35%, transparent 65%)' }}
        />
      </div>

      {/* Global ambient layers */}
      <div aria-hidden className="pointer-events-none fixed inset-0 z-0">
        <div className="absolute top-[-12%] left-1/2 -translate-x-1/2 w-[900px] h-[480px] bg-purple-600/25 blur-[140px] rounded-full" />
        <div className="absolute top-[28%] right-[-8%] w-[420px] h-[420px] bg-fuchsia-600/12 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-15%] left-[-8%] w-[480px] h-[480px] bg-indigo-600/12 blur-[140px] rounded-full" />
      </div>

      {/* ============ Floating pill navbar ============ */}
      <header className="sticky top-0 z-50 px-4 sm:px-6 pt-4">
        <div
          className={`mx-auto max-w-6xl rounded-full border backdrop-blur-xl transition-all duration-300 ${
            scrolled
              ? 'border-purple-400/25 bg-[#0a0a12]/90 shadow-[0_10px_44px_-10px_rgba(168,85,247,0.45)]'
              : 'border-white/10 bg-black/50'
          }`}
        >
          <div className="flex h-14 sm:h-16 items-center justify-between pl-3 pr-2 sm:pl-4 sm:pr-2.5">
            <Link to="/" className="flex items-center gap-2.5 shrink-0" onClick={() => setActiveNav('Home')}>
              <img
                src={logo}
                alt="OrganicSMM Pro"
                width={34}
                height={34}
                fetchPriority="high"
                decoding="async"
                className="h-8 w-8 sm:h-[34px] sm:w-[34px] rounded-xl object-cover ring-1 ring-purple-400/40 shadow-[0_0_18px_rgba(168,85,247,0.45)]"
              />
              <span className="font-display text-[14px] sm:text-base font-bold tracking-tight">OrganicSMM Pro</span>
              <span className="hidden sm:inline text-[10px] font-semibold uppercase tracking-[0.14em] text-purple-200/90 px-1.5 py-0.5 rounded-md border border-purple-400/30 bg-purple-500/15">v2</span>
            </Link>

            {/* Center nav */}
            <nav className="hidden lg:flex items-center gap-1 rounded-full border border-white/5 bg-white/[0.03] p-1">
              <Link to="/" className={navLinkCls('Home')} onClick={() => setActiveNav('Home')}>Home</Link>
              <Link to="/services" className={navLinkCls('Services')} onClick={() => setActiveNav('Services')}>Services</Link>
              <div
                className="relative"
                onMouseEnter={() => setPlatformsOpen(true)}
                onMouseLeave={() => setPlatformsOpen(false)}
              >
                <button
                  type="button"
                  onClick={() => setPlatformsOpen((v) => !v)}
                  className={`${navLinkCls('Platforms')} inline-flex items-center gap-1`}
                  aria-expanded={platformsOpen}
                  aria-haspopup="true"
                >
                  Platforms
                  <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${platformsOpen ? 'rotate-180' : ''}`} />
                </button>
                {platformsOpen && (
                  <div className="absolute left-1/2 -translate-x-1/2 top-[calc(100%+10px)] w-72 rounded-2xl border border-white/10 bg-[#0b0b14]/95 backdrop-blur-xl p-2 shadow-[0_24px_60px_-16px_rgba(0,0,0,0.9)]">
                    <Link
                      to="/services"
                      className="flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-white/5 transition-colors"
                      onClick={() => { setPlatformsOpen(false); setActiveNav('Platforms'); }}
                    >
                      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-tr from-[#f58529] via-[#dd2a7b] to-[#8134af] text-white shrink-0">
                        <InstagramBrandIcon className="h-5 w-5" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold text-white">Instagram</span>
                        <span className="block text-xs text-white/50">Followers, likes, views & more</span>
                      </span>
                      <span className="ml-auto text-[10px] font-semibold px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-200 border border-purple-400/25 shrink-0">57 services</span>
                    </Link>
                    <Link
                      to="/services"
                      className="flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-white/5 transition-colors"
                      onClick={() => { setPlatformsOpen(false); setActiveNav('Platforms'); }}
                    >
                      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-black text-white ring-1 ring-white/20 shrink-0">
                        <TikTokBrandIcon className="h-5 w-5" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold text-white">TikTok</span>
                        <span className="block text-xs text-white/50">Views, hearts & followers</span>
                      </span>
                      <span className="ml-auto text-[10px] font-semibold px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-200 border border-purple-400/25 shrink-0">18 services</span>
                    </Link>
                    <Link
                      to="/services"
                      className="flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-white/5 transition-colors"
                      onClick={() => { setPlatformsOpen(false); setActiveNav('Platforms'); }}
                    >
                      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#FF0000] text-white shrink-0">
                        <YouTubeBrandIcon className="h-5 w-5" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold text-white">YouTube</span>
                        <span className="block text-xs text-white/50">Views, subscribers & more</span>
                      </span>
                    </Link>
                    <Link
                      to="/services"
                      className="flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-white/5 transition-colors"
                      onClick={() => { setPlatformsOpen(false); setActiveNav('Platforms'); }}
                    >
                      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#26A5E4] text-white shrink-0">
                        <TelegramBrandIcon className="h-5 w-5" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold text-white">Telegram</span>
                        <span className="block text-xs text-white/50">Members, views & reactions</span>
                      </span>
                    </Link>
                    <Link
                      to="/services"
                      className="flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-white/5 transition-colors"
                      onClick={() => { setPlatformsOpen(false); setActiveNav('Platforms'); }}
                    >
                      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1877F2] text-white shrink-0">
                        <FacebookBrandIcon className="h-5 w-5" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold text-white">Facebook</span>
                        <span className="block text-xs text-white/50">Followers, likes & views</span>
                      </span>
                    </Link>
                    <Link
                      to="/services"
                      className="flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-white/5 transition-colors"
                      onClick={() => { setPlatformsOpen(false); setActiveNav('Platforms'); }}
                    >
                      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-black text-white ring-1 ring-white/20 shrink-0">
                        <XBrandIcon className="h-5 w-5" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold text-white">X (Twitter)</span>
                        <span className="block text-xs text-white/50">Followers, likes & views</span>
                      </span>
                    </Link>
                  </div>
                )}
              </div>
              <Link to="/api-access" className={navLinkCls('API')} onClick={() => setActiveNav('API')}>API</Link>
              <Link to="/support" className={navLinkCls('Support')} onClick={() => setActiveNav('Support')}>Support</Link>
            </nav>

            {/* Right actions */}
            <div className="flex items-center gap-1.5 sm:gap-2">
              <Link
                to="/auth"
                className="hidden sm:inline-flex text-sm font-medium text-white/75 hover:text-white px-3 py-2 rounded-full transition-colors"
              >
                Sign in
              </Link>
              <Link
                to="/auth"
                className="btn-primary group inline-flex items-center gap-1.5 text-[13px] sm:text-sm font-semibold px-3.5 sm:px-5 py-2.5 rounded-full bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 text-white shadow-[0_8px_30px_-6px_rgba(168,85,247,0.7)]"
              >
                Get Started
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>
              <button
                type="button"
                onClick={() => setMobileOpen((v) => !v)}
                className="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white/85 hover:bg-white/10 transition-colors"
                aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
                aria-expanded={mobileOpen}
              >
                {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileOpen && (
          <div className="mx-auto mt-2 max-w-6xl rounded-3xl border border-white/10 bg-[#0b0b14]/95 backdrop-blur-xl p-3 shadow-[0_24px_60px_-16px_rgba(0,0,0,0.9)] lg:hidden">
            <nav className="flex flex-col text-[15px]">
              <Link to="/" className="rounded-xl px-4 py-3 font-medium hover:bg-white/5 transition-colors" onClick={() => setMobileOpen(false)}>Home</Link>
              <Link to="/services" className="rounded-xl px-4 py-3 font-medium hover:bg-white/5 transition-colors" onClick={() => setMobileOpen(false)}>Services</Link>
              <div className="rounded-xl px-4 py-3">
                <p className="text-xs uppercase tracking-[0.18em] text-white/45 mb-2">Platforms</p>
                <div className="flex flex-col gap-1">
                  <Link to="/services" className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-white/5 transition-colors" onClick={() => setMobileOpen(false)}>
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-tr from-[#f58529] via-[#dd2a7b] to-[#8134af] text-white"><InstagramBrandIcon className="h-4 w-4" /></span>
                    Instagram <span className="ml-auto text-[11px] text-white/45">57 services</span>
                  </Link>
                  <Link to="/services" className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-white/5 transition-colors" onClick={() => setMobileOpen(false)}>
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-black text-white ring-1 ring-white/20"><TikTokBrandIcon className="h-4 w-4" /></span>
                    TikTok <span className="ml-auto text-[11px] text-white/45">18 services</span>
                  </Link>
                  <p className="px-2 pt-1 text-xs text-white/40">More platforms coming soon.</p>
                </div>
              </div>
              <Link to="/api-access" className="rounded-xl px-4 py-3 font-medium hover:bg-white/5 transition-colors" onClick={() => setMobileOpen(false)}>API</Link>
              <Link to="/support" className="rounded-xl px-4 py-3 font-medium hover:bg-white/5 transition-colors" onClick={() => setMobileOpen(false)}>Support</Link>
            </nav>
            <div className="mt-2 flex gap-2 border-t border-white/10 pt-3">
              <Link to="/auth" className="flex-1 text-center rounded-full border border-white/15 px-4 py-2.5 text-sm font-semibold hover:bg-white/5 transition-colors" onClick={() => setMobileOpen(false)}>Sign in</Link>
              <Link to="/auth" className="flex-1 text-center rounded-full bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 px-4 py-2.5 text-sm font-semibold" onClick={() => setMobileOpen(false)}>Get Started</Link>
            </div>
          </div>
        )}
      </header>

      <main className="relative z-10">
      {/* ============ Hero ============ */}
      <section className="relative" onMouseMove={handleHeroMouse} onMouseLeave={resetHeroMouse}>
        <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-14 sm:pt-20 lg:pt-24 pb-16 sm:pb-24 grid xl:grid-cols-[1.05fr_0.95fr] gap-12 xl:gap-8 items-center">
          {/* Left copy */}
          <div className="max-w-2xl">
            <div className="hero-line inline-flex items-center gap-2 px-3 py-1.5 sm:px-3.5 rounded-full border border-purple-400/30 bg-purple-500/10 backdrop-blur-sm mb-7 max-w-full" style={{ animationDelay: '0.05s' }}>
              <Flame className="h-3.5 w-3.5 text-orange-300 shrink-0" />
              <span className="text-[10px] sm:text-xs font-semibold tracking-[0.12em] sm:tracking-[0.18em] uppercase text-purple-200/90 whitespace-nowrap">
                All-in-one <span className="text-fuchsia-300">Digital Growth</span> Platform
              </span>
            </div>

            <h1 className="font-display font-bold tracking-[-0.03em] leading-[1.02] text-[clamp(2.1rem,9.2vw,4rem)] mb-6">
              <span className="hero-line block metallic" style={{ animationDelay: '0.15s' }}>Boost Your Online</span>
              <span className="hero-line block metallic" style={{ animationDelay: '0.28s' }}>Presence With</span>
              <span className="hero-line block" style={{ animationDelay: '0.41s' }}>
                <span className="relative inline-block">
                  <span className="grad-text italic">Real Engagement</span>
                  <svg className="absolute -bottom-1 sm:-bottom-2 left-0 w-full" viewBox="0 0 300 18" fill="none" preserveAspectRatio="none" aria-hidden="true">
                    <defs>
                      <linearGradient id="uGrad" x1="0" y1="0" x2="300" y2="0" gradientUnits="userSpaceOnUse">
                        <stop offset="0%" stopColor="#a855f7" />
                        <stop offset="100%" stopColor="#e879f9" />
                      </linearGradient>
                    </defs>
                    <path d="M5 12 C 70 4, 190 3, 295 10" stroke="url(#uGrad)" strokeWidth="4" strokeLinecap="round" pathLength={1} className="draw-underline" />
                  </svg>
                </span>
              </span>
            </h1>

            <p className="hero-line text-base sm:text-lg text-white/60 max-w-xl leading-relaxed mb-9" style={{ animationDelay: '0.52s' }}>
              Trusted platform for <span className="font-semibold text-purple-300">Social Media Engagement</span>,{' '}
              <span className="font-semibold text-purple-300">OTT Subscriptions</span>, and{' '}
              <span className="font-semibold text-purple-300">Account Support</span> — fast, secure and affordable.
            </p>

            <div className="hero-line flex flex-col sm:flex-row gap-3 sm:gap-4 mb-9" style={{ animationDelay: '0.72s' }}>
              <Link
                to="/services"
                className="btn-primary group inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 font-semibold text-white shadow-[0_10px_40px_-8px_rgba(168,85,247,0.8)]"
              >
                Explore Services
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
              <Link
                to={user ? '/dashboard' : '/auth'}
                className="group inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full border border-white/15 bg-white/[0.04] backdrop-blur-md font-semibold text-white hover:bg-white/[0.08] hover:border-white/25 transition-all"
              >
                {user ? 'Launch Dashboard' : 'Create Account'}
                <ArrowUpRight className="h-4 w-4 text-purple-300 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
            </div>

            <div className="hero-line flex flex-wrap items-center gap-x-7 gap-y-3 text-sm text-white/60" style={{ animationDelay: '0.82s' }}>
              <span className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-purple-300" /> Instant Delivery
              </span>
              <span className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-purple-300" /> 100% Secure
              </span>
              <span className="flex items-center gap-2">
                <Headphones className="h-4 w-4 text-purple-300" /> 24×7 Support
              </span>
            </div>
          </div>

          {/* Right visual — floating phone dashboard (pure CSS/SVG) */}
          <div className="relative flex justify-center xl:justify-end">
            <div ref={visualRef} className="relative w-full max-w-[420px] transition-transform duration-300 ease-out will-change-transform" style={{ transform: 'perspective(1100px)' }}>
              {/* Orbital rings */}
              <div aria-hidden className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-[460px] w-[460px] sm:h-[520px] sm:w-[520px] rounded-full border border-purple-500/15 animate-spin-slow">
                <span className="absolute -top-1 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-fuchsia-400 shadow-[0_0_14px_4px_rgba(232,121,249,0.6)]" />
              </div>
              <div aria-hidden className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-[560px] w-[560px] sm:h-[620px] sm:w-[620px] rounded-full border border-violet-500/10 animate-spin-slower">
                <span className="absolute top-1/2 -right-1 h-2 w-2 -translate-y-1/2 rounded-full bg-violet-400 shadow-[0_0_12px_3px_rgba(167,139,250,0.6)]" />
              </div>
              <div aria-hidden className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-[340px] w-[340px] rounded-full bg-purple-600/20 blur-[70px] glow-pulse" />

              {/* Floating platform icons */}
              <div className="animate-floaty absolute -left-2 sm:left-2 top-16 z-20 flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-2xl border border-white/15 bg-gradient-to-tr from-[#f58529] via-[#dd2a7b] to-[#8134af] text-white shadow-[0_16px_40px_-10px_rgba(221,42,123,0.7)]">
                <InstagramBrandIcon className="h-7 w-7 sm:h-8 sm:w-8" />
              </div>
              <div className="animate-floaty-slow absolute -left-3 sm:-left-1 top-[46%] z-20 hidden sm:flex h-14 w-14 items-center justify-center rounded-2xl border border-white/15 bg-[#FF0000] text-white shadow-[0_16px_40px_-10px_rgba(255,0,0,0.6)]" style={{ animationDelay: '0.6s' }}>
                <YouTubeBrandIcon className="h-7 w-7" />
              </div>
              <div className="animate-floaty absolute -right-2 sm:right-0 top-[34%] z-20 hidden sm:flex h-14 w-14 items-center justify-center rounded-2xl border border-white/15 bg-[#26A5E4] text-white shadow-[0_16px_40px_-10px_rgba(38,165,228,0.6)]" style={{ animationDelay: '1.8s' }}>
                <TelegramBrandIcon className="h-7 w-7" />
              </div>
              <div className="animate-floaty-slow absolute -right-1 sm:right-4 bottom-24 z-20 flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-2xl border border-white/15 bg-black text-white shadow-[0_16px_40px_-10px_rgba(0,0,0,0.9)] ring-1 ring-white/10" style={{ animationDelay: '1.2s' }}>
                <TikTokBrandIcon className="h-7 w-7 sm:h-8 sm:w-8" />
              </div>
              <div className="animate-floaty absolute left-3 sm:left-8 -bottom-3 z-20 hidden sm:flex h-14 w-14 items-center justify-center rounded-2xl border border-white/15 bg-black text-white shadow-[0_16px_40px_-10px_rgba(0,0,0,0.9)] ring-1 ring-white/10" style={{ animationDelay: '2.4s' }}>
                <XBrandIcon className="h-6 w-6 sm:h-7 sm:w-7" />
              </div>
              {/* Gold crown above the phone */}
              <div aria-hidden className="animate-floaty absolute left-1/2 -translate-x-1/2 -top-8 z-30 text-amber-300 drop-shadow-[0_0_18px_rgba(251,191,36,0.8)]">
                <Crown className="h-10 w-10 sm:h-12 sm:w-12 rotate-[-8deg]" fill="currentColor" />
              </div>

              {/* Phone */}
              <div className="animate-floaty-slow relative z-10 mx-auto w-[290px] sm:w-[320px] rounded-[2.6rem] border border-purple-400/30 bg-[#0a0a13] p-2.5 shadow-[0_40px_90px_-24px_rgba(147,51,234,0.65)]">
                <div className="rounded-[2.1rem] border border-white/10 bg-gradient-to-b from-[#12101f] to-[#08080f] px-5 pt-4 pb-6 overflow-hidden">
                  {/* Status bar */}
                  <div className="flex items-center justify-between mb-5">
                    <span className="h-2 w-16 rounded-full bg-white/15" />
                    <span className="flex items-center gap-1.5 text-[10px] font-semibold tracking-widest text-emerald-300">
                      <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-emerald-400" /> LIVE
                    </span>
                  </div>
                  {/* Dashboard header */}
                  <div className="flex items-center gap-2.5 mb-1">
                    <img src={logo} alt="" className="h-8 w-8 rounded-lg object-cover ring-1 ring-purple-400/40" />
                    <div>
                      <p className="font-display text-sm font-bold leading-none">OrganicSMM Pro</p>
                      <p className="text-[10px] text-white/45 mt-1">Dashboard</p>
                    </div>
                    <span className="ml-auto text-[9px] font-bold uppercase tracking-widest px-2 py-1 rounded-full border border-purple-400/30 bg-purple-500/15 text-purple-200">v2</span>
                  </div>
                  <p className="font-display text-lg font-bold mt-5 mb-1">Engagement Growth</p>
                  <p className="text-[11px] text-white/45 mb-5">Your orders, updating in real time.</p>
                  {/* Bar chart (illustrative, no numbers) */}
                  <div className="flex items-end gap-2 h-28 mb-5 rounded-xl border border-white/5 bg-white/[0.02] p-3">
                    {[38, 56, 44, 72, 58, 86, 66].map((h, i) => (
                      <div
                        key={i}
                        className="bar-grow flex-1 rounded-t-md bg-gradient-to-t from-violet-600/70 via-purple-500/80 to-fuchsia-400/90"
                        style={{ height: `${h}%`, animationDelay: `${0.15 + i * 0.09}s` }}
                      />
                    ))}
                  </div>
                  {/* Stat rows (labels only — no invented figures) */}
                  <div className="space-y-3">
                    {[
                      { label: 'Views', Icon: Eye, w: '72%' },
                      { label: 'Likes', Icon: Heart, w: '58%' },
                    ].map(({ label, Icon, w }) => (
                      <div key={label} className="flex items-center gap-3">
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-500/15 border border-purple-400/20 shrink-0">
                          <Icon className="h-4 w-4 text-purple-300" />
                        </span>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium text-white/80 mb-1.5">{label}</p>
                          <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                            <div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-400" style={{ width: w }} />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-5 flex items-center justify-between rounded-xl border border-white/5 bg-white/[0.03] px-3.5 py-2.5">
                    <span className="text-xs text-white/60">Wallet balance</span>
                    <Link to="/wallet" className="inline-flex items-center gap-1 text-xs font-semibold text-purple-300 hover:text-purple-200">
                      Add funds <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              </div>

              {/* Illuminated platform base */}
              <div aria-hidden className="relative z-0 mx-auto -mt-6 h-10 w-[280px] sm:w-[320px] rounded-[50%] bg-purple-600/50 blur-2xl" />
              <div aria-hidden className="relative z-0 mx-auto -mt-8 h-4 w-[240px] sm:w-[280px] rounded-[50%] border border-purple-400/30 bg-[#0d0d18]" />

              {/* Particles */}
              <span aria-hidden className="animate-floaty absolute left-8 top-6 h-1.5 w-1.5 rounded-full bg-purple-300/80" />
              <span aria-hidden className="animate-floaty absolute right-10 top-32 h-1 w-1 rounded-full bg-fuchsia-300/70" style={{ animationDelay: '0.8s' }} />
              <span aria-hidden className="animate-floaty absolute left-4 bottom-32 h-1 w-1 rounded-full bg-violet-300/70" style={{ animationDelay: '1.6s' }} />
              <span aria-hidden className="animate-floaty absolute right-6 bottom-8 h-1.5 w-1.5 rounded-full bg-purple-300/60" style={{ animationDelay: '2.2s' }} />
            </div>
          </div>
        </div>
      </section>
      {/* ============ Explore Our Services — category cards ============ */}
      <section id="services" className="relative py-20 sm:py-28 border-t border-white/5">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <Reveal>
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-6 mb-12">
              <div className="max-w-2xl">
                <p className="text-[11px] font-semibold tracking-[0.22em] uppercase text-purple-300/80 mb-4">Services</p>
                <h2 className="font-display !text-white text-3xl sm:text-5xl font-bold tracking-tight leading-[1.08]">
                  Explore Our Services
                </h2>
                <p className="mt-4 text-white/60 leading-relaxed">
                  Everything you need to grow — pick a category and find the right service for your next post.
                </p>
              </div>
              <Link
                to="/services"
                className="group inline-flex shrink-0 items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-5 py-3 text-sm font-semibold hover:bg-white/[0.08] hover:border-purple-400/40 transition-all"
              >
                Browse all services
                <ArrowRight className="h-4 w-4 text-purple-300 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {[
              {
                Icon: Users,
                title: 'Social Media Engagement',
                body: 'Followers, Likes, Views, Comments & More',
                tile: 'from-violet-600/30 to-purple-500/10 text-violet-300',
                ring: 'group-hover:border-violet-400/50',
                to: '/services',
              },
              {
                Icon: Play,
                title: 'OTT Subscriptions',
                body: 'Netflix, Prime, Hotstar, SonyLIV & More',
                tile: 'from-fuchsia-600/30 to-pink-500/10 text-fuchsia-300',
                ring: 'group-hover:border-fuchsia-400/50',
                to: '/services',
              },
              {
                Icon: ShieldCheck,
                title: 'Account Support',
                body: 'Instagram / Telegram ID Ban & Unban Service',
                tile: 'from-indigo-600/30 to-blue-500/10 text-indigo-300',
                ring: 'group-hover:border-indigo-400/50',
                to: '/support',
              },
            ].map(({ Icon, title, body, tile, ring, to }, i) => (
              <Reveal key={title} delay={i * 90}>
                <Link
                  to={to}
                  className={`glass-card group relative block h-full rounded-2xl border border-white/10 bg-white/[0.03] p-6 backdrop-blur-sm ${ring}`}
                >
                  <div className={`h-12 w-12 rounded-xl bg-gradient-to-br ${tile} border border-white/10 flex items-center justify-center mb-5`}>
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="font-display text-lg font-bold mb-2">{title}</h3>
                  <p className="text-sm text-white/60 leading-relaxed mb-5">{body}</p>
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-purple-300">
                    Explore
                    <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                  </span>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ============ Platform showcase — marquee (Instagram & TikTok only) ============ */}
      <section id="platforms" className="relative py-20 sm:py-24 border-t border-white/5 overflow-hidden">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 text-center mb-10">
          <Reveal>
            <p className="text-[11px] font-semibold tracking-[0.22em] uppercase text-purple-300/80 mb-4">Supported Platforms</p>
            <h2 className="font-display !text-white text-3xl sm:text-5xl font-bold tracking-tight leading-[1.08] uppercase">
              One Platform. <span className="grad-text">Every Social Ambition.</span>
            </h2>
          </Reveal>
        </div>
        <Reveal>
          <div
            className="marquee relative"
            style={{
              maskImage: 'linear-gradient(90deg, transparent, black 12%, black 88%, transparent)',
              WebkitMaskImage: 'linear-gradient(90deg, transparent, black 12%, black 88%, transparent)',
            }}
          >
            <div className="marquee-track items-center">
              {[...Array(2)].map((_, dup) => (
                <div key={dup} className="flex items-center gap-4 pr-4" aria-hidden={dup === 1}>
                  <Link to="/services" className="flex items-center gap-3 rounded-full border border-white/10 bg-white/[0.03] backdrop-blur-sm pl-2 pr-5 py-2 hover:border-purple-400/40 transition-colors">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-tr from-[#f58529] via-[#dd2a7b] to-[#8134af] text-white">
                      <InstagramBrandIcon className="h-5 w-5" />
                    </span>
                    <span className="font-display font-semibold">Instagram</span>
                  </Link>
                  <Link to="/services" className="flex items-center gap-3 rounded-full border border-white/10 bg-white/[0.03] backdrop-blur-sm pl-2 pr-5 py-2 hover:border-purple-400/40 transition-colors">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-black text-white ring-1 ring-white/20">
                      <TikTokBrandIcon className="h-5 w-5" />
                    </span>
                    <span className="font-display font-semibold">TikTok</span>
                  </Link>
                  <Link to="/services" className="flex items-center gap-3 rounded-full border border-white/10 bg-white/[0.03] backdrop-blur-sm pl-2 pr-5 py-2 hover:border-purple-400/40 transition-colors">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FF0000] text-white">
                      <YouTubeBrandIcon className="h-5 w-5" />
                    </span>
                    <span className="font-display font-semibold">YouTube</span>
                  </Link>
                  <Link to="/services" className="flex items-center gap-3 rounded-full border border-white/10 bg-white/[0.03] backdrop-blur-sm pl-2 pr-5 py-2 hover:border-purple-400/40 transition-colors">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#26A5E4] text-white">
                      <TelegramBrandIcon className="h-5 w-5" />
                    </span>
                    <span className="font-display font-semibold">Telegram</span>
                  </Link>
                  <Link to="/services" className="flex items-center gap-3 rounded-full border border-white/10 bg-white/[0.03] backdrop-blur-sm pl-2 pr-5 py-2 hover:border-purple-400/40 transition-colors">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#1877F2] text-white">
                      <FacebookBrandIcon className="h-5 w-5" />
                    </span>
                    <span className="font-display font-semibold">Facebook</span>
                  </Link>
                  <Link to="/services" className="flex items-center gap-3 rounded-full border border-white/10 bg-white/[0.03] backdrop-blur-sm pl-2 pr-5 py-2 hover:border-purple-400/40 transition-colors">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-black text-white ring-1 ring-white/20">
                      <XBrandIcon className="h-5 w-5" />
                    </span>
                    <span className="font-display font-semibold">X (Twitter)</span>
                  </Link>
                  <span className="flex items-center gap-3 rounded-full border border-white/10 bg-white/[0.03] backdrop-blur-sm pl-2 pr-5 py-2">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white">
                      <LayoutGrid className="h-5 w-5" />
                    </span>
                    <span className="font-display font-semibold">More</span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </section>

      {/* ============ Why Choose OrganicSMM Pro? ============ */}
      <section id="why" className="relative py-20 sm:py-28 border-t border-white/5">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <Reveal>
            <div className="max-w-2xl mb-12">
              <p className="text-[11px] font-semibold tracking-[0.22em] uppercase text-purple-300/80 mb-4">Why OrganicSMM Pro</p>
              <h2 className="font-display !text-white text-3xl sm:text-5xl font-bold tracking-tight leading-[1.08]">
                Built like infrastructure, <span className="grad-text">used like a product.</span>
              </h2>
            </div>
          </Reveal>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {[
              {
                Icon: Shuffle,
                title: 'Multi-Provider Failover',
                body: 'Orders route across providers automatically. If one runs dry, a backup takes over — no manual babysitting.',
                to: '/services',
                cta: 'Browse services',
              },
              {
                Icon: WalletIcon,
                title: 'Wallet, UPI & Crypto',
                body: 'Top up instantly with UPI or crypto. Your balance is ready the moment the payment clears — no screenshots, no approvals.',
                to: '/wallet',
                cta: 'Add funds',
              },
              {
                Icon: BarChart3,
                title: 'Live Dashboard',
                body: 'Every run, status and update in real time. Watch dispatch happen as it happens, from one clean dashboard.',
                to: '/dashboard',
                cta: 'Open dashboard',
              },
              {
                Icon: Activity,
                title: 'Natural Drip-Feed Delivery',
                body: 'Time-spread delivery with natural variance, so engagement arrives gradually over hours or days — not all at once.',
                to: '/engagement-order',
                cta: 'Place an order',
              },
              {
                Icon: Zap,
                title: 'Auto Boost',
                body: 'Link Instagram once, set your quantities, and every new post gets engagement automatically. A quiet helper in the background.',
                to: '/auto-boost',
                cta: 'Set up Auto Boost',
              },
              {
                Icon: Headphones,
                title: '24×7 Support',
                body: 'Real help when you need it — the Help Center and contact options are always open, around the clock.',
                to: '/support',
                cta: 'Get support',
              },
            ].map(({ Icon, title, body, to, cta }, i) => (
              <Reveal key={title} delay={(i % 3) * 90}>
                <div className="glass-card group relative h-full rounded-2xl border border-white/10 bg-white/[0.03] p-6 backdrop-blur-sm">
                  <div className="h-11 w-11 rounded-xl bg-purple-500/10 border border-purple-400/20 flex items-center justify-center mb-5">
                    <Icon className="h-5 w-5 text-purple-300" />
                  </div>
                  <h3 className="font-display text-lg font-bold mb-2">{title}</h3>
                  <p className="text-sm text-white/60 leading-relaxed mb-5">{body}</p>
                  <Link to={to} className="inline-flex items-center gap-1.5 text-sm font-semibold text-purple-300 hover:text-purple-200 transition-colors">
                    {cta}
                    <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                  </Link>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ============ How It Works ============ */}
      <section id="how" className="relative py-20 sm:py-28 border-t border-white/5">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <Reveal>
            <div className="max-w-2xl mx-auto text-center mb-14">
              <p className="text-[11px] font-semibold tracking-[0.22em] uppercase text-purple-300/80 mb-4">How It Works</p>
              <h2 className="font-display !text-white text-3xl sm:text-5xl font-bold tracking-tight leading-[1.08]">
                From sign-up to delivery in three steps
              </h2>
            </div>
          </Reveal>
          <div className="relative grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-6">
            <div aria-hidden className="hidden md:block absolute top-7 left-[18%] right-[18%] border-t border-dashed border-purple-400/30" />
            {[
              {
                n: '01',
                Icon: Rocket,
                title: 'Create your account',
                body: 'Sign up in under a minute. No card required to look around.',
                to: '/auth',
                cta: 'Create account',
              },
              {
                n: '02',
                Icon: CreditCard,
                title: 'Add funds',
                body: 'Top up your wallet with UPI or crypto — balance credits instantly.',
                to: '/wallet',
                cta: 'Add funds',
              },
              {
                n: '03',
                Icon: MousePointerClick,
                title: 'Place an order & track it live',
                body: 'Pick a service, paste your link, and watch it deliver in real time.',
                to: '/orders',
                cta: 'Track orders',
              },
            ].map(({ n, Icon, title, body, to, cta }, i) => (
              <Reveal key={n} delay={i * 120}>
                <div className="relative text-center md:text-left">
                  <div className="relative z-10 mx-auto md:mx-0 mb-6 flex h-14 w-14 items-center justify-center rounded-2xl border border-purple-400/30 bg-[#0d0d18] shadow-[0_0_28px_rgba(168,85,247,0.35)]">
                    <Icon className="h-6 w-6 text-purple-300" />
                    <span className="absolute -top-2 -right-2 flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-600 text-[10px] font-bold">{i + 1}</span>
                  </div>
                  <p className="font-display text-sm font-bold tracking-[0.2em] text-purple-300/70 mb-2">STEP {n}</p>
                  <h3 className="font-display text-xl font-bold mb-2">{title}</h3>
                  <p className="text-sm text-white/60 leading-relaxed mb-4 max-w-xs mx-auto md:mx-0">{body}</p>
                  <Link to={to} className="inline-flex items-center gap-1.5 text-sm font-semibold text-purple-300 hover:text-purple-200 transition-colors">
                    {cta} <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
      {/* ============ Built for Creators, Agencies & Resellers ============ */}
      <section className="relative py-20 sm:py-28 border-t border-white/5">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <Reveal>
            <div className="max-w-2xl mb-12">
              <p className="text-[11px] font-semibold tracking-[0.22em] uppercase text-purple-300/80 mb-4">Who It Is For</p>
              <h2 className="font-display !text-white text-3xl sm:text-5xl font-bold tracking-tight leading-[1.08]">
                Built for Creators, Agencies & Resellers
              </h2>
            </div>
          </Reveal>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
            {[
              {
                Icon: Sparkles,
                title: 'Creators',
                body: 'Grow every post without juggling tools.',
                points: ['Followers, likes, views & comments in one place', 'Auto Boost keeps new posts moving', 'Track every order from your dashboard'],
              },
              {
                Icon: Users,
                title: 'Agencies',
                body: 'Run client growth from a single panel.',
                points: ['Place orders across many accounts', 'Live tracking you can show clients', 'Wallet top-ups that never slow a campaign'],
              },
              {
                Icon: Layers,
                title: 'Resellers',
                body: 'Sell engagement with room to grow.',
                points: ['Wallet balance you control', 'API access to plug into your own store', 'Mass ordering for volume work'],
              },
            ].map(({ Icon, title, body, points }, i) => (
              <Reveal key={title} delay={i * 100}>
                <div className="glass-card h-full rounded-2xl border border-white/10 bg-white/[0.03] p-7 backdrop-blur-sm">
                  <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-violet-600/30 to-fuchsia-600/20 border border-purple-400/25 flex items-center justify-center mb-5">
                    <Icon className="h-5 w-5 text-purple-200" />
                  </div>
                  <h3 className="font-display text-xl font-bold mb-2">{title}</h3>
                  <p className="text-sm text-white/60 leading-relaxed mb-5">{body}</p>
                  <ul className="space-y-2.5 mb-6">
                    {points.map((p) => (
                      <li key={p} className="flex items-start gap-2.5 text-sm text-white/75">
                        <Check className="h-4 w-4 mt-0.5 text-purple-300 shrink-0" />
                        <span>{p}</span>
                      </li>
                    ))}
                  </ul>
                  <Link to="/auth" className="inline-flex items-center gap-1.5 text-sm font-semibold text-purple-300 hover:text-purple-200 transition-colors">
                    Start now <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ============ Live Order Tracking ============ */}
      <section id="tracking" className="relative py-20 sm:py-28 border-t border-white/5">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid lg:grid-cols-2 gap-12 items-center">
          <Reveal>
            <div>
              <p className="text-[11px] font-semibold tracking-[0.22em] uppercase text-purple-300/80 mb-4">Live Order Tracking</p>
              <h2 className="font-display !text-white text-3xl sm:text-5xl font-bold tracking-tight leading-[1.08] mb-5">
                Know exactly where <span className="grad-text">every order stands.</span>
              </h2>
              <p className="text-white/60 leading-relaxed mb-8 max-w-lg">
                Every order reports its status as it moves — from placement to completion.
                No guessing, no screenshots, no chasing support for updates.
              </p>
              <ul className="space-y-3 mb-8">
                {[
                  'Real-time status from placement to completion',
                  'Provider updates reflected automatically',
                  'Full order history in one place',
                ].map((t) => (
                  <li key={t} className="flex items-center gap-3 text-sm text-white/80">
                    <span className="h-5 w-5 rounded-full bg-purple-500/15 border border-purple-400/30 flex items-center justify-center shrink-0">
                      <Check className="h-3 w-3 text-purple-300" />
                    </span>
                    {t}
                  </li>
                ))}
              </ul>
              <Link
                to="/orders"
                className="btn-primary group inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 font-semibold text-white text-sm shadow-[0_10px_36px_-8px_rgba(168,85,247,0.7)]"
              >
                Open live tracking
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>
          </Reveal>

          {/* Status stepper illustration (UI mock — no order data) */}
          <Reveal delay={120}>
            <div className="relative">
              <div aria-hidden className="absolute -inset-6 bg-purple-600/20 blur-[80px] rounded-full" />
              <div className="relative rounded-2xl border border-white/10 bg-gradient-to-br from-white/[0.06] to-white/[0.02] p-6 sm:p-7 backdrop-blur-md shadow-[0_30px_80px_-20px_rgba(124,58,237,0.4)]">
                <div className="flex items-center justify-between mb-6">
                  <p className="font-display text-sm font-bold">Order status</p>
                  <span className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300">
                    <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-emerald-400" /> LIVE UPDATES
                  </span>
                </div>
                <div className="space-y-0">
                  {[
                    { Icon: Check, title: 'Order placed', desc: 'Payment confirmed, order queued', state: 'done' },
                    { Icon: Activity, title: 'Dispatching', desc: 'Engagement delivering gradually', state: 'active' },
                    { Icon: ShieldCheck, title: 'Delivered', desc: 'Marked complete once fulfilled', state: 'next' },
                  ].map(({ Icon, title, desc, state }, i, arr) => (
                    <div key={title} className="relative flex gap-4 pb-6 last:pb-0">
                      {i < arr.length - 1 && (
                        <span aria-hidden className={`absolute left-[19px] top-10 h-[calc(100%-2.5rem)] w-px ${state === 'done' ? 'bg-purple-400/60' : 'bg-white/10'}`} />
                      )}
                      <span
                        className={`relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border ${
                          state === 'done'
                            ? 'bg-purple-500/25 border-purple-400/50 text-purple-200'
                            : state === 'active'
                              ? 'bg-fuchsia-500/20 border-fuchsia-400/50 text-fuchsia-200 shadow-[0_0_20px_rgba(232,121,249,0.35)]'
                              : 'bg-white/[0.04] border-white/10 text-white/40'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="pt-1">
                        <p className={`text-sm font-semibold ${state === 'next' ? 'text-white/50' : 'text-white'}`}>{title}</p>
                        <p className="text-xs text-white/45 mt-0.5">{desc}</p>
                        {state === 'active' && (
                          <p className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-semibold text-fuchsia-300">
                            <Clock className="h-3 w-3" /> In progress
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-6 pt-5 border-t border-white/10 flex items-center justify-between">
                  <span className="text-xs text-white/50">Full history lives in your Orders page.</span>
                  <Link to="/orders" className="inline-flex items-center gap-1 text-xs font-semibold text-purple-300 hover:text-purple-200">
                    View orders <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ============ Developer API Integration ============ */}
      <section className="relative py-20 sm:py-28 border-t border-white/5">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid lg:grid-cols-2 gap-12 items-center">
          <Reveal className="order-2 lg:order-1">
            <div className="relative">
              <div aria-hidden className="absolute -inset-6 bg-fuchsia-600/15 blur-[80px] rounded-full" />
              <div className="relative rounded-2xl border border-white/10 bg-[#0a0a13] backdrop-blur-md shadow-[0_30px_80px_-20px_rgba(124,58,237,0.4)] overflow-hidden">
                <div className="flex items-center gap-1.5 px-5 py-3.5 border-b border-white/10">
                  <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
                  <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
                  <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
                  <span className="ml-auto text-[10px] uppercase tracking-[0.18em] text-white/50">API Access</span>
                </div>
                <div className="p-5 sm:p-6 space-y-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.18em] text-white/45 mb-2">Your API key</p>
                    <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
                      <code className="text-sm text-white/85 tracking-wider">sk_live_••••••••••••</code>
                      <span className="text-[10px] font-semibold px-2 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-400/25">ACTIVE</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-3 text-center">
                    {[
                      { Icon: Code2, label: 'REST API' },
                      { Icon: Bot, label: 'JSON responses' },
                      { Icon: Shield, label: 'Key auth' },
                    ].map(({ Icon, label }) => (
                      <div key={label} className="rounded-xl border border-white/5 bg-white/[0.02] px-2 py-3.5">
                        <Icon className="h-4 w-4 mx-auto mb-2 text-purple-300" />
                        <p className="text-[11px] font-medium text-white/70">{label}</p>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-white/40 leading-relaxed">
                    Generate your key from the dashboard and start placing orders from your own app or store.
                  </p>
                </div>
              </div>
            </div>
          </Reveal>
          <Reveal delay={120} className="order-1 lg:order-2">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.22em] uppercase text-purple-300/80 mb-4">Developer API</p>
              <h2 className="font-display !text-white text-3xl sm:text-5xl font-bold tracking-tight leading-[1.08] mb-5">
                Plug growth into <span className="grad-text">your own stack.</span>
              </h2>
              <p className="text-white/60 leading-relaxed mb-8 max-w-lg">
                A straightforward API for developers and resellers — place orders, check status,
                and manage your balance without opening the panel.
              </p>
              <ul className="space-y-3 mb-8">
                {[
                  'Your own API key, generated in the dashboard',
                  'Place and check orders programmatically',
                  'Full documentation inside the panel',
                ].map((t) => (
                  <li key={t} className="flex items-center gap-3 text-sm text-white/80">
                    <span className="h-5 w-5 rounded-full bg-purple-500/15 border border-purple-400/30 flex items-center justify-center shrink-0">
                      <Check className="h-3 w-3 text-purple-300" />
                    </span>
                    {t}
                  </li>
                ))}
              </ul>
              <Link
                to="/api-access"
                className="btn-primary group inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 font-semibold text-white text-sm shadow-[0_10px_36px_-8px_rgba(168,85,247,0.7)]"
              >
                Read API docs
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ============ FAQ ============ */}
      <section className="relative py-20 sm:py-28 border-t border-white/5">
        <div className="max-w-3xl mx-auto px-5 sm:px-8">
          <Reveal>
            <div className="text-center mb-12">
              <p className="text-[11px] font-semibold tracking-[0.22em] uppercase text-purple-300/80 mb-4">FAQ</p>
              <h2 className="font-display !text-white text-3xl sm:text-5xl font-bold tracking-tight leading-[1.08]">
                Frequently Asked Questions
              </h2>
            </div>
          </Reveal>
          <div className="space-y-3">
            {[
              {
                q: 'What is OrganicSMM Pro?',
                a: 'OrganicSMM Pro is an all-in-one digital growth platform. You pick a service — social media engagement, OTT subscriptions or account support — and the panel routes, dispatches and tracks the order for you.',
              },
              {
                q: 'Which platforms are supported?',
                a: 'Instagram, TikTok, YouTube, Telegram, Facebook and X — check the Services page for the current list.',
              },
              {
                q: 'How do I pay?',
                a: 'Add funds to your wallet with UPI or crypto. UPI top-ups are automatic — your balance credits as soon as the payment clears. Your wallet balance is then used for every order.',
              },
              {
                q: 'What is Auto Boost?',
                a: 'Auto Boost is an optional helper: link your Instagram account once, set quantities for views, likes, comments, saves and shares, and every new post gets an order automatically. It runs quietly in the background — the panel works fully without it too.',
              },
              {
                q: 'How do refunds work?',
                a: 'Refunds follow the Refund Policy — if an order cannot be delivered, the eligible amount is returned to your wallet. You can read the full policy on the Refund Policy page.',
              },
              {
                q: 'How do I get support?',
                a: 'Raise a ticket from the Help Center or reach out through the Contact page. Support is available 24×7.',
              },
            ].map(({ q, a }, i) => {
              const open = faqOpen === i;
              return (
                <Reveal key={q} delay={i * 60}>
                  <div className={`rounded-2xl border backdrop-blur-sm transition-colors ${open ? 'border-purple-400/40 bg-white/[0.05]' : 'border-white/10 bg-white/[0.02] hover:border-white/20'}`}>
                    <button
                      type="button"
                      onClick={() => setFaqOpen(open ? null : i)}
                      className="flex w-full items-center justify-between gap-4 px-5 sm:px-6 py-4 text-left"
                      aria-expanded={open}
                    >
                      <span className="font-display text-[15px] sm:text-base font-semibold">{q}</span>
                      <ChevronDown className={`h-4 w-4 shrink-0 text-purple-300 transition-transform duration-300 ${open ? 'rotate-180' : ''}`} />
                    </button>
                    {open && (
                      <p className="px-5 sm:px-6 pb-5 text-sm text-white/60 leading-relaxed">
                        {a}{' '}
                        {i === 4 && (
                          <Link to="/refund" className="text-purple-300 hover:text-purple-200 font-medium">Refund Policy →</Link>
                        )}
                        {i === 5 && (
                          <Link to="/support" className="text-purple-300 hover:text-purple-200 font-medium">Help Center →</Link>
                        )}
                      </p>
                    )}
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* ============ Final CTA ============ */}
      <section className="relative py-16 sm:py-20 border-t border-white/5">
        <div className="max-w-4xl mx-auto px-5 sm:px-8 text-center">
          <Reveal>
            <h2 className="font-display !text-white text-3xl sm:text-5xl font-bold tracking-tight leading-[1.1] mb-5">
              Skip the panel templates.{' '}
              <span className="grad-text">Run growth like software.</span>
            </h2>
            <p className="text-white/60 max-w-xl mx-auto mb-8">
              Create an account, add funds, and launch your first order in minutes.
            </p>
            <Link
              to={user ? '/dashboard' : '/auth'}
              className="btn-primary inline-flex items-center justify-center gap-2 px-8 py-4 rounded-full bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 font-semibold text-white shadow-[0_12px_44px_-8px_rgba(168,85,247,0.8)]"
            >
              Launch Dashboard <ArrowRight className="h-4 w-4" />
            </Link>
          </Reveal>
        </div>
      </section>
      </main>
      {/* Footer — landing page only, at the bottom (dark, site theme) */}
      <footer className="bg-[#030303] border-t border-white/10 text-white/70 relative z-10">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-3">
              <img src={logo} alt="OrganicSMM" className="h-10 w-10 rounded-xl object-cover ring-1 ring-white/10" />
              <span className="text-lg font-bold text-white">OrganicSMM</span>
            </div>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/60">
              Revolutionary organic social media growth platform with natural delivery patterns.
            </p>
          </div>

          {/* SMM Panels */}
          <div>
            <h3 className="text-sm font-bold tracking-wide text-white">SMM PANELS</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {[
                { label: 'All Services', to: '/services' },
                { label: 'Instagram Engagement Automation', to: '/engagement-order' },
                { label: 'Engagement Automation Platform', to: '/engagement-order' },
                { label: 'Auto Engagement Panel', to: '/auto-boost' },
                { label: 'Instagram SMM Panel', to: '/instagram' },
              ].map((l) => (
                <li key={l.label}>
                  <Link to={l.to} className="text-white/60 hover:text-white transition-colors">{l.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h3 className="text-sm font-bold tracking-wide text-white">LEGAL</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {[
                { label: 'Terms of Service', to: '/terms', Icon: FileText },
                { label: 'Privacy Policy', to: '/privacy', Icon: Lock },
                { label: 'Refund Policy', to: '/refund', Icon: FileText },
                { label: 'Shipping & Delivery', to: '/shipping', Icon: FileText },
                { label: 'Cookie Policy', to: '/cookies', Icon: FileText },
                { label: 'Report Abuse & Grievance Officer', to: '/contact', Icon: Shield },
              ].map((l) => (
                <li key={l.label}>
                  <Link to={l.to} className="flex items-center gap-2 text-white/60 hover:text-white transition-colors">
                    <l.Icon className="h-3.5 w-3.5 shrink-0 text-white/40" />
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Support */}
          <div>
            <h3 className="text-sm font-bold tracking-wide text-white">SUPPORT</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {[
                { label: 'About Us', to: '/about', Icon: CircleHelp },
                { label: 'Contact Us', to: '/contact', Icon: Mail },
                { label: 'Help Center', to: '/support', Icon: CircleHelp },
                { label: 'API Documentation', to: '/api-access', Icon: Code2 },
              ].map((l) => (
                <li key={l.label}>
                  <Link to={l.to} className="flex items-center gap-2 text-white/60 hover:text-white transition-colors">
                    <l.Icon className="h-3.5 w-3.5 shrink-0 text-white/40" />
                    {l.label}
                  </Link>
                </li>
              ))}
              <li>
                <a href="mailto:organicsmmofficial@gmail.com" className="text-white/60 hover:text-white transition-colors">
                  organicsmmofficial@gmail.com
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/10">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm">
            <p className="text-white/50">© {new Date().getFullYear()} OrganicSMM. All rights reserved. Operated as an Automated Digital Marketing API Intermediary.</p>
            <div className="flex items-center gap-5 shrink-0 text-white/60">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-400" /> SSL Secured
              </span>
              <span className="flex items-center gap-1.5">
                <Zap className="h-4 w-4 text-emerald-400" /> 99.9% Uptime
              </span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Index;
