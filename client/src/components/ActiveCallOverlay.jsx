import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Video, VideoOff, PhoneOff, User } from 'lucide-react';
import { useSocket } from '../context/SocketContext';
import GlassCard from './GlassCard';
import Avatar from './Avatar';

export default function ActiveCallOverlay() {
  const {
    callState,
    callType,
    callPartner,
    localStream,
    remoteStream,
    isMuted,
    isCameraOff,
    endCall,
    toggleMute,
    toggleCamera
  } = useSocket();

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const [callDuration, setCallDuration] = useState(0);

  // Bind media streams to HTML5 Video elements
  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream, callState]);

  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
  }, [remoteStream, callState]);

  // Handle active call duration timer
  useEffect(() => {
    let timer;
    if (callState === 'active') {
      timer = setInterval(() => {
        setCallDuration((prev) => prev + 1);
      }, 1000);
    } else {
      setCallDuration(0);
    }
    return () => clearInterval(timer);
  }, [callState]);

  if (callState === 'idle' || callState === 'ringing_in') return null;

  const formatTime = (sec) => {
    const m = Math.floor(sec / 60).toString().padStart(2, '0');
    const s = (sec % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  return (
    <div className="fixed inset-0 z-40 bg-slate-950 flex flex-col justify-between text-white select-none">
      
      {/* Top Bar showing Call State */}
      <div className="p-6 flex items-center justify-between bg-gradient-to-b from-black/60 to-transparent absolute top-0 left-0 right-0 z-50">
        <div className="flex items-center gap-3">
          <Avatar src={callPartner?.avatar} name={callPartner?.username} size="sm" />
          <div>
            <h4 className="font-bold text-sm">{callPartner?.username || 'Aether Member'}</h4>
            <p className="text-xs text-slate-300 font-semibold">
              {callState === 'ringing_out' ? 'Ringing...' : `Active Call • ${formatTime(callDuration)}`}
            </p>
          </div>
        </div>
      </div>

      {/* Main Stream Window Area */}
      <div className="relative flex-grow flex items-center justify-center overflow-hidden">
        {callType === 'video' ? (
          // VIDEO CALL SCREEN
          <div className="w-full h-full relative">
            {/* Remote Video Stream (Main screen) */}
            {remoteStream ? (
              <video
                ref={remoteVideoRef}
                autoPlay
                playsInline
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center bg-slate-900">
                <div className="relative mb-4">
                  <div className="absolute inset-0 rounded-full bg-brand-indigo/10 animate-ping" />
                  <Avatar src={callPartner?.avatar} name={callPartner?.username} size="xl" />
                </div>
                <p className="text-sm text-slate-400 font-medium">Waiting for video stream...</p>
              </div>
            )}

            {/* Local Video Stream (Miniature PIP screen) */}
            {localStream && (
              <div className="absolute bottom-24 right-4 w-32 h-44 md:w-40 md:h-56 rounded-2xl overflow-hidden border border-white/20 shadow-2xl z-30 bg-slate-800">
                {isCameraOff ? (
                  <div className="w-full h-full flex items-center justify-center bg-slate-800">
                    <VideoOff className="w-6 h-6 text-slate-500" />
                  </div>
                ) : (
                  <video
                    ref={localVideoRef}
                    autoPlay
                    playsInline
                    muted // CRITICAL: Mutes local feedback so user doesn't hear their own audio
                    className="w-full h-full object-cover transform -scale-x-100" // Mirrors local feed for natural feel
                  />
                )}
              </div>
            )}
          </div>
        ) : (
          // VOICE CALL SCREEN (SIMPLIFIED PREMIUM UI)
          <div className="flex flex-col items-center justify-center text-center p-6 w-full h-full bg-gradient-to-b from-slate-900 to-slate-950">
            <div className="relative mb-6">
              {/* Outer pulsing ring */}
              <div className="absolute -inset-8 rounded-full bg-brand-green/10 animate-ping opacity-60" />
              <div className="absolute -inset-4 rounded-full bg-brand-green/20 animate-pulse" />
              <Avatar src={callPartner?.avatar} name={callPartner?.username} size="xl" />
            </div>
            
            <h2 className="text-3xl font-bold mb-2">{callPartner?.username}</h2>
            <div className="px-4 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs font-semibold text-brand-green">
              {callState === 'ringing_out' ? 'Calling...' : 'Voice Connected'}
            </div>
          </div>
        )}
      </div>

      {/* Control Action Deck (At bottom) */}
      <div className="p-8 flex items-center justify-center gap-6 bg-gradient-to-t from-black/80 to-transparent absolute bottom-0 left-0 right-0 z-50">
        
        {/* Toggle Audio Mute */}
        <button
          onClick={toggleMute}
          className={`w-14 h-14 rounded-full flex items-center justify-center border transition-all duration-300 ${
            isMuted
              ? 'bg-rose-500 border-rose-500 text-white'
              : 'bg-white/10 border-white/20 text-white hover:bg-white/20'
          }`}
          title={isMuted ? 'Unmute Mic' : 'Mute Mic'}
        >
          {isMuted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
        </button>

        {/* End Call Button */}
        <button
          onClick={endCall}
          className="w-16 h-16 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center shadow-lg shadow-rose-600/30 hover:shadow-rose-600/50 hover:scale-105 active:scale-95 transition-all duration-300"
          title="End Call"
        >
          <PhoneOff className="w-7 h-7" />
        </button>

        {/* Toggle Video Camera (Only for video calls) */}
        {callType === 'video' && (
          <button
            onClick={toggleCamera}
            className={`w-14 h-14 rounded-full flex items-center justify-center border transition-all duration-300 ${
              isCameraOff
                ? 'bg-rose-500 border-rose-500 text-white'
                : 'bg-white/10 border-white/20 text-white hover:bg-white/20'
            }`}
            title={isCameraOff ? 'Turn Camera On' : 'Turn Camera Off'}
          >
            {isCameraOff ? <VideoOff className="w-6 h-6" /> : <Video className="w-6 h-6" />}
          </button>
        )}
      </div>
    </div>
  );
}
