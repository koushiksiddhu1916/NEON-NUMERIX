export default function LobbyScreen({
  user,
  stats,
  maxP,
  setMaxP,
  joinCode,
  setJoinCode,
  queueActive,
  queueMessage,
  lobbyErr,
  onCreateRoom,
  onJoinRoom,
  onQuickMatch,
  onLogout,
}) {
  return (
    <div className="wrap">
      <div className="grid-bg" />
      <div className="scan" />

      <main className="page-shell">
        <div className="top-strip">
          <div className="user-chip">
            <span className="user-avatar-large">{user?.avatar || "⚡"}</span>
            <div>
              Logged in as <strong>{user?.username}</strong>
            </div>
          </div>
          <button type="button" className="btn btn-dim" onClick={onLogout}>
            Logout
          </button>
        </div>

        {lobbyErr ? <div className="alert ae">{lobbyErr}</div> : null}

        <section className="lobby-grid">
          <div className="panel">
            <div className="ptitle">Career stats</div>
            <p className="subtle">These values are now stored in MongoDB for this account.</p>

            <div className="stats-grid">
              <div className="stat-card">
                <span className="fl">games played</span>
                <strong className="stat-value">{stats?.gamesPlayed ?? 0}</strong>
              </div>
              <div className="stat-card">
                <span className="fl">wins</span>
                <strong className="stat-value">{stats?.gamesWon ?? 0}</strong>
              </div>
              <div className="stat-card">
                <span className="fl">solved</span>
                <strong className="stat-value">{stats?.problemsSolved ?? 0}</strong>
              </div>
              <div className="stat-card">
                <span className="fl">time</span>
                <strong className="stat-value">{stats?.totalTimeSpent ?? 0}s</strong>
              </div>
            </div>
          </div>

          <div className="panel">
            <div className="ptitle">Quick matchmaking</div>
            <p className="subtle">Find another online player and create a synced 1v1 room automatically.</p>
            {queueMessage ? <div className="alert as">{queueMessage}</div> : null}
            <button type="button" className="btn btn-gn btn-full" onClick={onQuickMatch}>
              {queueActive ? "Cancel matchmaking" : "Find online match"}
            </button>
          </div>

          <div className="panel">
            <div className="ptitle">Create room</div>
            <p className="subtle">Choose the slot count, auto-fill bots, and launch a local match instantly.</p>

            <div className="cnt-row">
              {[2, 3, 4].map((size) => (
                <button
                  key={size}
                  type="button"
                  className={`cnt-btn ${maxP === size ? "on" : ""}`}
                  onClick={() => setMaxP(size)}
                >
                  {size}P
                </button>
              ))}
            </div>

            <button type="button" className="btn btn-cy btn-full" onClick={onCreateRoom}>
              Generate room
            </button>
          </div>

          <div className="panel">
            <div className="ptitle">Join room</div>
            <p className="subtle">Paste an existing code or open an invite link to join the live room.</p>

            <div className="fg">
              <label className="fl" htmlFor="joinCode">
                room code
              </label>
              <input
                id="joinCode"
                className="inp"
                placeholder="ABC123"
                value={joinCode}
                onChange={(event) => setJoinCode(event.target.value.toUpperCase())}
                maxLength={6}
              />
            </div>

            <button type="button" className="btn btn-out btn-full" onClick={onJoinRoom}>
              Join live room
            </button>
          </div>
        </section>
      </main>
    </div>
  )
}
