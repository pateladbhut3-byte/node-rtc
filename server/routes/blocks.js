const express = require('express');
const router = express.Router();
const { Block, User } = require('../models');
const { Op } = require('sequelize');
const auth = require('../middleware/auth');

// @route   POST /api/blocks/block
// @desc    Block a user
router.post('/block', auth, async (req, res) => {
  const blockerId = req.user.id;
  const { blockedId } = req.body;

  try {
    if (!blockedId) {
      return res.status(400).json({ message: 'Please provide blockedId.' });
    }

    if (blockerId === Number(blockedId)) {
      return res.status(400).json({ message: 'You cannot block yourself.' });
    }

    // Check if already blocked
    const existingBlock = await Block.findOne({
      where: { blockerId, blockedId }
    });

    if (existingBlock) {
      return res.status(400).json({ message: 'User is already blocked.' });
    }

    await Block.create({ blockerId, blockedId });
    res.json({ message: 'User blocked successfully.', blockedId });
  } catch (error) {
    console.error('Block user error:', error);
    res.status(500).json({ message: 'Server error blocking user.' });
  }
});

// @route   POST /api/blocks/unblock
// @desc    Unblock a user
router.post('/unblock', auth, async (req, res) => {
  const blockerId = req.user.id;
  const { blockedId } = req.body;

  try {
    if (!blockedId) {
      return res.status(400).json({ message: 'Please provide blockedId.' });
    }

    const block = await Block.findOne({
      where: { blockerId, blockedId }
    });

    if (!block) {
      return res.status(400).json({ message: 'User is not blocked.' });
    }

    await block.destroy();
    res.json({ message: 'User unblocked successfully.', blockedId });
  } catch (error) {
    console.error('Unblock user error:', error);
    res.status(500).json({ message: 'Server error unblocking user.' });
  }
});

// @route   GET /api/blocks
// @desc    Get all users blocked by the current user
router.get('/', auth, async (req, res) => {
  const blockerId = req.user.id;

  try {
    const blocks = await Block.findAll({
      where: { blockerId },
      include: [{ model: User, as: 'blocked', attributes: ['id', 'username', 'avatar'] }]
    });

    const blockedUsers = blocks.map((b) => b.blocked).filter(Boolean);
    res.json(blockedUsers);
  } catch (error) {
    console.error('Fetch blocked users error:', error);
    res.status(500).json({ message: 'Server error fetching blocked contacts.' });
  }
});

// @route   GET /api/blocks/status/:userId
// @desc    Check block status between current user and target user
router.get('/status/:userId', auth, async (req, res) => {
  const currentUserId = req.user.id;
  const targetUserId = req.params.userId;

  try {
    // Has current user blocked target user?
    const hasBlocked = await Block.findOne({
      where: { blockerId: currentUserId, blockedId: targetUserId }
    });

    // Has target user blocked current user?
    const isBlockedBy = await Block.findOne({
      where: { blockerId: targetUserId, blockedId: currentUserId }
    });

    res.json({
      hasBlocked: !!hasBlocked,
      isBlockedBy: !!isBlockedBy
    });
  } catch (error) {
    console.error('Check block status error:', error);
    res.status(500).json({ message: 'Server error checking block relationships.' });
  }
});

module.exports = router;
