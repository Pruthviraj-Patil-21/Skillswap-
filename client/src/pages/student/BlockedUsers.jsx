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
    <div className="max-w-3xl mx-auto space-y-6 pb-16 text-neutral-950">
      {/* Header Banner */}
      <div className="rounded-[28px] sm:rounded-[36px] bg-[#dedad1]/85 backdrop-blur-md border border-black/[0.08] p-6 sm:p-8 shadow-sm">
        <div className="flex items-center gap-2 mb-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black text-white text-[10px] font-bold tracking-wider uppercase">
            <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
            <span>Safety & Privacy</span>
          </span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-neutral-950 font-display">Blocked Users</h1>
        <p className="text-xs sm:text-sm text-neutral-600 mt-1 font-medium">
          Students you have blocked cannot view your profile, send requests, or chat with you.
        </p>
      </div>

      {blocks.length === 0 ? (
        <div className="rounded-[28px] bg-[#dedad1]/85 backdrop-blur-md border border-black/[0.08] p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-white/80 border border-black/10 flex items-center justify-center mx-auto text-neutral-600">
            <ShieldAlert className="w-6 h-6 text-neutral-500" />
          </div>
          <h3 className="text-base font-bold text-neutral-950">No blocked users</h3>
          <p className="text-xs text-neutral-600 max-w-sm mx-auto">
            You haven't blocked any campus accounts. Your exchange network is clear.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {blocks.map((b) => (
            <motion.div
              key={b.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl bg-[#dedad1]/85 backdrop-blur-md border border-black/[0.08] shadow-xs p-4 sm:p-5 flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-black text-white font-bold flex items-center justify-center text-xs shadow-xs">
                  {b.blocked.fullName.charAt(0)}
                </div>
                <div>
                  <p className="text-sm font-bold text-neutral-950">{b.blocked.fullName}</p>
                  <p className="text-xs text-neutral-600 font-medium">
                    {b.blocked.profile?.department || 'Student'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleUnblock(b.blocked.id)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-black/20 hover:border-black text-neutral-900 hover:bg-black hover:text-white transition-all text-xs font-semibold cursor-pointer shadow-2xs"
              >
                <Unlock className="w-3.5 h-3.5" />
                <span>Unblock</span>
              </button>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
