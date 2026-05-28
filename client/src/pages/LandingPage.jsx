import React from 'react';
import { ArrowRight, MessageSquare, Shield, Video, Zap } from 'lucide-react';
import GlassCard from '../components/GlassCard';
import Button from '../components/Button';

export default function LandingPage({ onGetStarted }) {
  return (
    <div className="min-h-screen relative flex flex-col justify-between overflow-hidden bg-slate-50 dark:bg-dark-bg text-slate-800 dark:text-dark-text transition-colors duration-300">
      
      {/* Background Blobs for Glassmorphism depth */}
      <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] rounded-full bg-blob-green blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[65%] rounded-full bg-blob-indigo blur-[120px] pointer-events-none" />

      {/* Top Navbar */}
      <header className="max-w-7xl w-full mx-auto px-6 py-6 flex items-center justify-between relative z-10">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-brand-green to-brand-teal flex items-center justify-center shadow-lg shadow-brand-green/20">
            <span className="text-white font-extrabold text-xl">Æ</span>
          </div>
          <span className="font-bold text-2xl tracking-tight bg-gradient-to-r from-slate-900 to-slate-700 dark:from-white dark:to-slate-300 bg-clip-text text-transparent">
            AetherChat
          </span>
        </div>
        <button
          onClick={onGetStarted}
          className="text-sm font-semibold hover:text-brand-green transition-colors"
        >
          Sign In
        </button>
      </header>

      {/* Hero Body */}
      <main className="max-w-7xl w-full mx-auto px-6 py-12 flex-grow flex flex-col lg:flex-row items-center justify-between gap-12 relative z-10">
        <div className="flex-1 max-w-xl text-center lg:text-left">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-brand-green/10 border border-brand-green/20 text-brand-green text-xs font-semibold mb-6">
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            Real-Time Calling v1.0 Released
          </div>

          <h1 className="text-5xl md:text-6xl font-extrabold tracking-tight leading-none mb-6">
            Next-Gen Real-Time{' '}
            <span className="bg-gradient-to-r from-brand-green via-brand-teal to-brand-indigo bg-clip-text text-transparent">
              Calling & Chat
            </span>
          </h1>

          <p className="text-lg text-slate-500 dark:text-dark-muted mb-8 leading-relaxed">
            Experience absolute clarity. Beautiful, glassmorphic design meets seamless WebRTC voice and video calling. Connect with anyone, anywhere instantly.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4">
            <Button onClick={onGetStarted} className="w-full sm:w-auto text-base px-8 py-4">
              Get Started <ArrowRight className="w-5 h-5" />
            </Button>
          </div>
        </div>

        <div className="flex-1 w-full max-w-lg lg:max-w-none">
          <GlassCard className="p-8 relative" heavy>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-5 rounded-2xl bg-white/30 dark:bg-dark-bg/35 border border-white/20 dark:border-dark-border/20 flex flex-col gap-3">
                <div className="w-10 h-10 rounded-xl bg-brand-green/10 flex items-center justify-center">
                  <MessageSquare className="w-5 h-5 text-brand-green" />
                </div>
                <h4 className="font-bold text-sm">Instant Messaging</h4>
                <p className="text-xs text-slate-500 dark:text-dark-muted leading-relaxed">
                  Real-time texts, typing states, and read receipts.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-white/30 dark:bg-dark-bg/35 border border-white/20 dark:border-dark-border/20 flex flex-col gap-3">
                <div className="w-10 h-10 rounded-xl bg-brand-indigo/10 flex items-center justify-center">
                  <Video className="w-5 h-5 text-brand-indigo" />
                </div>
                <h4 className="font-bold text-sm">HD Video Calling</h4>
                <p className="text-xs text-slate-500 dark:text-dark-muted leading-relaxed">
                  High-fidelity WebRTC one-to-one video connections.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-white/30 dark:bg-dark-bg/35 border border-white/20 dark:border-dark-border/20 flex flex-col gap-3">
                <div className="w-10 h-10 rounded-xl bg-brand-teal/10 flex items-center justify-center">
                  <Zap className="w-5 h-5 text-brand-teal" />
                </div>
                <h4 className="font-bold text-sm">Ultra-Low Latency</h4>
                <p className="text-xs text-slate-500 dark:text-dark-muted leading-relaxed">
                  Socket.io signaling provides swift handshakes.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-white/30 dark:bg-dark-bg/35 border border-white/20 dark:border-dark-border/20 flex flex-col gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-500/10 flex items-center justify-center">
                  <Shield className="w-5 h-5 text-rose-500" />
                </div>
                <h4 className="font-bold text-sm">Secure & Private</h4>
                <p className="text-xs text-slate-500 dark:text-dark-muted leading-relaxed">
                  JWT user validation secure tokens.
                </p>
              </div>
            </div>
          </GlassCard>
        </div>
      </main>

      {/* Footer */}
      <footer className="py-8 px-6 text-center text-xs text-slate-400 dark:text-dark-muted relative z-10 border-t border-slate-100 dark:border-dark-border/10">
        © 2026 AetherChat. Engineered with native WebRTC & Socket.io.
      </footer>
    </div>
  );
}
