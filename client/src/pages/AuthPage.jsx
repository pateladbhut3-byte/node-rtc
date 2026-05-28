import React, { useState } from 'react';
import { useAuth, API_URL } from '../context/AuthContext';
import GlassCard from '../components/GlassCard';
import InputField from '../components/InputField';
import Button from '../components/Button';
import { Lock, Mail, User, AlertCircle, ArrowLeft, KeyRound, Check } from 'lucide-react';

export default function AuthPage({ onBackToLanding }) {
  const { login, register, error: authError } = useAuth();
  
  // Auth state machine: 'login', 'register', 'forgot', 'reset'
  const [authState, setAuthState] = useState('login');
  
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Form inputs state
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [pin, setPin] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setLoading(true);

    try {
      if (authState === 'register') {
        if (!username || !email || !password) {
          setErrorMsg('Please fill out all fields.');
          setLoading(false);
          return;
        }
        await register(username, email, password);
      } else if (authState === 'login') {
        if (!email || !password) {
          setErrorMsg('Please fill out all fields.');
          setLoading(false);
          return;
        }
        await login(email, password);
      } else if (authState === 'forgot') {
        if (!email) {
          setErrorMsg('Please enter your email address.');
          setLoading(false);
          return;
        }

        const res = await fetch(`${API_URL}/auth/forgot-password`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email })
        });
        const data = await res.json();

        if (res.ok) {
          setSuccessMsg('Recovery PIN generated! Check your backend server console.');
          setAuthState('reset');
        } else {
          setErrorMsg(data.message || 'Failed to request recovery PIN.');
        }
      } else if (authState === 'reset') {
        if (!email || !pin || !password) {
          setErrorMsg('Please enter email, 6-digit PIN, and your new password.');
          setLoading(false);
          return;
        }

        const res = await fetch(`${API_URL}/auth/reset-password`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, pin, newPassword: password })
        });
        const data = await res.json();

        if (res.ok) {
          setSuccessMsg('Password reset successfully! You can now log in.');
          setAuthState('login');
          setPassword('');
          setPin('');
        } else {
          setErrorMsg(data.message || 'Password reset failed.');
        }
      }
    } catch (err) {
      console.error('Auth action submit error:', err);
      setErrorMsg(err.message || 'Server connection error.');
    } finally {
      setLoading(false);
    }
  };

  const handleStateChange = (state) => {
    setAuthState(state);
    setErrorMsg('');
    setSuccessMsg('');
  };

  return (
    <div className="min-h-screen relative flex items-center justify-center p-4 bg-slate-50 dark:bg-dark-bg text-slate-800 dark:text-dark-text transition-colors duration-300">
      
      {/* Background blobs */}
      <div className="absolute top-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-blob-green blur-[100px] pointer-events-none" />
      <div className="absolute bottom-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-blob-indigo blur-[100px] pointer-events-none" />

      {/* Back to landing */}
      <button
        onClick={onBackToLanding}
        className="absolute top-6 left-6 flex items-center gap-2 text-sm font-semibold hover:text-brand-green transition-colors text-slate-500 dark:text-dark-muted"
      >
        <ArrowLeft className="w-4 h-4" /> Back
      </button>

      <div className="w-full max-w-md relative z-10">
        
        {/* Brand Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-brand-green to-brand-teal flex items-center justify-center shadow-lg">
              <span className="text-white font-extrabold text-sm">Æ</span>
            </div>
            <span className="font-extrabold text-xl tracking-tight">AetherChat</span>
          </div>
          <p className="text-sm text-slate-500 dark:text-dark-muted font-medium">
            {authState === 'login' && 'Sign in to connect with your team.'}
            {authState === 'register' && 'Create your Aether profile today.'}
            {authState === 'forgot' && 'Reset your password using a recovery PIN.'}
            {authState === 'reset' && 'Enter the PIN from the console and your new password.'}
          </p>
        </div>

        <GlassCard className="p-8" heavy>
          <h2 className="text-2xl font-bold mb-6 text-center">
            {authState === 'login' && 'Login'}
            {authState === 'register' && 'Register'}
            {authState === 'forgot' && 'Forgot Password'}
            {authState === 'reset' && 'Reset Password'}
          </h2>

          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            
            {/* Success Notifications */}
            {successMsg && (
              <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-sm flex items-center gap-3">
                <Check className="w-5 h-5 flex-shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            {/* Error notifications */}
            {(errorMsg || authError) && (
              <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-500 text-sm flex items-center gap-3">
                <AlertCircle className="w-5 h-5 flex-shrink-0" />
                <span>{errorMsg || authError}</span>
              </div>
            )}

            {/* Username Field (Register only) */}
            {authState === 'register' && (
              <div className="relative">
                <InputField
                  label="Username"
                  id="username"
                  type="text"
                  placeholder="e.g. adbhu"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
                <User className="absolute right-4 bottom-3.5 w-5 h-5 text-slate-400" />
              </div>
            )}

            {/* Email Field (All states) */}
            <div className="relative">
              <InputField
                label="Email Address"
                id="email"
                type="email"
                placeholder="e.g. name@domain.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <Mail className="absolute right-4 bottom-3.5 w-5 h-5 text-slate-400" />
            </div>

            {/* Recovery PIN Field (Reset only) */}
            {authState === 'reset' && (
              <div className="relative">
                <InputField
                  label="6-Digit Recovery PIN"
                  id="pin"
                  type="text"
                  placeholder="Enter PIN from console"
                  maxLength={6}
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                />
                <KeyRound className="absolute right-4 bottom-3.5 w-5 h-5 text-slate-400" />
              </div>
            )}

            {/* Password Field (Login, Register, and Reset states) */}
            {authState !== 'forgot' && (
              <div className="relative">
                <InputField
                  label={authState === 'reset' ? 'New Password' : 'Password'}
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <Lock className="absolute right-4 bottom-3.5 w-5 h-5 text-slate-400" />
              </div>
            )}

            {/* Forgot password link inside Login screen */}
            {authState === 'login' && (
              <div className="flex justify-end mt-[-10px] px-1">
                <button
                  type="button"
                  onClick={() => handleStateChange('forgot')}
                  className="text-xs text-brand-green font-bold hover:underline"
                >
                  Forgot Password?
                </button>
              </div>
            )}

            <Button type="submit" disabled={loading} className="w-full mt-2 py-3.5">
              {loading ? 'Processing...' : ''}
              {!loading && authState === 'login' && 'Sign In'}
              {!loading && authState === 'register' && 'Create Account'}
              {!loading && authState === 'forgot' && 'Send Recovery PIN'}
              {!loading && authState === 'reset' && 'Reset Password'}
            </Button>
          </form>

          {/* Bottom toggle actions */}
          <div className="text-center mt-6 text-sm text-slate-500 dark:text-dark-muted font-medium flex flex-col gap-2">
            {authState === 'login' && (
              <p>
                Don't have an account?{' '}
                <button onClick={() => handleStateChange('register')} className="text-brand-green font-bold hover:underline">
                  Register
                </button>
              </p>
            )}

            {authState === 'register' && (
              <p>
                Already have an account?{' '}
                <button onClick={() => handleStateChange('login')} className="text-brand-green font-bold hover:underline">
                  Login
                </button>
              </p>
            )}

            {(authState === 'forgot' || authState === 'reset') && (
              <p>
                Remember your password?{' '}
                <button onClick={() => handleStateChange('login')} className="text-brand-green font-bold hover:underline">
                  Back to Login
                </button>
              </p>
            )}
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
