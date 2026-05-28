const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Call = sequelize.define('Call', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true
  },
  type: {
    type: DataTypes.ENUM('voice', 'video'),
    allowNull: false
  },
  status: {
    type: DataTypes.ENUM('missed', 'rejected', 'completed', 'ongoing'),
    defaultValue: 'ongoing'
  },
  duration: {
    type: DataTypes.INTEGER, // duration in seconds
    defaultValue: 0
  },
  startedAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  },
  endedAt: {
    type: DataTypes.DATE,
    allowNull: true
  }
}, {
  timestamps: true
});

module.exports = Call;
