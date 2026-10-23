import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShieldCheck,
  AlertCircle,
  Clock,
  FileText,
  Upload,
  Eye,
  CheckCircle2,
  X,
  Building2,
  IdCard,
  RefreshCw,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { api } from '../../services/api.js';
import { Button } from '../common/Button.jsx';
import { Modal } from '../common/Modal.jsx';

export function VerificationStatusCard({ compact = false }) {
  const { user, refreshUser } = useAuth();
  const [docModalOpen, setDocModalOpen] = useState(false);
  const [docBlobUrl, setDocBlobUrl] = useState(null);
  const [docType, setDocType] = useState('');
  const [docLoading, setDocLoading] = useState(false);
  const [docError, setDocError] = useState('');

  // Resubmit modal
  const [resubmitModalOpen, setResubmitModalOpen] = useState(false);
  const [resubmitCollegeName, setResubmitCollegeName] = useState(user?.collegeName || '');
  const [resubmitCollegeId, setResubmitCollegeId] = useState(user?.collegeId || '');
  const [selectedFile, setSelectedFile] = useState(null);
  const [filePreview, setFilePreview] = useState(null);
  const [resubmitting, setResubmitting] = useState(false);
  const [resubmitError, setResubmitError] = useState('');
  const [resubmitSuccess, setResubmitSuccess] = useState('');

  const status = user?.verificationStatus || (user?.isVerified ? 'APPROVED' : 'PENDING');
  const isApproved = status === 'APPROVED';
  const isPending = status === 'PENDING';
  const isRejected = status === 'REJECTED';

  const handleOpenDocPreview = async () => {
    setDocLoading(true);
    setDocError('');
    setDocModalOpen(true);
    try {
      const token = localStorage.getItem('skillswap_token');
      const response = await fetch('/api/profile/verification-document', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Verification document could not be retrieved.');
      }

      const contentType = response.headers.get('content-type') || '';
      setDocType(contentType);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      setDocBlobUrl(url);
    } catch (err) {
      setDocError(err.message || 'Failed to load document preview.');
    } finally {
      setDocLoading(false);
    }
  };

  const handleCloseDocModal = () => {
    setDocModalOpen(false);
    if (docBlobUrl) {
      URL.revokeObjectURL(docBlobUrl);
      setDocBlobUrl(null);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(file.type)) {
      setResubmitError('Please select a valid image (JPEG, PNG, WebP) or PDF file.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setResubmitError('Document file size must be less than 5 MB.');
      return;
    }

    setResubmitError('');
    setSelectedFile(file);

    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onloadend = () => setFilePreview(reader.result);
      reader.readAsDataURL(file);
    } else {
      setFilePreview('PDF_FILE');
    }
  };

  const handleResubmit = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      setResubmitError('Please select a student ID or enrollment document file.');
      return;
    }

    setResubmitting(true);
    setResubmitError('');
    setResubmitSuccess('');

    try {
      const formData = new FormData();
      formData.append('document', selectedFile);
      if (resubmitCollegeName) formData.append('collegeName', resubmitCollegeName);
      if (resubmitCollegeId) formData.append('collegeId', resubmitCollegeId);

      await api.postFormData('/profile/verification-document', formData);
      setResubmitSuccess('Verification application resubmitted! Status is now Pending Review.');
      await refreshUser();
      setTimeout(() => {
        setResubmitModalOpen(false);
        setSelectedFile(null);
        setFilePreview(null);
        setResubmitSuccess('');
      }, 1500);
    } catch (err) {
      setResubmitError(err.message || 'Failed to submit document. Please try again.');
    } finally {
      setResubmitting(false);
    }
  };

  // Compact Mode (for banners atop dashboard/layout)
  if (compact) {
    if (isApproved) return null;

    return (
      <div className="mb-6">
        {isPending && (
          <div className="p-4 rounded-2xl bg-amber-500/10 dark:bg-amber-500/15 border border-amber-500/30 text-amber-900 dark:text-amber-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-sm backdrop-blur-md">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400 shrink-0">
                <Clock className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-amber-900 dark:text-amber-100 flex items-center gap-2">
                  College Verification Pending Review
                  <span className="text-[10px] uppercase tracking-wider font-extrabold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-300">
                    Pending
                  </span>
                </h4>
                <p className="text-xs text-amber-800/80 dark:text-amber-300/80 mt-0.5 leading-relaxed">
                  Your student enrollment is undergoing manual administrator review. Community requests and messaging unlock immediately once approved.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
              <Button
                variant="secondary"
                size="sm"
                onClick={handleOpenDocPreview}
                className="!text-xs !py-1.5 !px-3 rounded-xl border-amber-300 dark:border-amber-500/30 bg-white/70 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 hover:bg-white dark:hover:bg-amber-950/60"
              >
                <Eye className="w-3.5 h-3.5 mr-1" />
                View ID Card
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => setResubmitModalOpen(true)}
                className="!text-xs !py-1.5 !px-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white shadow-xs"
              >
                <RefreshCw className="w-3.5 h-3.5 mr-1" />
                Update Document
              </Button>
            </div>
          </div>
        )}

        {isRejected && (
          <div className="p-4 rounded-2xl bg-rose-500/10 dark:bg-rose-500/15 border border-rose-500/30 text-rose-900 dark:text-rose-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-sm backdrop-blur-md">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-xl bg-rose-500/20 text-rose-600 dark:text-rose-400 shrink-0">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-rose-900 dark:text-rose-100 flex items-center gap-2">
                  College Verification Needs Attention
                  <span className="text-[10px] uppercase tracking-wider font-extrabold px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-700 dark:text-rose-300">
                    Action Required
                  </span>
                </h4>
                <p className="text-xs text-rose-800/80 dark:text-rose-300/80 mt-0.5">
                  <span className="font-semibold text-rose-900 dark:text-rose-200">Admin Feedback: </span>
                  {user?.verificationNotes || 'Document could not be verified. Please re-upload a clear student ID card.'}
                </p>
              </div>
            </div>

            <Button
              variant="danger"
              size="sm"
              onClick={() => setResubmitModalOpen(true)}
              className="!text-xs !py-1.5 !px-4 rounded-xl shrink-0 self-end sm:self-center shadow-xs"
            >
              <Upload className="w-3.5 h-3.5 mr-1" />
              Resubmit ID Document
            </Button>
          </div>
        )}

        {/* Resubmit Modal */}
        {renderResubmitModal()}
        {/* Preview Modal */}
        {renderPreviewModal()}
      </div>
    );
  }

  // Full Card Mode (for Profile & Hub page)
  return (
    <div className="rounded-3xl bg-white dark:bg-[#0c1222] border border-slate-200 dark:border-white/10 p-6 sm:p-7 shadow-sm dark:shadow-glass space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-white/5">
        <div className="flex items-center gap-3.5">
          <div
            className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border ${
              isApproved
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
                : isPending
                ? 'bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400'
            }`}
          >
            {isApproved ? (
              <ShieldCheck className="w-6 h-6" />
            ) : isPending ? (
              <Clock className="w-6 h-6 animate-pulse" />
            ) : (
              <AlertCircle className="w-6 h-6" />
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">College Enrollment Verification</h3>
              <span
                className={`text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${
                  isApproved
                    ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                    : isPending
                    ? 'bg-amber-500/15 border-amber-500/30 text-amber-700 dark:text-amber-300'
                    : 'bg-rose-500/15 border-rose-500/30 text-rose-700 dark:text-rose-300'
                }`}
              >
                {status}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Manual administrative verification to preserve trusted campus peer learning
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="secondary"
            size="sm"
            onClick={handleOpenDocPreview}
            className="!text-xs rounded-xl"
          >
            <Eye className="w-3.5 h-3.5 mr-1" />
            View Document
          </Button>

          {(!isApproved || isRejected) && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => setResubmitModalOpen(true)}
              className="!text-xs rounded-xl bg-brand-600 hover:bg-brand-500 text-white"
            >
              <Upload className="w-3.5 h-3.5 mr-1" />
              {isRejected ? 'Resubmit Enrollment' : 'Update Document'}
            </Button>
          )}
        </div>
      </div>

      {/* Information Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-white/[0.02] border border-slate-100 dark:border-white/5 text-xs">
        <div>
          <span className="text-slate-400 dark:text-slate-500 block font-medium text-[11px]">College / University</span>
          <p className="font-semibold text-slate-800 dark:text-slate-200 mt-1 flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5 text-slate-400" />
            {user?.collegeName || 'Apex Institute of Technology'}
          </p>
        </div>

        <div>
          <span className="text-slate-400 dark:text-slate-500 block font-medium text-[11px]">Student ID / Roll No.</span>
          <p className="font-semibold text-slate-800 dark:text-slate-200 mt-1 font-mono flex items-center gap-1.5">
            <IdCard className="w-3.5 h-3.5 text-slate-400" />
            {user?.collegeId || 'Not provided'}
          </p>
        </div>

        <div>
          <span className="text-slate-400 dark:text-slate-500 block font-medium text-[11px]">Registered Email</span>
          <p className="font-semibold text-slate-800 dark:text-slate-200 mt-1 truncate">
            {user?.email}
          </p>
        </div>
      </div>

      {/* Dynamic Status Explanations */}
      {isApproved && (
        <div className="p-3.5 rounded-2xl bg-emerald-500/10 dark:bg-emerald-500/15 border border-emerald-500/25 flex items-center gap-3 text-xs text-emerald-800 dark:text-emerald-300">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>Your student enrollment is verified and in good standing. You have full access to exchange requests, direct messaging, and community discussions.</span>
        </div>
      )}

      {isPending && (
        <div className="p-3.5 rounded-2xl bg-amber-500/10 dark:bg-amber-500/15 border border-amber-500/25 flex items-center gap-3 text-xs text-amber-800 dark:text-amber-300">
          <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 animate-pulse" />
          <span>Your enrollment document is in the administrative review queue. Verification usually completes within 1 business day.</span>
        </div>
      )}

      {isRejected && (
        <div className="p-4 rounded-2xl bg-rose-500/10 dark:bg-rose-500/15 border border-rose-500/30 space-y-2 text-xs text-rose-900 dark:text-rose-200">
          <div className="flex items-center gap-2 font-bold text-rose-900 dark:text-rose-100">
            <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
            Application Rejection Notes from Administrator:
          </div>
          <p className="p-3 rounded-xl bg-white/60 dark:bg-black/20 border border-rose-500/20 font-medium">
            {user?.verificationNotes || 'Enrollment evidence could not be confirmed. Please check that your student ID card is clearly legible with current year dates.'}
          </p>
          <p className="text-[11px] text-rose-700 dark:text-rose-300">
            Click "Resubmit Enrollment" above to upload an updated document and resubmit your application for immediate re-evaluation.
          </p>
        </div>
      )}

      {/* Resubmit Modal */}
      {renderResubmitModal()}
      {/* Preview Modal */}
      {renderPreviewModal()}
    </div>
  );

  function renderPreviewModal() {
    return (
      <Modal
        isOpen={docModalOpen}
        onClose={handleCloseDocModal}
        title="Student Verification Document Preview"
      >
        <div className="space-y-4">
          {docLoading && (
            <div className="py-12 flex flex-col items-center justify-center gap-2">
              <RefreshCw className="w-6 h-6 text-brand-500 animate-spin" />
              <p className="text-xs text-slate-500">Loading document securely from private storage...</p>
            </div>
          )}

          {docError && (
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{docError}</span>
            </div>
          )}

          {!docLoading && !docError && docBlobUrl && (
            <div className="rounded-2xl border border-slate-200 dark:border-white/10 overflow-hidden bg-slate-900 flex items-center justify-center min-h-[300px] max-h-[500px]">
              {docType.includes('pdf') ? (
                <div className="p-6 text-center space-y-3 text-white">
                  <FileText className="w-12 h-12 text-rose-400 mx-auto" />
                  <p className="text-sm font-semibold">PDF Enrollment Document</p>
                  <p className="text-xs text-slate-400">PDF documents can be opened in a secure sandboxed tab.</p>
                  <a
                    href={docBlobUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold"
                  >
                    <ExternalLink className="w-4 h-4" />
                    Open PDF in New Tab
                  </a>
                </div>
              ) : (
                <img
                  src={docBlobUrl}
                  alt="Student ID Document"
                  className="max-h-[500px] w-auto object-contain mx-auto"
                />
              )}
            </div>
          )}

          <div className="flex justify-between items-center text-[11px] text-slate-400 pt-2 border-t border-slate-100 dark:border-white/5">
            <span>Served under strict Content-Security-Policy sandbox</span>
            <Button variant="secondary" size="sm" onClick={handleCloseDocModal}>
              Close Preview
            </Button>
          </div>
        </div>
      </Modal>
    );
  }

  function renderResubmitModal() {
    return (
      <Modal
        isOpen={resubmitModalOpen}
        onClose={() => setResubmitModalOpen(false)}
        title={isRejected ? 'Resubmit College Verification' : 'Update Verification Document'}
      >
        <form onSubmit={handleResubmit} className="space-y-4">
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Upload a clear photo or PDF scan of your Student ID card, tuition fee receipt, or registrar enrollment certificate.
          </p>

          {resubmitError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{resubmitError}</span>
            </div>
          )}

          {resubmitSuccess && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-300 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{resubmitSuccess}</span>
            </div>
          )}

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                College / University Name
              </label>
              <input
                type="text"
                value={resubmitCollegeName}
                onChange={(e) => setResubmitCollegeName(e.target.value)}
                placeholder="e.g. Apex Institute of Technology"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-white/10 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Student ID / Enrollment Number
              </label>
              <input
                type="text"
                value={resubmitCollegeId}
                onChange={(e) => setResubmitCollegeId(e.target.value)}
                placeholder="e.g. CS24B012"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-white/10 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Enrollment Document (JPEG, PNG, WebP, PDF) <span className="text-rose-500">*</span>
              </label>
              <div className="p-4 border-2 border-dashed border-slate-300 dark:border-white/15 rounded-2xl text-center space-y-2 hover:border-brand-500 transition-colors">
                <input
                  type="file"
                  id="resubmitDocInput"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  className="hidden"
                  onChange={handleFileChange}
                />
                {filePreview ? (
                  <div className="space-y-2">
                    {filePreview === 'PDF_FILE' ? (
                      <div className="flex items-center justify-center gap-2 text-rose-500 font-semibold text-sm">
                        <FileText className="w-6 h-6" />
                        <span>{selectedFile?.name}</span>
                      </div>
                    ) : (
                      <img
                        src={filePreview}
                        alt="Preview"
                        className="max-h-36 mx-auto rounded-lg object-contain shadow-sm"
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => document.getElementById('resubmitDocInput')?.click()}
                      className="text-xs text-brand-600 dark:text-brand-400 font-semibold hover:underline block mx-auto"
                    >
                      Change Selected File
                    </button>
                  </div>
                ) : (
                  <div
                    onClick={() => document.getElementById('resubmitDocInput')?.click()}
                    className="cursor-pointer space-y-1.5"
                  >
                    <Upload className="w-8 h-8 text-slate-400 mx-auto" />
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Click to choose student ID image or PDF
                    </p>
                    <p className="text-[10px] text-slate-400">Max size 5 MB. Stored privately.</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-white/10">
            <Button
              variant="secondary"
              size="sm"
              type="button"
              onClick={() => setResubmitModalOpen(false)}
              disabled={resubmitting}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              type="submit"
              loading={resubmitting}
              className="bg-brand-600 hover:bg-brand-500 text-white shadow-xs"
            >
              Submit Application
            </Button>
          </div>
        </form>
      </Modal>
    );
  }
}
