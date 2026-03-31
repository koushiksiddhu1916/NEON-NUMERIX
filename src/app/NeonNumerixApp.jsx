import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { loginUser, saveMatchStats, signupUser } from "../api/client"
import AuthScreen from "../components/AuthScreen"
import GameScreen from "../components/GameScreen"
import LobbyScreen from "../components/LobbyScreen"
import NotificationStack from "../components/NotificationStack"
import OverScreen from "../components/OverScreen"
import RoomScreen from "../components/RoomScreen"
import { getSocket } from "../realtime/socketClient"
import { genCode, MAX_ENERGY, START_TIME } from "../utils/gameHelpers"

const DEMO_CREDENTIALS = {
  email: "demo@arena.dev",
  password: "123456",
}

function getInviteCodeFromUrl() {
  if (typeof window === "undefined") {
    return ""
  }

  return new URLSearchParams(window.location.search).get("room")?.trim().toUpperCase() ?? ""
}

function buildInviteLink(code) {
  if (typeof window === "undefined" || !code) {
    return ""
  }

  const url = new URL(window.location.href)
  url.searchParams.set("room", code)
  return url.toString()
}

export default function NeonNumerixApp() {
  const [screen, setScreen] = useState("auth")
  const [roomStatus, setRoomStatus] = useState("idle")

  const [authTab, setAuthTab] = useState("login")
  const [aUsr, setAUsr] = useState("")
  const [aAvatar, setAAvatar] = useState("⚡")
  const [aEmail, setAEmail] = useState(DEMO_CREDENTIALS.email)
  const [aPass, setAPass] = useState(DEMO_CREDENTIALS.password)
  const [aErr, setAErr] = useState("")
  const [user, setUser] = useState(null)

  const [maxP, setMaxP] = useState(2)
  const [pendingInviteCode, setPendingInviteCode] = useState(() => getInviteCodeFromUrl())
  const [joinCode, setJoinCode] = useState(() => getInviteCodeFromUrl())
  const [lobbyErr, setLobbyErr] = useState("")
  const [queueActive, setQueueActive] = useState(false)
  const [queueMessage, setQueueMessage] = useState("")

  const [roomCode, setRoomCode] = useState("")
  const [roomPlayers, setRoomPlayers] = useState([])
  const [roomMax, setRoomMax] = useState(2)
  const [countdown, setCountdown] = useState(null)
  const [hostId, setHostId] = useState("")
  const [activeBots, setActiveBots] = useState([])

  const [puzzle, setPuzzle] = useState([])
  const [timeLeft, setTimeLeft] = useState(START_TIME)
  const [dispScores, setDispScores] = useState({})
  const [dispSolved, setDispSolved] = useState({})
  const [dispFogged, setDispFogged] = useState(new Set())
  const [energyMap, setEnergyMap] = useState({})
  const [selCell, setSelCell] = useState(null)
  const [ansInput, setAnsInput] = useState("")
  const [flashCell, setFlashCell] = useState(null)
  const [chatMessages, setChatMessages] = useState([])
  const [chatInput, setChatInput] = useState("")
  const [notifs, setNotifs] = useState([])
  const [comboFlash, setComboFlash] = useState("")

  const [leaderboard, setLeaderboard] = useState([])
  const [winner, setWinner] = useState("")

  const socketRef = useRef(null)
  const userRef = useRef(null)
  const matchReportedRef = useRef(false)

  useEffect(() => {
    userRef.current = user
  }, [user])

  const roomRoster = useMemo(() => [...roomPlayers, ...activeBots], [roomPlayers, activeBots])
  const isHost = Boolean(user?.id) && hostId === user.id
  const panicMode = roomStatus === "live" && timeLeft <= 15
  const myEnergy = user?.id ? energyMap[user.id] ?? MAX_ENERGY : MAX_ENERGY
  const activeSelectedCell =
    selCell && !dispSolved[selCell.id] && !dispFogged.has(selCell.id) ? selCell : null
  const inviteLink = useMemo(
    () => buildInviteLink(roomCode || pendingInviteCode || joinCode),
    [joinCode, pendingInviteCode, roomCode],
  )

  const syncInviteUrl = useCallback((code = "") => {
    if (typeof window === "undefined") {
      return
    }

    const url = new URL(window.location.href)

    if (code) {
      url.searchParams.set("room", code)
    } else {
      url.searchParams.delete("room")
    }

    window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`)
  }, [])

  const pushNotif = useCallback((message, type = "") => {
    const id = `${Date.now()}-${Math.random().toString(16).slice(2)}`
    setNotifs((current) => [...current, { id, message, type }].slice(-5))

    window.setTimeout(() => {
      setNotifs((current) => current.filter((item) => item.id !== id))
    }, 2900)
  }, [])

  const resetRoomState = useCallback(() => {
    setRoomStatus("idle")
    setQueueActive(false)
    setQueueMessage("")
    setRoomCode("")
    setRoomPlayers([])
    setActiveBots([])
    setRoomMax(2)
    setHostId("")
    setCountdown(null)
    setPuzzle([])
    setTimeLeft(START_TIME)
    setDispScores({})
    setDispSolved({})
    setDispFogged(new Set())
    setEnergyMap({})
    setSelCell(null)
    setAnsInput("")
    setFlashCell(null)
    setChatMessages([])
    setChatInput("")
    setComboFlash("")
    setLeaderboard([])
    setWinner("")
    matchReportedRef.current = false
  }, [])

  const applyRoomState = useCallback(
    (state) => {
      setRoomStatus(state.status ?? "waiting")
      setRoomCode(state.code ?? "")
      setJoinCode(state.code ?? "")
      setPendingInviteCode(state.code ?? "")
      setRoomPlayers(state.roomPlayers ?? [])
      setActiveBots(state.activeBots ?? [])
      setRoomMax(state.maxPlayers ?? 2)
      setHostId(state.hostId ?? "")
      setCountdown(state.countdown ?? null)
      setPuzzle(state.puzzle ?? [])
      setTimeLeft(state.timeLeft ?? START_TIME)
      setDispScores(state.scores ?? {})
      setDispSolved(state.solvedMap ?? {})
      setDispFogged(new Set(state.foggedIds ?? []))
      setEnergyMap(state.energies ?? {})
      setChatMessages(state.chatMessages ?? [])
      setLeaderboard(state.leaderboard ?? [])
      setWinner(state.winner ?? "")
      syncInviteUrl(state.code ?? "")

      if (state.status === "live") {
        matchReportedRef.current = false
        setScreen("game")
      } else if (state.status === "over") {
        setSelCell(null)
        setAnsInput("")
        setScreen("over")
      } else {
        setScreen("room")
      }
    },
    [syncInviteUrl],
  )

  useEffect(() => {
    const socket = getSocket()
    socketRef.current = socket

    const handleRoomState = (state) => {
      applyRoomState(state)
      setLobbyErr("")
    }

    const handleRoomNotification = (notification) => {
      pushNotif(notification.message, notification.type)
    }

    const handleFeedback = (feedback) => {
      if (feedback.cellId && feedback.type) {
        setFlashCell({ id: feedback.cellId, type: feedback.type })
        window.setTimeout(() => setFlashCell(null), 380)
      }

      if (typeof feedback.energy === "number" && userRef.current?.id) {
        setEnergyMap((current) => ({
          ...current,
          [userRef.current.id]: feedback.energy,
        }))
      }

      if (feedback.comboText) {
        setComboFlash(feedback.comboText)
        window.setTimeout(() => setComboFlash(""), 850)
      }
    }

    const handleRoomError = ({ message }) => {
      setAErr(message)
      setLobbyErr(message)
      pushNotif(message, "error")
    }

    const handleQueueStatus = ({ active, message }) => {
      setQueueActive(Boolean(active))
      setQueueMessage(message || "")
    }

    socket.on("room:state", handleRoomState)
    socket.on("room:notification", handleRoomNotification)
    socket.on("room:feedback", handleFeedback)
    socket.on("room:error", handleRoomError)
    socket.on("queue:status", handleQueueStatus)

    return () => {
      socket.off("room:state", handleRoomState)
      socket.off("room:notification", handleRoomNotification)
      socket.off("room:feedback", handleFeedback)
      socket.off("room:error", handleRoomError)
      socket.off("queue:status", handleQueueStatus)
    }
  }, [applyRoomState, pushNotif])

  useEffect(() => {
    if (screen !== "over" || !user?.id || !leaderboard.length || matchReportedRef.current) {
      return
    }

    matchReportedRef.current = true
    const problemsSolved = Object.values(dispSolved).filter((solver) => solver === user.username).length
    const timeSpent = Math.max(0, START_TIME - timeLeft)
    const won = winner === user.username

    saveMatchStats({
      userId: user.id,
      won,
      problemsSolved,
      timeSpent,
    })
      .then(({ user: updatedUser }) => {
        setUser(updatedUser)
        pushNotif("Match stats saved to MongoDB.")
      })
      .catch((error) => {
        pushNotif(error.message || "Unable to save match stats.", "error")
      })
  }, [dispSolved, leaderboard, pushNotif, screen, timeLeft, user, winner])

  const emitSocketEvent = useCallback(
    (eventName, payload) => {
      const socket = socketRef.current
      if (!socket?.connected) {
        pushNotif("Realtime server is not connected.", "error")
        return false
      }

      socket.emit(eventName, payload)
      return true
    },
    [pushNotif],
  )

  const joinRealtimeRoom = useCallback(
    (codeValue, currentUser, options = {}) => {
      if (!currentUser) {
        return
      }

      const code = codeValue.trim().toUpperCase()
      if (code.length < 4) {
        setLobbyErr("Enter at least 4 characters for the room code.")
        return
      }

      setAErr("")
      setLobbyErr("")
      setPendingInviteCode(code)
      setJoinCode(code)
      syncInviteUrl(code)
      emitSocketEvent("room:join", {
        code,
        user: {
          id: currentUser.id,
          username: currentUser.username,
          email: currentUser.email,
          avatar: currentUser.avatar,
        },
      })

      if (options.fromInvite) {
        pushNotif(`Connecting to room ${code}...`)
      }
    },
    [emitSocketEvent, pushNotif, syncInviteUrl],
  )

  const handleAuthSubmit = useCallback(
    async (event) => {
      event.preventDefault()
      setAErr("")

      const email = aEmail.trim().toLowerCase()
      const password = aPass.trim()
      const username = aUsr.trim()

      if (!email || !password || (authTab === "signup" && !username)) {
        setAErr("Fill in all required fields.")
        return
      }

      try {
        if (authTab === "signup") {
          const { user: createdUser } = await signupUser({ username, email, password, avatar: aAvatar })
          setUser(createdUser)

          if (pendingInviteCode) {
            joinRealtimeRoom(pendingInviteCode, createdUser, { fromInvite: true })
            return
          }

          setScreen("lobby")
          pushNotif(`Welcome, ${createdUser.username}.`)
          return
        }

        const { user: loggedInUser } = await loginUser({ email, password })
        setUser(loggedInUser)

        if (pendingInviteCode) {
          joinRealtimeRoom(pendingInviteCode, loggedInUser, { fromInvite: true })
          return
        }

        setScreen("lobby")
        pushNotif(`Welcome back, ${loggedInUser.username}.`)
      } catch (error) {
        setAErr(error.message || "Unable to connect to the auth server.")
      }
    },
    [aAvatar, aEmail, aPass, aUsr, authTab, joinRealtimeRoom, pendingInviteCode, pushNotif],
  )

  const handleCreateRoom = useCallback(() => {
    if (!user) {
      return
    }

    const code = genCode()
    setAErr("")
    setLobbyErr("")
    setPendingInviteCode(code)
    setJoinCode(code)
    syncInviteUrl(code)
    emitSocketEvent("room:create", {
      code,
      maxPlayers: maxP,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        avatar: user.avatar,
      },
    })
  }, [emitSocketEvent, maxP, syncInviteUrl, user])

  const handleJoinRoom = useCallback(() => {
    if (!user) {
      return
    }

    joinRealtimeRoom(joinCode, user)
  }, [joinCode, joinRealtimeRoom, user])

  const handleQuickMatch = useCallback(() => {
    if (!user) {
      return
    }

    if (queueActive) {
      emitSocketEvent("queue:leave", { userId: user.id })
      return
    }

    setLobbyErr("")
    emitSocketEvent("queue:join", {
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        avatar: user.avatar,
      },
    })
  }, [emitSocketEvent, queueActive, user])

  const handleLogout = useCallback(() => {
    if (user?.id) {
      emitSocketEvent("queue:leave", { userId: user.id })
    }

    if (roomCode && user?.id) {
      emitSocketEvent("room:leave", {
        code: roomCode,
        userId: user.id,
      })
    }

    resetRoomState()
    setUser(null)
    setScreen("auth")
    setPendingInviteCode("")
    setJoinCode("")
    setLobbyErr("")
    syncInviteUrl("")
  }, [emitSocketEvent, resetRoomState, roomCode, syncInviteUrl, user])

  const handleAddBot = useCallback(() => {
    if (!roomCode || !user?.id) {
      return
    }

    emitSocketEvent("room:add-bot", {
      code: roomCode,
      userId: user.id,
    })
  }, [emitSocketEvent, roomCode, user])

  const handleRemoveBot = useCallback(
    (botId) => {
      if (!roomCode || !user?.id) {
        return
      }

      emitSocketEvent("room:remove-bot", {
        code: roomCode,
        userId: user.id,
        botId,
      })
    },
    [emitSocketEvent, roomCode, user],
  )

  const handleCopyCode = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(roomCode)
      pushNotif("Room code copied.")
    } catch {
      pushNotif("Copy failed. Please copy it manually.", "error")
    }
  }, [pushNotif, roomCode])

  const handleCopyInviteLink = useCallback(async () => {
    if (!inviteLink) {
      pushNotif("No invite link is available yet.", "error")
      return
    }

    try {
      await navigator.clipboard.writeText(inviteLink)
      pushNotif("Invite link copied. Share it with the other player.")
    } catch {
      pushNotif("Invite link could not be copied.", "error")
    }
  }, [inviteLink, pushNotif])

  const handleSendChat = useCallback(
    (event) => {
      event.preventDefault()

      if (!chatInput.trim() || !roomCode || !user?.id) {
        return
      }

      emitSocketEvent("room:chat", {
        code: roomCode,
        userId: user.id,
        text: chatInput.trim(),
      })
      setChatInput("")
    },
    [chatInput, emitSocketEvent, roomCode, user],
  )

  const handleBackToLobby = useCallback(() => {
    if (roomCode && user?.id) {
      emitSocketEvent("room:leave", {
        code: roomCode,
        userId: user.id,
      })
    }

    resetRoomState()
    setScreen("lobby")
    setPendingInviteCode("")
    setJoinCode("")
    setLobbyErr("")
    syncInviteUrl("")
  }, [emitSocketEvent, resetRoomState, roomCode, syncInviteUrl, user])

  const handleStartMatch = useCallback(() => {
    if (!roomCode || !user?.id) {
      return
    }

    if (roomRoster.length < 2) {
      pushNotif("At least two players are required to start.", "error")
      return
    }

    emitSocketEvent("room:start", {
      code: roomCode,
      userId: user.id,
    })
  }, [emitSocketEvent, pushNotif, roomCode, roomRoster.length, user])

  const handleReplay = useCallback(() => {
    if (!isHost) {
      setScreen("room")
      pushNotif("Waiting for the host to restart the room.")
      return
    }

    handleStartMatch()
  }, [handleStartMatch, isHost, pushNotif])

  const handleSelectCell = useCallback(
    (cell) => {
      if (dispSolved[cell.id] || dispFogged.has(cell.id)) {
        return
      }

      setSelCell(cell)
      setAnsInput("")
    },
    [dispFogged, dispSolved],
  )

  const handleCloseModal = useCallback(() => {
    setSelCell(null)
    setAnsInput("")
  }, [])

  const handleSubmitAnswer = useCallback(
    (event) => {
      event.preventDefault()

      if (!activeSelectedCell || !user?.id) {
        return
      }

      if (!ansInput.trim()) {
        pushNotif("Type an answer first.", "error")
        return
      }

      emitSocketEvent("game:submit-answer", {
        code: roomCode,
        userId: user.id,
        cellId: activeSelectedCell.id,
        answer: ansInput.trim(),
      })
      setSelCell(null)
      setAnsInput("")
    },
    [activeSelectedCell, ansInput, emitSocketEvent, pushNotif, roomCode, user],
  )

  return (
    <>
      {screen === "auth" ? (
        <AuthScreen
          authTab={authTab}
          setAuthTab={setAuthTab}
          aUsr={aUsr}
          setAUsr={setAUsr}
          aAvatar={aAvatar}
          setAAvatar={setAAvatar}
          aEmail={aEmail}
          setAEmail={setAEmail}
          aPass={aPass}
          setAPass={setAPass}
          aErr={aErr}
          inviteCode={pendingInviteCode}
          onSubmit={handleAuthSubmit}
        />
      ) : null}

      {screen === "lobby" ? (
        <LobbyScreen
          user={user}
          stats={user?.stats}
          maxP={maxP}
          setMaxP={setMaxP}
          joinCode={joinCode}
          setJoinCode={setJoinCode}
          queueActive={queueActive}
          queueMessage={queueMessage}
          lobbyErr={lobbyErr}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
          onQuickMatch={handleQuickMatch}
          onLogout={handleLogout}
        />
      ) : null}

      {screen === "room" ? (
        <RoomScreen
          roomCode={roomCode}
          roomPlayers={roomPlayers}
          activeBots={activeBots}
          roomMax={roomMax}
          isHost={isHost}
          countdown={countdown}
          inviteLink={inviteLink}
          chatMessages={chatMessages}
          chatInput={chatInput}
          setChatInput={setChatInput}
          onSendChat={handleSendChat}
          onAddBot={handleAddBot}
          onRemoveBot={handleRemoveBot}
          onStart={handleStartMatch}
          onBack={handleBackToLobby}
          onCopyCode={handleCopyCode}
          onCopyInvite={handleCopyInviteLink}
        />
      ) : null}

      {screen === "game" ? (
        <GameScreen
          roomCode={roomCode}
          puzzle={puzzle}
          scores={dispScores}
          solvedMap={dispSolved}
          foggedSet={dispFogged}
          timeLeft={timeLeft}
          panicMode={panicMode}
          energy={myEnergy}
          currentUserName={user?.username ?? ""}
          selectedCell={activeSelectedCell}
          answerInput={ansInput}
          setAnswerInput={setAnsInput}
          chatMessages={chatMessages}
          chatInput={chatInput}
          setChatInput={setChatInput}
          onSendChat={handleSendChat}
          onSelectCell={handleSelectCell}
          onCloseModal={handleCloseModal}
          onSubmitAnswer={handleSubmitAnswer}
          flashCell={flashCell}
          comboFlash={comboFlash}
        />
      ) : null}

      {screen === "over" ? (
        <OverScreen
          winner={winner}
          leaderboard={leaderboard}
          userStats={user?.stats}
          onReplay={handleReplay}
          onBackToLobby={handleBackToLobby}
        />
      ) : null}

      <NotificationStack items={notifs} />
    </>
  )
}
