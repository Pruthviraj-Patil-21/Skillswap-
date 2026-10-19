import React from 'react';
import { Sparkles, Shield, Heart } from 'lucide-react';
import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="bg-white border-t border-slate-200 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand info */}
          <div className="md:col-span-2 space-y-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-brand-600 flex items-center justify-center text-white">
                <Sparkles className="w-4 h-4" />
              </div>
              <span className="text-lg font-bold text-slate-900">SkillSwap Campus</span>
            </div>
            <p className="text-sm text-slate-600 max-w-md leading-relaxed">
              The verified peer-to-peer student skill sharing platform. Designed exclusively for students of Apex Institute of Technology to teach, learn, and grow together for free.
            </p>
            <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
              <Shield className="w-3.5 h-3.5 text-emerald-600" />
              <span>Campus Verified • No Payments • 100% Free Peer Learning</span>
            </div>
          </div>

          {/* Platform Links */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900 mb-3">Platform</h4>
            <ul className="space-y-2 text-sm text-slate-600">
              <li>
                <Link to="/discover" className="hover:text-brand-600 transition-colors">
                  Explore Skills
                </Link>
              </li>
              <li>
                <Link to="/#how-it-works" className="hover:text-brand-600 transition-colors">
                  How It Works
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-brand-600 transition-colors">
                  Join Your College
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-brand-600 transition-colors">
                  Student Sign In
                </Link>
              </li>
            </ul>
          </div>

          {/* College Community */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900 mb-3">Community & Safety</h4>
            <ul className="space-y-2 text-sm text-slate-600">
              <li>
                <span className="text-slate-500">Apex Institute of Technology</span>
              </li>
              <li>
                <span className="text-slate-500">Student Affairs Moderation</span>
              </li>
              <li>
                <span className="text-slate-500">Honor Code & Safety</span>
              </li>
              <li>
                <span className="text-slate-500">support@skillswap-campus.edu</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 pt-8 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
          <p>© {new Date().getFullYear()} SkillSwap Campus. Developed for Apex Institute of Technology.</p>
          <p className="flex items-center gap-1">
            Built with <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" /> for campus peer education
          </p>
        </div>
      </div>
    </footer>
  );
}
