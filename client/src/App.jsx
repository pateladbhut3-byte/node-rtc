import React, { useState, useEffect } from 'react';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import LandingPage from './pages/LandingPage';
import AuthPage from './pages/AuthPage';
import Dashboard from './pages/Dashboard';
import ProfilePage from './pages/ProfilePage';
import IncomingCallNotification from './components/IncomingCallNotification';
import ActiveCallOverlay from './components/ActiveCallOverlay';
import GlassCard from './components/GlassCard';

function MainAppContent() {
  const { user, loading } = useAuth();
  const [currentPage, setCurrentPage] = useState('landing');

  // Route syncing with authentication state
  useEffect(() => {
    if (user) {
      setCurrentPage('dashboard');
    } else {
      if (currentPage !== 'auth') {
        setCurrentPage('landing');
      }
    }
  }, [user]);

  if (loading) {
    return (
      <div className="h-screen flex flex-col md:flex-row p-4 gap-4 bg-slate-50 dark:bg-dark-bg text-slate-800 dark:text-dark-text transition-colors duration-300">
        <GlassCard className="w-full md:max-w-sm md:w-[350px] h-auto md:h-full flex flex-col relative z-10 shrink-0">
          <div className="flex flex-col items-center justify-center min-h-full">
            <div className="w-12 h-12 rounded-full border-4 border-t-brand-green border-white/20 animate-spin mb-4" />
            <span className="text-sm font-semibold tracking-wider text-slate-400">Loading AetherChat...</span>
          </div>
        </GlassCard>
      </div>
    );
  }

  // Routing Switch
  const renderPage = () => {
    switch (currentPage) {
      case 'landing':
        return <LandingPage onGetStarted={() => setCurrentPage('auth')} />;
      case 'auth':
        return <AuthPage onBackToLanding={() => setCurrentPage('landing')} />;
      case 'dashboard':
        return <Dashboard onNavigateToProfile={() => setCurrentPage('profile')} />;
      case 'profile':
        return <ProfilePage onBackToDashboard={() => setCurrentPage('dashboard')} />;
      default:
        return <LandingPage onGetStarted={() => setCurrentPage('auth')} />;
    }
  };

  return (
    <>
      {renderPage()}
      
      {/* Global Call Overlays (Renders on top of any active screen if triggered) */}
      {user && (
        <>
          <IncomingCallNotification />
          <ActiveCallOverlay />
        </>
      )}
    </>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <SocketProvider>
          <MainAppContent />
        </SocketProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
