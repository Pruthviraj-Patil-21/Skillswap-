import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertCircle,
  Eye,
  EyeOff,
  ShieldCheck,
  CheckCircle2,
  Upload,
  ArrowLeft,
  ArrowRight,
  FileText,
  User,
  GraduationCap,
  Building2,
  Calendar,
  IdCard,
  X,
  Lock,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { api } from '../../services/api.js';
import { AuthBackgroundRibbon } from '../../components/auth/AuthBackgroundRibbon.jsx';

export function Register() {
  const { user, register } = useAuth();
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

  // Multi-step onboarding:
  // Step 1: Account credentials
  // Step 2: College verification (Department, Year, College ID)
  // Step 3: Student ID or Enrollment Document & Profile Photo
  const [currentStep, setCurrentStep] = useState(1);

  const [collegeConfig, setCollegeConfig] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [oauthNotice, setOauthNotice] = useState('');
  const [termsModalOpen, setTermsModalOpen] = useState(false);
  const [termsModalType, setTermsModalType] = useState('terms'); // 'terms' | 'privacy'

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    department: 'Computer Science & Engineering',
    year: '1st Year',
    collegeName: 'Apex Institute of Technology',
    collegeId: '',
    avatarUrl: '',
  });

  const [avatarPreview, setAvatarPreview] = useState('');
  const [documentFile, setDocumentFile] = useState(null);
  const [documentPreview, setDocumentPreview] = useState(null);
  const [documentFileName, setDocumentFileName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchCollegeConfig = async () => {
      try {
        const res = await api.get('/auth/college-config');
        setCollegeConfig(res.data);
      } catch (err) {
        setCollegeConfig({
          collegeName: 'Apex Institute of Technology',
          allowedDomains: ['apex.edu', 'gmail.com', 'outlook.com', 'yahoo.com'],
          verificationMethod: 'ADMIN_APPROVAL',
        });
      }
    };
    fetchCollegeConfig();
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.id]: e.target.value });
    setError('');
  };

  const handleAvatarSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Please select a valid image file (JPEG, PNG, or WebP).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Profile image must be smaller than 5 MB.');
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

  const handleDocumentSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(file.type)) {
      setError('Please select a valid document format (JPEG, PNG, WebP, or PDF).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Document file size must be less than 5 MB.');
      return;
    }

    setError('');
    setDocumentFile(file);
    setDocumentFileName(file.name);

    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onloadend = () => setDocumentPreview(reader.result);
      reader.readAsDataURL(file);
    } else {
      setDocumentPreview('PDF_DOCUMENT');
    }
  };

  const handleOAuthClick = (provider) => {
    setOauthNotice(
      `${provider} registration is not configured for your university. Please register using your college email.`
    );
  };

  // Step 1 Validation -> Go to Step 2
  const handleProceedToStep2 = (e) => {
    e.preventDefault();
    setError('');
    setOauthNotice('');

    if (!formData.fullName.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!formData.email.trim()) {
      setError('Please enter your college email address.');
      return;
    }
    if (!formData.password || formData.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    setCurrentStep(2);
  };

  // Step 2 Validation -> Go to Step 3
  const handleProceedToStep3 = (e) => {
    e.preventDefault();
    setError('');

    if (!formData.department?.trim()) {
      setError('Please select your academic department.');
      return;
    }
    if (!formData.collegeId?.trim()) {
      setError('Please enter your College Student ID or Roll Number.');
      return;
    }

    setCurrentStep(3);
  };

  // Step 3 Submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const data = new FormData();
      data.append('fullName', formData.fullName.trim());
      data.append('email', formData.email.trim());
      data.append('password', formData.password);
      data.append('department', formData.department);
      data.append('year', formData.year);
      if (formData.collegeName?.trim()) data.append('collegeName', formData.collegeName.trim());
      if (formData.collegeId?.trim()) data.append('collegeId', formData.collegeId.trim());
      if (formData.avatarUrl) data.append('avatarUrl', formData.avatarUrl);
      if (documentFile) data.append('document', documentFile);

      await register(data);
      navigate('/student');
    } catch (err) {
      let message = err.message || 'Registration failed. Please check your information.';
      if (err.errors && Array.isArray(err.errors) && err.errors.length > 0) {
        message = err.errors.map((e) => e.message || `${e.field}: invalid input`).join('. ');
      }
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const openTerms = (type) => {
    setTermsModalType(type);
    setTermsModalOpen(true);
  };

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center p-4 sm:p-6 lg:p-8 overflow-hidden bg-[#f6f6f6]">
      {/* 1. Diagonal Standing Student Profile Cards Ribbon in Background */}
      <AuthBackgroundRibbon />

      {/* 2. Centered White Authentication Card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.98, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="relative z-20 w-full max-w-[450px] sm:max-w-[480px] bg-white rounded-[26px] sm:rounded-[30px] p-7 sm:p-9 shadow-[0_25px_70px_-15px_rgba(0,0,0,0.12),_0_0_0_1px_rgba(0,0,0,0.04)] text-left"
      >
        {/* Card Header */}
        <div className="text-center mb-5">
          <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-slate-900 font-display">
            Sign up
          </h1>
          <p className="mt-1 text-xs sm:text-[13px] text-slate-500 font-medium">
            Already have an account?{' '}
            <Link
              to="/login"
              className="text-blue-600 hover:text-blue-700 font-semibold hover:underline ml-0.5"
            >
              Log In
            </Link>
          </p>

          {/* Multi-Step Onboarding Navigation Pill Bar */}
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] font-semibold text-slate-400">
            <button
              type="button"
              onClick={() => setCurrentStep(1)}
              className={`flex items-center gap-1.5 transition-colors ${
                currentStep === 1 ? 'text-blue-600 font-bold' : currentStep > 1 ? 'text-slate-800' : 'text-slate-400'
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${
                  currentStep === 1
                    ? 'bg-blue-600 text-white'
                    : currentStep > 1
                    ? 'bg-emerald-100 text-emerald-700 font-bold'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                {currentStep > 1 ? '✓' : '1'}
              </span>
              <span>Credentials</span>
            </button>

            <span className="text-slate-300">›</span>

            <button
              type="button"
              onClick={() => (formData.email && formData.fullName ? setCurrentStep(2) : null)}
              className={`flex items-center gap-1.5 transition-colors ${
                currentStep === 2 ? 'text-blue-600 font-bold' : currentStep > 2 ? 'text-slate-800' : 'text-slate-400'
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${
                  currentStep === 2
                    ? 'bg-blue-600 text-white'
                    : currentStep > 2
                    ? 'bg-emerald-100 text-emerald-700 font-bold'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                {currentStep > 2 ? '✓' : '2'}
              </span>
              <span>College</span>
            </button>

            <span className="text-slate-300">›</span>

            <button
              type="button"
              onClick={() => (formData.collegeId ? setCurrentStep(3) : null)}
              className={`flex items-center gap-1.5 transition-colors ${
                currentStep === 3 ? 'text-blue-600 font-bold' : 'text-slate-400'
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${
                  currentStep === 3 ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-500'
                }`}
              >
                3
              </span>
              <span>Verification</span>
            </button>
          </div>
        </div>

        {/* Error and Feedback Alerts */}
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

        {/* ======================================================== */}
        {/* STEP 1: ACCOUNT CREDENTIALS (Matches Exact Reference)    */}
        {/* ======================================================== */}
        {currentStep === 1 && (
          <motion.div
            key="step1"
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 8 }}
            transition={{ duration: 0.2 }}
          >
            {/* Social Sign-In Buttons */}
            <div className="space-y-2.5 mb-5">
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

            {/* Divider */}
            <div className="relative my-4 flex items-center justify-center">
              <div className="border-t border-slate-200 w-full" />
              <span className="bg-white px-3 text-xs text-slate-400 font-medium">or</span>
            </div>

            {/* Form Inputs */}
            <form onSubmit={handleProceedToStep2} className="space-y-3">
              <div>
                <input
                  id="email"
                  type="email"
                  required
                  placeholder="College Email Address"
                  value={formData.email}
                  onChange={handleChange}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 outline-none text-sm text-slate-900 placeholder:text-slate-400 bg-white transition-all shadow-2xs"
                />
              </div>

              <div>
                <input
                  id="fullName"
                  type="text"
                  required
                  placeholder="Full Name"
                  value={formData.fullName}
                  onChange={handleChange}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 outline-none text-sm text-slate-900 placeholder:text-slate-400 bg-white transition-all shadow-2xs"
                />
              </div>

              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="Create Password (min. 8 characters)"
                  value={formData.password}
                  onChange={handleChange}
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

              {/* Action Button */}
              <button
                type="submit"
                className="w-full mt-2 py-3 px-4 rounded-xl bg-[#1d4ed8] hover:bg-[#1e40af] active:bg-blue-800 text-white font-semibold text-sm transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Continue with Email</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </motion.div>
        )}

        {/* ======================================================== */}
        {/* STEP 2: COLLEGE VERIFICATION & DEPARTMENT                */}
        {/* ======================================================== */}
        {currentStep === 2 && (
          <motion.div
            key="step2"
            initial={{ opacity: 0, x: 8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -8 }}
            transition={{ duration: 0.2 }}
          >
            <form onSubmit={handleProceedToStep3} className="space-y-4">
              <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200/60 flex items-start gap-2.5 text-xs text-blue-900">
                <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">Institutional Domain Verification</span>
                  <p className="text-[11px] text-blue-700/80 mt-0.5">
                    {collegeConfig?.collegeName || 'Apex Institute of Technology'} campus verification queue
                  </p>
                </div>
              </div>

              {/* Department * */}
              <div>
                <label htmlFor="department" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Department <span className="text-rose-500">*</span>
                </label>
                <select
                  id="department"
                  value={formData.department}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 outline-none text-sm text-slate-900 bg-white shadow-2xs font-medium"
                >
                  <option value="Computer Science & Engineering">Computer Science & Engineering</option>
                  <option value="Information Technology">Information Technology</option>
                  <option value="AI & Data Science">AI & Data Science</option>
                  <option value="Interaction Design">Interaction Design / UI/UX</option>
                  <option value="Software Engineering">Software Engineering</option>
                  <option value="Electronics & Communication">Electronics & Communication</option>
                  <option value="Mechanical Engineering">Mechanical Engineering / CAD</option>
                  <option value="Digital Media & Film">Digital Media & Film</option>
                  <option value="Business Administration">Business Administration</option>
                </select>
              </div>

              {/* Year of Study */}
              <div>
                <label htmlFor="year" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Year of Study <span className="text-rose-500">*</span>
                </label>
                <select
                  id="year"
                  value={formData.year}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 outline-none text-sm text-slate-900 bg-white shadow-2xs font-medium"
                >
                  <option value="1st Year">1st Year (Freshman)</option>
                  <option value="2nd Year">2nd Year (Sophomore)</option>
                  <option value="3rd Year">3rd Year (Junior)</option>
                  <option value="4th Year">4th Year (Senior)</option>
                  <option value="Graduate">Graduate / Masters</option>
                </select>
              </div>

              {/* College Student ID / Roll Number */}
              <div>
                <label htmlFor="collegeId" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  College Student ID / Roll Number <span className="text-rose-500">*</span>
                </label>
                <input
                  id="collegeId"
                  type="text"
                  required
                  placeholder="e.g. APEX-2024-CS042"
                  value={formData.collegeId}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 outline-none text-sm text-slate-900 placeholder:text-slate-400 bg-white shadow-2xs font-medium"
                />
              </div>

              {/* Navigation Actions */}
              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setCurrentStep(1)}
                  className="py-2.5 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 px-4 rounded-xl bg-[#1d4ed8] hover:bg-[#1e40af] text-white text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 shadow-sm"
                >
                  <span>Continue to Verification</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </form>
          </motion.div>
        )}

        {/* ======================================================== */}
        {/* STEP 3: STUDENT ID DOCUMENT & PROFILE PHOTO              */}
        {/* ======================================================== */}
        {currentStep === 3 && (
          <motion.div
            key="step3"
            initial={{ opacity: 0, x: 8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -8 }}
            transition={{ duration: 0.2 }}
          >
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Profile Photo */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Profile Photo (Optional)
                </label>
                <div className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50/50">
                  <div className="w-12 h-12 rounded-full bg-slate-200 border border-slate-300 overflow-hidden flex items-center justify-center shrink-0">
                    {avatarPreview ? (
                      <img src={avatarPreview} alt="Avatar Preview" className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-6 h-6 text-slate-400" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors shadow-2xs">
                      <span>{avatarPreview ? 'Change Photo' : 'Upload Photo'}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={handleAvatarSelect}
                      />
                    </label>
                    <p className="text-[10px] text-slate-400 mt-1 truncate">JPEG, PNG or WebP under 5 MB</p>
                  </div>
                </div>
              </div>

              {/* Student ID or Enrollment Document */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Student ID or Enrollment Document (Optional)
                </label>
                <label className="cursor-pointer flex flex-col items-center justify-center p-4 rounded-xl border-2 border-dashed border-slate-300 hover:border-blue-500 hover:bg-blue-50/20 transition-all text-center group">
                  <Upload className="w-5 h-5 text-slate-400 group-hover:text-blue-600 transition-colors mb-1.5" />
                  <span className="text-xs font-semibold text-slate-700">
                    {documentFileName || 'Upload Student ID card or schedule'}
                  </span>
                  <span className="text-[10px] text-slate-400 mt-0.5">
                    PDF, PNG, or JPEG accepted (max 5 MB)
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,application/pdf"
                    className="hidden"
                    onChange={handleDocumentSelect}
                  />
                </label>
              </div>

              {/* Navigation Actions */}
              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setCurrentStep(2)}
                  className="py-2.5 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 py-3 px-4 rounded-xl bg-[#1d4ed8] hover:bg-[#1e40af] active:bg-blue-800 text-white font-semibold text-xs sm:text-sm transition-all shadow-sm flex items-center justify-center gap-2 disabled:opacity-70 cursor-pointer"
                >
                  {loading ? (
                    <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : null}
                  <span>{loading ? 'Submitting registration...' : 'Complete Registration'}</span>
                </button>
              </div>
            </form>
          </motion.div>
        )}

        {/* Terms of Use and Privacy Policy links (Matches Reference) */}
        <div className="mt-5 pt-4 border-t border-slate-100 text-center">
          <p className="text-[11px] text-slate-400 leading-normal">
            * By signing up, you agree to our{' '}
            <button
              type="button"
              onClick={() => openTerms('terms')}
              className="underline text-slate-600 hover:text-slate-800 font-medium cursor-pointer"
            >
              Terms of Use
            </button>{' '}
            and acknowledge you've read our{' '}
            <button
              type="button"
              onClick={() => openTerms('privacy')}
              className="underline text-slate-600 hover:text-slate-800 font-medium cursor-pointer"
            >
              Privacy Policy
            </button>
            .
          </p>
        </div>
      </motion.div>

      {/* Terms & Privacy Policy Interactive Modal */}
      <AnimatePresence>
        {termsModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-lg bg-white rounded-2xl p-6 shadow-2xl text-left border border-slate-200"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-base font-bold text-slate-900 font-display">
                  {termsModalType === 'terms' ? 'SkillSwap Campus Terms of Use' : 'SkillSwap Privacy Policy'}
                </h3>
                <button
                  type="button"
                  onClick={() => setTermsModalOpen(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="py-4 text-xs text-slate-600 space-y-3 max-h-[60vh] overflow-y-auto leading-relaxed">
                {termsModalType === 'terms' ? (
                  <>
                    <p>
                      <strong>1. Student Reciprocity & Zero Fees:</strong> SkillSwap Campus is an educational peer knowledge exchange. No subscriptions, paid listings, or monetary transactions are permitted between students.
                    </p>
                    <p>
                      <strong>2. Campus Honor Code:</strong> All members agree to treat fellow classmates with dignity and respect. Disciplinary suspensions or academic misconduct will result in account revocation.
                    </p>
                    <p>
                      <strong>3. Verification & Governance:</strong> Accounts are verified against college enrollment evidence by designated campus administrators.
                    </p>
                  </>
                ) : (
                  <>
                    <p>
                      <strong>1. Institutional Data Privacy:</strong> Your student details, roll numbers, and enrollment verification documents are encrypted and accessible exclusively by authorized college administrators.
                    </p>
                    <p>
                      <strong>2. Zero Commercial Tracking:</strong> We do not sell student data, track third-party advertising cookies, or share chat history with external parties.
                    </p>
                    <p>
                      <strong>3. Secure Real-Time Messaging:</strong> Private chats are encrypted and unlocked strictly between mutually verified exchange partners.
                    </p>
                  </>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end">
                <button
                  type="button"
                  onClick={() => setTermsModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-semibold"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default Register;
