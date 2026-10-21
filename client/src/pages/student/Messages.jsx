import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MessageSquare,
  Send,
  Calendar,
  MapPin,
  Link as LinkIcon,
  CheckCircle2,
  Clock,
  Sparkles,
  Info,
  ChevronRight,
  AlertCircle,
  Repeat,
  ShieldAlert,
  UserX,
  Flag,
  MoreVertical,
  Check,
  CheckCheck,
  X,
  Phone,
  Video,
} from 'lucide-react';
import { api } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useSocket } from '../../context/SocketContext.jsx';
import { Badge } from '../../components/common/Badge.jsx';
import { Button } from '../../components/common/Button.jsx';
import { LoadingSpinner } from '../../components/common/LoadingSpinner.jsx';
import { EmptyState } from '../../components/common/EmptyState.jsx';
import { Modal } from '../../components/common/Modal.jsx';
import { Input, Select, Textarea } from '../../components/common/Input.jsx';
import { CallModal } from '../../components/chat/CallModal.jsx';

export function Messages() {
  const { user } = useAuth();
  const { socket, connected } = useSocket();
  const [searchParams, setSearchParams] = useSearchParams();

  const [conversations, setConversations] = useState([]);
  const [activeConvId, setActiveConvId] = useState(searchParams.get('conv') || null);
  const [activeConvData, setActiveConvData] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messageInput, setMessageInput] = useState('');
  const [loadingConvs, setLoadingConvs] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [peerTyping, setPeerTyping] = useState(null);
  const [deliveryError, setDeliveryError] = useState(null);

  // Session coordination state
  const [sessionDetail, setSessionDetail] = useState(null);
  const [showSessionDrawer, setShowSessionDrawer] = useState(false);
  const [sessionForm, setSessionForm] = useState({
    scheduledAt: '',
    locationType: 'IN_PERSON',
    locationDetails: 'Campus Central Library, Study Room 3B',
    meetingUrl: '',
    notes: '',
  });
  const [savingSession, setSavingSession] = useState(false);

  // Block & Report Modal states
  const [blockModalOpen, setBlockModalOpen] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Inappropriate communication');
  const [reportDetails, setReportDetails] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);
  const [submittingBlock, setSubmittingBlock] = useState(false);
  const [actionFeedback, setActionFeedback] = useState(null);

  // WebRTC Audio/Video Calling State
  const [callModalOpen, setCallModalOpen] = useState(false);
  const [callIsVideo, setCallIsVideo] = useState(false);
  const [callIsInitiator, setCallIsInitiator] = useState(true);
  const [incomingCallData, setIncomingCallData] = useState(null);

  const handleStartCall = (isVideoCall) => {
    if (!activePeer?.id) return;
    setCallIsVideo(isVideoCall);
    setCallIsInitiator(true);
    setIncomingCallData(null);
    setCallModalOpen(true);
  };

  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // 1. Fetch conversations list
  const fetchConversations = async () => {
    try {
      setLoadingConvs(true);
      const res = await api.get('/chat/conversations');
      const convList = res.data || [];
      setConversations(convList);

      const currentParam = searchParams.get('conv');
      if (currentParam && convList.some((c) => c.id === currentParam)) {
        setActiveConvId(currentParam);
      } else if (convList.length > 0 && !activeConvId) {
        setActiveConvId(convList[0].id);
      }
    } catch (err) {
      console.error('[Messages] Failed to load conversations:', err);
    } finally {
      setLoadingConvs(false);
    }
  };

  useEffect(() => {
    fetchConversations();
  }, []);

  // 2. Fetch active conversation messages & session details
  const fetchMessagesAndSession = async (convId) => {
    if (!convId) return;
    try {
      setLoadingMessages(true);
      setDeliveryError(null);
      const msgRes = await api.get(`/chat/conversations/${convId}/messages`);

      setActiveConvData(msgRes.data.conversation);
      setMessages(msgRes.data.messages || []);

      if (socket && socket.connected) {
        socket.emit('mark_read', { conversationId: convId });
      }

      if (msgRes.data.conversation?.exchangeRequestId) {
        try {
          const sessRes = await api.get(`/sessions/exchange/${msgRes.data.conversation.exchangeRequestId}`);
          if (sessRes.data) {
            setSessionDetail(sessRes.data);
            setSessionForm({
              scheduledAt: sessRes.data.scheduledAt ? new Date(sessRes.data.scheduledAt).toISOString().slice(0, 16) : '',
              locationType: sessRes.data.locationType || 'IN_PERSON',
              locationDetails: sessRes.data.locationDetails || 'Campus Central Library, Study Room 3B',
              meetingUrl: sessRes.data.meetingUrl || '',
              notes: sessRes.data.notes || '',
            });
          }
        } catch (sessErr) {
          setSessionDetail(null);
        }
      }
    } catch (err) {
      console.error('[Messages] Failed to fetch thread:', err);
    } finally {
      setLoadingMessages(false);
    }
  };

  useEffect(() => {
    if (activeConvId) {
      fetchMessagesAndSession(activeConvId);
      if (socket && socket.connected) {
        socket.emit('join_conversation', { conversationId: activeConvId });
      }
    }
    return () => {
      if (socket && socket.connected && activeConvId) {
        socket.emit('leave_conversation', { conversationId: activeConvId });
      }
    };
  }, [activeConvId, socket, connected]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // 3. Socket event listeners
  useEffect(() => {
    if (!socket) return;

    const handleNewMessage = (newMsg) => {
      if (newMsg.conversationId === activeConvId) {
        setMessages((prev) => [...prev, newMsg]);
        socket.emit('mark_read', { conversationId: activeConvId });
      }
      setConversations((prev) =>
        prev.map((c) =>
          c.id === newMsg.conversationId
            ? { ...c, lastMessage: newMsg, updatedAt: newMsg.createdAt }
            : c
        )
      );
    };

    const handleTyping = ({ conversationId, userName }) => {
      if (conversationId === activeConvId && userName !== user?.fullName) {
        setPeerTyping(userName);
        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = setTimeout(() => setPeerTyping(null), 2500);
      }
    };

    const handleIncomingCall = (data) => {
      setIncomingCallData(data);
      setCallIsVideo(data.isVideo);
      setCallIsInitiator(false);
      setCallModalOpen(true);
    };

    socket.on('new_message', handleNewMessage);
    socket.on('user_typing', handleTyping);
    socket.on('incoming_call', handleIncomingCall);

    return () => {
      socket.off('new_message', handleNewMessage);
      socket.off('user_typing', handleTyping);
      socket.off('incoming_call', handleIncomingCall);
    };
  }, [socket, activeConvId, user]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!messageInput.trim() || !activeConvId) return;

    const content = messageInput.trim();
    setMessageInput('');

    try {
      const res = await api.post(`/chat/conversations/${activeConvId}/messages`, { content });
      setMessages((prev) => [...prev, res.data]);
      setDeliveryError(null);
    } catch (err) {
      setDeliveryError(err.message || 'Failed to send message');
    }
  };

  const handleInputChange = (e) => {
    setMessageInput(e.target.value);
    if (socket && socket.connected && activeConvId) {
      socket.emit('typing', { conversationId: activeConvId, userName: user?.fullName });
    }
  };

  const handleSaveSession = async (e) => {
    e.preventDefault();
    if (!activeConvData?.exchangeRequestId) return;
    setSavingSession(true);

    try {
      const res = await api.post('/sessions', {
        exchangeRequestId: activeConvData.exchangeRequestId,
        ...sessionForm,
      });
      setSessionDetail(res.data);
      setShowSessionDrawer(false);
      setActionFeedback({ type: 'success', text: 'Session coordination details updated and shared with peer!' });
      setTimeout(() => setActionFeedback(null), 4000);
    } catch (err) {
      alert(err.message || 'Failed to coordinate session.');
    } finally {
      setSavingSession(false);
    }
  };

  const handleUpdateSessionStatus = async (newStatus) => {
    if (!sessionDetail?.id) return;
    try {
      const res = await api.put(`/sessions/${sessionDetail.id}`, { status: newStatus });
      setSessionDetail(res.data);
      setActionFeedback({ type: 'success', text: `Session marked as ${newStatus}` });
      setTimeout(() => setActionFeedback(null), 4000);
    } catch (err) {
      alert(err.message || 'Failed to update session status.');
    }
  };

  const handleBlockUser = async () => {
    const peerId = activePeer?.id;
    if (!peerId) return;
    setSubmittingBlock(true);

    try {
      await api.post(`/profile/block/${peerId}`);
      setBlockModalOpen(false);
      setActiveConvData((prev) => (prev ? { ...prev, isBlocked: true } : prev));
      setActionFeedback({ type: 'info', text: 'Student blocked. Direct messaging has been closed.' });
      fetchConversations();
    } catch (err) {
      alert(err.message || 'Failed to block student.');
    } finally {
      setSubmittingBlock(false);
    }
  };

  const handleSubmitReport = async (e) => {
    e.preventDefault();
    const peerId = activePeer?.id;
    if (!peerId) return;
    setSubmittingReport(true);

    try {
      await api.post('/profile/report', {
        reportedUserId: peerId,
        reason: reportReason,
        details: reportDetails,
      });
      setReportModalOpen(false);
      setReportDetails('');
      setActionFeedback({
        type: 'success',
        text: 'Report submitted to campus moderation. Our team will review the chat history.',
      });
      setTimeout(() => setActionFeedback(null), 5000);
    } catch (err) {
      alert(err.message || 'Failed to submit report.');
    } finally {
      setSubmittingReport(false);
    }
  };

  if (loadingConvs) return <LoadingSpinner fullPage message="Connecting to secure campus chat..." />;

  if (conversations.length === 0) {
    return (
      <EmptyState
        icon={MessageSquare}
        title="No active conversations"
        description="Private real-time chat unlocks automatically once an exchange request is accepted by both participants."
        actionLabel="Explore Skills"
        onAction={() => (window.location.href = '/student/discover')}
      />
    );
  }

  const activePeer = activeConvData?.peer || conversations.find((c) => c.id === activeConvId)?.peer;
  const activeSkill = activeConvData?.skillWanted || conversations.find((c) => c.id === activeConvId)?.skillWanted;
  const isExchangeCompleted = activeConvData?.exchangeStatus === 'COMPLETED';
  const isBlocked = activeConvData?.isBlocked;

  return (
    <div className="h-[calc(100vh-8.5rem)] flex flex-col lg:flex-row gap-4 pb-2 text-slate-900 dark:text-slate-100 animate-fade-in">
      {/* Conversations List (Left Column) */}
      <div className="w-full lg:w-80 shrink-0 rounded-3xl bg-white/90 dark:bg-[#0c1222]/90 border border-slate-200/80 dark:border-slate-800/80 shadow-soft dark:shadow-glass backdrop-blur-xl p-3.5 flex flex-col h-full overflow-hidden">
        <div className="p-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white font-display">Conversations</h2>
            {connected && (
              <span className="flex h-2 w-2 relative" title="Real-time connected">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
            )}
          </div>
          <Badge variant="indigo" size="xs" className="border-indigo-500/30 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300">
            {conversations.length} Active
          </Badge>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-200/60 dark:divide-slate-800/60 mt-2 space-y-1">
          {conversations.map((conv) => {
            const isSelected = conv.id === activeConvId;
            return (
              <div
                key={conv.id}
                onClick={() => setActiveConvId(conv.id)}
                className={`p-3 rounded-2xl cursor-pointer transition-all ${
                  isSelected
                    ? 'bg-brand-500/15 border border-brand-500/30 shadow-sm'
                    : 'hover:bg-slate-100 dark:hover:bg-slate-900 border border-transparent'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-brand-600 to-indigo-600 text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-sm">
                      {conv.peer?.fullName?.charAt(0) || 'P'}
                    </div>
                    {conv.unreadCount > 0 && (
                      <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center border-2 border-white dark:border-slate-900 shadow-xs">
                        {conv.unreadCount}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{conv.peer?.fullName}</p>
                      <span className="text-[10px] text-slate-500">
                        {conv.updatedAt
                          ? new Date(conv.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                          : ''}
                      </span>
                    </div>
                    <p className="text-[11px] text-brand-600 dark:text-brand-400 font-medium truncate mt-0.5">
                      Swapping {conv.skillWanted?.name}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {conv.lastMessage?.content || 'No messages yet'}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Chat Panel */}
      <div className="flex-1 rounded-3xl bg-white/90 dark:bg-[#0c1222]/90 border border-slate-200/80 dark:border-slate-800/80 shadow-soft dark:shadow-glass backdrop-blur-xl flex flex-col h-full overflow-hidden">
        {/* Chat Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#080d1a]/80 backdrop-blur-md flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            {activePeer?.avatarUrl ? (
              <img
                src={activePeer.avatarUrl}
                alt={activePeer?.fullName}
                className="w-10 h-10 rounded-2xl object-cover ring-2 ring-slate-200 dark:ring-slate-800 shadow-md shrink-0"
                onError={(e) => {
                  e.target.style.display = 'none';
                  if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                }}
              />
            ) : null}
            <div className={`w-10 h-10 rounded-2xl bg-gradient-to-tr from-brand-600 via-indigo-600 to-violet-600 text-white font-bold items-center justify-center shadow-md shadow-brand-500/20 shrink-0 ${activePeer?.avatarUrl ? 'hidden' : 'flex'}`}>
              {activePeer?.fullName?.charAt(0) || 'P'}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">{activePeer?.fullName}</h3>
                <Badge variant={isExchangeCompleted ? 'slate' : 'emerald'} size="xs" className={isExchangeCompleted ? 'border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300' : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'}>
                  {isExchangeCompleted ? 'Completed Swap' : 'Active Swap'}
                </Badge>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Learning <span className="font-semibold text-brand-600 dark:text-brand-400">{activeSkill?.name}</span> •{' '}
                {activePeer?.profile?.department || 'Apex Student'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Audio Call Button */}
            <button
              onClick={() => handleStartCall(false)}
              disabled={isBlocked || isExchangeCompleted}
              title="Voice Call"
              className="p-2 sm:px-3 sm:py-2 text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 rounded-xl transition-all flex items-center gap-1.5 text-xs font-bold disabled:opacity-40 active:scale-95 shadow-sm"
            >
              <Phone className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Call</span>
            </button>

            {/* Video Call Button */}
            <button
              onClick={() => handleStartCall(true)}
              disabled={isBlocked || isExchangeCompleted}
              title="Video Call"
              className="p-2 sm:px-3 sm:py-2 text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/30 rounded-xl transition-all flex items-center gap-1.5 text-xs font-bold disabled:opacity-40 active:scale-95 shadow-sm"
            >
              <Video className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Video</span>
            </button>

            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowSessionDrawer(!showSessionDrawer)}
              className="gap-1.5 text-xs font-semibold !rounded-xl border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
            >
              <Calendar className="w-3.5 h-3.5 text-brand-500" />
              <span className="hidden md:inline">{sessionDetail ? 'Session' : 'Coordinate'}</span>
            </Button>

            {/* Moderation Controls (Report & Block) */}
            <button
              onClick={() => setReportModalOpen(true)}
              title="Report user to campus moderation"
              className="p-2 text-slate-500 dark:text-slate-400 hover:text-amber-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
            >
              <Flag className="w-4 h-4" />
            </button>

            <button
              onClick={() => setBlockModalOpen(true)}
              title="Block user"
              className="p-2 text-slate-500 dark:text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
            >
              <UserX className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Global Action Banner if active */}
        {actionFeedback && (
          <div
            className={`px-4 py-2 text-xs font-medium border-b flex items-center justify-between ${
              actionFeedback.type === 'success'
                ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                : 'bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
            }`}
          >
            <span>{actionFeedback.text}</span>
            <button onClick={() => setActionFeedback(null)} className="text-xs font-bold">
              ✕
            </button>
          </div>
        )}

        {/* Retention / Block notice banners */}
        {isBlocked && (
          <div className="px-4 py-2 bg-rose-500/10 border-b border-rose-500/30 text-xs font-semibold text-rose-700 dark:text-rose-300 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-500 shrink-0" />
            <span>Messaging is disabled because a block is active between participants.</span>
          </div>
        )}

        {isExchangeCompleted && (
          <div className="px-4 py-2 bg-slate-100/90 dark:bg-slate-900/90 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>
              Exchange completed. Chat history is preserved under campus retention guidelines for your reference and feedback.
            </span>
          </div>
        )}

        {/* Message Thread */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-slate-50/50 dark:bg-[#080d1a]/50">
          {loadingMessages ? (
            <LoadingSpinner message="Loading messages..." />
          ) : messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-500">
              <div className="w-12 h-12 rounded-2xl bg-brand-500/15 text-brand-500 flex items-center justify-center mb-3 border border-brand-500/25">
                <MessageSquare className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">Chat unlocked!</p>
              <p className="text-xs max-w-sm mt-1 text-slate-500 dark:text-slate-400 leading-relaxed">
                Say hello to {activePeer?.fullName?.split(' ')[0]} and decide on a convenient time and place to swap skills.
              </p>
            </div>
          ) : (
            messages.map((msg) => {
              const isMine = msg.senderId === user?.id;
              const senderAvatar = isMine ? user?.profile?.avatarUrl : activePeer?.avatarUrl;
              const senderInitial = isMine ? user?.fullName?.charAt(0) : activePeer?.fullName?.charAt(0);

              return (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.18, ease: 'easeOut' }}
                  className={`flex items-end gap-2 ${isMine ? 'justify-end' : 'justify-start'}`}
                >
                  {!isMine && (
                    <div className="shrink-0 mb-1">
                      {senderAvatar ? (
                        <img
                          src={senderAvatar}
                          alt="Peer"
                          className="w-7 h-7 rounded-xl object-cover ring-1 ring-slate-200 dark:ring-slate-800 shadow-sm"
                          onError={(e) => {
                            e.target.style.display = 'none';
                            if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                          }}
                        />
                      ) : null}
                      <div className={`w-7 h-7 rounded-xl bg-gradient-to-tr from-brand-600 to-indigo-600 text-white font-bold text-[10px] items-center justify-center shadow-sm ${senderAvatar ? 'hidden' : 'flex'}`}>
                        {senderInitial || 'P'}
                      </div>
                    </div>
                  )}

                  <div className={`flex flex-col ${isMine ? 'items-end' : 'items-start'} max-w-[80%] sm:max-w-md`}>
                    <div
                      className={`px-4 py-2.5 rounded-2xl text-xs sm:text-sm leading-relaxed shadow-sm ${
                        isMine
                          ? 'bg-gradient-to-r from-brand-600 via-indigo-600 to-indigo-700 text-white rounded-br-xs'
                          : 'bg-white text-slate-800 border border-slate-200 dark:bg-[#0c1222] dark:text-slate-200 dark:border-slate-800 rounded-bl-xs'
                      }`}
                    >
                      <p className="break-words whitespace-pre-wrap">{msg.content}</p>
                    </div>
                    <div className="flex items-center gap-1 text-[10px] text-slate-500 mt-1 px-1">
                      <span>
                        {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      {isMine && (
                        msg.isRead ? (
                          <CheckCheck className="w-3.5 h-3.5 text-brand-500 dark:text-brand-400 inline" title="Read" />
                        ) : (
                          <Check className="w-3 h-3 text-slate-400 dark:text-slate-500 inline" title="Delivered" />
                        )
                      )}
                    </div>
                  </div>

                  {isMine && (
                    <div className="shrink-0 mb-1">
                      {senderAvatar ? (
                        <img
                          src={senderAvatar}
                          alt="Me"
                          className="w-7 h-7 rounded-xl object-cover ring-1 ring-slate-200 dark:ring-slate-800 shadow-sm"
                          onError={(e) => {
                            e.target.style.display = 'none';
                            if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                          }}
                        />
                      ) : null}
                      <div className={`w-7 h-7 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-600 text-white font-bold text-[10px] items-center justify-center shadow-sm ${senderAvatar ? 'hidden' : 'flex'}`}>
                        {senderInitial || 'S'}
                      </div>
                    </div>
                  )}
                </motion.div>
              );
            })
          )}
          {peerTyping && (
            <div className="text-xs text-brand-600 dark:text-brand-400 italic flex items-center gap-1.5 animate-pulse pl-2">
              <span className="w-1.5 h-1.5 rounded-full bg-brand-500" />
              {peerTyping} is typing...
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Delivery Error Feedback */}
        {deliveryError && (
          <div className="px-4 py-2 bg-rose-500/10 border-t border-rose-500/30 text-xs text-rose-700 dark:text-rose-300 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
              {deliveryError}
            </span>
            <button onClick={() => setDeliveryError(null)} className="font-bold text-xs">
              ✕
            </button>
          </div>
        )}

        {/* Chat Input Bar */}
        <form onSubmit={handleSendMessage} className="p-3 bg-slate-50 dark:bg-[#080d1a] border-t border-slate-200 dark:border-slate-800 flex items-center gap-2 shrink-0">
          <input
            type="text"
            value={messageInput}
            onChange={handleInputChange}
            disabled={isBlocked}
            placeholder={
              isBlocked
                ? 'Messaging is blocked between participants'
                : `Message ${activePeer?.fullName?.split(' ')[0] || 'peer'}...`
            }
            className="flex-1 px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 bg-white dark:bg-[#0c1222] focus:bg-white dark:focus:bg-[#0c1222] focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500 transition-colors disabled:opacity-50"
          />
          <Button
            type="submit"
            variant="primary"
            size="md"
            disabled={!messageInput.trim() || isBlocked}
            className="gap-1.5 px-4 !rounded-2xl shadow-lg shadow-brand-500/25"
          >
            <Send className="w-4 h-4" />
          </Button>
        </form>
      </div>

      {/* Session Coordination Drawer / Modal */}
      {showSessionDrawer && (
        <div className="fixed inset-0 z-50 overflow-hidden flex justify-end">
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm transition-opacity" onClick={() => setShowSessionDrawer(false)} />
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="relative w-full max-w-md bg-white dark:bg-[#0c1222] shadow-2xl h-full p-6 sm:p-7 overflow-y-auto space-y-6 z-10 border-l border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
          >
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Calendar className="w-5 h-5 text-brand-500" />
                Session Coordination
              </h3>
              <button
                onClick={() => setShowSessionDrawer(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {sessionDetail && (
              <div className="p-4.5 rounded-2xl bg-slate-50 dark:bg-[#080d1a] border border-slate-200 dark:border-slate-800 text-xs space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-500 dark:text-slate-400">Current Status:</span>
                  <Badge
                    variant={
                      sessionDetail.status === 'CONFIRMED'
                        ? 'emerald'
                        : sessionDetail.status === 'PROPOSED'
                        ? 'amber'
                        : 'slate'
                    }
                  >
                    {sessionDetail.status}
                  </Badge>
                </div>

                {sessionDetail.scheduledAt && (
                  <div>
                    <span className="font-semibold text-slate-500 dark:text-slate-400 block">Agreed Date & Time:</span>
                    <p className="font-bold text-slate-900 dark:text-white mt-0.5 text-sm">
                      {new Date(sessionDetail.scheduledAt).toLocaleString([], {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </p>
                  </div>
                )}

                <div>
                  <span className="font-semibold text-slate-500 dark:text-slate-400 block">Location / Meeting:</span>
                  <p className="text-slate-700 dark:text-slate-300 mt-0.5 leading-relaxed font-medium">
                    {sessionDetail.locationType === 'IN_PERSON' ? '📍 ' : '🔗 '}
                    {sessionDetail.locationDetails || sessionDetail.meetingUrl || 'To be decided'}
                  </p>
                </div>

                {sessionDetail.status === 'PROPOSED' && (
                  <div className="pt-2">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleUpdateSessionStatus('CONFIRMED')}
                      className="w-full !rounded-xl shadow-lg shadow-brand-500/25"
                    >
                      Confirm Agreement
                    </Button>
                  </div>
                )}
              </div>
            )}

            {/* Propose or Reschedule Form */}
            <form onSubmit={handleSaveSession} className="space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {sessionDetail ? 'Reschedule / Update Details' : 'Propose Meeting Details'}
              </h4>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Proposed Date & Time
                </label>
                <input
                  type="datetime-local"
                  value={sessionForm.scheduledAt}
                  onChange={(e) => setSessionForm({ ...sessionForm, scheduledAt: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white bg-slate-50 dark:bg-[#080d1a] focus:outline-none focus:ring-2 focus:ring-brand-500/40"
                />
              </div>

              <Select
                id="locationType"
                label="Meeting Format"
                value={sessionForm.locationType}
                onChange={(e) => setSessionForm({ ...sessionForm, locationType: e.target.value })}
                options={[
                  { value: 'IN_PERSON', label: 'In-Person (Campus Location)' },
                  { value: 'ONLINE', label: 'Online (Agreed Meeting Link)' },
                ]}
              />

              {sessionForm.locationType === 'IN_PERSON' ? (
                <Input
                  id="locationDetails"
                  label="Campus Location"
                  placeholder="e.g. Central Library 2nd Floor, Room 3B"
                  value={sessionForm.locationDetails}
                  onChange={(e) => setSessionForm({ ...sessionForm, locationDetails: e.target.value })}
                />
              ) : (
                <Input
                  id="meetingUrl"
                  label="Online Meeting URL"
                  placeholder="e.g. https://meet.google.com/xyz-abc"
                  value={sessionForm.meetingUrl}
                  onChange={(e) => setSessionForm({ ...sessionForm, meetingUrl: e.target.value })}
                />
              )}

              <Textarea
                id="notes"
                label="Session Agenda & Notes"
                rows={3}
                placeholder="What specific topics will be covered during this swap?"
                value={sessionForm.notes}
                onChange={(e) => setSessionForm({ ...sessionForm, notes: e.target.value })}
              />

              <Button type="submit" variant="primary" loading={savingSession} className="w-full !rounded-xl shadow-lg shadow-brand-500/25">
                {sessionDetail ? 'Update Session Proposal' : 'Send Session Proposal'}
              </Button>
            </form>
          </motion.div>
        </div>
      )}

      {/* Block User Confirmation Modal */}
      <Modal isOpen={blockModalOpen} onClose={() => setBlockModalOpen(false)} title="Block Student">
        <div className="space-y-4">
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Are you sure you want to block <span className="font-bold text-slate-900 dark:text-white">{activePeer?.fullName}</span>?
            They will not be able to message you or send you skill exchange requests.
          </p>
          <div className="pt-2 flex justify-end gap-2.5">
            <Button variant="secondary" size="sm" onClick={() => setBlockModalOpen(false)} className="!rounded-xl border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300">
              Cancel
            </Button>
            <Button variant="danger" size="sm" loading={submittingBlock} onClick={handleBlockUser} className="!rounded-xl shadow-sm">
              Block Student
            </Button>
          </div>
        </div>
      </Modal>

      {/* Report User Modal */}
      <Modal isOpen={reportModalOpen} onClose={() => setReportModalOpen(false)} title="Report Student to Campus Administration">
        <form onSubmit={handleSubmitReport} className="space-y-4">
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Submit a confidential report regarding <span className="font-bold text-slate-900 dark:text-white">{activePeer?.fullName}</span>. Campus administrators will inspect exchange messages and take appropriate honor code action.
          </p>

          <Select
            id="reportReason"
            label="Reason for Report"
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value)}
            options={[
              { value: 'Inappropriate communication', label: 'Inappropriate or harassing communication' },
              { value: 'Spam or commercial offering', label: 'Spam, advertising, or soliciting money' },
              { value: 'No-show / non-cooperation', label: 'Failure to attend scheduled session' },
              { value: 'Other honor code violation', label: 'Other campus honor code violation' },
            ]}
          />

          <Textarea
            id="reportDetails"
            label="Details & Context"
            rows={3}
            value={reportDetails}
            onChange={(e) => setReportDetails(e.target.value)}
            placeholder="Please provide any additional context..."
          />

          <div className="pt-2 flex justify-end gap-2.5">
            <Button variant="secondary" size="sm" onClick={() => setReportModalOpen(false)} className="!rounded-xl border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300">
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit" loading={submittingReport} className="!rounded-xl shadow-lg shadow-brand-500/25">
              Submit Report
            </Button>
          </div>
        </form>
      </Modal>

      {/* WebRTC Audio / Video Call Dialog */}
      <CallModal
        isOpen={callModalOpen}
        isInitiator={callIsInitiator}
        isVideo={callIsVideo}
        peer={activePeer}
        conversationId={activeConvId}
        incomingCallData={incomingCallData}
        socket={socket}
        onClose={() => {
          setCallModalOpen(false);
          setIncomingCallData(null);
        }}
      />
    </div>
  );
}
