import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sparkles, ArrowRight, ShieldCheck, AlertCircle, Info } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { api } from '../../services/api.js';
import { Button } from '../../components/common/Button.jsx';
import { Input, Select } from '../../components/common/Input.jsx';
import { Card } from '../../components/common/Card.jsx';

export function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [collegeConfig, setCollegeConfig] = useState(null);
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    department: 'Computer Science & Engineering',
    year: '1st Year',
    collegeId: '',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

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
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-lg text-center">
        <Link to="/" className="inline-flex items-center gap-2 group">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-brand-700 to-violet-500 flex items-center justify-center text-white shadow-md">
            <Sparkles className="w-5 h-5" />
          </div>
          <span className="text-xl font-bold text-slate-900">SkillSwap Campus</span>
        </Link>
        <h2 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
          Create your student account
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Join {collegeConfig?.collegeName || 'Apex Institute of Technology'} peer learning network
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-lg">
        <Card className="shadow-card border-slate-200 p-8 space-y-6">
          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs text-rose-700">
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="p-3.5 rounded-lg bg-brand-50/70 border border-brand-100 flex items-start gap-2.5 text-xs text-brand-800">
            <Info className="w-4 h-4 text-brand-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Campus Verification Notice</p>
              <p className="text-brand-700/90 mt-0.5">
                Every student account is verified to maintain a trusted college learning environment. You will be able to set up your profile and list skills immediately upon registration.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              id="fullName"
              label="Full Name"
              required
              placeholder="e.g. Maya Sharma"
              value={formData.fullName}
              onChange={handleChange}
            />

            <Input
              id="email"
              label="College Email Address"
              type="email"
              required
              placeholder="e.g. yourname@campus.edu"
              helperText={`Official college email required (${allowedDomainsText}).`}
              value={formData.email}
              onChange={handleChange}
            />

            <Input
              id="password"
              label="Create Password"
              type="password"
              required
              placeholder="At least 6 characters"
              value={formData.password}
              onChange={handleChange}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Select
                id="department"
                label="Department"
                required
                value={formData.department}
                onChange={handleChange}
                options={[
                  { value: 'Computer Science & Engineering', label: 'Computer Science & Engineering' },
                  { value: 'Information Technology', label: 'Information Technology' },
                  { value: 'Data Science & AI', label: 'Data Science & AI' },
                  { value: 'Electronics & Communication', label: 'Electronics & Communication' },
                  { value: 'Electrical Engineering', label: 'Electrical Engineering' },
                  { value: 'Mechanical Engineering', label: 'Mechanical Engineering' },
                  { value: 'Design & Media', label: 'Design & Media' },
                  { value: 'Business Administration', label: 'Business Administration' },
                ]}
              />

              <Select
                id="year"
                label="Year of Study"
                required
                value={formData.year}
                onChange={handleChange}
                options={[
                  { value: '1st Year', label: '1st Year' },
                  { value: '2nd Year', label: '2nd Year' },
                  { value: '3rd Year', label: '3rd Year' },
                  { value: '4th Year', label: '4th Year' },
                  { value: 'Postgraduate / Master', label: 'Postgraduate' },
                ]}
              />
            </div>

            <Input
              id="collegeId"
              label="College Student ID / Roll Number"
              placeholder="e.g. CS24B012"
              value={formData.collegeId}
              onChange={handleChange}
            />

            <Button type="submit" variant="primary" loading={loading} className="w-full mt-2">
              Create Account
            </Button>
          </form>

          <div className="text-center pt-2 text-xs text-slate-600">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-brand-600 hover:text-brand-500">
              Sign in to your account
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
