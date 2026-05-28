import React from 'react';
import { Phone, Video, X, Check } from 'lucide-react';
import { useSocket } from '../context/SocketContext';
import GlassCard from './GlassCard';
import Avatar from './Avatar';

export default function IncomingCallNotification() {
  const { callState, callType, callPartner, acceptCall, rejectCall } = useSocket();

  if (callState !== 'ringing_in' || !callPartner) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 dark:bg-black/80 backdrop-blur-md">
      <GlassCard className="w-full max-w-sm p-8 text-center animate-bounce-slow" heavy>
        <div className="relative inline-block mb-6">
          <div className="absolute inset-0 rounded-full bg-brand-green/20 animate-ping" />
          <Avatar src={callPartner.avatar} name={callPartner.username} size="xl" />
        </div>

        <h3 className="text-2xl font-bold text-slate-800 dark:text-white mb-1">
          {callPartner.username}
        </h3>
        <p className="text-sm font-semibold text-slate-500 dark:text-dark-muted mb-8 flex items-center justify-center gap-2">
          {callType === 'video' ? (
            <>
              <Video className="w-4 h-4 text-brand-indigo" />
              Incoming Video Call...
            </>
          ) : (
            <>
              <Phone className="w-4 h-4 text-brand-green" />
              Incoming Voice Call...
            </>
          )}
        </p>

        <div className="flex items-center justify-center gap-6">
          {/* Reject button */}
          <button
            onClick={rejectCall}
            className="w-14 h-14 rounded-full bg-rose-500 hover:bg-rose-600 text-white flex items-center justify-center shadow-lg shadow-rose-500/20 active:scale-90 transition-all duration-300"
            title="Decline Call"
          >
            <X className="w-6 h-6" />
          </button>

          {/* Accept button */}
          <button
            onClick={acceptCall}
            className="w-16 h-16 rounded-full bg-brand-green hover:bg-emerald-600 text-white flex items-center justify-center shadow-lg shadow-emerald-500/30 active:scale-90 transition-all duration-300 animate-pulse"
            title="Accept Call"
          >
            {callType === 'video' ? (
              <Video className="w-6 h-6 animate-pulse" />
            ) : (
              <Phone className="w-6 h-6 animate-pulse" />
            )}
          </button>
        </div>
      </GlassCard>
    </div>
  );
}
