import React, { useState, useEffect } from 'react';
import { useSocket } from '../context/SocketContext';
import { useAuth, API_URL } from '../context/AuthContext';
import GlassCard from './GlassCard';
import InputField from './InputField';
import Button from './Button';
import Avatar from './Avatar';
import { X, Check } from 'lucide-react';

export default function CreateGroupModal({ isOpen, onClose }) {
  const { token } = useAuth();
  const { createGroup } = useSocket();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [contacts, setContacts] = useState([]);
  const [selectedContacts, setSelectedContacts] = useState([]); // array of userIds
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Fetch contacts list when modal opens
  useEffect(() => {
    if (!isOpen || !token) return;

    async function loadContacts() {
      try {
        const res = await fetch(`${API_URL}/users`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setContacts(data);
        }
      } catch (err) {
        console.error('Failed to load contacts for group select:', err);
      }
    }
    loadContacts();

    // Reset fields on modal open
    setName('');
    setDescription('');
    setSelectedContacts([]);
    setError('');
  }, [isOpen, token]);

  if (!isOpen) return null;

  const handleContactToggle = (contactId) => {
    setSelectedContacts((prev) =>
      prev.includes(contactId) ? prev.filter((id) => id !== contactId) : [...prev, contactId]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('Please enter a group name.');
      return;
    }

    if (selectedContacts.length === 0) {
      setError('Please select at least one contact to join the group.');
      return;
    }

    setLoading(true);
    try {
      await createGroup(name.trim(), description.trim(), selectedContacts);
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to create group.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 dark:bg-black/80 backdrop-blur-md">
      <GlassCard className="w-full max-w-md p-6 relative max-h-[90vh] flex flex-col" heavy>
        
        {/* Header */}
        <div className="flex justify-between items-center pb-4 border-b border-slate-200/40 dark:border-dark-border/40 mb-4 flex-shrink-0">
          <h3 className="text-xl font-bold">Create Group Chat</h3>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-dark-bg transition-colors"
          >
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        {/* Form Container */}
        <form onSubmit={handleSubmit} className="flex-grow flex flex-col gap-4 overflow-hidden">
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-500 text-xs font-semibold">
              {error}
            </div>
          )}

          <div className="flex-shrink-0 flex flex-col gap-4">
            <InputField
              label="Group Name"
              id="group-name"
              placeholder="e.g. Project A Team"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />

            <InputField
              label="Description (Optional)"
              id="group-desc"
              placeholder="What is this group chat about?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          {/* Contacts selector list */}
          <div className="flex-grow overflow-y-auto flex flex-col gap-2 min-h-[150px] pr-1">
            <label className="text-sm font-semibold text-slate-600 dark:text-dark-muted px-1">
              Select Contacts ({selectedContacts.length} selected)
            </label>
            
            {contacts.length === 0 ? (
              <p className="text-xs text-slate-400 dark:text-dark-muted text-center py-6">
                No contacts available.
              </p>
            ) : (
              contacts.map((c) => {
                const isChecked = selectedContacts.includes(c.id);
                return (
                  <button
                    type="button"
                    key={c.id}
                    onClick={() => handleContactToggle(c.id)}
                    className={`flex items-center justify-between p-2.5 rounded-xl text-left border transition-all ${
                      isChecked
                        ? 'bg-brand-green/10 border-brand-green/30 text-brand-green'
                        : 'hover:bg-slate-100/40 dark:hover:bg-dark-card/40 border-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Avatar src={c.avatar} name={c.username} size="sm" />
                      <span className="text-sm font-bold">{c.username}</span>
                    </div>
                    
                    <div
                      className={`w-5 h-5 rounded-md border flex items-center justify-center transition-all ${
                        isChecked
                          ? 'bg-brand-green border-brand-green text-white'
                          : 'border-slate-300 dark:border-dark-border'
                      }`}
                    >
                      {isChecked && <Check className="w-3.5 h-3.5 stroke-[3px]" />}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Action Footer */}
          <div className="pt-4 border-t border-slate-200/40 dark:border-dark-border/40 flex-shrink-0">
            <Button type="submit" disabled={loading} className="w-full">
              {loading ? 'Creating Group...' : 'Create Group'}
            </Button>
          </div>

        </form>
      </GlassCard>
    </div>
  );
}
