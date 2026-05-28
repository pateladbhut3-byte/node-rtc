const User = require('./User');
const Message = require('./Message');
const Call = require('./Call');
const Group = require('./Group');
const GroupMember = require('./GroupMember');
const Block = require('./Block');

// User & Message Associations
User.hasMany(Message, { as: 'sentMessages', foreignKey: 'senderId', onDelete: 'CASCADE' });
User.hasMany(Message, { as: 'receivedMessages', foreignKey: 'receiverId', onDelete: 'CASCADE' });
Message.belongsTo(User, { as: 'sender', foreignKey: 'senderId' });
Message.belongsTo(User, { as: 'receiver', foreignKey: 'receiverId', allowNull: true });

// Message self-referencing association (for quoting/replies)
Message.belongsTo(Message, { as: 'parent', foreignKey: 'parentId', allowNull: true });
Message.hasMany(Message, { as: 'replies', foreignKey: 'parentId' });

// Message & Group Associations
Group.hasMany(Message, { as: 'groupMessages', foreignKey: 'groupId', onDelete: 'CASCADE' });
Message.belongsTo(Group, { as: 'group', foreignKey: 'groupId', allowNull: true });

// User & Call Associations (for call history logs)
User.hasMany(Call, { as: 'initiatedCalls', foreignKey: 'callerId', onDelete: 'CASCADE' });
User.hasMany(Call, { as: 'receivedCalls', foreignKey: 'receiverId', onDelete: 'CASCADE' });
Call.belongsTo(User, { as: 'caller', foreignKey: 'callerId' });
Call.belongsTo(User, { as: 'receiver', foreignKey: 'receiverId' });

// Group Associations
User.hasMany(Group, { as: 'createdGroups', foreignKey: 'creatorId', onDelete: 'CASCADE' });
Group.belongsTo(User, { as: 'creator', foreignKey: 'creatorId' });

// Group membership associations (Many-to-Many via GroupMember)
Group.hasMany(GroupMember, { as: 'memberships', foreignKey: 'groupId', onDelete: 'CASCADE' });
GroupMember.belongsTo(Group, { as: 'group', foreignKey: 'groupId' });

User.hasMany(GroupMember, { as: 'groupMemberships', foreignKey: 'userId', onDelete: 'CASCADE' });
GroupMember.belongsTo(User, { as: 'user', foreignKey: 'userId' });

// Blocking System Associations
User.hasMany(Block, { as: 'blockedContacts', foreignKey: 'blockerId', onDelete: 'CASCADE' });
Block.belongsTo(User, { as: 'blocker', foreignKey: 'blockerId' });

User.hasMany(Block, { as: 'blockedByContacts', foreignKey: 'blockedId', onDelete: 'CASCADE' });
Block.belongsTo(User, { as: 'blocked', foreignKey: 'blockedId' });

module.exports = {
  User,
  Message,
  Call,
  Group,
  GroupMember,
  Block
};




