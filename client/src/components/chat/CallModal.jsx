import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Phone,
  PhoneOff,
  Video,
  VideoOff,
  Mic,
  MicOff,
  Volume2,
  ShieldAlert,
  Loader2,
  User,
  Sparkles,
} from 'lucide-react';

const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

export function CallModal({
  isOpen,
  isInitiator = true,
  isVideo = false,
  peer = {},
  conversationId = '',
  incomingCallData = null,
  socket,
  onClose,
}) {
  const [callState, setCallState] = useState(isInitiator ? 'calling' : 'incoming'); // calling | incoming | connected | ended | error
  const [errorMessage, setErrorMessage] = useState('');
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoDisabled, setIsVideoDisabled] = useState(false);
  const [callDuration, setCallDuration] = useState(0);

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const remoteAudioRef = useRef(null);

  const pcRef = useRef(null);
  const localStreamRef = useRef(null);
  const timerRef = useRef(null);

  const peerId = isInitiator ? peer?.id : incomingCallData?.callerId;
  const peerName = isInitiator ? peer?.fullName : incomingCallData?.callerName;
  const peerAvatar = isInitiator ? peer?.avatarUrl || peer?.profile?.avatarUrl : incomingCallData?.callerAvatar;

  // Cleanup helper
  const endCallCleanup = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }

    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
  };

  // Format seconds to mm:ss
  const formatDuration = (secs) => {
    const mins = Math.floor(secs / 60);
    const remaining = secs % 60;
    return `${String(mins).padStart(2, '0')}:${String(remaining).padStart(2, '0')}`;
  };

  // Initialize WebRTC Peer Connection
  const initPeerConnection = () => {
    const pc = new RTCPeerConnection(ICE_SERVERS);
    pcRef.current = pc;

    pc.onicecandidate = (event) => {
      if (event.candidate && socket) {
        socket.emit('call:ice_candidate', {
          conversationId,
          toUserId: peerId,
          candidate: event.candidate,
        });
      }
    };

    pc.ontrack = (event) => {
      const remoteStream = event.streams[0];
      if (isVideo) {
        if (remoteVideoRef.current) {
          remoteVideoRef.current.srcObject = remoteStream;
        }
      } else {
        if (remoteAudioRef.current) {
          remoteAudioRef.current.srcObject = remoteStream;
        }
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') {
        setCallState('connected');
        if (!timerRef.current) {
          timerRef.current = setInterval(() => {
            setCallDuration((prev) => prev + 1);
          }, 1000);
        }
      } else if (['disconnected', 'failed', 'closed'].includes(pc.connectionState)) {
        handleHangup(false);
      }
    };

    return pc;
  };

  // Get user media stream
  const getMedia = async (withVideo) => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        const err = new Error('SECURE_CONTEXT_REQUIRED');
        err.name = 'SecureContextRequiredError';
        throw err;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: withVideo ? { width: { ideal: 1280 }, height: { ideal: 720 } } : false,
      });
      localStreamRef.current = stream;

      if (withVideo && localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }
      return stream;
    } catch (err) {
      let msg = 'Failed to access camera or microphone.';
      if (err.name === 'SecureContextRequiredError' || err.message === 'SECURE_CONTEXT_REQUIRED') {
        msg = 'Camera & Microphone require a secure context (HTTPS, localhost, or Chrome flag unsafely-treat-insecure-origin-as-secure).';
      } else if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        msg = 'Permission denied. Please allow microphone & camera access in your browser.';
      } else if (err.name === 'NotFoundError') {
        msg = 'No audio or video device was found on your computer.';
      }
      setErrorMessage(msg);
      setCallState('error');
      throw err;
    }
  };

  // Initiator: start call
  const startOutgoingCall = async () => {
    try {
      setCallState('calling');
      const stream = await getMedia(isVideo);
      const pc = initPeerConnection();

      stream.getTracks().forEach((track) => pc.addTrack(track, stream));

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      if (socket) {
        socket.emit(
          'call:initiate',
          {
            conversationId,
            toUserId: peerId,
            isVideo,
            offer,
          },
          (res) => {
            if (!res?.success) {
              setErrorMessage(res?.error || 'Failed to place call');
              setCallState('error');
            }
          }
        );
      }
    } catch (err) {
      console.error('[WebRTC] Call start error:', err);
    }
  };

  // Recipient: accept call
  const handleAcceptCall = async () => {
    try {
      const stream = await getMedia(Boolean(incomingCallData?.isVideo));
      const pc = initPeerConnection();

      stream.getTracks().forEach((track) => pc.addTrack(track, stream));

      if (incomingCallData?.offer) {
        await pc.setRemoteDescription(new RTCSessionDescription(incomingCallData.offer));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);

        if (socket) {
          socket.emit('call:answer', {
            conversationId,
            toUserId: peerId,
            answer,
          });
        }
      }
      setCallState('connected');
      if (!timerRef.current) {
        timerRef.current = setInterval(() => {
          setCallDuration((prev) => prev + 1);
        }, 1000);
      }
    } catch (err) {
      console.error('[WebRTC] Call accept error:', err);
    }
  };

  // Recipient: decline call
  const handleDeclineCall = () => {
    if (socket) {
      socket.emit('call:decline', {
        conversationId,
        toUserId: peerId,
        reason: 'Call declined by user',
      });
    }
    endCallCleanup();
    onClose();
  };

  // Either side: hang up call
  const handleHangup = (notifyPeer = true) => {
    if (notifyPeer && socket) {
      socket.emit('call:end', {
        conversationId,
        toUserId: peerId,
      });
    }
    setCallState('ended');
    endCallCleanup();
    setTimeout(() => {
      onClose();
    }, 1200);
  };

  // Toggle Mute
  const toggleMute = () => {
    if (localStreamRef.current) {
      const audioTrack = localStreamRef.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsMuted(!audioTrack.enabled);
      }
    }
  };

  // Toggle Video
  const toggleVideo = () => {
    if (localStreamRef.current) {
      const videoTrack = localStreamRef.current.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setIsVideoDisabled(!videoTrack.enabled);
      }
    }
  };

  // Socket signaling listeners
  useEffect(() => {
    if (!socket || !isOpen) return;

    const handleCallAnswered = async ({ answer }) => {
      if (pcRef.current && answer) {
        try {
          await pcRef.current.setRemoteDescription(new RTCSessionDescription(answer));
        } catch (e) {
          console.error('[WebRTC] Failed to set remote answer:', e);
        }
      }
    };

    const handleIceCandidate = async ({ candidate }) => {
      if (pcRef.current && candidate) {
        try {
          await pcRef.current.addIceCandidate(new RTCIceCandidate(candidate));
        } catch (e) {
          console.error('[WebRTC] Failed to add ICE candidate:', e);
        }
      }
    };

    const handleCallDeclined = ({ reason }) => {
      setErrorMessage(reason || 'Call was declined');
      setCallState('declined');
      endCallCleanup();
      setTimeout(() => {
        onClose();
      }, 2000);
    };

    const handleCallEnded = () => {
      setCallState('ended');
      endCallCleanup();
      setTimeout(() => {
        onClose();
      }, 1500);
    };

    socket.on('call:answered', handleCallAnswered);
    socket.on('call:ice_candidate', handleIceCandidate);
    socket.on('call:declined', handleCallDeclined);
    socket.on('call:ended', handleCallEnded);

    // If caller initiated, launch call immediately
    if (isInitiator) {
      startOutgoingCall();
    }

    return () => {
      socket.off('call:answered', handleCallAnswered);
      socket.off('call:ice_candidate', handleIceCandidate);
      socket.off('call:declined', handleCallDeclined);
      socket.off('call:ended', handleCallEnded);
      endCallCleanup();
    };
  }, [socket, isOpen]);

  if (!isOpen) return null;

  const effectiveIsVideo = isInitiator ? isVideo : Boolean(incomingCallData?.isVideo);

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-slate-950/85 backdrop-blur-md"
        />

        {/* Call Dialog */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 16 }}
          transition={{ type: 'spring', stiffness: 350, damping: 25 }}
          className="relative z-10 w-full max-w-lg bg-slate-900 border border-white/10 rounded-3xl shadow-2xl overflow-hidden text-white flex flex-col"
        >
          {/* Hidden Remote Audio Element for Voice Calls */}
          <audio ref={remoteAudioRef} autoPlay />

          {/* Video Call Viewport */}
          {effectiveIsVideo && (callState === 'connected' || isInitiator) ? (
            <div className="relative w-full aspect-video bg-black flex items-center justify-center overflow-hidden">
              {/* Remote Video Stream */}
              <video
                ref={remoteVideoRef}
                autoPlay
                playsInline
                className="w-full h-full object-cover"
              />

              {/* Local Video Stream Picture-in-Picture */}
              <div className="absolute bottom-4 right-4 w-28 sm:w-36 aspect-video bg-slate-800 rounded-xl overflow-hidden border-2 border-white/20 shadow-xl">
                <video
                  ref={localVideoRef}
                  autoPlay
                  playsInline
                  muted
                  className={`w-full h-full object-cover ${isVideoDisabled ? 'hidden' : 'block'}`}
                />
                {isVideoDisabled && (
                  <div className="w-full h-full flex items-center justify-center bg-slate-800 text-slate-400 text-xs">
                    <VideoOff className="w-4 h-4" />
                  </div>
                )}
              </div>

              {/* Top Video Overlay Bar */}
              <div className="absolute top-3 left-4 right-4 flex items-center justify-between text-xs bg-slate-900/60 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-white/10">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="font-bold">{peerName}</span>
                </div>
                <span className="font-mono text-emerald-400 font-bold">{formatDuration(callDuration)}</span>
              </div>
            </div>
          ) : (
            /* Audio Call / Calling / Incoming Avatar Centerpiece */
            <div className="py-12 px-6 flex flex-col items-center justify-center text-center space-y-6">
              {/* Peer Avatar & Pulse Rings */}
              <div className="relative">
                {callState === 'calling' && (
                  <>
                    <span className="absolute -inset-4 rounded-full bg-brand-500/20 animate-ping" />
                    <span className="absolute -inset-8 rounded-full bg-indigo-500/10 animate-pulse" />
                  </>
                )}

                <div className="relative w-28 h-28 rounded-full overflow-hidden bg-gradient-to-tr from-brand-600 via-indigo-600 to-violet-600 ring-4 ring-white/10 shadow-xl flex items-center justify-center text-3xl font-extrabold">
                  {peerAvatar ? (
                    <img
                      src={peerAvatar}
                      alt={peerName}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.target.style.display = 'none';
                        if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                      }}
                    />
                  ) : null}
                  <div className={`w-full h-full items-center justify-center ${peerAvatar ? 'hidden' : 'flex'}`}>
                    {peerName?.charAt(0) || 'P'}
                  </div>
                </div>
              </div>

              {/* Status Header */}
              <div className="space-y-1.5">
                <h3 className="text-xl font-extrabold tracking-tight text-white">{peerName}</h3>
                <p className="text-xs uppercase tracking-wider text-slate-400 font-bold">
                  {effectiveIsVideo ? 'Video Call' : 'Voice Call'}
                </p>

                {callState === 'calling' && (
                  <p className="text-xs text-brand-300 animate-pulse font-medium">Ringing peer on campus...</p>
                )}
                {callState === 'incoming' && (
                  <p className="text-xs text-emerald-400 animate-bounce font-medium">Incoming {effectiveIsVideo ? 'Video' : 'Voice'} Call</p>
                )}
                {callState === 'connected' && (
                  <p className="text-sm font-mono text-emerald-400 font-bold">{formatDuration(callDuration)}</p>
                )}
                {callState === 'declined' && (
                  <p className="text-xs text-rose-400 font-medium">{errorMessage || 'Call declined'}</p>
                )}
                {callState === 'ended' && (
                  <p className="text-xs text-slate-400 font-medium">Call ended</p>
                )}
                {callState === 'error' && (
                  <div className="p-3 bg-rose-950/60 border border-rose-500/40 rounded-xl text-xs text-rose-300 flex items-center gap-2 max-w-sm mx-auto">
                    <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>{errorMessage}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Action Control Bar */}
          <div className="p-6 bg-slate-950/70 border-t border-white/5 flex items-center justify-center gap-4">
            {callState === 'incoming' ? (
              /* Incoming Call Actions: Accept or Decline */
              <>
                <button
                  onClick={handleDeclineCall}
                  className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs transition-all shadow-lg shadow-rose-900/30 active:scale-95"
                >
                  <PhoneOff className="w-4 h-4" />
                  Decline
                </button>
                <button
                  onClick={handleAcceptCall}
                  className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition-all shadow-lg shadow-emerald-900/30 active:scale-95"
                >
                  <Phone className="w-4 h-4" />
                  Accept Call
                </button>
              </>
            ) : callState === 'connected' || callState === 'calling' ? (
              /* In-Call Controls */
              <>
                {/* Mute Microphone */}
                <button
                  onClick={toggleMute}
                  title={isMuted ? 'Unmute microphone' : 'Mute microphone'}
                  className={`p-3.5 rounded-2xl transition-all shadow-md active:scale-95 ${
                    isMuted
                      ? 'bg-amber-500/20 border border-amber-500/40 text-amber-400'
                      : 'bg-white/10 hover:bg-white/20 text-white'
                  }`}
                >
                  {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                </button>

                {/* Toggle Camera (If video call) */}
                {effectiveIsVideo && (
                  <button
                    onClick={toggleVideo}
                    title={isVideoDisabled ? 'Turn on camera' : 'Turn off camera'}
                    className={`p-3.5 rounded-2xl transition-all shadow-md active:scale-95 ${
                      isVideoDisabled
                        ? 'bg-amber-500/20 border border-amber-500/40 text-amber-400'
                        : 'bg-white/10 hover:bg-white/20 text-white'
                    }`}
                  >
                    {isVideoDisabled ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />}
                  </button>
                )}

                {/* Hang Up Button */}
                <button
                  onClick={() => handleHangup(true)}
                  title="End call"
                  className="px-6 py-3 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center gap-2 shadow-xl shadow-rose-950/50 transition-all active:scale-95"
                >
                  <PhoneOff className="w-5 h-5" />
                  End Call
                </button>
              </>
            ) : (
              /* Close if error or ended */
              <button
                onClick={onClose}
                className="px-6 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold"
              >
                Close
              </button>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

export default CallModal;
