import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ShieldAlert, Unlock, AlertCircle } from 'lucide-react';
import { api } from '../../services/api.js';
import { Button } from '../../components/common/Button.jsx';
import { LoadingSpinner } from '../../components/common/LoadingSpinner.jsx';
import { EmptyState } from '../../components/common/EmptyState.jsx';

export function BlockedUsers() {
  const [blocks, setBlocks] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchBlocks = async () => {
    try {
      setLoading(true);
      const res = await api.get('/profile/blocked');
      setBlocks(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBlocks();
  }, []);

  const handleUnblock = async (blockedUserId) => {
    try {
      await api.delete(`/profile/block/${blockedUserId}`);
      fetchBlocks();
    } catch (err) {
      alert(err.message || 'Failed to unblock user.');
    }
  };

  if (loading) return <LoadingSpinner fullPage message="Loading blocked users..." />;

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-16">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">Blocked Users</h1>
        <p className="text-sm text-slate-500 mt-1">
          Students you have blocked will not be able to view your profile, send requests, or chat with you.
        </p>
      </div>

      {blocks.length === 0 ? (
        <EmptyState
          icon={ShieldAlert}
          title="No blocked users"
          description="You haven't blocked any campus accounts."
        />
      ) : (
        <div className="space-y-3">
          {blocks.map((b) => (
            <motion.div
              key={b.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl bg-white border border-slate-200/80 shadow-soft p-4.5 flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-slate-100 text-slate-600 font-bold flex items-center justify-center text-xs">
                  {b.blocked.fullName.charAt(0)}
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">{b.blocked.fullName}</p>
                  <p className="text-xs text-slate-500">
                    {b.blocked.profile?.department || 'Student'}
                  </p>
                </div>
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={() => handleUnblock(b.blocked.id)}
                className="gap-1.5 !rounded-xl"
              >
                <Unlock className="w-3.5 h-3.5" />
                Unblock
              </Button>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
