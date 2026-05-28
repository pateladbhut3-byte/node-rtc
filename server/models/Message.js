const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Message = sequelize.define('Message', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true
  },
  content: {
    type: DataTypes.TEXT,
    allowNull: true // Allow null content if a file is uploaded!
  },
  isRead: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  readAt: {
    type: DataTypes.DATE,
    allowNull: true
  },
  fileData: {
    type: DataTypes.TEXT, // Base64 representation of file
    allowNull: true
  },
  fileName: {
    type: DataTypes.STRING,
    allowNull: true
  },
  fileType: {
    type: DataTypes.STRING,
    allowNull: true
  },
  isDeleted: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  reactions: {
    type: DataTypes.TEXT, // Stores JSON array: [{"userId": 1, "username": "adbhu", "emoji": "👍"}]
    defaultValue: '[]',
    get() {
      const rawValue = this.getDataValue('reactions');
      try {
        return rawValue ? JSON.parse(rawValue) : [];
      } catch (err) {
        return [];
      }
    },
    set(value) {
      this.setDataValue('reactions', JSON.stringify(value || []));
    }
  }
}, {
  timestamps: true
});

module.exports = Message;
