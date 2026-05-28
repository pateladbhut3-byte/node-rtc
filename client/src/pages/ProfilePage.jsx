import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import GlassCard from '../components/GlassCard';
import InputField from '../components/InputField';
import Button from '../components/Button';
import Avatar from '../components/Avatar';
import { LogOut, Sun, Moon, ArrowLeft, Camera, Check, AlertCircle } from 'lucide-react';

export default function ProfilePage({ onBackToDashboard }) {
  const { user, updateProfile, logout } = useAuth();
  const { darkMode, toggleDarkMode } = useTheme();

  const [username, setUsername] = useState(user?.username || '');
  const [avatar, setAvatar] = useState(user?.avatar || '');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  // Convert uploaded image file to Base64 string
  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      setError('Image must be less than 2MB.');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setAvatar(reader.result); // Base64 Data URL
      setError('');
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setLoading(true);
    setSuccess(false);
    setError('');

    if (!username.trim()) {
      setError('Username cannot be empty.');
      setLoading(false);
      return;
    }

    try {
      await updateProfile(username, avatar);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError(err.message || 'Failed to update profile.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative flex items-center justify-center p-4 bg-slate-50 dark:bg-dark-bg text-slate-800 dark:text-dark-text transition-colors duration-300">
      
      {/* Background blobs */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-blob-green blur-[100px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-blob-indigo blur-[100px] pointer-events-none" />

      {/* Back button */}
      <button
        onClick={onBackToDashboard}
        className="absolute top-6 left-6 flex items-center gap-2 text-sm font-semibold hover:text-brand-green transition-colors text-slate-500 dark:text-dark-muted"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Dashboard
      </button>

      <div className="w-full max-w-lg relative z-10">
        <GlassCard className="p-8" heavy>
          <div className="flex justify-between items-center mb-8 border-b border-slate-100 dark:border-dark-border/20 pb-4">
            <h2 className="text-3xl font-extrabold tracking-tight">Profile & Settings</h2>
            
            {/* Theme switcher */}
            <button
              onClick={toggleDarkMode}
              className="p-2.5 rounded-2xl bg-white/20 dark:bg-dark-card border border-slate-200/40 dark:border-dark-border/50 hover:bg-slate-100/40 dark:hover:bg-dark-bg/60 transition-colors"
              title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {darkMode ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5 text-brand-indigo" />}
            </button>
          </div>

          <form onSubmit={handleSave} className="flex flex-col gap-6">
            
            {/* Status alerts */}
            {success && (
              <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-sm flex items-center gap-3">
                <Check className="w-5 h-5 flex-shrink-0" />
                <span>Profile updated successfully!</span>
              </div>
            )}

            {error && (
              <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-500 text-sm flex items-center gap-3">
                <AlertCircle className="w-5 h-5 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Avatar Selector Panel */}
            <div className="flex flex-col items-center justify-center gap-4 mb-4">
              <div className="relative group">
                <Avatar src={avatar} name={user?.username} size="xl" />
                <label
                  htmlFor="avatar-upload"
                  className="absolute inset-0 bg-black/40 text-white rounded-full flex items-center justify-center cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                >
                  <Camera className="w-6 h-6" />
                </label>
                <input
                  id="avatar-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarChange}
                  className="hidden"
                />
              </div>
              <span className="text-xs text-slate-500 dark:text-dark-muted font-medium">
                Click photo to change avatar (Max 2MB)
              </span>
            </div>

            {/* Form Fields */}
            <InputField
              label="Username"
              id="username-edit"
              type="text"
              placeholder="Your display name"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />

            <InputField
              label="Email Address (Read-only)"
              id="email-readonly"
              type="email"
              value={user?.email || ''}
              disabled
              className="opacity-75"
            />

            {/* Action Buttons */}
            <div className="flex gap-4 mt-2">
              <Button type="submit" disabled={loading} className="flex-1 py-3.5">
                {loading ? 'Saving...' : 'Save Changes'}
              </Button>
              
              <Button
                type="button"
                onClick={logout}
                variant="secondary"
                className="w-14 h-14 p-0 hover:bg-rose-500/15 dark:hover:bg-rose-500/10 hover:text-rose-500 hover:border-rose-500/20 transition-all duration-300"
                title="Log Out"
              >
                <LogOut className="w-5 h-5" />
              </Button>
            </div>

          </form>
        </GlassCard>
      </div>
    </div>
  );
}
