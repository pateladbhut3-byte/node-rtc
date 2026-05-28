const express = require('express');
const router = express.Router();
const { Call, User } = require('../models');
const { Op } = require('sequelize');
const auth = require('../middleware/auth');

// @route   GET /api/calls
// @desc    Get user call history
router.get('/', auth, async (req, res) => {
  const currentUserId = req.user.id;

  try {
    const calls = await Call.findAll({
      where: {
        [Op.or]: [
          { callerId: currentUserId },
          { receiverId: currentUserId }
        ]
      },
      order: [['createdAt', 'DESC']],
      include: [
        { model: User, as: 'caller', attributes: ['id', 'username', 'avatar'] },
        { model: User, as: 'receiver', attributes: ['id', 'username', 'avatar'] }
      ]
    });
    res.json(calls);
  } catch (error) {
    console.error('Fetch calls error:', error);
    res.status(500).json({ message: 'Server error retrieving call history.' });
  }
});

// @route   POST /api/calls
// @desc    Create a new call log entry (ongoing status)
router.post('/', auth, async (req, res) => {
  const { receiverId, type } = req.body;
  const callerId = req.user.id;

  try {
    if (!receiverId || !type) {
      return res.status(400).json({ message: 'Please provide receiverId and type (voice or video).' });
    }

    const call = await Call.create({
      callerId,
      receiverId,
      type,
      status: 'ongoing',
      startedAt: new Date()
    });

    // Load associations
    const fullCall = await Call.findByPk(call.id, {
      include: [
        { model: User, as: 'caller', attributes: ['id', 'username', 'avatar'] },
        { model: User, as: 'receiver', attributes: ['id', 'username', 'avatar'] }
      ]
    });

    res.status(201).json(fullCall);
  } catch (error) {
    console.error('Create call log error:', error);
    res.status(500).json({ message: 'Server error logging call start.' });
  }
});

// @route   PUT /api/calls/:id
// @desc    Update a call log entry (end call, log duration, set status)
router.put('/:id', auth, async (req, res) => {
  const { status, duration } = req.body;
  const callId = req.params.id;

  try {
    const call = await Call.findByPk(callId);
    if (!call) {
      return res.status(404).json({ message: 'Call log entry not found.' });
    }

    if (status) {
      call.status = status; // completed, rejected, missed
    }
    
    if (duration !== undefined) {
      call.duration = duration;
    }

    call.endedAt = new Date();
    await call.save();

    res.json(call);
  } catch (error) {
    console.error('Update call log error:', error);
    res.status(500).json({ message: 'Server error logging call termination.' });
  }
});

module.exports = router;
