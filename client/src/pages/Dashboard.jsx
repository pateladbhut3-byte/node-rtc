import React, { useState, useEffect, useRef } from 'react';
import { useAuth, API_URL } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import GlassCard from '../components/GlassCard';
import Avatar from '../components/Avatar';
import Button from '../components/Button';
import CreateGroupModal from '../components/CreateGroupModal';
import {
  Search,
  Settings,
  Phone,
  Video,
  Send,
  MessageSquare,
  History,
  PhoneCall,
  VideoOff,
  PhoneMissed,
  PhoneForwarded,
  Check,
  CheckCheck,
  Plus,
  Users,
  Paperclip,
  Smile,
  Reply,
  Trash2,
  Download,
  Info,
  ShieldAlert,
  X
} from 'lucide-react';

const EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '🙏'];

export default function Dashboard({ onNavigateToProfile }) {
  const { user, token } = useAuth();
  const {
    onlineUsers,
    selectedChatUser,
    setSelectedChatUser,
    selectedGroup,
    setSelectedGroup,
    groups,
    blockedUsers,
    hasBlockedPartner,
    isBlockedByPartner,
    blockContact,
    unblockContact,
    messages,
    sendMessage,
    sendTyping,
    sendStopTyping,
    typingUsers,
    callUser,
    reactMessage,
    unsendMessage
  } = useSocket();

  // Navigation tab: 'chats' or 'calls'
  const [activeTab, setActiveTab] = useState('chats');

  // Directory lists
  const [allUsers, setAllUsers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [callLogs, setCallLogs] = useState([]);

  // Modal & Drawer toggles
  const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);
  const [showGroupInfo, setShowGroupInfo] = useState(false);

  // Message composer states
  const [textMessage, setTextMessage] = useState('');
  const [selectedReply, setSelectedReply] = useState(null); // Quoted parent message
  const [attachedFile, setAttachedFile] = useState(null); // { fileData, fileName, fileType }
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  const fileInputRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const messagesEndRef = useRef(null);

  // Load contacts list
  useEffect(() => {
    async function fetchContacts() {
      try {
        const res = await fetch(`${API_URL}/users`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setAllUsers(data);
        }
      } catch (err) {
        console.error('Error fetching contacts list:', err);
      }
    }
    fetchContacts();
  }, [token]);

  // Load calling logs
  const fetchCallLogs = async () => {
    try {
      const res = await fetch(`${API_URL}/calls`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setCallLogs(data);
      }
    } catch (err) {
      console.error('Error fetching call logs:', err);
    }
  };

  useEffect(() => {
    if (activeTab === 'calls') {
      fetchCallLogs();
    }
  }, [activeTab]);

  // Auto scroll messages to bottom on update
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typingUsers]);

  // Filter contacts by search string
  const filteredUsers = allUsers.filter((u) =>
    u.username.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredGroups = groups.filter((g) =>
    g.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Composer typing state triggers
  const handleInputChange = (e) => {
    setTextMessage(e.target.value);
    sendTyping();

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

    typingTimeoutRef.current = setTimeout(() => {
      sendStopTyping();
    }, 2000);
  };

  // Convert files to base64
  const handleFileAttachmentChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert('Files must be less than 5MB.');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setAttachedFile({
        fileData: reader.result, // Base64 string
        fileName: file.name,
        fileType: file.type
      });
    };
    reader.readAsDataURL(file);
  };

  const handleSendMessageSubmit = (e) => {
    e.preventDefault();
    if (!textMessage.trim() && !attachedFile) return;

    sendMessage(
      textMessage.trim() || null,
      attachedFile,
      selectedReply ? selectedReply.id : null
    );

    setTextMessage('');
    setAttachedFile(null);
    setSelectedReply(null);
    setShowEmojiPicker(false);
    sendStopTyping();
  };

  const handleCallUserClick = (type) => {
    if (selectedChatUser) {
      callUser(selectedChatUser, type);
    }
  };

  // Trigger base64 file downloads
  const downloadAttachedFile = (base64Data, fileName) => {
    const link = document.createElement('a');
    link.href = base64Data;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const formatLastSeen = (dateString) => {
    if (!dateString) return 'Offline';
    const date = new Date(dateString);
    return `Last seen ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  };

  const renderCallIcon = (log) => {
    const isOutgoing = log.callerId === user.id;
    if (log.status === 'missed') {
      return <PhoneMissed className="w-5 h-5 text-rose-500" />;
    } else if (log.status === 'rejected') {
      return <PhoneOff className="w-5 h-5 text-slate-400" />;
    } else {
      return isOutgoing ? (
        <PhoneForwarded className="w-5 h-5 text-brand-green" />
      ) : (
        <Phone className="w-5 h-5 text-brand-indigo" />
      );
    }
  };

  return (
    <div className="h-screen flex flex-col md:flex-row p-4 gap-4 bg-slate-50 dark:bg-dark-bg text-slate-800 dark:text-dark-text transition-colors duration-300">
      
      {/* Background Blobs */}
      <div className="absolute top-[-20%] left-[-20%] w-[60%] h-[60%] bg-blob-green blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-20%] w-[60%] h-[60%] bg-blob-indigo blur-[120px] pointer-events-none" />

      {/* SIDEBAR SIDE PANEL */}
      <GlassCard className="w-full max-w-sm md:w-[350px] flex flex-col relative z-10 shrink-0">
        
        {/* User Card Profile Summary */}
        <div className="p-6 border-b border-slate-200/40 dark:border-dark-border/40 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Avatar src={user?.avatar} name={user?.username} size="md" />
            <div>
              <h3 className="font-extrabold text-base leading-none">{user?.username}</h3>
              <span className="text-xs text-slate-400 dark:text-dark-muted font-bold">Active Profile</span>
            </div>
          </div>
          <button
            onClick={onNavigateToProfile}
            className="p-2 rounded-2xl hover:bg-slate-100/40 dark:hover:bg-dark-bg/60 text-slate-500 dark:text-dark-muted transition-colors"
            title="Profile & Settings"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>

        {/* Action tab toggle buttons */}
        <div className="px-6 py-3 flex gap-2 border-b border-slate-200/20 dark:border-dark-border/10">
          <button
            onClick={() => setActiveTab('chats')}
            className={`flex-1 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all ${
              activeTab === 'chats'
                ? 'bg-brand-green/10 text-brand-green border border-brand-green/20'
                : 'hover:bg-slate-100/30 dark:hover:bg-dark-bg/30 text-slate-400 dark:text-dark-muted'
            }`}
          >
            <MessageSquare className="w-4 h-4" /> Chats
          </button>
          <button
            onClick={() => setActiveTab('calls')}
            className={`flex-1 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all ${
              activeTab === 'calls'
                ? 'bg-brand-indigo/10 text-brand-indigo border border-brand-indigo/20'
                : 'hover:bg-slate-100/30 dark:hover:bg-dark-bg/30 text-slate-400 dark:text-dark-muted'
            }`}
          >
            <History className="w-4 h-4" /> Call Logs
          </button>
        </div>

        {/* Tab contents switcher */}
        {activeTab === 'chats' ? (
          <div className="flex-grow flex flex-col overflow-hidden">
            {/* Search Bar */}
            <div className="p-4 border-b border-slate-200/20 dark:border-dark-border/10 relative flex-shrink-0 flex gap-2">
              <div className="relative flex-grow">
                <input
                  type="text"
                  placeholder="Search chats..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl text-sm glass-input focus:ring-1 focus:ring-brand-green/20"
                />
                <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
              </div>
              
              {/* Create Group chat button trigger */}
              <button
                onClick={() => setIsGroupModalOpen(true)}
                className="w-10 h-10 rounded-2xl bg-brand-green text-white hover:bg-emerald-600 flex items-center justify-center shadow-md shadow-brand-green/10 active:scale-95 transition-all"
                title="Create Group Chat"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable contact & groups channels */}
            <div className="flex-grow overflow-y-auto px-3 py-2 flex flex-col gap-1">
              
              {/* Group chats headers */}
              {filteredGroups.length > 0 && (
                <div className="mb-2">
                  <span className="text-[10px] uppercase font-extrabold text-slate-400 dark:text-dark-muted px-3 tracking-wider mb-1 block">
                    Group Channels
                  </span>
                  
                  {filteredGroups.map((g) => {
                    const isSelected = selectedGroup?.id === g.id;
                    const isGroupTyping = typingUsers[`group_${g.id}`];
                    return (
                      <button
                        key={`group-${g.id}`}
                        onClick={() => setSelectedGroup(g)}
                        className={`w-full flex items-center gap-3.5 p-3 rounded-2xl text-left border transition-all ${
                          isSelected
                            ? 'bg-brand-indigo/10 border-brand-indigo/20 text-brand-indigo'
                            : 'hover:bg-slate-100/40 dark:hover:bg-dark-card/40 border-transparent'
                        }`}
                      >
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-brand-indigo to-violet-500 flex items-center justify-center text-white border border-slate-200/20">
                          <Users className="w-5 h-5" />
                        </div>
                        <div className="flex-grow overflow-hidden">
                          <h4 className="font-bold text-sm truncate leading-none mb-1">{g.name}</h4>
                          <p className="text-xs text-slate-400 truncate">
                            {isGroupTyping ? (
                              <span className="text-brand-green font-semibold animate-pulse">Someone is typing...</span>
                            ) : (
                              `${g.memberships?.length || 0} members`
                            )}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Direct Messages headers */}
              <div>
                {filteredGroups.length > 0 && (
                  <span className="text-[10px] uppercase font-extrabold text-slate-400 dark:text-dark-muted px-3 tracking-wider mb-1 block">
                    Direct Chats
                  </span>
                )}

                {filteredUsers.length === 0 ? (
                  <div className="text-center text-xs text-slate-400 dark:text-dark-muted py-12">
                    No contacts found.
                  </div>
                ) : (
                  filteredUsers.map((item) => {
                    const isOnline = onlineUsers.includes(item.id);
                    const isSelected = selectedChatUser?.id === item.id;
                    const isTyping = typingUsers[item.id];
                    return (
                      <button
                        key={`user-${item.id}`}
                        onClick={() => setSelectedChatUser(item)}
                        className={`w-full flex items-center gap-3.5 p-3 rounded-2xl text-left border transition-all ${
                          isSelected
                            ? 'bg-brand-green/10 border-brand-green/20 text-brand-green'
                            : 'hover:bg-slate-100/40 dark:hover:bg-dark-card/40 border-transparent'
                        }`}
                      >
                        <Avatar src={item.avatar} name={item.username} status={isOnline ? 'online' : 'offline'} />
                        <div className="flex-grow overflow-hidden">
                          <h4 className="font-bold text-sm truncate leading-none mb-1">{item.username}</h4>
                          <p className="text-xs text-slate-400 truncate">
                            {isTyping ? (
                              <span className="text-brand-green font-semibold animate-pulse">Typing...</span>
                            ) : (
                              isOnline ? 'Online' : 'Offline'
                            )}
                          </p>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>

            </div>
          </div>
        ) : (
          // CALL HISTORY LOGS
          <div className="flex-grow overflow-y-auto px-4 py-3 flex flex-col gap-2.5">
            {callLogs.length === 0 ? (
              <div className="text-center text-xs text-slate-400 dark:text-dark-muted py-12">
                No calling logs available.
              </div>
            ) : (
              callLogs.map((log) => {
                const partner = log.callerId === user.id ? log.receiver : log.caller;
                return (
                  <div
                    key={log.id}
                    className="flex items-center justify-between p-3 rounded-2xl border border-slate-100 dark:border-dark-border/20 bg-white/10 dark:bg-dark-card/20 hover:bg-white/20 dark:hover:bg-dark-card/30 transition-all duration-300"
                  >
                    <div className="flex items-center gap-3">
                      {renderCallIcon(log)}
                      <div>
                        <h4 className="font-bold text-sm">{partner?.username || 'Contact'}</h4>
                        <p className="text-[10px] text-slate-400 dark:text-dark-muted font-medium">
                          {log.type === 'video' ? 'Video Call' : 'Voice Call'} •{' '}
                          {new Date(log.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    
                    <button
                      onClick={() => callUser(partner, log.type)}
                      className="p-2 rounded-xl bg-slate-100/50 dark:bg-dark-bg/50 hover:bg-brand-green hover:text-white dark:hover:bg-brand-green transition-all"
                    >
                      <PhoneCall className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        )}
      </GlassCard>

      {/* MAIN VIEWPORT PANEL */}
      <div className="flex-grow flex relative z-10 overflow-hidden">
        {selectedChatUser || selectedGroup ? (
          
          <GlassCard className="w-full flex flex-row h-full overflow-hidden">
            
            {/* Main Chat Channel frame */}
            <div className="flex-grow flex flex-col h-full overflow-hidden">
              
              {/* Chat view Header */}
              <div className="px-6 py-4 border-b border-slate-200/40 dark:border-dark-border/40 flex items-center justify-between bg-white/20 dark:bg-dark-card/20">
                <div className="flex items-center gap-3.5">
                  {selectedGroup ? (
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-brand-indigo to-violet-500 flex items-center justify-center text-white border border-slate-200/20 shadow-md">
                      <Users className="w-5 h-5" />
                    </div>
                  ) : (
                    <Avatar
                      src={selectedChatUser.avatar}
                      name={selectedChatUser.username}
                      status={onlineUsers.includes(selectedChatUser.id) ? 'online' : 'offline'}
                    />
                  )}

                  <div>
                    <h3 className="font-bold text-base leading-none mb-1">
                      {selectedGroup ? selectedGroup.name : selectedChatUser.username}
                    </h3>
                    <span className="text-xs text-slate-400 dark:text-dark-muted font-semibold">
                      {selectedGroup ? (
                        `${selectedGroup.memberships?.length || 0} members`
                      ) : (
                        onlineUsers.includes(selectedChatUser.id)
                          ? 'Online'
                          : formatLastSeen(selectedChatUser.lastSeen)
                      )}
                    </span>
                  </div>
                </div>

                {/* Dial Controls (Direct Chats) or Info Drawer Toggles (Groups) */}
                <div className="flex gap-2 items-center">
                  {!selectedGroup && (
                    <>
                      {/* Blocking Toggle widget */}
                      <button
                        onClick={() =>
                          hasBlockedPartner
                            ? unblockContact(selectedChatUser.id)
                            : blockContact(selectedChatUser.id)
                        }
                        className={`p-3 rounded-2xl border transition-all duration-300 ${
                          hasBlockedPartner
                            ? 'bg-rose-500 border-rose-500 text-white hover:bg-rose-600'
                            : 'bg-white/20 dark:bg-dark-card/65 border-slate-200/40 dark:border-dark-border/60 hover:bg-rose-500/10 hover:text-rose-500 hover:border-rose-500/20'
                        }`}
                        title={hasBlockedPartner ? 'Unblock Contact' : 'Block Contact'}
                      >
                        <ShieldAlert className="w-5 h-5" />
                      </button>

                      {/* Calling buttons */}
                      <button
                        onClick={() => handleCallUserClick('voice')}
                        disabled={hasBlockedPartner || isBlockedByPartner}
                        className="p-3 rounded-2xl bg-white/20 dark:bg-dark-card/65 border border-slate-200/40 dark:border-dark-border/60 hover:bg-brand-green/10 hover:text-brand-green disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                        title="Voice Call"
                      >
                        <Phone className="w-5 h-5" />
                      </button>
                      <button
                        onClick={() => handleCallUserClick('video')}
                        disabled={hasBlockedPartner || isBlockedByPartner}
                        className="p-3 rounded-2xl bg-white/20 dark:bg-dark-card/65 border border-slate-200/40 dark:border-dark-border/60 hover:bg-brand-indigo/10 hover:text-brand-indigo disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                        title="Video Call"
                      >
                        <Video className="w-5 h-5" />
                      </button>
                    </>
                  )}

                  {selectedGroup && (
                    <button
                      onClick={() => setShowGroupInfo(!showGroupInfo)}
                      className="p-3 rounded-2xl bg-white/20 dark:bg-dark-card/65 border border-slate-200/40 dark:border-dark-border/60 hover:bg-slate-100/40 hover:text-brand-indigo transition-all"
                      title="Group Details"
                    >
                      <Info className="w-5 h-5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Message scroll thread viewport */}
              <div className="flex-grow overflow-y-auto px-6 py-4 flex flex-col gap-4 bg-slate-50/20 dark:bg-dark-bg/10">
                {messages.length === 0 ? (
                  <div className="flex-grow flex flex-col items-center justify-center text-slate-400 dark:text-dark-muted">
                    <span className="text-2xl mb-2">💬</span>
                    <p className="text-xs font-semibold">No messages in this chat yet.</p>
                  </div>
                ) : (
                  messages.map((msg, index) => {
                    const isSentByMe = msg.senderId === user.id;
                    const reactions = msg.reactions || [];
                    
                    return (
                      <div
                        key={msg.id || index}
                        className={`flex ${isSentByMe ? 'justify-end' : 'justify-start'} group/bubble relative mb-1`}
                      >
                        <div className={`relative max-w-xs md:max-w-md ${isSentByMe ? 'order-2' : 'order-1'}`}>
                          
                          {/* Bubble Container */}
                          <div className={`px-4.5 py-3 rounded-2xl shadow-sm text-sm transition-all ${
                            isSentByMe ? 'bubble-sent' : 'bubble-received'
                          }`}>
                            
                            {/* Render Group Chat sender name metadata */}
                            {selectedGroup && !isSentByMe && (
                              <p className="text-[10px] font-extrabold text-brand-indigo mb-1 tracking-wide uppercase">
                                {msg.sender?.username || 'Member'}
                              </p>
                            )}

                            {/* Render parent quoted reply frame inside bubble */}
                            {msg.parent && (
                              <div className="p-2 mb-2 rounded-xl bg-black/5 dark:bg-white/5 border-l-4 border-brand-green text-xs opacity-90 leading-tight">
                                <span className="font-bold block mb-0.5">
                                  @{msg.parent.sender?.username}
                                </span>
                                <span className="truncate block max-w-xs">
                                  {msg.parent.content || msg.parent.fileName}
                                </span>
                              </div>
                            )}

                            {/* Render file attachments inside bubbles */}
                            {msg.fileData && (
                              <div className="mb-2">
                                {msg.fileType && msg.fileType.startsWith('image/') ? (
                                  <img
                                    src={msg.fileData}
                                    alt={msg.fileName}
                                    className="max-h-48 rounded-xl object-cover border border-white/10 hover:opacity-95 cursor-pointer"
                                    onClick={() => downloadAttachedFile(msg.fileData, msg.fileName)}
                                  />
                                ) : (
                                  <div className="flex items-center gap-3 p-3 rounded-xl bg-black/10 dark:bg-white/5 border border-white/5">
                                    <div className="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center">
                                      <Paperclip className="w-5 h-5" />
                                    </div>
                                    <div className="flex-grow overflow-hidden">
                                      <span className="font-semibold text-xs block truncate">{msg.fileName}</span>
                                      <span className="text-[10px] opacity-75">Click download</span>
                                    </div>
                                    <button
                                      onClick={() => downloadAttachedFile(msg.fileData, msg.fileName)}
                                      className="p-2 rounded-lg bg-white/10 hover:bg-brand-green hover:text-white transition-colors"
                                    >
                                      <Download className="w-4 h-4" />
                                    </button>
                                  </div>
                                )}
                              </div>
                            )}

                            {/* Text Content */}
                            <p className="leading-relaxed whitespace-pre-wrap">{msg.content}</p>

                            {/* Timestamp & read mark status bar */}
                            <div className="flex justify-end items-center gap-1.5 mt-1 text-[9px] opacity-80 select-none">
                              <span>
                                {new Date(msg.createdAt).toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })}
                              </span>
                              {isSentByMe && !selectedGroup && (
                                msg.isRead ? (
                                  <CheckCheck className="w-3.5 h-3.5 text-blue-300" />
                                ) : (
                                  <Check className="w-3.5 h-3.5" />
                                )
                              )}
                            </div>
                          </div>

                          {/* Hover action menu floats near bubbles */}
                          {!msg.isDeleted && (
                            <div className={`absolute top-0 hidden group-hover/bubble:flex items-center gap-1 p-1 rounded-xl bg-white dark:bg-dark-card border border-slate-200 dark:border-dark-border shadow-md z-20 ${
                              isSentByMe ? 'right-full mr-2' : 'left-full ml-2'
                            }`}>
                              
                              {/* Quoted reply quote trigger */}
                              <button
                                onClick={() => setSelectedReply(msg)}
                                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-dark-bg text-slate-500 transition-colors"
                                title="Reply Quoted"
                              >
                                <Reply className="w-3.5 h-3.5" />
                              </button>

                              {/* Unsend message trash trigger */}
                              {isSentByMe && (
                                <button
                                  onClick={() => unsendMessage(msg.id)}
                                  className="p-1.5 rounded-lg hover:bg-rose-500/10 text-rose-500 transition-colors"
                                  title="Unsend Message"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}

                              {/* Hover reaction deck popover triggers */}
                              <div className="flex gap-0.5 border-l border-slate-200 dark:border-dark-border pl-1.5 ml-1">
                                {EMOJIS.map((emoji) => (
                                  <button
                                    key={emoji}
                                    onClick={() => reactMessage(msg.id, emoji)}
                                    className="hover:scale-125 transition-transform px-0.5"
                                  >
                                    {emoji}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Render reaction badges overlapped under bubble */}
                          {reactions.length > 0 && (
                            <div className={`absolute bottom-[-10px] flex gap-0.5 bg-white dark:bg-dark-card border border-slate-100 dark:border-dark-border px-1.5 py-0.5 rounded-full shadow-sm z-10 ${
                              isSentByMe ? 'right-2' : 'left-2'
                            }`}>
                              {reactions.map((r, i) => (
                                <span key={i} title={`${r.username} reacted`} className="text-xs leading-none">
                                  {r.emoji}
                                </span>
                              ))}
                            </div>
                          )}

                        </div>
                      </div>
                    );
                  })
                )}

                {/* Group typing/status overlay updates */}
                {((selectedChatUser && typingUsers[selectedChatUser.id]) ||
                  (selectedGroup && typingUsers[`group_${selectedGroup.id}`])) && (
                  <div className="flex justify-start">
                    <div className="bubble-received px-4.5 py-3.5 flex items-center gap-1">
                      <span className="text-xs font-semibold text-slate-500 animate-pulse">
                        {selectedGroup ? 'Someone is typing' : `${selectedChatUser.username} is typing`}
                      </span>
                      <span className="flex gap-0.5">
                        <span className="w-1 h-1 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                        <span className="w-1 h-1 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                        <span className="w-1 h-1 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                      </span>
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Composition Box Footer */}
              <div className="p-4 border-t border-slate-200/40 dark:border-dark-border/40 bg-white/20 dark:bg-dark-card/20 flex flex-col gap-2 relative">
                
                {/* 1. Reply quoted preview card banner */}
                {selectedReply && (
                  <div className="px-4 py-2 rounded-xl bg-black/5 dark:bg-white/5 border-l-4 border-brand-green flex justify-between items-center text-xs">
                    <div>
                      <span className="font-bold text-brand-green">Replying to @{selectedReply.sender?.username}</span>
                      <p className="truncate max-w-lg mt-0.5 opacity-80">
                        {selectedReply.content || selectedReply.fileName}
                      </p>
                    </div>
                    <button onClick={() => setSelectedReply(null)} className="p-1 hover:bg-black/10 rounded-lg">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {/* 2. File Attachment preview card banner */}
                {attachedFile && (
                  <div className="px-4 py-2 rounded-xl bg-black/5 dark:bg-white/5 border-l-4 border-brand-indigo flex justify-between items-center text-xs">
                    <div className="flex items-center gap-2">
                      <Paperclip className="w-4 h-4 text-brand-indigo" />
                      <div>
                        <span className="font-bold text-brand-indigo">Attached: {attachedFile.fileName}</span>
                        <span className="text-[10px] opacity-75 block">Base64 ready for upload</span>
                      </div>
                    </div>
                    <button onClick={() => setAttachedFile(null)} className="p-1 hover:bg-black/10 rounded-lg">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {/* 3. Composition form bar */}
                {hasBlockedPartner ? (
                  // Block user overlay banner replaces keyboard input
                  <div className="py-3 px-4 text-center rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-500 font-semibold text-sm">
                    You have blocked this contact. Unblock to resume messaging.
                  </div>
                ) : isBlockedByPartner ? (
                  <div className="py-3 px-4 text-center rounded-2xl bg-slate-500/10 border border-slate-500/20 text-slate-500 font-semibold text-sm">
                    You can no longer message this contact.
                  </div>
                ) : (
                                  <form onSubmit={handleSendMessageSubmit} className="flex gap-3 items-center mt-2 mb-4 p-2">
                    
                    {/* File Attachment Hidden upload */}
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="p-3 rounded-2xl bg-white/20 dark:bg-dark-card/65 border border-slate-200/40 dark:border-dark-border/60 hover:bg-brand-indigo/10 hover:text-brand-indigo transition-all"
                      title="Attach File"
                    >
                      <Paperclip className="w-5 h-5" />
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      onChange={handleFileAttachmentChange}
                      className="hidden"
                    />

                    {/* Emoji dropdown popover toggle */}
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                        className="p-3 rounded-2xl bg-white/20 dark:bg-dark-card/65 border border-slate-200/40 dark:border-dark-border/60 hover:bg-brand-indigo/10 hover:text-brand-indigo transition-all"
                        title="Add Emoji"
                      >
                        <Smile className="w-5 h-5" />
                      </button>

                      {showEmojiPicker && (
                        <div className="absolute bottom-full left-0 mb-2 p-2 rounded-2xl bg-white dark:bg-dark-card border border-slate-200 dark:border-dark-border shadow-xl z-30 flex gap-2">
                          {EMOJIS.map((emoji) => (
                            <button
                              key={emoji}
                              type="button"
                              onClick={() => {
                                setTextMessage((prev) => prev + emoji);
                                setShowEmojiPicker(false);
                              }}
                              className="text-lg hover:scale-125 transition-transform"
                            >
                              {emoji}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <input
                      type="text"
                      placeholder="Type a message..."
                      value={textMessage}
                      onChange={handleInputChange}
                      className="flex-grow px-5 py-4 rounded-2xl text-sm glass-input focus:ring-1 focus:ring-brand-green/20"
                    />

                    <button
                      type="submit"
                      className="w-12 h-12 rounded-2xl bg-brand-green text-white hover:bg-emerald-600 active:scale-95 flex items-center justify-center shadow-lg shadow-emerald-500/20 transition-all duration-300 mr-2"
                    >
                      <Send className="w-5 h-5" />
                    </button>
                  </form>
                )}

              </div>
            </div>

            {/* Sidebar drawer for Group Info members list */}
            {selectedGroup && showGroupInfo && (
              <div className="w-64 border-l border-slate-200/40 dark:border-dark-border/40 bg-white/10 dark:bg-dark-card/10 h-full flex flex-col relative z-20 transition-all duration-300 flex-shrink-0">
                <div className="p-4 border-b border-slate-200/40 dark:border-dark-border/40 flex justify-between items-center">
                  <h4 className="font-extrabold text-sm">Group Members</h4>
                  <button onClick={() => setShowGroupInfo(false)} className="p-1 hover:bg-black/10 rounded-lg">
                    <X className="w-4.5 h-4.5" />
                  </button>
                </div>
                <div className="p-4 flex-grow overflow-y-auto flex flex-col gap-3">
                  {selectedGroup.memberships?.map((m) => {
                    const isOnline = onlineUsers.includes(m.userId);
                    return (
                      <div key={m.id} className="flex items-center gap-3">
                        <Avatar
                          src={m.user?.avatar}
                          name={m.user?.username}
                          status={isOnline ? 'online' : 'offline'}
                          size="sm"
                        />
                        <div className="flex-grow overflow-hidden">
                          <span className="text-xs font-bold block truncate leading-none mb-0.5">
                            {m.user?.username}
                          </span>
                          <span className="text-[9px] uppercase font-bold text-brand-indigo opacity-70 tracking-wider">
                            {m.role}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

          </GlassCard>
        ) : (
          // WELCOME SCREEN (NO SELECTION)
          <GlassCard className="w-full flex flex-col items-center justify-center text-center p-8">
            <div className="w-16 h-16 rounded-3xl bg-brand-green/10 flex items-center justify-center text-brand-green mb-4">
              <MessageSquare className="w-8 h-8" />
            </div>
            <h3 className="text-2xl font-bold mb-2">Welcome to AetherChat Dashboard</h3>
            <p className="text-sm text-slate-400 dark:text-dark-muted max-w-sm mb-6 leading-relaxed">
              Select any contact or group channel from the sidebar list to start chatting or initiating real-time WebRTC audio/video calls.
            </p>
          </GlassCard>
        )}
      </div>

      {/* CREATE GROUP CHAT MODAL OVERLAY */}
      <CreateGroupModal isOpen={isGroupModalOpen} onClose={() => setIsGroupModalOpen(false)} />

    </div>
  );
}
