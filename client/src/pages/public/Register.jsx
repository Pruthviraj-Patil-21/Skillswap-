import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Sparkles,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  Info,
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Building2,
  Calendar,
  IdCard,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { api } from '../../services/api.js';
import { Button } from '../../components/common/Button.jsx';
import { AnimatedBackground } from '../../components/ui/AnimatedBackground.jsx';
import { Logo } from '../../components/common/Logo.jsx';

export function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [collegeConfig, setCollegeConfig] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    department: 'Computer Science & Engineering',
    year: '1st Year',
    collegeId: '',
    avatarUrl: '',
  });

  const [avatarPreview, setAvatarPreview] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleAvatarSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Please select a valid image file (JPEG, PNG, or WebP).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Image must be smaller than 5 MB.');
      return;
    }

    setError('');
    const reader = new FileReader();
    reader.onloadend = () => {
      setAvatarPreview(reader.result);
      setFormData((prev) => ({ ...prev, avatarUrl: reader.result }));
    };
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    const fetchCollegeConfig = async () => {
      try {
        const res = await api.get('/auth/college-config');
        setCollegeConfig(res.data);
      } catch (err) {
        // Fallback default
        setCollegeConfig({
          collegeName: 'Apex Institute of Technology',
          allowedDomains: ['apex.edu'],
          verificationMethod: 'EMAIL_DOMAIN',
        });
      }
    };
    fetchCollegeConfig();
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.id]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await register(formData);
      navigate('/student');
    } catch (err) {
      setError(err.message || 'Registration failed. Please check your information.');
    } finally {
      setLoading(false);
    }
  };

  const allowedDomainsText = collegeConfig?.allowedDomains?.length
    ? collegeConfig.allowedDomains.map((d) => `@${d}`).join(', ')
    : '@apex.edu';

  return (
    <div className="relative min-h-screen bg-slate-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8 overflow-hidden text-slate-100">
      <AnimatedBackground />

      {/* Decorative Orbs */}
      <div className="absolute top-10 -left-32 w-96 h-96 bg-brand-600/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 -right-32 w-96 h-96 bg-violet-600/20 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 sm:mx-auto sm:w-full sm:max-w-lg text-center px-4">
        <Logo variant="full" theme="dark" size="lg" to="/" />
        <h2 className="mt-5 text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
          Create student account
        </h2>
        <p className="mt-2 text-sm text-slate-400">
          Join {collegeConfig?.collegeName || 'Apex Institute of Technology'} peer learning network
        </p>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className="relative z-10 mt-8 sm:mx-auto sm:w-full sm:max-w-lg px-4 sm:px-0"
      >
        <div className="relative rounded-2xl border border-white/10 bg-slate-900/80 backdrop-blur-xl p-6 sm:p-8 shadow-2xl shadow-black/50 ring-1 ring-white/5 space-y-6">
          {error && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="p-3.5 rounded-xl bg-rose-950/60 border border-rose-500/30 flex items-start gap-2.5 text-xs text-rose-200"
            >
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </motion.div>
          )}

          <div className="p-3.5 rounded-xl bg-brand-950/50 border border-brand-500/20 flex items-start gap-3 text-xs text-brand-200">
            <ShieldCheck className="w-4 h-4 text-brand-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-brand-300">Verified College Platform</p>
              <p className="text-slate-400 mt-0.5 leading-relaxed">
                SkillSwap maintains a secure, campus-exclusive environment. Use your institutional email ({allowedDomainsText}) to connect with verified peers.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="fullName" className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                Full Name <span className="text-rose-400">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                  <User className="w-4 h-4" />
                </div>
                <input
                  id="fullName"
                  type="text"
                  required
                  placeholder="e.g. Maya Sharma"
                  value={formData.fullName}
                  onChange={handleChange}
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-white/10 bg-slate-800/60 text-sm text-white placeholder:text-slate-500 transition-all focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500 hover:border-white/20"
                />
              </div>
            </div>

            <div>
              <label htmlFor="email" className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                College Email Address <span className="text-rose-400">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  id="email"
                  type="email"
                  required
                  placeholder="e.g. yourname@campus.edu"
                  value={formData.email}
                  onChange={handleChange}
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-white/10 bg-slate-800/60 text-sm text-white placeholder:text-slate-500 transition-all focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500 hover:border-white/20"
                />
              </div>
              <p className="mt-1 text-[11px] text-slate-400">
                Official college email required ({allowedDomainsText}).
              </p>
            </div>

            <div>
              <label htmlFor="password" className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                Create Password <span className="text-rose-400">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="At least 6 characters"
                  value={formData.password}
                  onChange={handleChange}
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-white/10 bg-slate-800/60 text-sm text-white placeholder:text-slate-500 transition-all focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500 hover:border-white/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-500 hover:text-slate-300 focus:outline-none"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="department" className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                  Department <span className="text-rose-400">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                    <Building2 className="w-4 h-4" />
                  </div>
                  <select
                    id="department"
                    required
                    value={formData.department}
                    onChange={handleChange}
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-white/10 bg-slate-800 text-sm text-white focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500"
                  >
                    <option value="Computer Science & Engineering">Computer Science & Engineering</option>
                    <option value="Information Technology">Information Technology</option>
                    <option value="Data Science & AI">Data Science & AI</option>
                    <option value="Electronics & Communication">Electronics & Communication</option>
                    <option value="Electrical Engineering">Electrical Engineering</option>
                    <option value="Mechanical Engineering">Mechanical Engineering</option>
                    <option value="Design & Media">Design & Media</option>
                    <option value="Business Administration">Business Administration</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="year" className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                  Year of Study <span className="text-rose-400">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                    <Calendar className="w-4 h-4" />
                  </div>
                  <select
                    id="year"
                    required
                    value={formData.year}
                    onChange={handleChange}
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-white/10 bg-slate-800 text-sm text-white focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500"
                  >
                    <option value="1st Year">1st Year</option>
                    <option value="2nd Year">2nd Year</option>
                    <option value="3rd Year">3rd Year</option>
                    <option value="4th Year">4th Year</option>
                    <option value="Postgraduate / Master">Postgraduate</option>
                  </select>
                </div>
              </div>
            </div>

            <div>
              <label htmlFor="collegeId" className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                College Student ID / Roll Number
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                  <IdCard className="w-4 h-4" />
                </div>
                <input
                  id="collegeId"
                  type="text"
                  placeholder="e.g. CS24B012"
                  value={formData.collegeId}
                  onChange={handleChange}
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-white/10 bg-slate-800/60 text-sm text-white placeholder:text-slate-500 transition-all focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500 hover:border-white/20"
                />
              </div>
            </div>

            {/* Profile Photo Upload Control */}
            <div className="p-3.5 rounded-xl border border-white/10 bg-slate-800/40 space-y-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
                Profile Photo (Optional)
              </label>
              <div className="flex items-center gap-3">
                <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-slate-700 border border-white/20 flex items-center justify-center shrink-0">
                  {avatarPreview ? (
                    <img src={avatarPreview} alt="Preview" className="w-full h-full object-cover" />
                  ) : (
                    <User className="w-6 h-6 text-slate-400" />
                  )}
                </div>
                <div className="flex-1">
                  <input
                    type="file"
                    id="registerAvatar"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={handleAvatarSelect}
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => document.getElementById('registerAvatar')?.click()}
                      className="text-xs px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-200 border border-white/10 font-medium transition-colors"
                    >
                      {avatarPreview ? 'Change Photo' : 'Upload Display Picture'}
                    </button>
                    {avatarPreview && (
                      <button
                        type="button"
                        onClick={() => {
                          setAvatarPreview('');
                          setFormData((prev) => ({ ...prev, avatarUrl: '' }));
                        }}
                        className="text-xs text-rose-400 hover:text-rose-300"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <p className="text-[10px] text-slate-400 mt-1">JPEG, PNG, or WebP up to 5 MB</p>
                </div>
              </div>
            </div>

            <Button
              type="submit"
              variant="primary"
              loading={loading}
              className="w-full mt-3 !py-2.5 bg-gradient-to-r from-brand-600 to-violet-600 hover:from-brand-500 hover:to-violet-500 text-white font-semibold rounded-xl shadow-lg shadow-brand-600/30 transition-all"
            >
              Create Account
            </Button>
          </form>

          <div className="text-center pt-2 text-xs text-slate-400">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-brand-400 hover:text-brand-300 ml-1 underline-offset-2 hover:underline">
              Sign in to your account
            </Link>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
