import { existsSync } from "node:fs"
import { createServer } from "node:http"
import path from "node:path"
import { fileURLToPath } from "node:url"
import bcrypt from "bcryptjs"
import cors from "cors"
import dotenv from "dotenv"
import express from "express"
import mongoose from "mongoose"
import { Server } from "socket.io"
import User from "./models/User.js"
import { registerSocketManager } from "./socketManager.js"

dotenv.config()

const PORT = Number(process.env.PORT || 5000)
const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/neon_numerix"
const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const DIST_DIR = path.join(ROOT_DIR, "dist")

const app = express()
const httpServer = createServer(app)
const io = new Server(httpServer, {
  cors: {
    origin: true,
    methods: ["GET", "POST"],
  },
})

registerSocketManager(io)

app.use(cors({ origin: true }))
app.use(express.json())

function sanitizeUser(user) {
  return {
    id: user._id.toString(),
    username: user.username,
    email: user.email,
    avatar: user.avatar || "⚡",
    stats: {
      gamesPlayed: user.stats?.gamesPlayed ?? 0,
      gamesWon: user.stats?.gamesWon ?? 0,
      problemsSolved: user.stats?.problemsSolved ?? 0,
      totalTimeSpent: user.stats?.totalTimeSpent ?? 0,
      bestTime: user.stats?.bestTime ?? 0,
    },
    lastPlayedAt: user.lastPlayedAt,
    createdAt: user.createdAt,
  }
}

async function seedDemoUser() {
  const existingUser = await User.findOne({ email: "demo@arena.dev" })

  if (existingUser) {
    return
  }

  const passwordHash = await bcrypt.hash("123456", 10)

  await User.create({
    username: "DemoPilot",
    email: "demo@arena.dev",
    passwordHash,
    avatar: "⚡",
  })
}

app.get("/api/health", (_request, response) => {
  response.json({
    ok: true,
    database: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
  })
})

app.post("/api/auth/signup", async (request, response) => {
  try {
    const username = request.body.username?.trim()
    const email = request.body.email?.trim().toLowerCase()
    const password = request.body.password?.trim()
    const avatar = request.body.avatar?.trim() || "⚡"

    if (!username || !email || !password) {
      return response.status(400).json({ message: "Username, email, and password are required." })
    }

    const existingUser = await User.findOne({ email })
    if (existingUser) {
      return response.status(409).json({ message: "An account with this email already exists." })
    }

    const passwordHash = await bcrypt.hash(password, 10)
    const user = await User.create({ username, email, passwordHash, avatar })

    return response.status(201).json({ user: sanitizeUser(user) })
  } catch (error) {
    console.error("Signup failed", error)
    return response.status(500).json({ message: "Unable to create the account right now." })
  }
})

app.post("/api/auth/login", async (request, response) => {
  try {
    const email = request.body.email?.trim().toLowerCase()
    const password = request.body.password?.trim()

    if (!email || !password) {
      return response.status(400).json({ message: "Email and password are required." })
    }

    const user = await User.findOne({ email })
    if (!user) {
      return response.status(401).json({ message: "Invalid email or password." })
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash)
    if (!isMatch) {
      return response.status(401).json({ message: "Invalid email or password." })
    }

    return response.json({ user: sanitizeUser(user) })
  } catch (error) {
    console.error("Login failed", error)
    return response.status(500).json({ message: "Unable to log in right now." })
  }
})

app.get("/api/users/:userId", async (request, response) => {
  try {
    const user = await User.findById(request.params.userId)

    if (!user) {
      return response.status(404).json({ message: "User not found." })
    }

    return response.json({ user: sanitizeUser(user) })
  } catch (error) {
    console.error("User lookup failed", error)
    return response.status(500).json({ message: "Unable to load the user profile." })
  }
})

app.post("/api/stats/match", async (request, response) => {
  try {
    const { userId, won = false, problemsSolved = 0, timeSpent = 0 } = request.body

    if (!userId) {
      return response.status(400).json({ message: "User ID is required." })
    }

    const user = await User.findById(userId)
    if (!user) {
      return response.status(404).json({ message: "User not found." })
    }

    const solvedCount = Math.max(0, Number(problemsSolved) || 0)
    const secondsSpent = Math.max(0, Number(timeSpent) || 0)

    user.stats.gamesPlayed += 1
    user.stats.gamesWon += won ? 1 : 0
    user.stats.problemsSolved += solvedCount
    user.stats.totalTimeSpent += secondsSpent

    if (won && (!user.stats.bestTime || secondsSpent < user.stats.bestTime)) {
      user.stats.bestTime = secondsSpent
    }

    user.lastPlayedAt = new Date()

    await user.save()

    return response.json({
      message: "Match stats saved.",
      user: sanitizeUser(user),
    })
  } catch (error) {
    console.error("Saving stats failed", error)
    return response.status(500).json({ message: "Unable to save match stats." })
  }
})

if (existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR))

  app.get(/^(?!\/api|\/socket\.io).*/, (_request, response) => {
    response.sendFile(path.join(DIST_DIR, "index.html"))
  })
}

async function startServer() {
  try {
    await mongoose.connect(MONGODB_URI)
    console.log(`Connected to MongoDB at ${MONGODB_URI}`)
    await seedDemoUser()

    httpServer.listen(PORT, () => {
      console.log(`API + Socket.IO server running on http://localhost:${PORT}`)
    })
  } catch (error) {
    console.error("Failed to start server", error)
    process.exit(1)
  }
}

startServer()
