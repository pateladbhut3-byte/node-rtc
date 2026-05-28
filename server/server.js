const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
require('dotenv').config();

const { connectDB } = require('./config/database');
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const chatRoutes = require('./routes/chats');
const callRoutes = require('./routes/calls');
const groupRoutes = require('./routes/groups');
const blockRoutes = require('./routes/blocks');
const socketHandler = require('./sockets/socketHandler');

const app = express();
const server = http.createServer(app);

// Socket.io initialization with open CORS for flexible development
const io = socketIo(server, {
  cors: {
    origin: '*', // Allows development client from any port
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    credentials: true
  }
});

// Middlewares
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  credentials: true
}));
app.use(express.json({ limit: '50mb' })); // Increased limit to support file Base64 uploads up to ~35MB
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Health Check Route
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Aether Server is healthy and operational.' });
});

// API Routes mounting
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/chats', chatRoutes);
app.use('/api/calls', callRoutes);
app.use('/api/groups', groupRoutes);
app.use('/api/blocks', blockRoutes);

// Custom Error Handling Middleware
app.use((err, req, res, next) => {
  console.error('💥 Unhandled server error:', err);
  res.status(500).json({ message: 'Internal Server Error. Please contact support.' });
});

// Initialize Socket.io signaling
socketHandler(io);

const PORT = process.env.PORT || 5000;

// Connect DB and Start Listening
async function startServer() {
  await connectDB();
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Aether Backend Server running on port ${PORT}`);
  });
}

startServer();
