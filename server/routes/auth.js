const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const { User } = require('../models');
const auth = require('../middleware/auth');
const { Op } = require('sequelize');
require('dotenv').config();

const JWT_SECRET = process.env.JWT_SECRET || 'aether_super_secret_key_123';

// Generate Token Helper
const generateToken = (user) => {
  return jwt.sign(
    { id: user.id, username: user.username, email: user.email },
    JWT_SECRET,
    { expiresIn: '30d' }
  );
};

// @route   POST /api/auth/register
// @desc    Register a new user
router.post('/register', async (req, res) => {
  const { username, email, password } = req.body;

  try {
    if (!username || !email || !password) {
      return res.status(400).json({ message: 'Please provide username, email, and password.' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const normalizedUsername = username.trim();

    // Check if user already exists
    let existingUser = await User.findOne({ where: { email: normalizedEmail } });
    if (existingUser) {
      return res.status(400).json({ message: 'A user with this email already exists.' });
    }

    existingUser = await User.findOne({ where: { username: normalizedUsername } });
    if (existingUser) {
      return res.status(400).json({ message: 'Username is already taken.' });
    }

    // Create user
    const user = await User.create({
      username: normalizedUsername,
      email: normalizedEmail,
      password
    });

    // Generate Token
    const token = generateToken(user);

    res.status(201).json({
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        avatar: user.avatar,
        status: user.status
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    if (error.name === 'SequelizeValidationError' || error.name === 'SequelizeUniqueConstraintError') {
      const messages = error.errors.map(err => err.message).join(', ');
      return res.status(400).json({ message: messages });
    }
    res.status(500).json({ message: 'Server error during registration.' });
  }
});

// @route   POST /api/auth/login
// @desc    Authenticate user & get token
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  try {
    if (!email || !password) {
      return res.status(400).json({ message: 'Please provide both email and password.' });
    }

    const normalizedEmail = email.toLowerCase().trim();

    // Find User
    const user = await User.findOne({ where: { email: normalizedEmail } });
    if (!user) {
      return res.status(400).json({ message: 'Invalid credentials.' });
    }

    // Check password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials.' });
    }

    // Generate Token
    const token = generateToken(user);

    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        avatar: user.avatar,
        status: user.status
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    if (error.name === 'SequelizeValidationError' || error.name === 'SequelizeUniqueConstraintError') {
      const messages = error.errors.map(err => err.message).join(', ');
      return res.status(400).json({ message: messages });
    }
    res.status(500).json({ message: 'Server error during authentication.' });
  }
});

// @route   GET /api/auth/me
// @desc    Get current user profile
router.get('/me', auth, async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: { exclude: ['password'] }
    });
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }
    res.json(user);
  } catch (error) {
    console.error('Fetch profile error:', error);
    res.status(500).json({ message: 'Server error fetching profile details.' });
  }
});

// @route   POST /api/auth/forgot-password
// @desc    Generate password reset PIN and print to console (development mode)
router.post('/forgot-password', async (req, res) => {
  const { email } = req.body;

  try {
    if (!email) {
      return res.status(400).json({ message: 'Please provide email address.' });
    }

    const normalizedEmail = email.toLowerCase().trim();

    const user = await User.findOne({ where: { email: normalizedEmail } });
    if (!user) {
      // Security practice: do not reveal if user does not exist, but for developer testing we can return success
      return res.status(200).json({ message: 'If an account matches that email, a reset PIN has been sent.' });
    }

    // Generate a simple 6-digit numeric recovery PIN
    const resetPin = Math.floor(100000 + Math.random() * 900000).toString();
    const expiry = new Date(Date.now() + 60 * 60 * 1000); // 1 hour expiry

    user.resetToken = resetPin;
    user.resetTokenExpiry = expiry;
    await user.save();

    // PRINT PIN DIRECTLY TO SERVER LOG FOR EASY SANDBOX TESTING!
    console.log('\n======================================================');
    console.log(`🔑 [PASSWORD RESET REQUEST FOR ${normalizedEmail}]`);
    console.log(`👉 recovery 6-digit PIN: ${resetPin}`);
    console.log(`⏰ Expiration time: ${expiry.toLocaleTimeString()}`);
    console.log('======================================================\n');

    res.json({ message: 'If an account matches that email, a reset PIN has been sent.' });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ message: 'Server error generating recovery PIN.' });
  }
});

// @route   POST /api/auth/reset-password
// @desc    Verify PIN and reset user password
router.post('/reset-password', async (req, res) => {
  const { email, pin, newPassword } = req.body;

  try {
    if (!email || !pin || !newPassword) {
      return res.status(400).json({ message: 'Please provide email, recovery PIN, and new password.' });
    }

    const normalizedEmail = email.toLowerCase().trim();

    const user = await User.findOne({
      where: {
        email: normalizedEmail,
        resetToken: pin,
        resetTokenExpiry: {
          [Op.gt]: new Date() // Expiry is greater than current time
        }
      }
    });

    if (!user) {
      return res.status(400).json({ message: 'Invalid email, recovery PIN, or the PIN has expired.' });
    }

    // Update password (auto hashes via Sequelize model hooks!)
    user.password = newPassword;
    user.resetToken = null;
    user.resetTokenExpiry = null;
    await user.save();

    res.json({ message: 'Password has been reset successfully. You can now login.' });
  } catch (error) {
    console.error('Reset password error:', error);
    if (error.name === 'SequelizeValidationError' || error.name === 'SequelizeUniqueConstraintError') {
      const messages = error.errors.map(err => err.message).join(', ');
      return res.status(400).json({ message: messages });
    }
    res.status(500).json({ message: 'Server error during password resetting.' });
  }
});

module.exports = router;
