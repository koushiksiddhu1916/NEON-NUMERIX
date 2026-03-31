# 🚀 Neon Numerix - Cyberpunk Math Arena

[![GitHub Repo](https://img.shields.io/badge/GitHub-Repo-blue?logo=github)](https://github.com/koushiksiddhu1916/NEON-NUMERIX)
[![Local Dev](https://img.shields.io/badge/Local-5173-green)](http://localhost:5173/)
[![API Server](https://img.shields.io/badge/API-5000-orange)](http://localhost:5000/)

## 🎮 Quick Start & Demo Links

**Local Development (Current):**
- Frontend: http://localhost:5173/
- Backend API: http://localhost:5000/
- MongoDB: mongodb://127.0.0.1:27017/neon_numerix

**Demo Login:** `demo@arena.dev` / `123456`

**GitHub Repo:** https://github.com/koushiksiddhu1916/NEON-NUMERIX/tree/blackboxai-publish

## ✨ Features
- 🔐 Real user auth with MongoDB
- 📊 Persistent player stats & leaderboards  
- ⚡ Realtime multiplayer via Socket.IO
- 🔗 Shareable room invite links
- 💬 Live room chat
- 👤 Custom avatars (⚡, 🔥, 💀, etc.)
- 🎯 Quick matchmaking & bot opponents
- 🎨 Cyberpunk neon UI/animations

## 🛠️ Tech Stack
```
Frontend: React 19 + Vite 8 + cyberpunk.css
Backend: Express 5 + Socket.IO 4 + Mongoose
Database: MongoDB
Deployment: Render/Railway ready
```

## 🚀 Local Development

```bash
# Install
npm install

# Full stack dev (recommended)
npm run dev:full
```
**Pins:**
```
Frontend: http://localhost:5173/ (dynamic port if busy)
Backend: http://localhost:5000/
MongoDB: localhost:27017 (neon_numerix DB auto-created)
```

**Or separate:**
```bash
npm run server      # Backend :5000
npm run dev         # Frontend :5173 (proxies /api & /socket.io)
```

## 🔧 Environment Variables (.env)

```env
# Server
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/neon_numerix

# Client (auto via Vite proxy)
VITE_API_URL=/api
```

## ☁️ Deployment Links & Configs

### Render (render.yaml included)
1. [Render.com](https://render.com) → New Web Service → Connect GitHub repo
2. Env: `MONGODB_URI` (e.g. MongoDB Atlas)
3. Auto deploys on push!

**Render Pins:**
```
Build: npm install && npm run build
Start: npm run server
```

### Railway (railway.json included)  
1. [Railway.app](https://railway.app) → New Project → Deploy from GitHub
2. Add `MONGODB_URI` variable
3. Instant deploy!

### MongoDB Setup
- [MongoDB Atlas Free Tier](https://www.mongodb.com/atlas)
- Local: [MongoDB Community](https://www.mongodb.com/try/download/community)

## 📁 Project Structure
```
├── server/          # Express + Socket.IO backend
├── src/             # React frontend
├── public/          # Static assets
├── render.yaml      # Render deployment
├── railway.json     # Railway deployment
└── package.json     # npm scripts ready
```

## 🐛 Troubleshooting

**EADDRINUSE :::5000**
```bash
netstat -ano | findstr :5000
taskkill /PID [PID] /F
```

**Ports busy?** Vite auto-tries next port (5174, etc.)

## 🎉 Play Now!
1. Open [localhost:5173](http://localhost:5173/)
2. Login demo or signup
3. Create/join room → Math arena awaits! ⚡🔥

**Happy hacking in the neon grid!** 🌃💻

