import { BOT_PROFILES } from "../src/data/botProfiles.js"
import { MAX_ENERGY, START_TIME, genCode, genPuzzle, pickFogTarget } from "../src/utils/gameHelpers.js"

const PLAYER_COLORS = ["#00f5ff", "#ff006e", "#00ff9f", "#ffe600", "#ff8c00"]
const rooms = new Map()
const matchQueue = []

function createGameState() {
  return {
    puzzle: [],
    timeLeft: START_TIME,
    scores: {},
    solvedMap: {},
    foggedIds: new Set(),
    energies: {},
    streaks: {},
    leaderboard: [],
    winner: "",
  }
}

function createRoom(code, maxPlayers, hostPlayer) {
  return {
    code,
    maxPlayers,
    hostId: hostPlayer.id,
    players: [hostPlayer],
    status: "waiting",
    countdown: null,
    chatMessages: [],
    game: createGameState(),
    timers: {
      countdown: null,
      game: null,
      bots: [],
    },
  }
}

function toPublicPlayer(player) {
  return {
    id: player.id,
    name: player.name,
    color: player.color,
    avatar: player.avatar || (player.isBot ? "🤖" : "⚡"),
    isBot: Boolean(player.isBot),
  }
}

function buildRoomState(room) {
  return {
    code: room.code,
    maxPlayers: room.maxPlayers,
    hostId: room.hostId,
    roomPlayers: room.players.filter((player) => !player.isBot).map(toPublicPlayer),
    activeBots: room.players.filter((player) => player.isBot).map(toPublicPlayer),
    status: room.status,
    countdown: room.countdown,
    puzzle: room.game.puzzle,
    timeLeft: room.game.timeLeft,
    scores: room.game.scores,
    solvedMap: room.game.solvedMap,
    foggedIds: [...room.game.foggedIds],
    energies: room.game.energies,
    leaderboard: room.game.leaderboard,
    winner: room.game.winner,
    chatMessages: room.chatMessages,
  }
}

function emitRoomState(io, room) {
  io.to(room.code).emit("room:state", buildRoomState(room))
}

function emitRoomNotification(io, room, message, type = "") {
  io.to(room.code).emit("room:notification", {
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    message,
    type,
  })
}

function appendChatMessage(room, sender, text, type = "player") {
  const safeText = `${text ?? ""}`.trim().slice(0, 180)
  if (!safeText) {
    return
  }

  room.chatMessages = [
    ...room.chatMessages,
    {
      id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      userId: sender.id ?? "system",
      name: sender.name ?? "SYSTEM",
      avatar: sender.avatar ?? "💬",
      text: safeText,
      type,
      createdAt: new Date().toISOString(),
    },
  ].slice(-40)
}

function removeFromQueue({ socketId, userId } = {}) {
  const index = matchQueue.findIndex(
    (entry) => (socketId && entry.socketId === socketId) || (userId && entry.user.id === userId),
  )

  if (index === -1) {
    return null
  }

  return matchQueue.splice(index, 1)[0]
}

function emitQueueStatus(target, active, message = "") {
  if (!target) {
    return
  }

  target.emit("queue:status", { active, message })
}

function createQuickMatchRoom(io, waitingEntry, socket, user) {
  const waitingSocket = io.sockets.sockets.get(waitingEntry.socketId)
  if (!waitingSocket) {
    return null
  }

  const roomCode = genCode()
  const hostPlayer = {
    id: waitingEntry.user.id,
    name: waitingEntry.user.username,
    color: PLAYER_COLORS[0],
    avatar: waitingEntry.user.avatar || "⚡",
    socketId: waitingEntry.socketId,
    isBot: false,
  }

  const room = createRoom(roomCode, 2, hostPlayer)
  const guestPlayer = buildHumanPlayer(room, socket, user)
  room.players.push(guestPlayer)
  appendChatMessage(room, { name: "SYSTEM", avatar: "🤖" }, `Quick match created for ${hostPlayer.name} and ${guestPlayer.name}.`, "system")

  rooms.set(roomCode, room)
  waitingSocket.join(roomCode)
  socket.join(roomCode)
  emitQueueStatus(waitingSocket, false, `Match found: ${roomCode}`)
  emitQueueStatus(socket, false, `Match found: ${roomCode}`)
  emitRoomState(io, room)
  emitRoomNotification(io, room, `Quick match ready in room ${roomCode}.`)

  return room
}

function clearRoomTimers(room) {
  if (room.timers.countdown) {
    clearInterval(room.timers.countdown)
    room.timers.countdown = null
  }

  if (room.timers.game) {
    clearInterval(room.timers.game)
    room.timers.game = null
  }

  room.timers.bots.forEach((timerId) => clearTimeout(timerId))
  room.timers.bots = []
}

function findRoomBySocketId(socketId) {
  return [...rooms.values()].find((room) => room.players.some((player) => player.socketId === socketId))
}

function findHumanPlayer(room, userId) {
  return room.players.find((player) => !player.isBot && player.id === userId)
}

function assignColor(room) {
  const humanCount = room.players.filter((player) => !player.isBot).length
  return PLAYER_COLORS[humanCount % PLAYER_COLORS.length]
}

function ensureOpenRoom(room) {
  return room && room.status !== "live" && room.status !== "countdown"
}

function maybeFinishBoard(io, room, reason) {
  const unavailableTiles = Object.keys(room.game.solvedMap).length + room.game.foggedIds.size
  if (room.status === "live" && room.game.puzzle.length && unavailableTiles >= room.game.puzzle.length) {
    finishGame(io, room, reason)
  }
}

function applyFogPenalty(io, room) {
  const target = pickFogTarget(room.game.puzzle, room.game.solvedMap, room.game.foggedIds)
  if (!target) {
    return
  }

  room.game.foggedIds.add(target.id)
  emitRoomNotification(io, room, `System overload: ${target.question} was fogged.`, "panic")
}

function markCorrectSolve(io, room, solver, cell, socket) {
  room.game.solvedMap[cell.id] = solver.name
  room.game.scores[solver.name] = (room.game.scores[solver.name] ?? 0) + cell.points

  if (!solver.isBot) {
    const nextEnergy = Math.min(MAX_ENERGY, (room.game.energies[solver.id] ?? MAX_ENERGY) + 1)
    room.game.energies[solver.id] = nextEnergy
    room.game.streaks[solver.id] = (room.game.streaks[solver.id] ?? 0) + 1

    const comboText = room.game.streaks[solver.id] >= 2 ? `${room.game.streaks[solver.id]}x COMBO` : ""
    socket.emit("room:feedback", {
      cellId: cell.id,
      type: "fok",
      energy: nextEnergy,
      comboText,
    })

    emitRoomNotification(
      io,
      room,
      comboText ? `${solver.name} triggered ${comboText}!` : `${solver.name} solved ${cell.question} for +${cell.points}.`,
      comboText ? "combo" : "",
    )
  } else {
    emitRoomNotification(io, room, `${solver.name} solved ${cell.question} for +${cell.points}.`)
  }

  emitRoomState(io, room)
  maybeFinishBoard(io, room, "Board resolved.")
}

function handleWrongAnswer(io, room, player, cell, socket) {
  room.game.streaks[player.id] = 0
  const currentEnergy = room.game.energies[player.id] ?? MAX_ENERGY

  if (currentEnergy > 1) {
    const nextEnergy = currentEnergy - 1
    room.game.energies[player.id] = nextEnergy
    socket.emit("room:feedback", {
      cellId: cell.id,
      type: "fw",
      energy: nextEnergy,
    })
    emitRoomNotification(io, room, `${player.name} missed ${cell.question}.`, "error")
  } else {
    room.game.energies[player.id] = MAX_ENERGY
    socket.emit("room:feedback", {
      cellId: cell.id,
      type: "fw",
      energy: MAX_ENERGY,
    })
    emitRoomNotification(io, room, `${player.name} drained their energy reserve.`, "panic")
    applyFogPenalty(io, room)
  }

  emitRoomState(io, room)
  maybeFinishBoard(io, room, "Board resolved.")
}

function scheduleBots(io, room) {
  const bots = room.players.filter((player) => player.isBot)

  bots.forEach((bot) => {
    const loop = () => {
      if (room.status !== "live") {
        return
      }

      const openCells = room.game.puzzle.filter(
        (cell) => !room.game.solvedMap[cell.id] && !room.game.foggedIds.has(cell.id),
      )

      if (!openCells.length) {
        finishGame(io, room, "Board resolved.")
        return
      }

      const preferredCells = openCells.filter((cell) => cell.difficulty === bot.pref)
      const pool = preferredCells.length ? preferredCells : openCells
      const target = pool[Math.floor(Math.random() * pool.length)]
      const success = Math.random() <= bot.accuracy

      if (success) {
        room.game.streaks[bot.id] = (room.game.streaks[bot.id] ?? 0) + 1
        markCorrectSolve(io, room, bot, target, { emit: () => {} })
      } else {
        emitRoomNotification(io, room, `${bot.name} missed ${target.question}.`, "error")
      }

      const nextDelay = Math.max(1400, Math.round(bot.speed * (0.75 + Math.random() * 0.45)))
      const timerId = setTimeout(loop, nextDelay)
      room.timers.bots.push(timerId)
    }

    const initialTimer = setTimeout(loop, bot.speed)
    room.timers.bots.push(initialTimer)
  })
}

function finishGame(io, room, reason) {
  if (room.status !== "live") {
    return
  }

  clearRoomTimers(room)
  room.status = "over"
  room.countdown = null
  room.game.leaderboard = Object.entries(room.game.scores)
    .map(([name, score]) => ({ name, score }))
    .sort((left, right) => right.score - left.score)
  room.game.winner = room.game.leaderboard[0]?.name ?? "No winner"

  emitRoomState(io, room)
  emitRoomNotification(io, room, reason, "combo")
}

function startGame(io, room) {
  clearRoomTimers(room)

  room.status = "live"
  room.countdown = null
  room.game = createGameState()
  room.game.puzzle = genPuzzle(`${room.code}-${Date.now()}`)
  room.game.scores = room.players.reduce((scores, player) => {
    scores[player.name] = 0
    return scores
  }, {})
  room.game.energies = room.players
    .filter((player) => !player.isBot)
    .reduce((energies, player) => {
      energies[player.id] = MAX_ENERGY
      return energies
    }, {})

  emitRoomState(io, room)
  emitRoomNotification(io, room, "Round deployed. Claim the grid.")

  room.timers.game = setInterval(() => {
    if (room.status !== "live") {
      return
    }

    room.game.timeLeft = Math.max(0, room.game.timeLeft - 1)
    emitRoomState(io, room)

    if (room.game.timeLeft === 15) {
      emitRoomNotification(io, room, "Panic mode engaged.", "panic")
    }

    if (room.game.timeLeft === 0) {
      finishGame(io, room, "Timer expired.")
    }
  }, 1000)

  scheduleBots(io, room)
}

function startCountdown(io, room) {
  if (!ensureOpenRoom(room)) {
    return
  }

  clearRoomTimers(room)
  room.status = "countdown"
  room.countdown = 3
  emitRoomState(io, room)

  room.timers.countdown = setInterval(() => {
    if (room.countdown === null) {
      clearRoomTimers(room)
      return
    }

    room.countdown -= 1
    emitRoomState(io, room)

    if (room.countdown <= 0) {
      clearRoomTimers(room)
      room.countdown = 0
      emitRoomState(io, room)
      setTimeout(() => startGame(io, room), 550)
    }
  }, 1000)
}

function removePlayerFromRoom(io, room, socketId) {
  const leavingPlayer = room.players.find((player) => player.socketId === socketId)

  if (!leavingPlayer) {
    return
  }

  room.players = room.players.filter((player) => player.socketId !== socketId)

  const humans = room.players.filter((player) => !player.isBot)
  if (!humans.length) {
    clearRoomTimers(room)
    rooms.delete(room.code)
    return
  }

  if (room.hostId === leavingPlayer.id) {
    room.hostId = humans[0].id
    emitRoomNotification(io, room, `${humans[0].name} is now the host.`)
  }

  appendChatMessage(room, { name: "SYSTEM", avatar: "🤖" }, `${leavingPlayer.name} left the room.`, "system")
  emitRoomNotification(io, room, `${leavingPlayer.name} left the room.`, "error")
  emitRoomState(io, room)
}

function buildHumanPlayer(room, socket, user) {
  return {
    id: user.id,
    name: user.username,
    color: assignColor(room),
    avatar: user.avatar || "⚡",
    socketId: socket.id,
    isBot: false,
  }
}

export function registerSocketManager(io) {
  io.on("connection", (socket) => {
    socket.on("queue:join", ({ user }) => {
      if (!user?.id || !user?.username) {
        socket.emit("room:error", { message: "You must be logged in to join matchmaking." })
        return
      }

      removeFromQueue({ userId: user.id, socketId: socket.id })
      const waitingEntry = matchQueue.shift()

      if (waitingEntry && waitingEntry.user.id !== user.id) {
        createQuickMatchRoom(io, waitingEntry, socket, user)
        return
      }

      if (waitingEntry && waitingEntry.user.id === user.id) {
        matchQueue.unshift(waitingEntry)
      }

      matchQueue.push({ socketId: socket.id, user })
      emitQueueStatus(socket, true, "Searching for another pilot...")
    })

    socket.on("queue:leave", ({ userId }) => {
      removeFromQueue({ userId, socketId: socket.id })
      emitQueueStatus(socket, false, "Matchmaking cancelled.")
    })

    socket.on("room:create", ({ code, maxPlayers, user }) => {
      if (!user?.id || !user?.username) {
        socket.emit("room:error", { message: "You must be logged in to create a room." })
        return
      }

      const roomCode = (code || "").trim().toUpperCase()
      if (!roomCode) {
        socket.emit("room:error", { message: "Room code is required." })
        return
      }

      if (rooms.has(roomCode)) {
        socket.emit("room:error", { message: "This room code already exists. Try another one." })
        return
      }

      removeFromQueue({ userId: user.id, socketId: socket.id })

      const hostPlayer = {
        id: user.id,
        name: user.username,
        color: PLAYER_COLORS[0],
        avatar: user.avatar || "⚡",
        socketId: socket.id,
        isBot: false,
      }

      const room = createRoom(roomCode, Math.max(2, Number(maxPlayers) || 2), hostPlayer)
      appendChatMessage(room, { name: "SYSTEM", avatar: "🤖" }, `Room ${roomCode} created by ${hostPlayer.name}.`, "system")
      rooms.set(roomCode, room)
      socket.join(roomCode)
      emitRoomState(io, room)
      emitRoomNotification(io, room, `Room ${roomCode} created.`)
    })

    socket.on("room:join", ({ code, user }) => {
      if (!user?.id || !user?.username) {
        socket.emit("room:error", { message: "You must be logged in to join a room." })
        return
      }

      const roomCode = code?.trim().toUpperCase()
      const room = rooms.get(roomCode)

      if (!room) {
        socket.emit("room:error", { message: "Room not found. Ask the host to create it first." })
        return
      }

      if (!ensureOpenRoom(room)) {
        socket.emit("room:error", { message: "This match is already running. Wait for the next round." })
        return
      }

      removeFromQueue({ userId: user.id, socketId: socket.id })

      const existingPlayer = findHumanPlayer(room, user.id)
      if (existingPlayer) {
        existingPlayer.socketId = socket.id
        existingPlayer.avatar = user.avatar || existingPlayer.avatar || "⚡"
        socket.join(room.code)
        emitRoomState(io, room)
        emitRoomNotification(io, room, `${existingPlayer.name} reconnected.`)
        return
      }

      while (room.players.length >= room.maxPlayers) {
        const botIndex = room.players.findIndex((player) => player.isBot)
        if (botIndex === -1) {
          socket.emit("room:error", { message: "Room is full." })
          return
        }

        room.players.splice(botIndex, 1)
      }

      const player = buildHumanPlayer(room, socket, user)
      room.players.push(player)
      appendChatMessage(room, { name: "SYSTEM", avatar: "🤖" }, `${player.name} joined the room.`, "system")
      socket.join(room.code)
      emitRoomState(io, room)
      emitRoomNotification(io, room, `${player.name} joined the room.`)
    })

    socket.on("room:leave", ({ code, userId }) => {
      const room = rooms.get(code)
      if (!room || !userId) {
        return
      }

      const player = findHumanPlayer(room, userId)
      if (!player) {
        return
      }

      socket.leave(room.code)
      removePlayerFromRoom(io, room, player.socketId)
    })

    socket.on("room:add-bot", ({ code, userId }) => {
      const room = rooms.get(code)
      if (!room || room.hostId !== userId || !ensureOpenRoom(room)) {
        return
      }

      if (room.players.length >= room.maxPlayers) {
        socket.emit("room:error", { message: "Room is already full." })
        return
      }

      const nextBot = BOT_PROFILES.find((bot) => !room.players.some((player) => player.id === bot.id))
      if (!nextBot) {
        socket.emit("room:error", { message: "No more bot profiles are available." })
        return
      }

      room.players.push({
        id: nextBot.id,
        name: nextBot.name,
        color: nextBot.color,
        avatar: "🤖",
        isBot: true,
        pref: nextBot.pref,
        speed: nextBot.speed,
        accuracy: nextBot.accuracy,
      })

      emitRoomState(io, room)
      emitRoomNotification(io, room, `${nextBot.name} joined the room.`)
    })

    socket.on("room:remove-bot", ({ code, userId, botId }) => {
      const room = rooms.get(code)
      if (!room || room.hostId !== userId || !ensureOpenRoom(room)) {
        return
      }

      room.players = room.players.filter((player) => !(player.isBot && player.id === botId))
      emitRoomState(io, room)
    })

    socket.on("room:start", ({ code, userId }) => {
      const room = rooms.get(code)
      if (!room) {
        return
      }

      if (room.hostId !== userId) {
        socket.emit("room:error", { message: "Only the host can start the room." })
        return
      }

      if (room.players.length < 2) {
        socket.emit("room:error", { message: "At least two players are required to start." })
        return
      }

      startCountdown(io, room)
    })

    socket.on("room:chat", ({ code, userId, text }) => {
      const room = rooms.get(code)
      if (!room) {
        return
      }

      const player = findHumanPlayer(room, userId)
      if (!player) {
        socket.emit("room:error", { message: "Player not found in this room." })
        return
      }

      appendChatMessage(room, player, text)
      emitRoomState(io, room)
    })

    socket.on("game:submit-answer", ({ code, userId, cellId, answer }) => {
      const room = rooms.get(code)
      if (!room || room.status !== "live") {
        return
      }

      const player = findHumanPlayer(room, userId)
      if (!player) {
        socket.emit("room:error", { message: "Player not found in this room." })
        return
      }

      const cell = room.game.puzzle.find((entry) => entry.id === cellId)
      if (!cell || room.game.solvedMap[cell.id] || room.game.foggedIds.has(cell.id)) {
        return
      }

      const numericAnswer = Number(answer)
      if (Number.isNaN(numericAnswer) || numericAnswer !== cell.answer) {
        handleWrongAnswer(io, room, player, cell, socket)
        return
      }

      markCorrectSolve(io, room, player, cell, socket)
    })

    socket.on("disconnect", () => {
      removeFromQueue({ socketId: socket.id })

      const room = findRoomBySocketId(socket.id)
      if (!room) {
        return
      }

      removePlayerFromRoom(io, room, socket.id)
    })
  })
}
