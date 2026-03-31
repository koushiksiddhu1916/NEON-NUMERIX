# Neon Numerix

A cyberpunk multiplayer math arena built with:

- `React + Vite`
- `Express + Socket.IO`
- `MongoDB + Mongoose`

## Features

- real signup/login with MongoDB
- saved player stats
- realtime room sync
- shareable invite links
- live room chat
- avatar selection
- quick matchmaking
- bot opponents

## Local run

```bash
npm install
npm run server
npm run dev:host -- --port 5175
```

Open:

```text
http://localhost:5175/
```

## Environment

Create `.env`:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/neon_numerix
VITE_API_URL=/api
```

## Deploy on Render

This repo already includes `render.yaml`.

1. Push the project to GitHub.
2. Create a new **Web Service** on Render.
3. Connect the repo.
4. Set `MONGODB_URI` in Render environment variables.
5. Deploy.

Render will use:

- build command: `npm install && npm run build`
- start command: `npm run server`

## Deploy on Railway

This repo already includes `railway.json`.

1. Push the project to GitHub.
2. Create a new Railway project from the repo.
3. Add `MONGODB_URI`.
4. Deploy.

## Demo account

```text
demo@arena.dev
123456
```
