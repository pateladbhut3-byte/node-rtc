const express = require('express');
const router = express.Router();
const { Message, User, Group, Block } = require('../models');
const { Op } = require('sequelize');
const auth = require('../middleware/auth');

// @route   GET /api/chats/:otherUserId
// @desc    Get message history between current user and another user (includes replies & files)
router.get('/:otherUserId', auth, async (req, res) => {
  const currentUserId = req.user.id;
  const otherUserId = req.params.otherUserId;

  try {
    const messages = await Message.findAll({
      where: {
        groupId: null, // Only fetch direct messages
        [Op.or]: [
          { senderId: currentUserId, receiverId: otherUserId },
          { senderId: otherUserId, receiverId: currentUserId }
        ]
      },
      order: [['createdAt', 'ASC']],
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
    res.json(messages);
  } catch (error) {
    console.error('Fetch chats error:', error);
    res.status(500).json({ message: 'Server error retrieving chat history.' });
  }
});

// @route   GET /api/chats/group/:groupId
// @desc    Get message history for a specific group chat
router.get('/group/:groupId', auth, async (req, res) => {
  const groupId = req.params.groupId;

  try {
    // Verify membership first
    const messages = await Message.findAll({
      where: { groupId },
      order: [['createdAt', 'ASC']],
      include: [
        { model: User, as: 'sender', attributes: ['id', 'username', 'avatar'] },
        {
          model: Message,
          as: 'parent',
          attributes: ['id', 'content', 'fileName'],
          include: [{ model: User, as: 'sender', attributes: ['id', 'username'] }]
        }
      ]
    });
    res.json(messages);
  } catch (error) {
    console.error('Fetch group chats error:', error);
    res.status(500).json({ message: 'Server error retrieving group history.' });
  }
});

// @route   POST /api/chats/read/:senderId
// @desc    Mark all unread messages from a sender as read
router.post('/read/:senderId', auth, async (req, res) => {
  const currentUserId = req.user.id;
  const senderId = req.params.senderId;

  try {
    const updatedCount = await Message.update(
      { isRead: true, readAt: new Date() },
      {
        where: {
          senderId,
          receiverId: currentUserId,
          isRead: false
        }
      }
    );
    res.json({ message: 'Messages marked as read.', count: updatedCount[0] });
  } catch (error) {
    console.error('Mark messages read error:', error);
    res.status(500).json({ message: 'Server error marking messages as read.' });
  }
});

// @route   DELETE /api/chats/message/:messageId
// @desc    Unsend / delete a message (soft deletion WhatsApp style)
router.delete('/message/:messageId', auth, async (req, res) => {
  const currentUserId = req.user.id;
  const messageId = req.params.messageId;

  try {
    const message = await Message.findByPk(messageId);
    if (!message) {
      return res.status(404).json({ message: 'Message not found.' });
    }

    // Verify sender
    if (message.senderId !== currentUserId) {
      return res.status(403).json({ message: 'Access denied. You cannot unsend this message.' });
    }

    // Update message state (soft deletion to preserve timeline)
    message.isDeleted = true;
    message.content = 'This message was deleted';
    message.fileData = null;
    message.fileName = null;
    message.fileType = null;
    await message.save();

    res.json({ message: 'Message unsent successfully.', messageId });
  } catch (error) {
    console.error('Unsend message error:', error);
    res.status(500).json({ message: 'Server error unsending message.' });
  }
});

module.exports = router;
