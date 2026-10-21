import React from 'react';
import { Shield, Heart, GraduationCap } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Logo } from '../common/Logo.jsx';

export function Footer() {
  return (
    <footer className="bg-slate-100 dark:bg-slate-950 text-slate-600 dark:text-slate-300 border-t border-slate-200 dark:border-white/10 mt-auto relative overflow-hidden transition-colors duration-200">
      {/* Subtle background glow */}
      <div className="pointer-events-none absolute -top-32 left-1/4 w-[500px] h-[300px] bg-indigo-600/5 dark:bg-indigo-600/15 rounded-full blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-32 right-1/4 w-[500px] h-[300px] bg-violet-600/5 dark:bg-violet-600/15 rounded-full blur-[120px]" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand info */}
          <div className="md:col-span-2 space-y-3.5">
            <Logo variant="full" theme="auto" size="md" />
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md leading-relaxed">
              The verified peer-to-peer student skill sharing platform. Designed exclusively for students of Apex Institute of Technology to teach, learn, and collaborate with zero fees and zero subscriptions.
            </p>
            <div className="inline-flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-400 font-medium px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/40">
              <Shield className="w-3.5 h-3.5" />
              <span>Campus Verified • No Payments • 100% Free Peer Learning</span>
            </div>
          </div>

          {/* Platform Links */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-3">Platform</h4>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <Link to="/discover" className="hover:text-brand-600 dark:hover:text-brand-400 transition-colors">
                  Explore Skills
                </Link>
              </li>
              <li>
                <Link to="/#how-it-works" className="hover:text-brand-600 dark:hover:text-brand-400 transition-colors">
                  How It Works
                </Link>
              </li>
              <li>
                <Link to="/community" className="hover:text-brand-600 dark:hover:text-brand-400 transition-colors">
                  Campus Feed
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-brand-600 dark:hover:text-brand-400 transition-colors">
                  Join Your College
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-brand-600 dark:hover:text-brand-400 transition-colors">
                  Student Sign In
                </Link>
              </li>
            </ul>
          </div>

          {/* College Community */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-3">Campus Governance</h4>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li className="flex items-center gap-1.5 font-medium text-slate-800 dark:text-slate-200">
                <GraduationCap className="w-4 h-4 text-brand-600 dark:text-brand-400 shrink-0" />
                <span>Apex Institute of Technology</span>
              </li>
              <li>
                <span>Institutional Email Verification</span>
              </li>
              <li>
                <span>Honor Code Moderation</span>
              </li>
              <li>
                <span className="text-xs font-mono">support@skillswap-campus.edu</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800/80 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-3">
          <p>© {new Date().getFullYear()} SkillSwap Campus. Configured for Apex Institute of Technology.</p>
          <p className="flex items-center gap-1 text-slate-600 dark:text-slate-400">
            Engineered with <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" /> for collaborative peer learning
          </p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
