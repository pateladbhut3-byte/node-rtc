# AetherChat: Real-Time Chat & calling WebRTC Application

AetherChat is a premium, state-of-the-art real-time messaging and voice/video calling application. It features a modern glassmorphic dashboard, responsive layout, dark/light theme options, online/offline status tracking, real-time message read receipts, typing indicators, and seamless peer-to-peer audio/video calling using native HTML5 WebRTC.

---

## 🌟 Key Features
- **User Authentication:** Robust JWT-based secure register, login, and token session persistence.
- **Real-Time Text Messaging:** Sub-millisecond direct delivery with Typing Indicators and Read Receipts (single/double checkmarks).
- **One-to-One Calling:** High-fidelity Video and Voice calls orchestrated via Socket.io signaling and connected via WebRTC.
- **Media Controls:** Switch camera on/off, mute/unmute microphone, and quick end-call buttons.
- **Incoming Call Overlay:** Bouncing smartphone-inspired screen with accept/reject audio and visual cues.
- **Call History Logs:** Chronological record of completed/missed/rejected calls with quick redial buttons.
- **Profile Hub:** Dynamic personalized gradient avatar generator, Base64 profile photo uploader, and theme toggle.
- **Database Fallback:** Out-of-the-box local SQLite fallback if a MySQL database is not connected.

---

## ⚙️ Technology Stack
- **Frontend:** React.js, Tailwind CSS (Vite build engine)
- **Backend:** Node.js, Express.js
- **Signaling & Messaging:** Socket.io
- **WebRTC Peer Protocol:** Native HTML5 `RTCPeerConnection`
- **Database & ORM:** MySQL & Sequelize ORM (with automatic SQLite backup)

---

## 📁 Directory Structure
```
realtime-chat-app/
├── README.md
├── client/                 # React & Tailwind client codebase
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── vercel.json
│   └── src/
│       ├── main.jsx
│       ├── index.css
│       ├── App.jsx
│       ├── context/        # Theme, Auth, and WebRTC Socket context handlers
│       ├── components/     # Reusable glass widgets
│       └── pages/          # Landing, Auth, Dashboard, and Profile pages
└── server/                 # Node.js & Express server codebase
    ├── package.json
    ├── server.js
    ├── database.sql        # Standard MySQL schema setup
    ├── .env
    ├── config/             # Sequelize instance loader
    ├── models/             # Sequelize database schemas
    ├── routes/             # Authentication & user profile API routes
    ├── middleware/         # Token validation interceptors
    └── sockets/            # WebRTC and messaging Socket handlers
```

---

## 🔌 Socket.io API Event Documentation

AetherChat uses WebSocket events to coordinate messaging states and manage the WebRTC signaling connection handshakes:

| Event Name | Transmitted By | Description | Payload |
| :--- | :--- | :--- | :--- |
| `setup` | Client | Authenticates socket channel on login | `{ userId }` |
| `user_status` | Server | Broadcasts contact status transitions | `{ userId, status, lastSeen }` |
| `send_message` | Client | Submits new message to save & route | `{ senderId, receiverId, content }` |
| `new_message` | Server | Delivers incoming message to recipient room | `{ id, senderId, receiverId, content }` |
| `typing` | Client | Signals user has started writing | `{ senderId, receiverId }` |
| `stop_typing` | Client | Signals user has paused/stopped | `{ senderId, receiverId }` |
| `message_read` | Client | Triggers bulk unread message updates | `{ senderId, receiverId }` |
| `messages_marked_read` | Server | Relays read state changes back to sender | `{ receiverId }` |
| `call_user` | Client | Relays call proposal and SDP Offer | `{ callerId, receiverId, type, offer }` |
| `incoming_call` | Server | Alerts target contact of incoming dial | `{ callerId, callerName, type, offer }` |
| `accept_call` | Client | Accepts dial proposal, sending SDP Answer | `{ callerId, receiverId, answer }` |
| `call_accepted` | Server | Relays peer connection answer to caller | `{ answer }` |
| `reject_call` | Client | Declines incoming dial proposal | `{ callerId, receiverId }` |
| `call_rejected` | Server | Signals that call target declined call | `{ receiverId }` |
| `webrtc_signal` | Client | Transmits candidate routing nodes (ICE) | `{ senderId, receiverId, candidate }` |
| `end_call` | Client | Explicitly hangs up dial channel | `{ callerId, receiverId }` |
| `call_ended` | Server | Tells opposite contact to sever media stream | `{ senderId }` |

---

## 🚀 Quick Local Setup

AetherChat is pre-configured with a **local SQLite fallback**. This means you do **not** need a running MySQL server to start running and testing the application locally!

### Step 1: Install Dependencies
Run npm installations in both frontend and backend directories:
```bash
# Server dependencies
cd server
npm install

# Client dependencies
cd ../client
npm install
```

### Step 2: Configure Environment Variables
Inside the `server` folder, a default `.env` file has been created.
If you wish to use **MySQL**, ensure a schema is created, and customize the database credentials:
```env
PORT=5000
JWT_SECRET=aether_super_secret_key_123

# MySQL configuration (Uncomment to use MySQL instead of local SQLite fallback)
DB_DIALECT=mysql
DB_HOST=localhost
DB_PORT=3306
DB_NAME=realtime_chat
DB_USER=root
DB_PASSWORD=your_password
```

### Step 3: Run the Application
Open two terminal windows to launch the server and client concurrently:

**Terminal 1 (Backend Server):**
```bash
cd server
npm run dev
```
*(Server will start on `http://localhost:5000` and automatically create/migrate tables inside SQLite or MySQL)*

**Terminal 2 (Frontend Client):**
```bash
cd client
npm run dev
```
*(Client server will start on `http://localhost:5173`)*

Open your browser and navigate to `http://localhost:5173`. You can register two separate accounts on different browser windows (e.g. standard and incognito mode) to test instant chat messaging, typing states, and high-fidelity video/voice WebRTC calls!

---

## ☁️ Deployment Guide

### Important: WebSocket Requirement

This app uses **Socket.io** (WebSockets) for real-time messaging and calling.  
**Vercel does not support persistent WebSocket connections.**  
The backend must be deployed on a platform that supports WebSockets natively.

---

### Step 1: Deploy the Backend (Render)

Render supports WebSockets out of the box and has a free tier.

1. Push the project to a GitHub repository.
2. Go to [Render Dashboard](https://dashboard.render.com) → **New +** → **Web Service**.
3. Connect your GitHub repo and use these settings:
   - **Root Directory:** `server`
   - **Runtime:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `node server.js`
   - **Plan:** Free
4. Add these environment variables:
   - `JWT_SECRET` → Set a long random string (Render can auto-generate)
   - `CORS_ORIGIN` → Your Vercel frontend URL (e.g. `https://your-app.vercel.app`)
5. Deploy and copy the URL (e.g. `https://aether-server.onrender.com`).

> **Note:** SQLite is used by default. Data will persist on Render's paid plans; on the free tier, data resets after inactivity.

---

### Step 2: Deploy the Frontend (Vercel)

1. In the [Vercel Dashboard](https://vercel.com), click **Add New** → **Project**.
2. Import your GitHub repository.
3. Set the **Root Directory** to `client`.
4. Vercel will auto-detect Vite — no build config changes needed.
5. Add this environment variable:
   - `VITE_BACKEND_URL` → Your Render server URL (e.g. `https://aether-server.onrender.com`)
6. Click **Deploy**.

Your app is live at `https://your-app.vercel.app`.

---

### Alternative Backend Hosts

| Platform | WebSocket Support | Notes |
|----------|-----------------|-------|
| [Render](https://render.com) | ✅ Native | Free tier, easy setup |
| [Railway](https://railway.app) | ✅ Native | Free credits to start |
| [Fly.io](https://fly.io) | ✅ Native | Free allowance, requires Docker |
| [Heroku](https://heroku.com) | ✅ With worker dyno | Requires WebSocket dyno config |
