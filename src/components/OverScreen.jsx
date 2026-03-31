export default function OverScreen({ winner, leaderboard, userStats, onReplay, onBackToLobby }) {
  return (
    <div className="wrap">
      <div className="grid-bg" />
      <div className="scan" />

      <div className="lbov">
        <div className="lbcard">
          <p className="eyebrow">match complete</p>
          <h2 className="hero-title small">Winner: {winner}</h2>
          <p className="subtle">Scores are sorted live from the completed round.</p>

          <div className="divider">leaderboard</div>

          <div>
            {leaderboard.map((entry, index) => (
              <div key={entry.name} className={`lbrow ${index === 0 ? "r1" : index === 1 ? "r2" : index === 2 ? "r3" : ""}`}>
                <strong>#{index + 1}</strong>
                <div className="lbtext">
                  <div>{entry.name}</div>
                  <div className="subtle">{entry.score} points</div>
                </div>
              </div>
            ))}
          </div>

          <div className="divider">your saved totals</div>
          <div className="stats-grid">
            <div className="stat-card">
              <span className="fl">games</span>
              <strong className="stat-value">{userStats?.gamesPlayed ?? 0}</strong>
            </div>
            <div className="stat-card">
              <span className="fl">wins</span>
              <strong className="stat-value">{userStats?.gamesWon ?? 0}</strong>
            </div>
            <div className="stat-card">
              <span className="fl">solved</span>
              <strong className="stat-value">{userStats?.problemsSolved ?? 0}</strong>
            </div>
            <div className="stat-card">
              <span className="fl">time</span>
              <strong className="stat-value">{userStats?.totalTimeSpent ?? 0}s</strong>
            </div>
          </div>

          <div className="action-row center">
            <button type="button" className="btn btn-cy" onClick={onReplay}>
              Replay room
            </button>
            <button type="button" className="btn btn-dim" onClick={onBackToLobby}>
              Lobby
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
