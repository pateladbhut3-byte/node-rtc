import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import io from 'socket.io-client';
import { useAuth, API_URL } from './AuthContext';

const SocketContext = createContext();

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';

const peerConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' }
  ]
};

export function SocketProvider({ children }) {
  const { user, token } = useAuth();
  const [socket, setSocket] = useState(null);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [typingUsers, setTypingUsers] = useState({}); // userId -> boolean or groupId -> { userId -> boolean }

  // Channel selections (Direct vs Group)
  const [selectedChatUser, setSelectedChatUser] = useState(null);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [groups, setGroups] = useState([]);

  // Block Relationship states
  const [blockedUsers, setBlockedUsers] = useState([]);
  const [hasBlockedPartner, setHasBlockedPartner] = useState(false);
  const [isBlockedByPartner, setIsBlockedByPartner] = useState(false);

  // Calling States
  const [callState, setCallState] = useState('idle'); // idle, ringing_out, ringing_in, active
  const [callType, setCallType] = useState(null); // 'voice', 'video'
  const [activeCallId, setActiveCallId] = useState(null);
  const [callPartner, setCallPartner] = useState(null);
  
  // Media States
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);

  // WebRTC Refs
  const peerConnectionRef = useRef(null);
  const localStreamRef = useRef(null);
  const socketRef = useRef(null);

  // Fetch initial group list & block lists on login
  useEffect(() => {
    if (!user || !token) return;

    async function fetchGroupsAndBlocks() {
      try {
        // Fetch groups
        const gRes = await fetch(`${API_URL}/groups`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (gRes.ok) {
          const gData = await gRes.json();
          setGroups(gData);
        }

        // Fetch blocked list
        const bRes = await fetch(`${API_URL}/blocks`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (bRes.ok) {
          const bData = await bRes.json();
          setBlockedUsers(bData);
        }
      } catch (err) {
        console.error('Failed to load initial groups/blocks:', err);
      }
    }
    fetchGroupsAndBlocks();
  }, [user, token]);

  // Sync block status whenever direct partner selection changes
  useEffect(() => {
    if (!user || !token || !selectedChatUser) {
      setHasBlockedPartner(false);
      setIsBlockedByPartner(false);
      return;
    }

    async function checkBlockStatus() {
      try {
        const res = await fetch(`${API_URL}/blocks/status/${selectedChatUser.id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setHasBlockedPartner(data.hasBlocked);
          setIsBlockedByPartner(data.isBlockedBy);
        }
      } catch (err) {
        console.error('Error checking block status:', err);
      }
    }
    checkBlockStatus();
  }, [selectedChatUser, user, token]);

  // Initialize Socket Connection
  useEffect(() => {
    if (!user) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        setSocket(null);
      }
      return;
    }

    const socketInstance = io(BACKEND_URL);
    socketRef.current = socketInstance;
    setSocket(socketInstance);

    socketInstance.emit('setup', { userId: user.id });

    // Status sync listeners
    socketInstance.on('online_users_list', (ids) => {
      setOnlineUsers(ids);
    });

    socketInstance.on('user_status', (data) => {
      const { userId, status } = data;
      setOnlineUsers((prev) => {
        if (status === 'online') {
          if (prev.includes(userId)) return prev;
          return [...prev, userId];
        } else {
          return prev.filter((id) => id !== userId);
        }
      });
      
      setSelectedChatUser((prev) => {
        if (prev && prev.id === userId) {
          return { ...prev, status, lastSeen: new Date() };
        }
        return prev;
      });
    });

    // Real-Time Messaging & file updates
    socketInstance.on('new_message', (message) => {
      const isCurrentDirect = selectedChatUser && selectedChatUser.id === message.senderId && !message.groupId;
      const isCurrentGroup = selectedGroup && selectedGroup.id === message.groupId;

      if (isCurrentDirect) {
        setMessages((prev) => [...prev, message]);
        socketInstance.emit('message_read', { senderId: message.senderId, receiverId: user.id });
      } else if (isCurrentGroup) {
        setMessages((prev) => [...prev, message]);
      }
    });

    socketInstance.on('message_sent', (message) => {
      const isCurrentDirect = selectedChatUser && selectedChatUser.id === message.receiverId && !message.groupId;
      if (isCurrentDirect) {
        setMessages((prev) => [...prev, message]);
      }
    });

    // Typing Listeners
    socketInstance.on('typing', (data) => {
      if (data.groupId) {
        // Group typing handling: map group ID to active typing contacts
        setTypingUsers((prev) => ({ ...prev, [`group_${data.groupId}`]: true }));
      } else {
        setTypingUsers((prev) => ({ ...prev, [data.senderId]: true }));
      }
    });

    socketInstance.on('stop_typing', (data) => {
      if (data.groupId) {
        setTypingUsers((prev) => ({ ...prev, [`group_${data.groupId}`]: false }));
      } else {
        setTypingUsers((prev) => ({ ...prev, [data.senderId]: false }));
      }
    });

    // Read Receipts
    socketInstance.on('messages_marked_read', (data) => {
      const { receiverId } = data;
      if (selectedChatUser && selectedChatUser.id === receiverId) {
        setMessages((prev) =>
          prev.map((msg) =>
            msg.senderId === user.id ? { ...msg, isRead: true, readAt: new Date() } : msg
          )
        );
      }
    });

    // Emoji reactions realtime update
    socketInstance.on('message_reacted', (data) => {
      const { messageId, reactions } = data;
      setMessages((prev) =>
        prev.map((msg) => (msg.id === messageId ? { ...msg, reactions } : msg))
      );
    });

    // Unsend message realtime update
    socketInstance.on('message_unsent', (data) => {
      const { messageId } = data;
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === messageId
            ? {
                ...msg,
                isDeleted: true,
                content: 'This message was deleted',
                fileData: null,
                fileName: null,
                fileType: null
              }
            : msg
        )
      );
    });

    // Handle incoming block message error
    socketInstance.on('error_message', (data) => {
      alert(data.message);
    });

    // WebRTC Signaling listeners
    socketInstance.on('incoming_call', async (data) => {
      const { callerId, callerName, callerAvatar, type, offer } = data;
      
      setCallPartner({ id: callerId, username: callerName, avatar: callerAvatar });
      setCallType(type);
      setCallState('ringing_in');
      socketInstance.pendingOffer = offer;
    });

    socketInstance.on('call_accepted', async (data) => {
      const { answer } = data;
      if (peerConnectionRef.current) {
        try {
          await peerConnectionRef.current.setRemoteDescription(new RTCSessionDescription(answer));
          setCallState('active');
          logCallStart(callPartner.id, callType);
        } catch (err) {
          console.error('Failed to set remote answer description:', err);
          cleanupCall();
        }
      }
    });

    socketInstance.on('call_rejected', (data) => {
      if (data && data.blocked) {
        alert('Could not establish call. You are blocked by this contact.');
      } else {
        alert(`${callPartner?.username || 'Contact'} is busy or rejected the call.`);
      }
      cleanupCall();
    });

    socketInstance.on('webrtc_signal', async (data) => {
      const { candidate } = data;
      if (peerConnectionRef.current && candidate) {
        try {
          await peerConnectionRef.current.addIceCandidate(new RTCIceCandidate(candidate));
        } catch (err) {
          console.error('Error adding ICE candidate:', err);
        }
      }
    });

    socketInstance.on('call_ended', () => {
      cleanupCall();
    });

    return () => {
      socketInstance.disconnect();
    };
  }, [user, selectedChatUser, selectedGroup]);

  // Load message history helper for direct chats
  useEffect(() => {
    if (!user || !selectedChatUser || !token) return;

    async function fetchChatHistory() {
      try {
        const res = await fetch(`${API_URL}/chats/${selectedChatUser.id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setMessages(data);
          if (socketRef.current) {
            socketRef.current.emit('message_read', {
              senderId: selectedChatUser.id,
              receiverId: user.id
            });
          }
        }
      } catch (err) {
        console.error('Error fetching chat history:', err);
      }
    }
    fetchChatHistory();
  }, [selectedChatUser, user, token]);

  // Load message history helper for group chats
  useEffect(() => {
    if (!user || !selectedGroup || !token) return;

    async function fetchGroupHistory() {
      try {
        const res = await fetch(`${API_URL}/chats/group/${selectedGroup.id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setMessages(data);
        }
      } catch (err) {
        console.error('Error fetching group chat history:', err);
      }
    }
    fetchGroupHistory();
  }, [selectedGroup, user, token]);

  // Call history API logs
  const logCallStart = async (receiverId, type) => {
    try {
      const res = await fetch(`${API_URL}/calls`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ receiverId, type })
      });
      if (res.ok) {
        const data = await res.json();
        setActiveCallId(data.id);
      }
    } catch (err) {
      console.error('DB call log start error:', err);
    }
  };

  const logCallEnd = async (status, duration) => {
    if (!activeCallId || !token) return;
    try {
      await fetch(`${API_URL}/calls/${activeCallId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status, duration })
      });
      setActiveCallId(null);
    } catch (err) {
      console.error('DB call log end update error:', err);
    }
  };

  // Group Management API Calls
  const createGroup = async (name, description, memberIds) => {
    try {
      const res = await fetch(`${API_URL}/groups`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ name, description, memberIds })
      });
      if (res.ok) {
        const data = await res.json();
        setGroups((prev) => [data, ...prev]);
        if (socketRef.current) {
          socketRef.current.emit('join_group', { groupId: data.id });
        }
        return data;
      } else {
        const err = await res.json();
        throw new Error(err.message || 'Failed to create group.');
      }
    } catch (err) {
      console.error('Create group error:', err);
      throw err;
    }
  };

  // Block/Unblock API calls
  const blockContact = async (blockedId) => {
    try {
      const res = await fetch(`${API_URL}/blocks/block`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ blockedId })
      });
      if (res.ok) {
        setHasBlockedPartner(true);
        // Reload block list
        const bRes = await fetch(`${API_URL}/blocks`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (bRes.ok) {
          const bData = await bRes.json();
          setBlockedUsers(bData);
        }
      }
    } catch (err) {
      console.error('Block contact error:', err);
    }
  };

  const unblockContact = async (blockedId) => {
    try {
      const res = await fetch(`${API_URL}/blocks/unblock`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ blockedId })
      });
      if (res.ok) {
        setHasBlockedPartner(false);
        setBlockedUsers((prev) => prev.filter((u) => u.id !== blockedId));
      }
    } catch (err) {
      console.error('Unblock contact error:', err);
    }
  };

  // ============================================
  // WebRTC Native Call Actions
  // ============================================

  const createPeerConnection = (targetUserId) => {
    const pc = new RTCPeerConnection(peerConfiguration);
    peerConnectionRef.current = pc;

    pc.onicecandidate = (event) => {
      if (event.candidate && socketRef.current) {
        socketRef.current.emit('webrtc_signal', {
          senderId: user.id,
          receiverId: targetUserId,
          candidate: event.candidate
        });
      }
    };

    pc.ontrack = (event) => {
      if (event.streams && event.streams[0]) {
        setRemoteStream(event.streams[0]);
      }
    };

    return pc;
  };

  const callUser = async (targetUser, type) => {
    if (callState !== 'idle') return;

    setCallPartner(targetUser);
    setCallType(type);
    setCallState('ringing_out');
    setIsMuted(false);
    setIsCameraOff(false);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: type === 'video'
      });
      
      localStreamRef.current = stream;
      setLocalStream(stream);

      const pc = createPeerConnection(targetUser.id);
      stream.getTracks().forEach((track) => pc.addTrack(track, stream));

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      if (socketRef.current) {
        socketRef.current.emit('call_user', {
          callerId: user.id,
          receiverId: targetUser.id,
          type,
          offer,
          callerName: user.username,
          callerAvatar: user.avatar
        });
      }
    } catch (err) {
      console.error('Media open or offer creation error:', err);
      alert('Could not access microphone/camera. Please check permissions.');
      cleanupCall();
    }
  };

  const acceptCall = async () => {
    if (callState !== 'ringing_in' || !callPartner) return;

    setIsMuted(false);
    setIsCameraOff(false);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: callType === 'video'
      });

      localStreamRef.current = stream;
      setLocalStream(stream);

      const pc = createPeerConnection(callPartner.id);
      stream.getTracks().forEach((track) => pc.addTrack(track, stream));

      const offer = socketRef.current.pendingOffer;
      await pc.setRemoteDescription(new RTCSessionDescription(offer));

      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      if (socketRef.current) {
        socketRef.current.emit('accept_call', {
          callerId: callPartner.id,
          receiverId: user.id,
          answer
        });
      }

      setCallState('active');
    } catch (err) {
      console.error('Error accepting call:', err);
      alert('Could not access microphone/camera. Call declined.');
      rejectCall();
    }
  };

  const rejectCall = () => {
    if (callState !== 'ringing_in' || !callPartner) return;
    if (socketRef.current) {
      socketRef.current.emit('reject_call', { callerId: callPartner.id, receiverId: user.id });
    }
    cleanupCall();
  };

  const endCall = () => {
    if (callState === 'idle') return;
    if (socketRef.current && callPartner) {
      socketRef.current.emit('end_call', { callerId: user.id, receiverId: callPartner.id });
    }
    if (callState === 'active') {
      logCallEnd('completed', 0);
    }
    cleanupCall();
  };

  const cleanupCall = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
    }
    setLocalStream(null);
    setRemoteStream(null);
    setCallState('idle');
    setCallPartner(null);
    setCallType(null);
    setIsMuted(false);
    setIsCameraOff(false);
  };

  const toggleMute = () => {
    if (localStreamRef.current) {
      const audioTrack = localStreamRef.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsMuted(!audioTrack.enabled);
      }
    }
  };

  const toggleCamera = () => {
    if (localStreamRef.current && callType === 'video') {
      const videoTrack = localStreamRef.current.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setIsCameraOff(!videoTrack.enabled);
      }
    }
  };

  // Messaging controls supporting quoted replies and file attachments
  const sendChatMessage = (content, filePayload = null, parentId = null) => {
    if (!socketRef.current) return;

    const payload = {
      senderId: user.id,
      content,
      parentId
    };

    if (selectedGroup) {
      payload.groupId = selectedGroup.id;
    } else if (selectedChatUser) {
      payload.receiverId = selectedChatUser.id;
    }

    if (filePayload) {
      payload.fileData = filePayload.fileData; // Base64 Data String
      payload.fileName = filePayload.fileName;
      payload.fileType = filePayload.fileType;
    }

    socketRef.current.emit('send_message', payload);
  };

  const sendTyping = () => {
    if (!socketRef.current) return;
    const payload = { senderId: user.id };
    if (selectedGroup) {
      payload.groupId = selectedGroup.id;
    } else if (selectedChatUser) {
      payload.receiverId = selectedChatUser.id;
    }
    socketRef.current.emit('typing', payload);
  };

  const sendStopTyping = () => {
    if (!socketRef.current) return;
    const payload = { senderId: user.id };
    if (selectedGroup) {
      payload.groupId = selectedGroup.id;
    } else if (selectedChatUser) {
      payload.receiverId = selectedChatUser.id;
    }
    socketRef.current.emit('stop_typing', payload);
  };

  const reactMessage = (messageId, emoji) => {
    if (!socketRef.current) return;
    const payload = { messageId, emoji };
    if (selectedGroup) {
      payload.groupId = selectedGroup.id;
    } else if (selectedChatUser) {
      payload.partnerId = selectedChatUser.id;
    }
    socketRef.current.emit('react_message', payload);
  };

  const unsendMessage = (messageId) => {
    if (!socketRef.current) return;
    const payload = { messageId };
    if (selectedGroup) {
      payload.groupId = selectedGroup.id;
    } else if (selectedChatUser) {
      payload.partnerId = selectedChatUser.id;
    }
    socketRef.current.emit('unsend_message', payload);
  };

  // Safe wrapper for switching channels
  const selectChatUserChannel = (u) => {
    setSelectedGroup(null);
    setSelectedChatUser(u);
  };

  const selectGroupChannel = (g) => {
    setSelectedChatUser(null);
    setSelectedGroup(g);
  };

  return (
    <SocketContext.Provider
      value={{
        socket,
        onlineUsers,
        
        // Channel selections
        selectedChatUser,
        setSelectedChatUser: selectChatUserChannel,
        selectedGroup,
        setSelectedGroup: selectGroupChannel,
        groups,
        createGroup,
        
        // Block mappings
        blockedUsers,
        hasBlockedPartner,
        isBlockedByPartner,
        blockContact,
        unblockContact,

        // Messaging actions
        messages,
        setMessages,
        typingUsers,
        sendMessage: sendChatMessage,
        sendTyping,
        sendStopTyping,
        reactMessage,
        unsendMessage,
        
        // Calling parameters
        callState,
        callType,
        callPartner,
        localStream,
        remoteStream,
        isMuted,
        isCameraOff,
        
        // Call actions
        callUser,
        acceptCall,
        rejectCall,
        endCall,
        toggleMute,
        toggleCamera
      }}
    >
      {children}
    </SocketContext.Provider>
  );
}

export const useSocket = () => useContext(SocketContext);
