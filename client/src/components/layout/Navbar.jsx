import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Menu,
  X,
  ArrowRight,
  ShieldCheck,
  Compass,
  MessageSquare,
  Sparkles,
  User,
  LogOut,
  ChevronDown,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { Button } from '../common/Button.jsx';
import { StarBorder } from '../ui/StarBorder.jsx';
import { Logo } from '../common/Logo.jsx';
import { ThemeToggle } from '../common/ThemeToggle.jsx';
import { getMediaUrl, getInitials } from '../../utils/media.js';

export function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const navLinks = [
    { to: '/discover', label: 'Explore Skills' },
    { to: '/community', label: 'Campus Feed' },
    { to: '/#learn-together', label: 'Campus Features' },
  ];

  const handleNavClick = (to) => {
    setMobileMenuOpen(false);
    if (to.startsWith('/#')) {
      const id = to.replace('/#', '');
      if (location.pathname === '/') {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  const avatarUrl = user?.profile?.avatarUrl ? getMediaUrl(user.profile.avatarUrl) : '';

  return (
    <header className="sticky top-0 z-40 bg-[#ebe8e2] border-b border-black/10 transition-colors duration-200 shadow-xs">
      <div className="max-w-[1520px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          
          {/* Brand Wordmark matching Hero */}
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

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-1 bg-[#dedad1] px-3 py-1.5 rounded-full border border-black/5 shadow-xs">
            {navLinks.map((item) => {
              const isActive = location.pathname === item.to || (item.to.startsWith('/#') && location.hash === item.to.replace('/', ''));
              return (
                <Link
                  key={item.label}
                  to={item.to}
                  onClick={() => handleNavClick(item.to)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold tracking-wide transition-all ${
                    isActive
                      ? 'bg-black text-white shadow-xs'
                      : 'text-neutral-800 hover:text-black hover:bg-black/5'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Desktop Controls: Theme Toggle & User / Auth Actions */}
          <div className="hidden md:flex items-center gap-3">
            <ThemeToggle size="md" />

            {isAuthenticated ? (
              <div className="flex items-center gap-3">
                {isAdmin && (
                  <Link to="/admin">
                    <Button
                      variant="secondary"
                      size="sm"
                      className="gap-1.5 text-violet-700 dark:text-violet-300 border-violet-200 dark:border-violet-500/30 bg-violet-50 dark:bg-violet-950/40 hover:bg-violet-100 dark:hover:bg-violet-900/50 rounded-xl"
                    >
                      <ShieldCheck className="w-4 h-4 text-violet-500 dark:text-violet-400" />
                      Admin
                    </Button>
                  </Link>
                )}

                <Link
                  to="/student"
                  className="flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-full bg-slate-100/90 dark:bg-slate-900/90 hover:bg-slate-200/80 dark:hover:bg-slate-800/80 border border-slate-200 dark:border-white/10 transition-colors group"
                >
                  <div className="relative w-8 h-8 rounded-full overflow-hidden bg-brand-600 text-white font-bold text-xs flex items-center justify-center shrink-0 ring-1 ring-white/20">
                    {avatarUrl ? (
                      <img
                        src={avatarUrl}
                        alt={user?.fullName || 'Student'}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.target.style.display = 'none';
                        }}
                      />
                    ) : null}
                    <span className={avatarUrl ? 'sr-only' : ''}>
                      {getInitials(user?.fullName)}
                    </span>
                  </div>
                  <div className="text-left text-xs leading-tight">
                    <span className="font-bold text-slate-800 dark:text-white block group-hover:text-brand-600 dark:group-hover:text-brand-300">
                      {user?.fullName?.split(' ')[0] || 'Student'}
                    </span>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 block">
                      Dashboard
                    </span>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                </Link>

                <button
                  type="button"
                  onClick={() => {
                    logout();
                    navigate('/');
                  }}
                  className="p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                  title="Sign Out"
                  aria-label="Sign Out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2.5">
                <Link to="/login">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-neutral-800 hover:text-black font-semibold text-xs"
                  >
                    Sign In
                  </Button>
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center justify-center px-5 py-2 rounded-full border border-neutral-900/80 hover:border-black text-neutral-950 hover:bg-neutral-950 hover:text-white text-xs font-semibold tracking-wide transition-all duration-200 shadow-xs"
                >
                  Get Started
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Right Controls: Theme Toggle & Hamburger */}
          <div className="md:hidden flex items-center gap-2">
            <ThemeToggle size="sm" />
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: 'easeInOut' }}
            className="md:hidden bg-white/95 dark:bg-slate-950/95 backdrop-blur-2xl border-b border-slate-200/80 dark:border-white/10 px-4 pt-3 pb-6 space-y-3 shadow-2xl overflow-hidden"
          >
            {navLinks.map((item) => (
              <Link
                key={item.label}
                to={item.to}
                onClick={() => handleNavClick(item.to)}
                className="block px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 hover:text-slate-900 dark:hover:text-white transition-colors"
              >
                {item.label}
              </Link>
            ))}

            <div className="pt-4 border-t border-slate-200 dark:border-white/10 flex flex-col gap-2">
              {isAuthenticated ? (
                <>
                  <Link to="/student" onClick={() => setMobileMenuOpen(false)}>
                    <Button variant="primary" className="w-full rounded-xl justify-center">
                      Student Dashboard
                    </Button>
                  </Link>
                  {isAdmin && (
                    <Link to="/admin" onClick={() => setMobileMenuOpen(false)}>
                      <Button variant="secondary" className="w-full rounded-xl justify-center">
                        Admin Portal
                      </Button>
                    </Link>
                  )}
                  <Button
                    variant="ghost"
                    onClick={() => {
                      logout();
                      setMobileMenuOpen(false);
                      navigate('/');
                    }}
                    className="w-full rounded-xl text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 justify-center"
                  >
                    Sign Out
                  </Button>
                </>
              ) : (
                <>
                  <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
                    <Button variant="secondary" className="w-full rounded-xl justify-center">
                      Log in
                    </Button>
                  </Link>
                  <Link to="/register" onClick={() => setMobileMenuOpen(false)}>
                    <Button variant="primary" className="w-full rounded-xl justify-center">
                      Get Started Free
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

export default Navbar;
