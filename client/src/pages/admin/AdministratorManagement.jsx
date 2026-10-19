import React, { useState, useEffect } from 'react';
import {
  Shield,
  ShieldAlert,
  Plus,
  Trash2,
  UserPlus,
  CheckCircle,
  AlertCircle,
  ArrowRightLeft,
  Edit2,
  Building2,
  Lock,
} from 'lucide-react';
import { api } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { Card } from '../../components/common/Card.jsx';
import { Badge } from '../../components/common/Badge.jsx';
import { Button } from '../../components/common/Button.jsx';
import { LoadingSpinner } from '../../components/common/LoadingSpinner.jsx';
import { Modal } from '../../components/common/Modal.jsx';
import { Input, Select, Textarea } from '../../components/common/Input.jsx';

export function AdministratorManagement() {
  const { user } = useAuth();
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [feedback, setFeedback] = useState(null);

  // Appoint Admin modal
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    role: 'COLLEGE_ADMIN',
    department: 'Student Affairs',
  });

  // Edit Role modal
  const [editRoleOpen, setEditRoleOpen] = useState(false);
  const [targetAdmin, setTargetAdmin] = useState(null);
  const [newRole, setNewRole] = useState('COLLEGE_ADMIN');

  // Revoke modal (confirmation dialog)
  const [revokeModalOpen, setRevokeModalOpen] = useState(false);
  const [adminToRevoke, setAdminToRevoke] = useState(null);

  // Operational Handover modal
  const [handoverModalOpen, setHandoverModalOpen] = useState(false);
  const [handoverForm, setHandoverForm] = useState({
    targetAdminEmail: '',
    operationalMode: 'COLLEGE_OPERATED',
    collegeEntity: 'Apex Institute Office of Academic & Student Affairs',
    notes: 'Platform operational administration transferred to college leadership following trial review.',
  });

  const fetchAdmins = async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/administrators');
      setAdmins(res.data || []);
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Failed to load administrators.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdmins();
  }, []);

  const showNotification = (type, message) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 5000);
  };

  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    setActionLoading(true);

    try {
      await api.post('/admin/administrators', form);
      showNotification('success', `Administrator "${form.fullName}" appointed successfully.`);
      setAddModalOpen(false);
      setForm({
        fullName: '',
        email: '',
        password: '',
        role: 'COLLEGE_ADMIN',
        department: 'Student Affairs',
      });
      fetchAdmins();
    } catch (err) {
      showNotification('error', err.message || 'Failed to appoint administrator.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleOpenEditRole = (adm) => {
    setTargetAdmin(adm);
    setNewRole(adm.role);
    setEditRoleOpen(true);
  };

  const handleSaveRole = async (e) => {
    e.preventDefault();
    if (!targetAdmin) return;
    setActionLoading(true);

    try {
      await api.patch(`/admin/administrators/${targetAdmin.id}/role`, { role: newRole });
      showNotification('success', `Role for ${targetAdmin.fullName} updated to ${newRole}.`);
      setEditRoleOpen(false);
      fetchAdmins();
    } catch (err) {
      showNotification('error', err.message || 'Failed to update administrator role.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleOpenRevoke = (adm) => {
    setAdminToRevoke(adm);
    setRevokeModalOpen(true);
  };

  const handleConfirmRevoke = async () => {
    if (!adminToRevoke) return;
    setActionLoading(true);

    try {
      await api.delete(`/admin/administrators/${adminToRevoke.id}`);
      showNotification('success', `Administrative access for ${adminToRevoke.fullName} revoked.`);
      setRevokeModalOpen(false);
      fetchAdmins();
    } catch (err) {
      showNotification('error', err.message || 'Failed to revoke administrator.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleTransferOwnership = async (e) => {
    e.preventDefault();
    setActionLoading(true);

    try {
      await api.post('/admin/ownership-transfer', handoverForm);
      showNotification(
        'success',
        `Operational platform governance successfully transferred to ${handoverForm.targetAdminEmail}.`
      );
      setHandoverModalOpen(false);
      fetchAdmins();
    } catch (err) {
      showNotification('error', err.message || 'Failed to transfer operational governance.');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) return <LoadingSpinner fullPage message="Loading administrator team..." />;

  const isPlatformAdmin = user?.role === 'PLATFORM_ADMIN';

  return (
    <div className="space-y-6 pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Administrator Team Management
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Provision separate accounts, assign server-side roles, and transfer platform governance
          </p>
        </div>

        {isPlatformAdmin && (
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                const collegeAdmin = admins.find((a) => a.role === 'COLLEGE_ADMIN');
                setHandoverForm({
                  targetAdminEmail: collegeAdmin?.email || '',
                  operationalMode: 'COLLEGE_OPERATED',
                  collegeEntity: 'Apex Office of Academic Affairs',
                  notes: 'Official platform handover to institutional administration.',
                });
                setHandoverModalOpen(true);
              }}
              className="gap-1.5"
            >
              <ArrowRightLeft className="w-3.5 h-3.5" />
              Transfer Ownership
            </Button>

            <Button
              variant="primary"
              size="sm"
              onClick={() => setAddModalOpen(true)}
              className="gap-1.5 bg-violet-700 hover:bg-violet-800"
            >
              <UserPlus className="w-4 h-4" />
              Appoint Administrator
            </Button>
          </div>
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
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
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

      {/* Role Permissions Matrix Card */}
      <Card className="p-4 bg-slate-50 border-slate-200">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
          Server-Side Least-Privilege Role Matrix
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-2.5 bg-white rounded-lg border border-slate-200 space-y-1">
            <span className="font-bold text-violet-800">PLATFORM_ADMIN</span>
            <p className="text-[11px] text-slate-500">
              Super-admin with full authority across settings, administrator provisioning, skill catalog, and operational handover.
            </p>
          </div>

          <div className="p-2.5 bg-white rounded-lg border border-slate-200 space-y-1">
            <span className="font-bold text-indigo-800">COLLEGE_ADMIN</span>
            <p className="text-[11px] text-slate-500">
              Campus administration: student verification queue, account suspension/reactivation, report review, and moderation notes.
            </p>
          </div>

          <div className="p-2.5 bg-white rounded-lg border border-slate-200 space-y-1">
            <span className="font-bold text-sky-800">TECHNICAL_ADMIN</span>
            <p className="text-[11px] text-slate-500">
              System health telemetry, pgvector diagnostics, AI engine status, and audit log inspection. Strictly zero backdoor chat access.
            </p>
          </div>
        </div>
      </Card>

      {/* Administrators Table */}
      <Card className="overflow-hidden p-0 border-slate-200 shadow-soft">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-4 py-3">Administrator</th>
                <th className="px-4 py-3">Campus Department</th>
                <th className="px-4 py-3">Assigned Role</th>
                <th className="px-4 py-3">Appointed Date</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {admins.map((adm) => {
                const isCurrentUser = adm.id === user?.id;
                return (
                  <tr key={adm.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-violet-100 text-violet-800 font-bold flex items-center justify-center text-xs">
                          {adm.fullName.charAt(0)}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900">{adm.fullName}</span>
                            {isCurrentUser && (
                              <Badge variant="indigo" size="xs">
                                You
                              </Badge>
                            )}
                          </div>
                          <p className="text-slate-400 font-mono text-[11px]">{adm.email}</p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3 text-slate-700 font-medium">
                      {adm.profile?.department || 'Administration'}
                    </td>

                    <td className="px-4 py-3">
                      <Badge
                        variant={
                          adm.role === 'PLATFORM_ADMIN'
                            ? 'violet'
                            : adm.role === 'TECHNICAL_ADMIN'
                            ? 'sky'
                            : 'indigo'
                        }
                        size="xs"
                      >
                        {adm.role.replace('_', ' ')}
                      </Badge>
                    </td>

                    <td className="px-4 py-3 text-slate-500">
                      {new Date(adm.createdAt).toLocaleDateString()}
                    </td>

                    <td className="px-4 py-3 text-right space-x-1 whitespace-nowrap">
                      {isPlatformAdmin && !isCurrentUser ? (
                        <>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleOpenEditRole(adm)}
                            className="text-slate-600 hover:text-slate-900"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </Button>

                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleOpenRevoke(adm)}
                            className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </>
                      ) : (
                        <span className="text-slate-400 text-[11px] italic">Active Account</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* MODAL: Appoint Administrator */}
      <Modal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Appoint Campus Administrator"
      >
        <form onSubmit={handleCreateAdmin} className="space-y-4">
          <Input
            id="fullName"
            label="Full Name"
            required
            placeholder="e.g. Dr. Jennifer Vance"
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
          />

          <Input
            id="email"
            label="College Email Address"
            type="email"
            required
            placeholder="e.g. jennifer.vance@apex.edu"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />

          <Input
            id="password"
            label="Initial Password"
            type="password"
            required
            placeholder="At least 6 characters"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />

          <Select
            id="role"
            label="Administrative Role"
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value })}
            options={[
              { value: 'COLLEGE_ADMIN', label: 'COLLEGE_ADMIN (Verification & student moderation)' },
              { value: 'TECHNICAL_ADMIN', label: 'TECHNICAL_ADMIN (Infrastructure, pgvector & logs)' },
              { value: 'PLATFORM_ADMIN', label: 'PLATFORM_ADMIN (Full system administration)' },
            ]}
          />

          <Input
            id="dept"
            label="Campus Department / Office"
            required
            placeholder="e.g. Academic Affairs, Student Welfare"
            value={form.department}
            onChange={(e) => setForm({ ...form, department: e.target.value })}
          />

          <div className="pt-2 flex justify-end gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setAddModalOpen(false)}
              disabled={actionLoading}
            >
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit" loading={actionLoading}>
              Confirm Appointment
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL: Change Role */}
      <Modal
        isOpen={editRoleOpen}
        onClose={() => setEditRoleOpen(false)}
        title="Adjust Administrator Permissions"
      >
        <form onSubmit={handleSaveRole} className="space-y-4">
          <p className="text-xs text-slate-600">
            Modifying permissions for <span className="font-bold text-slate-900">{targetAdmin?.fullName}</span> ({targetAdmin?.email})
          </p>

          <Select
            id="editRole"
            label="Assign Role"
            value={newRole}
            onChange={(e) => setNewRole(e.target.value)}
            options={[
              { value: 'COLLEGE_ADMIN', label: 'COLLEGE_ADMIN — Verification, Reports, Student Suspension' },
              { value: 'TECHNICAL_ADMIN', label: 'TECHNICAL_ADMIN — Health, Telemetry, Audit Logs' },
              { value: 'PLATFORM_ADMIN', label: 'PLATFORM_ADMIN — Super-Admin Platform Authority' },
            ]}
          />

          <div className="pt-2 flex justify-end gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setEditRoleOpen(false)}
              disabled={actionLoading}
            >
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit" loading={actionLoading}>
              Save Role
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL: Revoke Administrator (Confirmation Dialog) */}
      <Modal
        isOpen={revokeModalOpen}
        onClose={() => setRevokeModalOpen(false)}
        title="Confirm Revocation of Administrative Access"
      >
        <div className="space-y-4">
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg flex items-start gap-2.5">
            <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div className="text-xs text-rose-800 space-y-1">
              <p className="font-bold">Are you sure you want to revoke administrative access?</p>
              <p>
                This will immediately demote <span className="font-semibold">{adminToRevoke?.fullName}</span> ({adminToRevoke?.email}) back to a standard <span className="font-semibold">STUDENT</span> role.
              </p>
              <p className="text-[11px] text-rose-700">
                This revocation is logged permanently to the immutable security audit trail.
              </p>
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setRevokeModalOpen(false)}
              disabled={actionLoading}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={handleConfirmRevoke}
              loading={actionLoading}
            >
              Confirm Revocation
            </Button>
          </div>
        </div>
      </Modal>

      {/* MODAL: Operational Ownership Transfer */}
      <Modal
        isOpen={handoverModalOpen}
        onClose={() => setHandoverModalOpen(false)}
        title="Transfer Operational Ownership to College Management"
      >
        <form onSubmit={handleTransferOwnership} className="space-y-4">
          <div className="p-3 bg-violet-50 border border-violet-200 rounded-lg text-xs text-violet-900 space-y-1">
            <p className="font-bold">Institutional Operational Handover</p>
            <p>
              Transfer governance from the development team to institutional college leadership without rebuilding the application.
            </p>
          </div>

          <Input
            id="targetEmail"
            label="College Administrator Email"
            required
            type="email"
            placeholder="e.g. admin.college@apex.edu"
            value={handoverForm.targetAdminEmail}
            onChange={(e) => setHandoverForm({ ...handoverForm, targetAdminEmail: e.target.value })}
          />

          <Select
            id="opMode"
            label="New Governance Mode"
            value={handoverForm.operationalMode}
            onChange={(e) => setHandoverForm({ ...handoverForm, operationalMode: e.target.value })}
            options={[
              { value: 'COLLEGE_OPERATED', label: 'College Operated — Full institutional takeover' },
              { value: 'SHARED_GOVERNANCE', label: 'Shared Governance — Dev Team & College Administration' },
            ]}
          />

          <Input
            id="collegeEntity"
            label="Receiving College Entity"
            required
            placeholder="e.g. Apex Office of Academic & Student Affairs"
            value={handoverForm.collegeEntity}
            onChange={(e) => setHandoverForm({ ...handoverForm, collegeEntity: e.target.value })}
          />

          <Textarea
            id="notes"
            label="Handover Notes / Transition Documentation"
            rows={3}
            value={handoverForm.notes}
            onChange={(e) => setHandoverForm({ ...handoverForm, notes: e.target.value })}
          />

          <div className="pt-2 flex justify-end gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setHandoverModalOpen(false)}
              disabled={actionLoading}
            >
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit" loading={actionLoading}>
              Execute Operational Handover
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
