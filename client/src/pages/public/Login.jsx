import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertCircle,
  Eye,
  EyeOff,
  GraduationCap,
  ShieldCheck,
  CheckCircle2,
  ChevronDown,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { AuthBackgroundRibbon } from '../../components/auth/AuthBackgroundRibbon.jsx';

export function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      if (['PLATFORM_ADMIN', 'COLLEGE_ADMIN', 'TECHNICAL_ADMIN'].includes(user.role)) {
        navigate('/admin', { replace: true });
      } else {
        navigate('/student', { replace: true });
      }
    }
  }, [user, navigate]);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [oauthNotice, setOauthNotice] = useState('');
  const [showDemoLogins, setShowDemoLogins] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setOauthNotice('');
    setLoading(true);

    try {
      const user = await login(email, password);
      if (user && ['PLATFORM_ADMIN', 'COLLEGE_ADMIN', 'TECHNICAL_ADMIN'].includes(user.role)) {
        navigate('/admin');
      } else {
        navigate('/student');
      }
    } catch (err) {
      let message = err.message || 'Failed to sign in. Please verify your credentials.';
      if (err.errors && Array.isArray(err.errors) && err.errors.length > 0) {
        message = err.errors.map((e) => e.message || `${e.field}: invalid input`).join('. ');
      }
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleOAuthClick = (provider) => {
    setOauthNotice(
      `${provider} single sign-on is not configured for your college domain. Please sign in with your college email and password.`
    );
  };

  const handleQuickLogin = (demoEmail) => {
    setEmail(demoEmail);
    setPassword('Password123!');
    setError('');
    setOauthNotice('');
  };

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center p-4 sm:p-6 lg:p-8 overflow-hidden bg-[#f6f6f6]">
      {/* 1. Diagonal Standing Student Cards Ribbon in Background */}
      <AuthBackgroundRibbon />

      {/* 2. Sharp, Centered Authentication Card (Matches Reference Image) */}
      <motion.div
        initial={{ opacity: 0, scale: 0.98, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="relative z-20 w-full max-w-[440px] sm:max-w-[460px] bg-white rounded-[26px] sm:rounded-[30px] p-7 sm:p-9 shadow-[0_25px_70px_-15px_rgba(0,0,0,0.12),_0_0_0_1px_rgba(0,0,0,0.04)] text-left"
      >
        {/* Card Header */}
        <div className="text-center mb-6">
          <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-slate-900 font-display">
            Welcome back
          </h1>
          <p className="mt-1.5 text-xs sm:text-[13px] text-slate-500 font-medium">
            Don't have an account?{' '}
            <Link
              to="/register"
              className="text-blue-600 hover:text-blue-700 font-semibold hover:underline ml-0.5"
            >
              Sign Up
            </Link>
          </p>
        </div>

        {/* OAuth / Server Error Feedback */}
        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs text-rose-700">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {oauthNotice && (
          <div className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-xs text-amber-800">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>{oauthNotice}</span>
          </div>
        )}

        {/* Social Sign-In Buttons (Matches Reference Layout) */}
        <div className="space-y-2.5 mb-5">
          {/* Google */}
          <button
            type="button"
            onClick={() => handleOAuthClick('Google')}
            className="w-full flex items-center justify-center gap-3 py-2.5 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50/80 text-xs sm:text-sm font-semibold text-slate-700 transition-colors shadow-2xs group"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
            <span>Continue with Google</span>
          </button>

          {/* Facebook */}
          <button
            type="button"
            onClick={() => handleOAuthClick('Facebook')}
            className="w-full flex items-center justify-center gap-3 py-2.5 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50/80 text-xs sm:text-sm font-semibold text-slate-700 transition-colors shadow-2xs group"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="#1877F2">
              <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
            </svg>
            <span>Continue with Facebook</span>
          </button>

          {/* Apple */}
          <button
            type="button"
            onClick={() => handleOAuthClick('Apple')}
            className="w-full flex items-center justify-center gap-3 py-2.5 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50/80 text-xs sm:text-sm font-semibold text-slate-700 transition-colors shadow-2xs group"
          >
            <svg className="w-4 h-4 shrink-0 fill-current text-slate-900" viewBox="0 0 24 24">
              <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.84c.64-.78 1.08-1.87.96-2.96-.93.04-2.07.62-2.74 1.4-.58.68-1.1 1.77-.96 2.84 1.04.08 2.1-.5 2.74-1.28" />
            </svg>
            <span>Continue with Apple</span>
          </button>
        </div>

        {/* Divider with 'or' */}
        <div className="relative my-4 flex items-center justify-center">
          <div className="border-t border-slate-200 w-full" />
          <span className="bg-white px-3 text-xs text-slate-400 font-medium">or</span>
        </div>

        {/* Email & Password Form */}
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <input
              id="email"
              type="email"
              required
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 outline-none text-sm text-slate-900 placeholder:text-slate-400 bg-white transition-all shadow-2xs"
            />
          </div>

          <div>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                required
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 pr-11 rounded-xl border border-slate-200 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 outline-none text-sm text-slate-900 placeholder:text-slate-400 bg-white transition-all shadow-2xs"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 focus:outline-none"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-end">
            <Link
              to="/forgot-password"
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline"
            >
              Forgot password?
            </Link>
          </div>

          {/* Primary Action Button (Matches Reference) */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 rounded-xl bg-[#1d4ed8] hover:bg-[#1e40af] active:bg-blue-800 text-white font-semibold text-sm transition-all shadow-sm flex items-center justify-center gap-2 disabled:opacity-70 cursor-pointer"
          >
            {loading ? (
              <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : null}
            <span>{loading ? 'Signing in...' : 'Sign In'}</span>
          </button>
        </form>

        {/* Quick Demo Credentials Toggle (Clean & Unobtrusive) */}
        <div className="mt-5 pt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={() => setShowDemoLogins(!showDemoLogins)}
            className="w-full flex items-center justify-between text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors py-1 focus:outline-none"
          >
            <span className="flex items-center gap-1.5">
              <GraduationCap className="w-3.5 h-3.5 text-blue-600" />
              <span>Campus Demo Logins</span>
            </span>
            <ChevronDown
              className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
                showDemoLogins ? 'rotate-180' : ''
              }`}
            />
          </button>

          <AnimatePresence>
            {showDemoLogins && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden pt-2.5"
              >
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => handleQuickLogin('aarav.sharma@apex.edu')}
                    className="p-2 text-left rounded-lg bg-slate-50 hover:bg-blue-50/60 border border-slate-200/80 transition-colors"
                  >
                    <div className="font-semibold text-slate-800 truncate">Aarav Sharma</div>
                    <div className="text-[10px] text-slate-500">CS • React/Node</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickLogin('priya.patel@apex.edu')}
                    className="p-2 text-left rounded-lg bg-slate-50 hover:bg-blue-50/60 border border-slate-200/80 transition-colors"
                  >
                    <div className="font-semibold text-slate-800 truncate">Priya Patel</div>
                    <div className="text-[10px] text-slate-500">Design • Figma</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickLogin('admin.platform@apex.edu')}
                    className="p-2 text-left rounded-lg bg-slate-50 hover:bg-purple-50/60 border border-slate-200/80 transition-colors"
                  >
                    <div className="font-semibold text-slate-800 truncate">Platform Admin</div>
                    <div className="text-[10px] text-slate-500">Governance</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickLogin('admin.college@apex.edu')}
                    className="p-2 text-left rounded-lg bg-slate-50 hover:bg-purple-50/60 border border-slate-200/80 transition-colors"
                  >
                    <div className="font-semibold text-slate-800 truncate">College Admin</div>
                    <div className="text-[10px] text-slate-500">Verification</div>
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Card Footer Note (Matches Reference Format) */}
        <div className="mt-5 pt-4 border-t border-slate-100 text-center">
          <p className="text-[11px] text-slate-400 leading-normal">
            * By signing in, you agree to our{' '}
            <Link to="/terms" className="underline hover:text-slate-600">
              Terms of Use
            </Link>{' '}
            and acknowledge you've read our{' '}
            <Link to="/privacy" className="underline hover:text-slate-600">
              Privacy Policy
            </Link>
            .
          </p>
        </div>
      </motion.div>
    </div>
  );
}

export default Login;
