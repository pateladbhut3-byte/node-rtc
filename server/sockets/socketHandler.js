const { User, Message, GroupMember, Block } = require('../models');

// Track online users mapping: userId -> Set of socketIds
const onlineUsers = new Map();

module.exports = function (io) {
  io.on('connection', (socket) => {
    console.log(`🔌 New client socket connected: ${socket.id}`);

    // Register active user session
    socket.on('setup', async (data) => {
      const { userId } = data;
      if (!userId) return;

      socket.userId = userId;

      // Associate socket with userId
      if (!onlineUsers.has(userId)) {
        onlineUsers.set(userId, new Set());
      }
      onlineUsers.get(userId).add(socket.id);

      console.log(`👤 User ${userId} registered online with socket ${socket.id}`);

      // Set database user status as online
      try {
        await User.update({ status: 'online' }, { where: { id: userId } });
        // Broadcast user status to other contacts
        socket.broadcast.emit('user_status', {
          userId,
          status: 'online',
          lastSeen: new Date()
        });

        // AUTO JOIN GROUP ROOMS FOR USER
        const memberships = await GroupMember.findAll({ where: { userId } });
        memberships.forEach((m) => {
          socket.join(`group_${m.groupId}`);
          console.log(`👥 Socket ${socket.id} auto-joined group_${m.groupId}`);
        });

      } catch (err) {
        console.error('Error updating status or joining group rooms:', err);
      }

      // Join individual room for direct delivery
      socket.join(`user_${userId}`);

      // Acknowledge registration with current list of online user IDs
      const activeIds = Array.from(onlineUsers.keys());
      socket.emit('online_users_list', activeIds);
    });

    // Handle Join Group explicitly (for newly created groups)
    socket.on('join_group', (data) => {
      const { groupId } = data;
      if (groupId) {
        socket.join(`group_${groupId}`);
        console.log(`👥 Socket ${socket.id} explicitly joined group_${groupId}`);
      }
    });

    // Handle incoming direct/group text or file message
    socket.on('send_message', async (data) => {
      const { senderId, receiverId, groupId, content, fileData, fileName, fileType, parentId } = data;
      if (!senderId || (!receiverId && !groupId)) return;

      try {
        // Enforce Block System Check for Direct Messages
        if (receiverId) {
          const isBlocked = await Block.findOne({
            where: {
              [Block.sequelize.Sequelize.Op.or]: [
                { blockerId: senderId, blockedId: receiverId },
                { blockerId: receiverId, blockedId: senderId }
              ]
            }
          });

          if (isBlocked) {
            socket.emit('error_message', { message: 'Message blocked. You cannot chat with this contact.' });
            return;
          }
        }

        // Save message to database
        const message = await Message.create({
          senderId,
          receiverId: receiverId || null,
          groupId: groupId || null,
          parentId: parentId || null,
          content,
          fileData: fileData || null,
          fileName: fileName || null,
          fileType: fileType || null,
          isRead: false
        });

        // Load associations
        const fullMessage = await Message.findByPk(message.id, {
          include: [
            { model: User, as: 'sender', attributes: ['id', 'username', 'avatar'] },
            { model: User, as: 'receiver', attributes: ['id', 'username', 'avatar'] },
            {
              model: Message,
              as: 'parent',
              attributes: ['id', 'content', 'fileName'],
              include: [{ model: User, as: 'sender', attributes: ['id', 'username'] }]
            }
          ]
        });

        if (groupId) {
          // Route message to group room
          io.to(`group_${groupId}`).emit('new_message', fullMessage);
        } else {
          // Relays to direct recipient room
          io.to(`user_${receiverId}`).emit('new_message', fullMessage);
          // Sync back to sender's other sockets
          io.to(`user_${senderId}`).emit('message_sent', fullMessage);
        }
      } catch (err) {
        console.error('Error saving/sending message:', err);
      }
    });

    // Handle message typing indicators
    socket.on('typing', (data) => {
      const { senderId, receiverId, groupId } = data;
      if (groupId) {
        socket.to(`group_${groupId}`).emit('typing', { senderId, groupId });
      } else {
        io.to(`user_${receiverId}`).emit('typing', { senderId });
      }
    });

    socket.on('stop_typing', (data) => {
      const { senderId, receiverId, groupId } = data;
      if (groupId) {
        socket.to(`group_${groupId}`).emit('stop_typing', { senderId, groupId });
      } else {
        io.to(`user_${receiverId}`).emit('stop_typing', { senderId });
      }
    });

    // Handle message read receipts
    socket.on('message_read', async (data) => {
      const { senderId, receiverId } = data;
      if (!senderId || !receiverId) return;

      try {
        await Message.update(
          { isRead: true, readAt: new Date() },
          {
            where: {
              senderId,
              receiverId,
              isRead: false
            }
          }
        );

        io.to(`user_${senderId}`).emit('messages_marked_read', { receiverId });
      } catch (err) {
        console.error('Error updating read receipts:', err);
      }
    });

    // Handle Emoji Reactions
    socket.on('react_message', async (data) => {
      const { messageId, emoji, partnerId, groupId } = data;
      const userId = socket.userId;
      if (!messageId || !emoji || !userId) return;

      try {
        const message = await Message.findByPk(messageId);
        if (!message) return;

        let reactions = message.reactions || [];
        
        // Check if user already reacted with this emoji
        const existingIdx = reactions.findIndex((r) => r.userId === userId);
        if (existingIdx !== -1) {
          if (reactions[existingIdx].emoji === emoji) {
            // Clicked same emoji, toggle/remove reaction
            reactions.splice(existingIdx, 1);
          } else {
            // Update to new emoji
            reactions[existingIdx].emoji = emoji;
          }
        } else {
          // Get user details
          const u = await User.findByPk(userId, { attributes: ['username'] });
          reactions.push({
            userId,
            username: u ? u.username : 'User',
            emoji
          });
        }

        // Update DB
        message.reactions = reactions;
        await message.save();

        // Broadcast reaction sync to clients
        const payload = { messageId, reactions };
        if (groupId) {
          io.to(`group_${groupId}`).emit('message_reacted', payload);
        } else {
          io.to(`user_${partnerId}`).emit('message_reacted', payload);
          io.to(`user_${userId}`).emit('message_reacted', payload);
        }
      } catch (err) {
        console.error('Error updating message reaction:', err);
      }
    });

    // Handle Unsending/Deleting Messages
    socket.on('unsend_message', async (data) => {
      const { messageId, partnerId, groupId } = data;
      const userId = socket.userId;
      if (!messageId || !userId) return;

      try {
        const message = await Message.findByPk(messageId);
        if (!message || message.senderId !== userId) return;

        message.isDeleted = true;
        message.content = 'This message was deleted';
        message.fileData = null;
        message.fileName = null;
        message.fileType = null;
        await message.save();

        if (groupId) {
          io.to(`group_${groupId}`).emit('message_unsent', { messageId });
        } else {
          io.to(`user_${partnerId}`).emit('message_unsent', { messageId });
          io.to(`user_${userId}`).emit('message_unsent', { messageId });
        }
      } catch (err) {
        console.error('Error unsending message socket:', err);
      }
    });

    // ============================================
    // WebRTC Calling Signaling Handlers with Block Check
    // ============================================

    socket.on('call_user', async (data) => {
      const { callerId, receiverId, type, offer, callerName, callerAvatar } = data;
      
      try {
        // Enforce block checking on calls
        const isBlocked = await Block.findOne({
          where: {
            [Block.sequelize.Sequelize.Op.or]: [
              { blockerId: callerId, blockedId: receiverId },
              { blockerId: receiverId, blockedId: callerId }
            ]
          }
        });

        if (isBlocked) {
          // Instantly reject caller with block notification
          io.to(`user_${callerId}`).emit('call_rejected', { receiverId, blocked: true });
          return;
        }

        console.log(`📞 Calling user ${receiverId} from ${callerId} (Type: ${type})`);
        io.to(`user_${receiverId}`).emit('incoming_call', {
          callerId,
          callerName,
          callerAvatar,
          type,
          offer
        });
      } catch (err) {
        console.error('Call block check error:', err);
      }
    });

    socket.on('accept_call', (data) => {
      const { callerId, receiverId, answer } = data;
      io.to(`user_${callerId}`).emit('call_accepted', {
        receiverId,
        answer
      });
    });

    socket.on('reject_call', (data) => {
      const { callerId, receiverId } = data;
      io.to(`user_${callerId}`).emit('call_rejected', {
        receiverId
      });
    });

    socket.on('webrtc_signal', (data) => {
      const { senderId, receiverId, candidate, sdp } = data;
      io.to(`user_${receiverId}`).emit('webrtc_signal', {
        senderId,
        candidate,
        sdp
      });
    });

    socket.on('end_call', (data) => {
      const { callerId, receiverId } = data;
      io.to(`user_${receiverId}`).emit('call_ended', { senderId: socket.userId });
      io.to(`user_${callerId}`).emit('call_ended', { senderId: socket.userId });
    });

    // Handle socket disconnect
    socket.on('disconnect', async () => {
      const userId = socket.userId;
      if (!userId) return;

      console.log(`🔌 Client socket disconnected: ${socket.id} (User: ${userId})`);

      const userSockets = onlineUsers.get(userId);
      if (userSockets) {
        userSockets.delete(socket.id);
        if (userSockets.size === 0) {
          onlineUsers.delete(userId);
          console.log(`👤 User ${userId} is now offline.`);

          try {
            const lastSeenDate = new Date();
            await User.update(
              { status: 'offline', lastSeen: lastSeenDate },
              { where: { id: userId } }
            );

            // Broadcast offline state to other users
            socket.broadcast.emit('user_status', {
              userId,
              status: 'offline',
              lastSeen: lastSeenDate
            });
          } catch (err) {
            console.error('Error updating status to offline:', err);
          }
        }
      }
    });
  });
};
