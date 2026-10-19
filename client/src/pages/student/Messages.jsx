import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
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
} from 'lucide-react';
import { api } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useSocket } from '../../context/SocketContext.jsx';
import { Card } from '../../components/common/Card.jsx';
import { Badge } from '../../components/common/Badge.jsx';
import { Button } from '../../components/common/Button.jsx';
import { LoadingSpinner } from '../../components/common/LoadingSpinner.jsx';
import { EmptyState } from '../../components/common/EmptyState.jsx';
import { Modal } from '../../components/common/Modal.jsx';
import { Input, Select, Textarea } from '../../components/common/Input.jsx';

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

      // Auto select first or from URL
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

      // Notify socket that messages in active conversation are read
      if (socket && socket.connected) {
        socket.emit('mark_read', { conversationId: convId });
      }

      // Fetch session detail for this exchange request
      if (msgRes.data.conversation?.exchangeRequestId) {
        try {
          const sessRes = await api.get(`/sessions/exchange/${msgRes.data.conversation.exchangeRequestId}`);
          if (sessRes.data) {
            setSessionDetail(sessRes.data);
            setSessionForm({
              scheduledAt: sessRes.data.scheduledAt ? sessRes.data.scheduledAt.slice(0, 16) : '',
              locationType: sessRes.data.locationType || 'IN_PERSON',
              locationDetails: sessRes.data.locationDetails || '',
              meetingUrl: sessRes.data.meetingUrl || '',
              notes: sessRes.data.notes || '',
            });
          } else {
            setSessionDetail(null);
          }
        } catch {
          setSessionDetail(null);
        }
      }
    } catch (err) {
      console.error('[Messages] Failed to load messages:', err);
      setDeliveryError(err.message || 'Failed to load conversation messages.');
    } finally {
      setLoadingMessages(false);
      setTimeout(scrollToBottom, 100);
    }
  };

  useEffect(() => {
    if (activeConvId) {
      setSearchParams({ conv: activeConvId });
      fetchMessagesAndSession(activeConvId);

      // Join socket room
      if (socket && socket.connected) {
        socket.emit('join_conversation', { conversationId: activeConvId }, (res) => {
          if (!res?.success) {
            setDeliveryError(res?.error || 'Unable to join chat room');
          }
        });
      }
    }

    return () => {
      if (socket && activeConvId) {
        socket.emit('leave_conversation', { conversationId: activeConvId });
      }
    };
  }, [activeConvId, socket]);

  // Reconnection Handling: re-join active room if connection dropped and restored
  useEffect(() => {
    if (!socket || !activeConvId) return;

    const handleReconnect = () => {
      socket.emit('join_conversation', { conversationId: activeConvId });
    };

    socket.on('connect', handleReconnect);
    return () => {
      socket.off('connect', handleReconnect);
    };
  }, [socket, activeConvId]);

  // 3. Socket event listeners for real-time messages & read status
  useEffect(() => {
    if (!socket) return;

    const handleNewMessage = (newMsg) => {
      if (newMsg.conversationId === activeConvId) {
        setMessages((prev) => [...prev, newMsg]);
        setTimeout(scrollToBottom, 50);

        // Mark read immediately since conversation is currently active
        socket.emit('mark_read', { conversationId: activeConvId });
      }
      // Refresh conversation list to update preview and unread counters
      fetchConversations();
    };

    const handleUserTyping = (data) => {
      if (data.conversationId === activeConvId) {
        setPeerTyping(data.userName);
      }
    };

    const handleUserStopTyping = (data) => {
      if (data.conversationId === activeConvId) {
        setPeerTyping(null);
      }
    };

    const handleMessagesRead = (data) => {
      if (data.conversationId === activeConvId) {
        setMessages((prev) =>
          prev.map((m) => (m.senderId === user?.id ? { ...m, isRead: true } : m))
        );
      }
    };

    socket.on('new_message', handleNewMessage);
    socket.on('user_typing', handleUserTyping);
    socket.on('user_stop_typing', handleUserStopTyping);
    socket.on('messages_read', handleMessagesRead);

    return () => {
      socket.off('new_message', handleNewMessage);
      socket.off('user_typing', handleUserTyping);
      socket.off('user_stop_typing', handleUserStopTyping);
      socket.off('messages_read', handleMessagesRead);
    };
  }, [socket, activeConvId, user?.id]);

  // 4. Send Message Handler
  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!messageInput.trim() || !activeConvId) return;

    const content = messageInput.trim();
    setMessageInput('');
    setDeliveryError(null);

    if (socket) {
      socket.emit('stop_typing', { conversationId: activeConvId });
    }

    try {
      if (socket && socket.connected) {
        socket.emit('send_message', { conversationId: activeConvId, content }, (res) => {
          if (!res?.success) {
            setDeliveryError(res?.error || 'Failed to deliver message via real-time channel.');
            // Attempt fallback to REST API
            api
              .post(`/chat/conversations/${activeConvId}/messages`, { content })
              .then((r) => {
                setMessages((prev) => [...prev, r.data]);
                setDeliveryError(null);
                setTimeout(scrollToBottom, 50);
              })
              .catch((err) => {
                setDeliveryError(err.message || 'Delivery error: Message could not be saved.');
              });
          }
        });
      } else {
        const res = await api.post(`/chat/conversations/${activeConvId}/messages`, { content });
        setMessages((prev) => [...prev, res.data]);
        setTimeout(scrollToBottom, 50);
      }
    } catch (err) {
      setDeliveryError(err.message || 'Failed to send message.');
    }
  };

  const handleInputChange = (e) => {
    setMessageInput(e.target.value);
    setDeliveryError(null);
    if (!socket || !activeConvId) return;

    socket.emit('typing', { conversationId: activeConvId });
    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('stop_typing', { conversationId: activeConvId });
    }, 1500);
  };

  // 5. Session Coordination Handlers
  const handleSaveSession = async (e) => {
    e.preventDefault();
    if (!activeConvData?.exchangeRequestId) return;
    setSavingSession(true);

    try {
      const res = await api.post('/sessions', {
        exchangeRequestId: activeConvData.exchangeRequestId,
        scheduledAt: sessionForm.scheduledAt ? new Date(sessionForm.scheduledAt).toISOString() : null,
        locationType: sessionForm.locationType,
        locationDetails: sessionForm.locationDetails,
        meetingUrl: sessionForm.meetingUrl || null,
        notes: sessionForm.notes,
      });

      setSessionDetail(res.data);
      setShowSessionDrawer(false);
      setActionFeedback({ type: 'success', text: 'Meeting proposal saved! Your peer has been notified.' });
      setTimeout(() => setActionFeedback(null), 4000);
    } catch (err) {
      alert(err.message || 'Failed to propose session.');
    } finally {
      setSavingSession(false);
    }
  };

  const handleUpdateSessionStatus = async (status) => {
    if (!sessionDetail) return;
    try {
      const res = await api.patch(`/sessions/${sessionDetail.id}/status`, { status });
      setSessionDetail(res.data);
      setActionFeedback({ type: 'success', text: `Session marked as ${status}.` });
      setTimeout(() => setActionFeedback(null), 4000);
    } catch (err) {
      alert(err.message || 'Failed to update session.');
    }
  };

  // 6. Block & Report Handlers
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
    <div className="h-[calc(100vh-8.5rem)] flex flex-col lg:flex-row gap-4">
      {/* Conversations List (Left Column) */}
      <Card className="w-full lg:w-80 shrink-0 p-3 flex flex-col h-full overflow-hidden">
        <div className="p-2 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">Exchange Conversations</h2>
          <Badge variant="indigo" size="xs">
            {conversations.length} Active
          </Badge>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-50 mt-2">
          {conversations.map((conv) => {
            const isSelected = conv.id === activeConvId;
            return (
              <div
                key={conv.id}
                onClick={() => setActiveConvId(conv.id)}
                className={`p-3 rounded-lg cursor-pointer transition-colors ${
                  isSelected ? 'bg-brand-50/80 border border-brand-200' : 'hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <div className="w-9 h-9 rounded-full bg-brand-100 text-brand-700 font-bold text-xs flex items-center justify-center shrink-0">
                      {conv.peer?.fullName?.charAt(0) || 'P'}
                    </div>
                    {conv.unreadCount > 0 && (
                      <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center border-2 border-white shadow-xs">
                        {conv.unreadCount}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold text-slate-900 truncate">{conv.peer?.fullName}</p>
                      <span className="text-[10px] text-slate-400">
                        {conv.updatedAt
                          ? new Date(conv.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                          : ''}
                      </span>
                    </div>
                    <p className="text-[11px] text-brand-600 font-medium truncate mt-0.5">
                      Swapping {conv.skillWanted?.name}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate mt-0.5">
                      {conv.lastMessage?.content || 'No messages yet'}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Main Chat Panel */}
      <Card className="flex-1 p-0 flex flex-col h-full overflow-hidden border-slate-200 shadow-soft">
        {/* Chat Header */}
        <div className="px-5 py-3.5 border-b border-slate-200/80 bg-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-brand-600 to-violet-500 text-white font-bold flex items-center justify-center">
              {activePeer?.fullName?.charAt(0) || 'P'}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-slate-900">{activePeer?.fullName}</h3>
                <Badge variant={isExchangeCompleted ? 'slate' : 'emerald'} size="xs">
                  {isExchangeCompleted ? 'Completed Swap' : 'Active Swap'}
                </Badge>
              </div>
              <p className="text-xs text-slate-500">
                Learning <span className="font-semibold text-brand-600">{activeSkill?.name}</span> •{' '}
                {activePeer?.profile?.department || 'Apex Student'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowSessionDrawer(!showSessionDrawer)}
              className="gap-1.5 text-xs font-semibold"
            >
              <Calendar className="w-3.5 h-3.5 text-brand-600" />
              {sessionDetail ? 'Session Details' : 'Coordinate Session'}
            </Button>

            {/* Moderation Controls (Report & Block) */}
            <button
              onClick={() => setReportModalOpen(true)}
              title="Report user to campus moderation"
              className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <Flag className="w-4 h-4" />
            </button>

            <button
              onClick={() => setBlockModalOpen(true)}
              title="Block user"
              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-slate-100 rounded-lg transition-colors"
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
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-slate-100 text-slate-800 border-slate-200'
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
          <div className="px-4 py-2 bg-rose-50 border-b border-rose-200 text-xs font-semibold text-rose-800 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
            <span>Messaging is disabled because a block is active between participants.</span>
          </div>
        )}

        {isExchangeCompleted && (
          <div className="px-4 py-2 bg-slate-100/90 border-b border-slate-200 text-xs text-slate-700 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              Exchange completed. Chat history is preserved under campus retention guidelines for your reference and feedback.
            </span>
          </div>
        )}

        {/* Message Thread */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-slate-50/50">
          {loadingMessages ? (
            <LoadingSpinner message="Loading messages..." />
          ) : messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-400">
              <MessageSquare className="w-10 h-10 text-slate-300 mb-2" />
              <p className="text-sm font-semibold text-slate-700">Chat unlocked!</p>
              <p className="text-xs max-w-sm mt-1">
                Say hello to {activePeer?.fullName?.split(' ')[0]} and decide on a convenient time and place to swap skills.
              </p>
            </div>
          ) : (
            messages.map((msg) => {
              const isMine = msg.senderId === user?.id;
              return (
                <div key={msg.id} className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                  <div
                    className={`max-w-[78%] sm:max-w-md px-4 py-2.5 rounded-2xl text-xs sm:text-sm leading-relaxed shadow-xs ${
                      isMine
                        ? 'bg-brand-600 text-white rounded-br-xs'
                        : 'bg-white text-slate-800 border border-slate-200/80 rounded-bl-xs'
                    }`}
                  >
                    <p className="break-words whitespace-pre-wrap">{msg.content}</p>
                  </div>
                  <div className="flex items-center gap-1 text-[10px] text-slate-400 mt-1 px-1">
                    <span>
                      {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    {isMine && (
                      msg.isRead ? (
                        <CheckCheck className="w-3.5 h-3.5 text-brand-600 inline" title="Read" />
                      ) : (
                        <Check className="w-3 h-3 text-slate-400 inline" title="Delivered" />
                      )
                    )}
                  </div>
                </div>
              );
            })
          )}
          {peerTyping && (
            <div className="text-xs text-slate-500 italic flex items-center gap-1.5 animate-pulse">
              <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
              {peerTyping} is typing...
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Delivery Error Feedback */}
        {deliveryError && (
          <div className="px-4 py-2 bg-rose-50 border-t border-rose-200 text-xs text-rose-800 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              {deliveryError}
            </span>
            <button onClick={() => setDeliveryError(null)} className="font-bold text-xs">
              ✕
            </button>
          </div>
        )}

        {/* Chat Input Bar */}
        <form onSubmit={handleSendMessage} className="p-3 bg-white border-t border-slate-200/80 flex items-center gap-2 shrink-0">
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
            className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-600 transition-colors disabled:opacity-50"
          />
          <Button
            type="submit"
            variant="primary"
            size="md"
            disabled={!messageInput.trim() || isBlocked}
            className="gap-1.5 px-4"
          >
            <Send className="w-4 h-4" />
          </Button>
        </form>
      </Card>

      {/* Session Coordination Drawer / Modal */}
      {showSessionDrawer && (
        <div className="fixed inset-0 z-50 overflow-hidden flex justify-end">
          <div className="fixed inset-0 bg-slate-900/30 backdrop-blur-xs" onClick={() => setShowSessionDrawer(false)} />
          <div className="relative w-full max-w-md bg-white shadow-2xl h-full p-6 overflow-y-auto space-y-6 z-10 border-l border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Calendar className="w-5 h-5 text-brand-600" />
                Session Coordination
              </h3>
              <button onClick={() => setShowSessionDrawer(false)} className="text-slate-400 hover:text-slate-600">
                ✕
              </button>
            </div>

            {sessionDetail && (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-500">Current Status:</span>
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
                    <span className="font-semibold text-slate-500 block">Agreed Date & Time:</span>
                    <p className="font-bold text-slate-900 mt-0.5">
                      {new Date(sessionDetail.scheduledAt).toLocaleString([], {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </p>
                  </div>
                )}

                <div>
                  <span className="font-semibold text-slate-500 block">Location / Meeting:</span>
                  <p className="text-slate-800 mt-0.5">
                    {sessionDetail.locationType === 'IN_PERSON' ? '📍 ' : '🔗 '}
                    {sessionDetail.locationDetails || sessionDetail.meetingUrl || 'To be decided'}
                  </p>
                </div>

                {sessionDetail.status === 'PROPOSED' && (
                  <div className="pt-2 flex gap-2">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleUpdateSessionStatus('CONFIRMED')}
                      className="w-full"
                    >
                      Confirm Agreement
                    </Button>
                  </div>
                )}
              </div>
            )}

            {/* Propose or Reschedule Form */}
            <form onSubmit={handleSaveSession} className="space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                {sessionDetail ? 'Reschedule / Update Details' : 'Propose Meeting Details'}
              </h4>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Proposed Date & Time
                </label>
                <input
                  type="datetime-local"
                  value={sessionForm.scheduledAt}
                  onChange={(e) => setSessionForm({ ...sessionForm, scheduledAt: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs text-slate-900 bg-white"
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

              <Button type="submit" variant="primary" loading={savingSession} className="w-full">
                {sessionDetail ? 'Update Session Proposal' : 'Send Session Proposal'}
              </Button>
            </form>
          </div>
        </div>
      )}

      {/* Block User Confirmation Modal */}
      <Modal isOpen={blockModalOpen} onClose={() => setBlockModalOpen(false)} title="Block Student">
        <div className="space-y-4">
          <p className="text-xs text-slate-600 leading-relaxed">
            Are you sure you want to block <span className="font-bold">{activePeer?.fullName}</span>?
            They will not be able to message you or send you skill exchange requests.
          </p>
          <div className="pt-2 flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => setBlockModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" size="sm" loading={submittingBlock} onClick={handleBlockUser}>
              Block Student
            </Button>
          </div>
        </div>
      </Modal>

      {/* Report User Modal */}
      <Modal isOpen={reportModalOpen} onClose={() => setReportModalOpen(false)} title="Report Student to Campus Administration">
        <form onSubmit={handleSubmitReport} className="space-y-4">
          <p className="text-xs text-slate-600">
            Submit a confidential report regarding <span className="font-bold">{activePeer?.fullName}</span>. Campus administrators will inspect exchange messages and take appropriate honor code action.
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

          <div className="pt-2 flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => setReportModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit" loading={submittingReport}>
              Submit Report
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
