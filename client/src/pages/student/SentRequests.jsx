import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Send, MessageSquare, XCircle, AlertCircle } from 'lucide-react';
import { api } from '../../services/api.js';
import { Card } from '../../components/common/Card.jsx';
import { Badge } from '../../components/common/Badge.jsx';
import { Button } from '../../components/common/Button.jsx';
import { LoadingSpinner } from '../../components/common/LoadingSpinner.jsx';
import { EmptyState } from '../../components/common/EmptyState.jsx';

export function SentRequests() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const fetchRequests = async () => {
    try {
      setLoading(true);
      const res = await api.get('/requests/sent');
      setRequests(res.data || []);
    } catch (err) {
      setError(err.message || 'Failed to load sent requests.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const handleCancel = async (requestId) => {
    if (!window.confirm('Are you sure you want to cancel this pending exchange request?')) return;
    setActionLoading(true);

    try {
      await api.post(`/requests/${requestId}/cancel`);
      fetchRequests();
    } catch (err) {
      alert(err.message || 'Failed to cancel request.');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) return <LoadingSpinner fullPage message="Loading sent requests..." />;

  const getStatusBadge = (status) => {
    switch (status) {
      case 'PENDING':
        return <Badge variant="amber">Awaiting Peer Response</Badge>;
      case 'ACCEPTED':
        return <Badge variant="emerald">Accepted</Badge>;
      case 'DECLINED':
        return <Badge variant="rose">Declined</Badge>;
      case 'CANCELLED':
        return <Badge variant="slate">Cancelled</Badge>;
      case 'COMPLETED':
        return <Badge variant="indigo">Completed</Badge>;
      default:
        return <Badge variant="slate">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Sent Exchange Requests</h1>
        <p className="text-sm text-slate-500 mt-1">Track the status of your skill exchange inquiries</p>
      </div>

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {requests.length === 0 ? (
        <EmptyState
          icon={Send}
          title="No sent requests"
          description="Find interesting skills on campus and send your first exchange request!"
          actionLabel="Discover Skills"
          onAction={() => navigate('/student/discover')}
        />
      ) : (
        <div className="space-y-4">
          {requests.map((req) => (
            <Card key={req.id} className="p-5 space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-brand-100 text-brand-700 font-bold flex items-center justify-center">
                    {req.receiver.fullName.charAt(0)}
                  </div>
                  <div>
                    <Link
                      to={`/student/profile/${req.receiver.id}`}
                      className="text-sm font-bold text-slate-900 hover:text-brand-600 transition-colors"
                    >
                      {req.receiver.fullName}
                    </Link>
                    <p className="text-xs text-slate-500">
                      {req.receiver.profile?.department} • {req.receiver.profile?.year}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {getStatusBadge(req.status)}
                  <span className="text-[11px] text-slate-400">
                    {new Date(req.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>

              {/* Skills Involved */}
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80 text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">You requested to learn:</span>
                  <span className="font-bold text-brand-700 text-sm">{req.skillWanted.name}</span>
                </div>
                {req.skillOffered && (
                  <div className="flex items-center justify-between pt-1 border-t border-slate-200/60">
                    <span className="text-slate-500">You offered in return:</span>
                    <span className="font-bold text-violet-700 text-sm">{req.skillOffered.name}</span>
                  </div>
                )}
              </div>

              {/* Message */}
              {req.message && (
                <div className="text-xs text-slate-700 bg-white p-3 rounded-lg border border-slate-100 italic">
                  "{req.message}"
                </div>
              )}

              {/* Status Reason if declined/cancelled */}
              {req.statusReason && (
                <div className="p-2.5 rounded-lg bg-slate-100 text-xs text-slate-600">
                  <span className="font-semibold block text-[11px]">Note / Reason:</span>
                  {req.statusReason}
                </div>
              )}

              {/* Action Buttons */}
              <div className="pt-2 flex items-center justify-end gap-2">
                {req.status === 'PENDING' && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleCancel(req.id)}
                    disabled={actionLoading}
                    className="text-rose-600 hover:bg-rose-50 hover:text-rose-700 gap-1.5"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    Cancel Request
                  </Button>
                )}

                {req.status === 'ACCEPTED' && req.conversation && (
                  <Link to={`/student/messages?conv=${req.conversation.id}`}>
                    <Button variant="primary" size="sm" className="gap-1.5">
                      <MessageSquare className="w-3.5 h-3.5" />
                      Open Chat
                    </Button>
                  </Link>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
