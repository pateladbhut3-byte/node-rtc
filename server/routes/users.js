const express = require('express');
const router = express.Router();
const { User } = require('../models');
const { Op } = require('sequelize');
const auth = require('../middleware/auth');

// @route   GET /api/users
// @desc    Get all registered users (excluding current user)
router.get('/', auth, async (req, res) => {
  try {
    const users = await User.findAll({
      where: {
        id: {
          [Op.ne]: req.user.id
        }
      },
      attributes: ['id', 'username', 'email', 'avatar', 'status', 'lastSeen'],
      order: [['username', 'ASC']]
    });
    res.json(users);
  } catch (error) {
    console.error('Fetch users error:', error);
    res.status(500).json({ message: 'Server error fetching contact list.' });
  }
});

// @route   PUT /api/users/profile
// @desc    Update user profile (username, avatar)
router.put('/profile', auth, async (req, res) => {
  const { username, avatar } = req.body;

  try {
    const user = await User.findByPk(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    if (username) {
      // Check if username is already taken by someone else
      const duplicateUser = await User.findOne({
        where: {
          username,
          id: { [Op.ne]: req.user.id }
        }
      });
      if (duplicateUser) {
        return res.status(400).json({ message: 'Username is already taken by another contact.' });
      }
      user.username = username;
    }

    if (avatar !== undefined) {
      user.avatar = avatar; // Expected as Base64 encoded string or image path
    }

    await user.save();

    res.json({
      id: user.id,
      username: user.username,
      email: user.email,
      avatar: user.avatar,
      status: user.status
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ message: 'Server error updating profile details.' });
  }
});

module.exports = router;
