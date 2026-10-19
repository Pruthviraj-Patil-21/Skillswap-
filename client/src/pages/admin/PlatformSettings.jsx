import React, { useState, useEffect } from 'react';
import {
  Activity,
  Server,
  Database,
  Cpu,
  Shield,
  Building2,
  CheckCircle,
  AlertTriangle,
  RefreshCw,
  HardDrive,
  Clock,
  Sparkles,
  Lock,
  ArrowRightLeft,
} from 'lucide-react';
import { api } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { Card } from '../../components/common/Card.jsx';
import { Badge } from '../../components/common/Badge.jsx';
import { Button } from '../../components/common/Button.jsx';
import { LoadingSpinner } from '../../components/common/LoadingSpinner.jsx';
import { Input, Select, Textarea } from '../../components/common/Input.jsx';

export function PlatformSettings() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('health'); // 'health' | 'settings'
  const [healthData, setHealthData] = useState(null);
  const [settingsData, setSettingsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [feedback, setFeedback] = useState(null);

  // Settings form state
  const [form, setForm] = useState({
    collegeName: '',
    collegeDomain: '',
    operationalMode: 'DEV_TEAM_MANAGED',
    requireStudentIdCard: true,
    requireInstitutionalEmail: true,
    autoApproveCollegeDomain: false,
    maxPendingReportsBeforeAlert: 5,
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      const isTechOrPlatform =
        user?.role === 'PLATFORM_ADMIN' || user?.role === 'TECHNICAL_ADMIN';

      const requests = [api.get('/admin/settings')];
      if (isTechOrPlatform) {
        requests.push(api.get('/admin/health'));
      }

      const results = await Promise.all(requests);
      const settingsRes = results[0];
      const healthRes = isTechOrPlatform ? results[1] : null;

      if (settingsRes?.data) {
        setSettingsData(settingsRes.data);
        setForm({
          collegeName: settingsRes.data.collegeName || '',
          collegeDomain: settingsRes.data.collegeDomain || '',
          operationalMode: settingsRes.data.operationalMode || 'DEV_TEAM_MANAGED',
          requireStudentIdCard: Boolean(settingsRes.data.verificationPolicy?.requireStudentIdCard),
          requireInstitutionalEmail: Boolean(settingsRes.data.verificationPolicy?.requireInstitutionalEmail),
          autoApproveCollegeDomain: Boolean(settingsRes.data.verificationPolicy?.autoApproveCollegeDomain),
          maxPendingReportsBeforeAlert: settingsRes.data.moderationPolicy?.maxPendingReportsBeforeAlert || 5,
        });
      }

      if (healthRes?.data) {
        setHealthData(healthRes.data);
      }
    } catch (err) {
      console.error('[Platform Settings Error]:', err);
      setFeedback({ type: 'error', message: err.message || 'Failed to load configuration.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [user]);

  const handleRefreshHealth = async () => {
    setRefreshing(true);
    try {
      const res = await api.get('/admin/health');
      setHealthData(res.data);
      setFeedback({ type: 'success', message: 'Platform telemetry refreshed.' });
      setTimeout(() => setFeedback(null), 3000);
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Failed to refresh telemetry.' });
    } finally {
      setRefreshing(false);
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      const payload = {
        collegeName: form.collegeName,
        collegeDomain: form.collegeDomain,
        operationalMode: form.operationalMode,
        verificationPolicy: {
          requireStudentIdCard: form.requireStudentIdCard,
          requireInstitutionalEmail: form.requireInstitutionalEmail,
          autoApproveCollegeDomain: form.autoApproveCollegeDomain,
        },
        moderationPolicy: {
          maxPendingReportsBeforeAlert: Number(form.maxPendingReportsBeforeAlert),
        },
      };

      const res = await api.patch('/admin/settings', payload);
      setSettingsData(res.data);
      setFeedback({ type: 'success', message: 'Platform governance settings updated and recorded to audit log.' });
      setTimeout(() => setFeedback(null), 5000);
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Failed to update settings.' });
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) return <LoadingSpinner fullPage message="Loading platform settings & telemetry..." />;

  const isPlatformAdmin = user?.role === 'PLATFORM_ADMIN';
  const dbCounts = healthData?.databaseCounts || {};
  const sys = healthData?.system || {};
  const db = healthData?.database || {};
  const ai = healthData?.aiEngine || {};
  const handover = settingsData?.handover || {};

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Platform Health & Institutional Settings
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Real-time infrastructure telemetry, pgvector status, and college governance controls
          </p>
        </div>

        {activeTab === 'health' && healthData && (
          <Button
            variant="secondary"
            size="sm"
            onClick={handleRefreshHealth}
            loading={refreshing}
            className="gap-2"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh Telemetry
          </Button>
        )}
      </div>

      {/* Notifications */}
      {feedback && (
        <div
          className={`p-3 rounded-lg text-xs flex items-center justify-between ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-rose-50 text-rose-800 border border-rose-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            onClick={() => setFeedback(null)}
            className="text-[11px] underline font-medium hover:opacity-80"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Tab Switcher */}
      <div className="flex border-b border-slate-200 gap-6">
        {(user?.role === 'PLATFORM_ADMIN' || user?.role === 'TECHNICAL_ADMIN') && (
          <button
            onClick={() => setActiveTab('health')}
            className={`pb-3 text-sm font-semibold transition-all border-b-2 flex items-center gap-2 ${
              activeTab === 'health'
                ? 'border-violet-600 text-violet-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Activity className="w-4 h-4" />
            Platform Health & Telemetry
          </button>
        )}

        <button
          onClick={() => setActiveTab('settings')}
          className={`pb-3 text-sm font-semibold transition-all border-b-2 flex items-center gap-2 ${
            activeTab === 'settings'
              ? 'border-violet-600 text-violet-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Building2 className="w-4 h-4" />
          Campus Governance & Policies
        </button>
      </div>

      {/* TAB 1: Platform Health */}
      {activeTab === 'health' && healthData && (
        <div className="space-y-6">
          {/* Quick Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <Card className="p-4 space-y-1">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-[11px] font-semibold uppercase tracking-wider">Database Ping</span>
                <Database className="w-4 h-4 text-emerald-600" />
              </div>
              <p className="text-2xl font-extrabold text-slate-900">{db.latencyMs ?? 0} ms</p>
              <p className="text-[11px] text-emerald-600 font-medium">Status: {db.status}</p>
            </Card>

            <Card className="p-4 space-y-1">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-[11px] font-semibold uppercase tracking-wider">Vector Search</span>
                <Sparkles className="w-4 h-4 text-violet-600" />
              </div>
              <p className="text-sm font-extrabold text-slate-900 mt-2">
                {db.pgvector?.supported ? 'Native pgvector' : 'In-Memory Cosine'}
              </p>
              <p className="text-[11px] text-slate-500">128-d Normalization</p>
            </Card>

            <Card className="p-4 space-y-1">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-[11px] font-semibold uppercase tracking-wider">Server Uptime</span>
                <Clock className="w-4 h-4 text-sky-600" />
              </div>
              <p className="text-xl font-extrabold text-slate-900 mt-1">{sys.uptimeFormatted || '0m'}</p>
              <p className="text-[11px] text-slate-500">Node {sys.nodeVersion}</p>
            </Card>

            <Card className="p-4 space-y-1">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-[11px] font-semibold uppercase tracking-wider">Heap Memory</span>
                <HardDrive className="w-4 h-4 text-amber-600" />
              </div>
              <p className="text-2xl font-extrabold text-slate-900">
                {sys.memory?.heapUsedMb ?? 0} MB
              </p>
              <p className="text-[11px] text-slate-500">Total: {sys.memory?.heapTotalMb} MB</p>
            </Card>
          </div>

          {/* Deep Diagnostics Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Database & Vector Stack */}
            <Card className="p-5 space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <Database className="w-5 h-5 text-violet-600" />
                <h3 className="font-bold text-slate-900 text-sm">PostgreSQL & Vector Infrastructure</h3>
              </div>

              <div className="space-y-3 text-xs">
                <div className="flex justify-between items-center py-1 border-b border-slate-50">
                  <span className="text-slate-500">Database Engine</span>
                  <span className="font-semibold text-slate-800">{db.engine || 'PostgreSQL 16'}</span>
                </div>

                <div className="flex justify-between items-center py-1 border-b border-slate-50">
                  <span className="text-slate-500">pgvector Extension</span>
                  <Badge variant={db.pgvector?.supported ? 'emerald' : 'amber'} size="xs">
                    {db.pgvector?.supported ? 'INSTALLED & ACTIVE' : 'IN-MEMORY FALLBACK ACTIVE'}
                  </Badge>
                </div>

                <div className="flex justify-between items-center py-1 border-b border-slate-50">
                  <span className="text-slate-500">Embedding Vector Dimension</span>
                  <span className="font-semibold text-slate-800">128 Float32 Dimensions</span>
                </div>

                <div className="flex justify-between items-center py-1">
                  <span className="text-slate-500">Vector Matching Algorithm</span>
                  <span className="font-semibold text-slate-800">Cosine Distance (&lt;=&gt;)</span>
                </div>
              </div>
            </Card>

            {/* AI Recommendation Engine Telemetry */}
            <Card className="p-5 space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <Sparkles className="w-5 h-5 text-violet-600" />
                <h3 className="font-bold text-slate-900 text-sm">AI Recommendation Engine Configuration</h3>
              </div>

              <div className="space-y-3 text-xs">
                <div className="flex justify-between items-center py-1 border-b border-slate-50">
                  <span className="text-slate-500">Configured AI Provider</span>
                  <Badge variant="violet" size="xs">
                    {ai.provider?.toUpperCase() || 'LOCAL'}
                  </Badge>
                </div>

                <div className="flex justify-between items-center py-1 border-b border-slate-50">
                  <span className="text-slate-500">Active Embedding Model</span>
                  <span className="font-mono text-slate-800 font-semibold">{ai.modelName}</span>
                </div>

                <div className="flex justify-between items-center py-1 border-b border-slate-50">
                  <span className="text-slate-500">Server-Side API Key</span>
                  <Badge variant={ai.hasApiKeyConfigured ? 'emerald' : 'slate'} size="xs">
                    {ai.hasApiKeyConfigured ? 'SECURELY CONFIGURED' : 'LOCAL VECTORIZER (NO EXTERNAL KEY)'}
                  </Badge>
                </div>

                <div className="flex justify-between items-center py-1">
                  <span className="text-slate-500">Automated Fallback</span>
                  <span className="font-semibold text-emerald-600">Enabled (Zero Downtime)</span>
                </div>
              </div>
            </Card>
          </div>

          {/* Real Database Table Records Counter */}
          <Card className="p-5 space-y-4">
            <h3 className="font-bold text-slate-900 text-sm">Live Database Entity Audit Records</h3>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center">
              <div className="p-3 bg-slate-50 rounded-lg">
                <p className="text-lg font-bold text-slate-900">{dbCounts.totalStudents || 0}</p>
                <p className="text-[11px] text-slate-500">Registered Students</p>
              </div>

              <div className="p-3 bg-slate-50 rounded-lg">
                <p className="text-lg font-bold text-slate-900">{dbCounts.totalSkills || 0}</p>
                <p className="text-[11px] text-slate-500">Catalog Skills</p>
              </div>

              <div className="p-3 bg-slate-50 rounded-lg">
                <p className="text-lg font-bold text-slate-900">{dbCounts.totalUserSkills || 0}</p>
                <p className="text-[11px] text-slate-500">Student Listings</p>
              </div>

              <div className="p-3 bg-slate-50 rounded-lg">
                <p className="text-lg font-bold text-slate-900">{dbCounts.totalExchangeRequests || 0}</p>
                <p className="text-[11px] text-slate-500">Exchange Requests</p>
              </div>

              <div className="p-3 bg-slate-50 rounded-lg">
                <p className="text-lg font-bold text-slate-900">{dbCounts.totalAuditLogs || 0}</p>
                <p className="text-[11px] text-slate-500">Immutable Audit Logs</p>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* TAB 2: Campus Governance & Policies */}
      {activeTab === 'settings' && (
        <div className="space-y-6">
          {/* Operational Handover Status Banner */}
          <Card className="p-5 border-violet-200 bg-gradient-to-br from-violet-50/50 via-white to-slate-50">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-slate-900 text-base">Operational Governance Status</h3>
                  <Badge
                    variant={
                      settingsData?.operationalMode === 'COLLEGE_OPERATED'
                        ? 'emerald'
                        : settingsData?.operationalMode === 'SHARED_GOVERNANCE'
                        ? 'indigo'
                        : 'violet'
                    }
                  >
                    {settingsData?.operationalMode?.replace('_', ' ')}
                  </Badge>
                </div>
                <p className="text-xs text-slate-600">
                  {settingsData?.operationalMode === 'COLLEGE_OPERATED'
                    ? 'SkillSwap Campus has been formally handed over to Apex Institute management.'
                    : settingsData?.operationalMode === 'SHARED_GOVERNANCE'
                    ? 'Shared administration active between development team and institutional college management.'
                    : 'Administered initially by the four-member development team.'}
                </p>

                {handover.isTransferred && (
                  <div className="mt-3 p-3 bg-white rounded-lg border border-slate-200 text-xs space-y-1">
                    <p className="font-bold text-slate-800">Handover Metadata:</p>
                    <p className="text-slate-600">
                      Transferred To: <span className="font-semibold text-slate-900">{handover.transferredToEmail}</span> ({handover.targetCollegeEntity})
                    </p>
                    <p className="text-slate-600">
                      Date: <span className="font-mono">{new Date(handover.transferredAt).toLocaleString()}</span>
                    </p>
                    <p className="text-slate-500 italic">Notes: "{handover.handoverNotes}"</p>
                  </div>
                )}
              </div>
            </div>
          </Card>

          {/* Settings Form */}
          <Card className="p-6">
            <form onSubmit={handleSaveSettings} className="space-y-6">
              <div className="border-b border-slate-100 pb-4">
                <h3 className="font-bold text-slate-900 text-sm">Institutional College Information</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Institution naming and authorized email domain configuration
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  id="collegeName"
                  label="College Name"
                  required
                  disabled={!isPlatformAdmin}
                  value={form.collegeName}
                  onChange={(e) => setForm({ ...form, collegeName: e.target.value })}
                />

                <Input
                  id="collegeDomain"
                  label="Official Email Domain"
                  required
                  disabled={!isPlatformAdmin}
                  placeholder="e.g. apex.edu"
                  value={form.collegeDomain}
                  onChange={(e) => setForm({ ...form, collegeDomain: e.target.value })}
                />
              </div>

              <div className="border-b border-slate-100 pb-4 pt-2">
                <h3 className="font-bold text-slate-900 text-sm">Governance Operating Mode</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Allows transferring operational ownership to the college without rebuilding the application
                </p>
              </div>

              <Select
                id="operationalMode"
                label="Active Administration Mode"
                disabled={!isPlatformAdmin}
                value={form.operationalMode}
                onChange={(e) => setForm({ ...form, operationalMode: e.target.value })}
                options={[
                  {
                    value: 'DEV_TEAM_MANAGED',
                    label: 'Initial Operation: Four-Member Development Team',
                  },
                  {
                    value: 'SHARED_GOVERNANCE',
                    label: 'Shared Governance: Development Team + College Management',
                  },
                  {
                    value: 'COLLEGE_OPERATED',
                    label: 'Institutional Handover: Fully College Operated',
                  },
                ]}
              />

              <div className="border-b border-slate-100 pb-4 pt-2">
                <h3 className="font-bold text-slate-900 text-sm">Student Verification Policies</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Security rules for admitting student accounts to the peer swap platform
                </p>
              </div>

              <div className="space-y-3 text-xs">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={!isPlatformAdmin}
                    checked={form.requireStudentIdCard}
                    onChange={(e) => setForm({ ...form, requireStudentIdCard: e.target.checked })}
                    className="rounded border-slate-300 text-violet-600 focus:ring-violet-500"
                  />
                  <span className="font-semibold text-slate-800">
                    Require Student ID Card verification for full peer exchange privileges
                  </span>
                </label>

                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={!isPlatformAdmin}
                    checked={form.requireInstitutionalEmail}
                    onChange={(e) => setForm({ ...form, requireInstitutionalEmail: e.target.checked })}
                    className="rounded border-slate-300 text-violet-600 focus:ring-violet-500"
                  />
                  <span className="font-semibold text-slate-800">
                    Enforce institutional email domain validation on student registration
                  </span>
                </label>

                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={!isPlatformAdmin}
                    checked={form.autoApproveCollegeDomain}
                    onChange={(e) => setForm({ ...form, autoApproveCollegeDomain: e.target.checked })}
                    className="rounded border-slate-300 text-violet-600 focus:ring-violet-500"
                  />
                  <span className="font-semibold text-slate-800">
                    Auto-approve accounts registering with valid verified college emails
                  </span>
                </label>
              </div>

              {isPlatformAdmin ? (
                <div className="pt-4 flex justify-end">
                  <Button variant="primary" size="sm" type="submit" loading={actionLoading}>
                    Save Institutional Settings
                  </Button>
                </div>
              ) : (
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-600 flex items-center gap-2">
                  <Lock className="w-4 h-4 text-slate-400 shrink-0" />
                  <span>Only Platform Administrators can adjust institutional governance settings.</span>
                </div>
              )}
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
