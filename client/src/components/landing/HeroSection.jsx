import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Menu, X, Sparkles, CheckCircle2, LogOut, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { getMediaUrl, getInitials } from '../../utils/media.js';
import ParticleSimulation from '../hero/ParticleSimulation';

export function HeroSection() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const portalPath = isAdmin ? '/admin' : '/student';
  const avatarUrl = user?.profile?.avatarUrl ? getMediaUrl(user.profile.avatarUrl) : '';

  return (
    <main className="relative w-full min-h-screen bg-[#0d1017] p-2 sm:p-4 lg:p-6 flex flex-col justify-center items-center select-none transition-colors duration-200">
      {/* Large Rounded Hero Container faithfully following the reference editorial aesthetic */}
      <div className="relative w-full max-w-[1520px] min-h-[calc(100vh-1.5rem)] sm:min-h-[calc(100vh-2.5rem)] lg:h-[calc(100vh-3rem)] lg:max-h-[890px] bg-[#ebe8e2] rounded-[24px] sm:rounded-[36px] lg:rounded-[42px] overflow-hidden border border-black/[0.06] shadow-[0_20px_60px_-15px_rgba(0,0,0,0.22)] flex flex-col justify-between">

        {/* Subtle, expansive typographic watermark in background layer (positioned down behind headline) */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-20 sm:top-28 lg:top-36 flex items-center justify-center pointer-events-none select-none overflow-hidden z-10"
        >
          <span className="text-[14vw] font-black tracking-[-0.04em] uppercase text-black/[0.04] leading-none font-display whitespace-nowrap select-none">
            SKILLSWAP
          </span>
        </div>



        {/* ======================================================== */}
        {/* TOP NAVIGATION BAR                                        */}
        {/* ======================================================== */}
        <header
          className="relative z-40 w-full pt-5 sm:pt-6 px-6 sm:px-10 lg:px-14 shrink-0 hero-animate-fade-down"
          style={{ animationDelay: '60ms' }}
        >
          <nav className="flex items-center justify-between">
            {/* Left: Minimal Wordmark with Brand Logo */}
            <Link
              to="/"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="text-xl sm:text-2xl font-bold tracking-tight text-neutral-950 font-display flex items-center group focus:outline-none cursor-pointer"
            >
              <img
                src="/skillswap-logo.png"
                alt="SkillSwap Logo"
                className="w-8 h-8 rounded-full object-contain mr-2.5 shadow-xs shrink-0 group-hover:scale-105 transition-transform"
              />
              <span className="group-hover:opacity-80 transition-opacity">skillswap</span>
              <span className="text-neutral-950 font-black">.</span>
            </Link>

            {/* Center: Minimal Navigation Links (desktop) */}
            <div className="hidden md:flex items-center gap-7 lg:gap-10">
              <Link
                to="/discover"
                className="text-[11px] lg:text-xs font-semibold tracking-[0.16em] uppercase text-neutral-600 hover:text-black transition-colors"
              >
                Discover
              </Link>
              <a
                href="#learn-together"
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById('learn-together')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="text-[11px] lg:text-xs font-semibold tracking-[0.16em] uppercase text-neutral-600 hover:text-black transition-colors cursor-pointer"
              >
                Campus Features
              </a>
              {isAuthenticated && (
                <Link
                  to={portalPath}
                  className="text-[11px] lg:text-xs font-semibold tracking-[0.16em] uppercase text-neutral-600 hover:text-black transition-colors"
                >
                  My Portal
                </Link>
              )}
            </div>

            {/* Right: User / Auth Actions (desktop) */}
            <div className="hidden md:flex items-center gap-3">
              {isAuthenticated ? (
                <div className="flex items-center gap-2.5">
                  <Link
                    to="/student/profile"
                    title="Profile & Skills"
                    className="inline-flex items-center gap-2 pl-1.5 pr-3.5 py-1 rounded-full bg-[#dedad1] hover:bg-[#d8d3c9] border border-black/10 text-neutral-950 text-xs font-semibold tracking-wide transition-all duration-200 group shadow-2xs cursor-pointer"
                  >
                    <div className="w-7 h-7 rounded-full overflow-hidden bg-brand-600 text-white font-bold text-[11px] flex items-center justify-center shrink-0 ring-1 ring-black/10 group-hover:scale-105 transition-transform">
                      {avatarUrl ? (
                        <img
                          src={avatarUrl}
                          alt={user?.fullName || 'Student'}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.target.style.display = 'none';
                          }}
                        />
                      ) : (
                        getInitials(user?.fullName || 'Student')
                      )}
                    </div>
                    <span className="max-w-[110px] truncate">
                      {user?.fullName?.split(' ')[0] || (isAdmin ? 'Admin' : 'Student')}
                    </span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-black text-white font-bold uppercase tracking-wider">
                      Profile & Skills
                    </span>
                  </Link>

                  <button
                    type="button"
                    onClick={logout}
                    className="p-2 text-neutral-600 hover:text-rose-600 hover:bg-black/5 rounded-full transition-colors"
                    title="Sign out"
                    aria-label="Sign out"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <Link
                    to="/login"
                    className="inline-flex items-center justify-center px-5 py-1.5 sm:py-2 rounded-full border border-neutral-900/80 hover:border-black text-neutral-950 hover:bg-neutral-950 hover:text-white text-xs font-semibold tracking-wide transition-all duration-200"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    className="inline-flex items-center justify-center px-5 py-1.5 sm:py-2 rounded-full bg-black text-white hover:bg-neutral-800 text-xs font-semibold tracking-wide transition-all duration-200"
                  >
                    Get Started
                  </Link>
                </div>
              )}
            </div>

            {/* Mobile Hamburger Toggle */}
            <div className="md:hidden flex items-center">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2 rounded-full text-neutral-900 hover:bg-black/5 transition-colors focus:outline-none"
                aria-label="Toggle navigation menu"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </nav>

          {/* Responsive Mobile Drawer */}
          {mobileMenuOpen && (
            <div className="md:hidden mt-3 p-5 rounded-2xl bg-[#dfdbd3] border border-black/[0.08] shadow-lg flex flex-col gap-3.5 text-left transition-all">
              <Link
                to="/discover"
                onClick={() => setMobileMenuOpen(false)}
                className="text-xs font-semibold tracking-wider uppercase text-neutral-800 hover:text-black py-1"
              >
                Discover
              </Link>
              <a
                href="#learn-together"
                onClick={(e) => {
                  e.preventDefault();
                  setMobileMenuOpen(false);
                  document.getElementById('learn-together')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="text-xs font-semibold tracking-wider uppercase text-neutral-800 hover:text-black py-1 cursor-pointer"
              >
                Campus Features
              </a>
              <div className="pt-2 border-t border-black/10 flex flex-col gap-2">
                {isAuthenticated ? (
                  <>
                    <Link
                      to="/student/profile"
                      onClick={() => setMobileMenuOpen(false)}
                      className="inline-flex items-center justify-center w-full px-5 py-2.5 rounded-full bg-black text-white text-xs font-semibold tracking-wide shadow-xs"
                    >
                      Profile & Skills
                    </Link>
                    <Link
                      to={portalPath}
                      onClick={() => setMobileMenuOpen(false)}
                      className="inline-flex items-center justify-center w-full px-5 py-2 rounded-full border border-neutral-900/80 text-neutral-950 hover:bg-black hover:text-white text-xs font-semibold tracking-wide"
                    >
                      Go to {isAdmin ? 'Admin Console' : 'Student Dashboard'}
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        logout();
                      }}
                      className="inline-flex items-center justify-center w-full px-5 py-2 rounded-full border border-rose-300 text-rose-600 text-xs font-semibold tracking-wide hover:bg-rose-50 transition-colors"
                    >
                      Sign Out
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      to="/login"
                      onClick={() => setMobileMenuOpen(false)}
                      className="inline-flex items-center justify-center w-full px-5 py-2.5 rounded-full border border-neutral-900/80 text-neutral-950 hover:bg-black hover:text-white text-xs font-semibold tracking-wide"
                    >
                      Sign In
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setMobileMenuOpen(false)}
                      className="inline-flex items-center justify-center w-full px-5 py-2.5 rounded-full bg-black text-white text-xs font-semibold tracking-wide"
                    >
                      Get Started
                    </Link>
                  </>
                )}
              </div>
            </div>
          )}
        </header>

        {/* ======================================================== */}
        {/* EDITORIAL METADATA SUBHEADER ROW (Inspired by Reference)   */}
        {/* ======================================================== */}
        <div
          className="relative z-30 w-full px-6 sm:px-10 lg:px-14 pt-2 sm:pt-3 flex items-center justify-between text-[11px] font-semibold tracking-[0.14em] uppercase text-neutral-600/80 select-none hero-animate-fade-down"
          style={{ animationDelay: '130ms' }}
        >
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-600"></span>
            <span>SkillSwap Campus 2026</span>
          </div>
          <div className="hidden sm:block text-neutral-500">
            Peer-to-Peer Knowledge Exchange
          </div>
          <div className="hidden md:flex items-center gap-4 text-[10px] text-neutral-600 tracking-wider">
            <span>— 100% Free</span>
            <span>— Verified Students</span>
            <span>— Zero Commission</span>
          </div>
        </div>

        {/* ======================================================== */}
        {/* LAYER 2: OVERSIZED ARCHITECTURAL EDITORIAL HEADLINE       */}
        {/* ======================================================== */}
        <div className="relative z-30 w-full px-6 sm:px-10 lg:px-14 pt-1 sm:pt-2 select-none text-center pointer-events-none">
          <h1 className="text-3xl sm:text-5xl md:text-6xl lg:text-[68px] xl:text-[80px] 2xl:text-[92px] font-black tracking-[-0.04em] leading-[0.86] text-neutral-900 font-display uppercase mx-auto max-w-5xl">
            <span className="block text-neutral-950 overflow-hidden">
              <span className="block hero-animate-slide-up" style={{ animationDelay: '180ms' }}>
                Swap Skills.
              </span>
            </span>
            <span className="block text-neutral-900/90 overflow-hidden">
              <span className="block hero-animate-slide-up" style={{ animationDelay: '280ms' }}>
                Share Knowledge.
              </span>
            </span>
            <span className="relative z-30 block text-neutral-900/80 overflow-hidden">
              <span className="block hero-animate-slide-up" style={{ animationDelay: '380ms' }}>
                Grow Together.
              </span>
            </span>
          </h1>
        </div>

        {/* ======================================================== */}
        {/* LAYER 3: MAIN HANDSHAKE ARTWORK (FULL PAGE OBJECT ON LG)  */}
        {/* ======================================================== */}
        <div
          className="relative lg:absolute lg:inset-y-0 -inset-x-6 sm:-inset-x-8 lg:-inset-x-12 w-[calc(100%+48px)] sm:w-[calc(100%+64px)] lg:w-[calc(100%+96px)] lg:h-full z-20 pointer-events-none flex items-center justify-center overflow-hidden my-2 sm:my-3 lg:my-0 translate-y-[2%] sm:translate-y-[3%] lg:translate-y-[5%]"
        >
          <div className="relative w-full aspect-[16/9] lg:aspect-auto lg:h-full flex items-center justify-center">
            <div
              className="w-full h-full flex items-center justify-center hero-animate-object"
              style={{ animationDelay: '200ms' }}
            >
              <ParticleSimulation
                src="/skillswap-handshake-tech.png"
                particleSize={1.8}
                radius={65}
                strength={3.8}
                className="w-full h-full pointer-events-auto"
              />
            </div>

            {/* Reference-inspired Glassmorphic Metadata Spec Card */}
            <div
              className="absolute left-[3%] sm:left-[4%] lg:left-[5%] top-[34%] sm:top-[32%] -translate-y-1/2 p-3 sm:p-3.5 rounded-xl sm:rounded-2xl bg-[#ebe8e2]/90 backdrop-blur-md border border-black/[0.08] shadow-sm text-left hidden md:block max-w-[210px] select-none pointer-events-none z-20 hero-animate-slide-right"
              style={{ animationDelay: '620ms' }}
            >
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-blue-600 mb-0.5">
                <Sparkles className="w-3 h-3" />
                <span>Skill Exchange</span>
              </div>
              <div className="text-xs font-semibold text-neutral-900 leading-tight">
                Software Dev ⇄ Mechanical CAD
              </div>
              <div className="text-[10px] text-neutral-600 mt-1 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                <span>Verified Campus Match</span>
              </div>
            </div>
          </div>
        </div>

        {/* ======================================================== */}
        {/* LAYER 4 & 5: SUPPORTING COPY, CTAS & STATS (BOTTOM ROW)   */}
        {/* ======================================================== */}
        <div className="relative z-30 w-full px-6 sm:px-10 lg:px-14 pb-8 sm:pb-10 lg:pb-12 shrink-0 mt-auto pt-4 sm:pt-6 pointer-events-none">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 lg:gap-10 pointer-events-none">

            {/* Left Column: Pill Badge + Supporting Paragraph & Action CTAs */}
            <div className="max-w-xl xl:max-w-2xl space-y-4 text-left pointer-events-none">
              <div className="flex pointer-events-none">
                <div
                  className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-black text-white text-[11px] sm:text-xs font-medium tracking-wide shadow-xs cursor-default pointer-events-auto hero-animate-badge"
                  style={{ animationDelay: '460ms' }}
                >
                  <span>Learn. Share. Grow.</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-neutral-300" />
                </div>
              </div>

              <div
                className="p-3.5 sm:p-4 rounded-2xl bg-[#ebe8e2]/80 backdrop-blur-sm border border-black/[0.06] shadow-2xs max-w-md sm:max-w-lg pointer-events-auto hero-animate-slide-up"
                style={{ animationDelay: '540ms' }}
              >
                <p className="text-sm sm:text-base lg:text-[16px] text-neutral-900 font-medium leading-relaxed">
                  Discover talented students in your college, exchange skills for free, and learn something new together.
                </p>
              </div>

              {/* Action Buttons */}
              <div
                className="flex flex-wrap items-center gap-3 pt-1 pointer-events-auto hero-animate-slide-up"
                style={{ animationDelay: '620ms' }}
              >
                <Link
                  to={isAuthenticated ? portalPath : '/register'}
                  className="inline-flex items-center justify-center gap-2 px-6 sm:px-7 py-3 sm:py-3.5 rounded-full bg-black text-white text-xs sm:text-sm font-semibold hover:bg-neutral-800 transition-all duration-200 shadow-sm hover:shadow-md hover:-translate-y-0.5"
                >
                  <span>{isAuthenticated ? 'Go to My Portal' : 'Find Your Skill Partner'}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/discover"
                  className="inline-flex items-center justify-center gap-2 px-6 sm:px-7 py-3 sm:py-3.5 rounded-full border border-neutral-900/30 text-neutral-900 text-xs sm:text-sm font-semibold hover:border-black hover:bg-black/5 transition-all duration-200"
                >
                  <span>Explore Skills</span>
                </Link>
              </div>
            </div>

            {/* Right Column: Statistics Cards matching reference editorial blocks */}
            <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-row sm:items-end sm:gap-4 shrink-0 pt-2 lg:pt-0 pointer-events-auto">
              {/* Statistic Card 1: 100% Free skill sharing */}
              <div
                className="w-full sm:w-[170px] lg:w-[195px] p-3.5 sm:p-5 rounded-2xl sm:rounded-[22px] bg-[#dedad1] hover:bg-[#d8d3c9] border border-black/[0.04] shadow-xs flex flex-col justify-between h-28 sm:h-36 transition-all duration-200 group hero-animate-slide-up"
                style={{ animationDelay: '700ms' }}
              >
                <div>
                  <span className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-neutral-950 font-display block">
                    100%
                  </span>
                </div>
                <div className="flex items-end justify-between gap-1.5 sm:gap-2 mt-auto pt-2">
                  <span className="text-[10px] sm:text-xs text-neutral-600 font-medium leading-tight">
                    Free skill sharing
                  </span>
                  <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-black text-white flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                    <ArrowUpRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                  </span>
                </div>
              </div>

              {/* Statistic Card 2: 1 Community Your college, your skills */}
              <div
                className="w-full sm:w-[170px] lg:w-[195px] p-3.5 sm:p-5 rounded-2xl sm:rounded-[22px] bg-[#dedad1] hover:bg-[#d8d3c9] border border-black/[0.04] shadow-xs flex flex-col justify-between h-28 sm:h-36 transition-all duration-200 group hero-animate-slide-up"
                style={{ animationDelay: '820ms' }}
              >
                <div>
                  <span className="text-sm sm:text-lg lg:text-[21px] font-bold tracking-tight text-neutral-950 font-display block leading-tight whitespace-nowrap">
                    1 Community
                  </span>
                </div>
                <div className="flex items-end justify-between gap-1.5 sm:gap-2 mt-auto pt-2">
                  <span className="text-[10px] sm:text-xs text-neutral-600 font-medium leading-tight">
                    Your college, your skills
                  </span>
                  <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-black text-white flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            </div>

          </div>
        </div>

      </div>
    </main>
  );
}

export default HeroSection;
