const express = require('express');
const router = express.Router();
const { Group, GroupMember, User } = require('../models');
const auth = require('../middleware/auth');

// @route   POST /api/groups
// @desc    Create a new group chat
router.post('/', auth, async (req, res) => {
  const { name, description, avatar, memberIds } = req.body;
  const creatorId = req.user.id;

  try {
    if (!name) {
      return res.status(400).json({ message: 'Please provide a group name.' });
    }

    // Create the Group
    const group = await Group.create({
      name,
      description,
      avatar,
      creatorId
    });

    // Add Creator as Admin
    await GroupMember.create({
      groupId: group.id,
      userId: creatorId,
      role: 'admin'
    });

    // Add other members if provided
    if (memberIds && Array.isArray(memberIds)) {
      const memberPromises = memberIds
        .filter((id) => id !== creatorId) // Prevent duplicate creator
        .map((id) =>
          GroupMember.create({
            groupId: group.id,
            userId: id,
            role: 'member'
          })
        );
      await Promise.all(memberPromises);
    }

    // Fetch full group details with members
    const fullGroup = await Group.findByPk(group.id, {
      include: [
        {
          model: GroupMember,
          as: 'memberships',
          include: [{ model: User, as: 'user', attributes: ['id', 'username', 'avatar', 'status'] }]
        }
      ]
    });

    res.status(201).json(fullGroup);
  } catch (error) {
    console.error('Create group error:', error);
    res.status(500).json({ message: 'Server error creating group.' });
  }
});

// @route   GET /api/groups
// @desc    Get all groups current user is a member of
router.get('/', auth, async (req, res) => {
  const userId = req.user.id;

  try {
    const memberships = await GroupMember.findAll({
      where: { userId },
      include: [
        {
          model: Group,
          as: 'group',
          include: [
            {
              model: GroupMember,
              as: 'memberships',
              include: [{ model: User, as: 'user', attributes: ['id', 'username', 'avatar'] }]
            }
          ]
        }
      ]
    });

    // Extract groups from memberships
    const groups = memberships.map((m) => m.group).filter(Boolean);
    res.json(groups);
  } catch (error) {
    console.error('Fetch groups error:', error);
    res.status(500).json({ message: 'Server error retrieving groups list.' });
  }
});

// @route   GET /api/groups/:id
// @desc    Get details of a specific group
router.get('/:id', auth, async (req, res) => {
  try {
    const group = await Group.findByPk(req.params.id, {
      include: [
        {
          model: GroupMember,
          as: 'memberships',
          include: [{ model: User, as: 'user', attributes: ['id', 'username', 'avatar', 'status', 'lastSeen'] }]
        }
      ]
    });

    if (!group) {
      return res.status(404).json({ message: 'Group not found.' });
    }

    // Verify current user is a member of the group
    const isMember = group.memberships.some((m) => m.userId === req.user.id);
    if (!isMember) {
      return res.status(403).json({ message: 'Access denied. You are not a member of this group.' });
    }

    res.json(group);
  } catch (error) {
    console.error('Fetch group details error:', error);
    res.status(500).json({ message: 'Server error fetching group details.' });
  }
});

module.exports = router;
