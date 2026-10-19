import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sparkles, ArrowRight, ShieldCheck, AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { Button } from '../../components/common/Button.jsx';
import { Input } from '../../components/common/Input.jsx';
import { Card } from '../../components/common/Card.jsx';

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const user = await login(email, password);
      if (['PLATFORM_ADMIN', 'COLLEGE_ADMIN', 'TECHNICAL_ADMIN'].includes(user.role)) {
        navigate('/admin');
      } else {
        navigate('/student');
      }
    } catch (err) {
      setError(err.message || 'Failed to sign in. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = (demoEmail) => {
    setEmail(demoEmail);
    setPassword('Password123!');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link to="/" className="inline-flex items-center gap-2 group">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-brand-700 to-violet-500 flex items-center justify-center text-white shadow-md">
            <Sparkles className="w-5 h-5" />
          </div>
          <span className="text-xl font-bold text-slate-900">SkillSwap Campus</span>
        </Link>
        <h2 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
          Sign in to your account
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Apex Institute of Technology student & faculty portal
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <Card className="shadow-card border-slate-200 p-8 space-y-6">
          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs text-rose-700">
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              id="email"
              label="College Email Address"
              type="email"
              required
              placeholder="e.g. yourname@apex.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />

            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="password" className="block text-sm font-medium text-slate-700">
                  Password <span className="text-rose-500">*</span>
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-semibold text-brand-600 hover:text-brand-500"
                >
                  Forgot password?
                </Link>
              </div>
              <input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-600"
              />
            </div>

            <Button type="submit" variant="primary" loading={loading} className="w-full mt-2">
              Sign In
            </Button>
          </form>

          {/* Demo Quick-Fill Accounts */}
          <div className="pt-4 border-t border-slate-100">
            <div className="flex items-center justify-between mb-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Quick-Fill Demo Logins
              </p>
              <span className="text-[10px] text-slate-400 font-mono">Password123!</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => handleQuickLogin('aarav.sharma@apex.edu')}
                className="p-2 text-left rounded-lg bg-slate-50 hover:bg-brand-50 hover:border-brand-200 border border-slate-200 transition-colors"
              >
                <span className="font-semibold text-slate-800 block">Aarav Sharma</span>
                <span className="text-[10px] text-slate-500">React & Node.js</span>
              </button>

              <button
                type="button"
                onClick={() => handleQuickLogin('priya.patel@apex.edu')}
                className="p-2 text-left rounded-lg bg-slate-50 hover:bg-brand-50 hover:border-brand-200 border border-slate-200 transition-colors"
              >
                <span className="font-semibold text-slate-800 block">Priya Patel</span>
                <span className="text-[10px] text-slate-500">Flutter & Android</span>
              </button>

              <button
                type="button"
                onClick={() => handleQuickLogin('admin.platform@apex.edu')}
                className="p-2 text-left rounded-lg bg-violet-50/50 hover:bg-violet-100/60 border border-violet-200 transition-colors"
              >
                <span className="font-semibold text-violet-900 block flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 text-violet-600" /> Platform Admin
                </span>
                <span className="text-[10px] text-violet-600">Full governance</span>
              </button>

              <button
                type="button"
                onClick={() => handleQuickLogin('admin.college@apex.edu')}
                className="p-2 text-left rounded-lg bg-violet-50/50 hover:bg-violet-100/60 border border-violet-200 transition-colors"
              >
                <span className="font-semibold text-violet-900 block flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 text-violet-600" /> College Admin
                </span>
                <span className="text-[10px] text-violet-600">Verification & reports</span>
              </button>
            </div>
          </div>

          <div className="text-center pt-2 text-xs text-slate-600">
            Don't have an account yet?{' '}
            <Link to="/register" className="font-semibold text-brand-600 hover:text-brand-500">
              Register here
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
