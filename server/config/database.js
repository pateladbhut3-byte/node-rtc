const { Sequelize } = require('sequelize');
const path = require('path');
require('dotenv').config();

let sequelize;

const dbHost = process.env.DB_HOST || 'localhost';
const dbUser = process.env.DB_USER || 'root';
const dbPassword = process.env.DB_PASSWORD || '';
const dbName = process.env.DB_NAME || 'realtime_chat';
const dbPort = process.env.DB_PORT || 3306;

if (process.env.DB_DIALECT === 'mysql' || (process.env.DB_HOST && process.env.DB_USER)) {
  console.log('🔄 Attempting connection to MySQL database...');
  sequelize = new Sequelize(dbName, dbUser, dbPassword, {
    host: dbHost,
    port: dbPort,
    dialect: 'mysql',
    logging: false,
    pool: {
      max: 5,
      min: 0,
      acquire: 30000,
      idle: 10000
    }
  });
} else {
  console.log('⚠️ No MySQL configuration found. Falling back to local SQLite database...');
  sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: path.join(__dirname, '..', 'chat.sqlite'),
    logging: false
  });
}

// Connect and authenticate
async function connectDB() {
  try {
    await sequelize.authenticate();
    console.log('✅ Database connected successfully.');
    
    // Try to sync with alter: true
    try {
      await sequelize.sync({ alter: true });
      console.log('✅ Database tables synchronized.');
    } catch (syncError) {
      console.warn('⚠️ Table synchronization failed with alter: true due to database structural changes:', syncError.message);
      console.log('🔄 Resolving schema constraints by recreating tables fresh...');
      await sequelize.sync({ force: true });
      console.log('✅ Database tables successfully synchronized fresh.');
    }
  } catch (error) {
    if (sequelize.options.dialect === 'mysql') {
      console.warn('❌ MySQL connection failed! Falling back to local SQLite database to prevent crash...', error.message);
      sequelize = new Sequelize({
        dialect: 'sqlite',
        storage: path.join(__dirname, '..', 'chat.sqlite'),
        logging: false
      });
      await sequelize.authenticate();
      console.log('✅ SQLite Database connected successfully (MySQL fallback).');
      
      try {
        await sequelize.sync({ alter: true });
        console.log('✅ SQLite tables synchronized.');
      } catch (sqliteSyncError) {
        console.warn('⚠️ SQLite alter-sync failed. Syncing fresh with force: true...', sqliteSyncError.message);
        await sequelize.sync({ force: true });
        console.log('✅ SQLite tables successfully synchronized fresh.');
      }
    } else {
      console.error('❌ Database connection failed permanently:', error);
      process.exit(1);
    }
  }
}

module.exports = { sequelize, connectDB };
