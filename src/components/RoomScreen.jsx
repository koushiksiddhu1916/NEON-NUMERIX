import ChatPanel from "./ChatPanel"

export default function RoomScreen({
  roomCode,
  roomPlayers,
  activeBots,
  roomMax,
  isHost,
  countdown,
  inviteLink,
  chatMessages,
  chatInput,
  setChatInput,
  onSendChat,
  onAddBot,
  onRemoveBot,
  onStart,
  onBack,
  onCopyCode,
  onCopyInvite,
}) {
  const roster = [...roomPlayers, ...activeBots]
  const slots = Array.from({ length: roomMax }, (_, index) => roster[index] ?? null)

  return (
    <div className="wrap">
      <div className="grid-bg" />
      <div className="scan" />

      {countdown !== null ? (
        <div className="cdov">
          <div className="cdnum">{countdown === 0 ? "GO" : countdown}</div>
          <div className="subtle">Syncing players...</div>
        </div>
      ) : null}

      <main className="page-shell room-layout">
        <section className="panel room-panel">
          <div className="ptitle">Room staging</div>
          <p className="subtle">{isHost ? "Host controls are enabled." : "Connected to the live room."}</p>

          <div className="room-code-wrap">
            <button type="button" className="room-code-big" onClick={onCopyCode} title="Copy room code">
              {roomCode}
            </button>
          </div>

          <div className="fg">
            <label className="fl" htmlFor="inviteLink">
              invite link
            </label>
            <input id="inviteLink" className="inp" value={inviteLink} readOnly />
            <p className="subtle">Share this link like a Ludo invite so another device can join the same live room.</p>
          </div>

          <div className="action-row">
            <button type="button" className="btn btn-out" onClick={onCopyInvite}>
              Copy invite link
            </button>
          </div>

          <div className="divider">roster</div>

          <div>
            {slots.map((entry, index) => (
              <div key={`${entry?.name || "slot"}-${index}`} className={`pslot ${entry ? "filled" : "empty"}`}>
                <div className="pav" style={{ background: entry?.color || "rgba(0,245,255,.18)" }}>
                  {entry ? entry.avatar || entry.name.slice(0, 2) : "--"}
                </div>
                <div className="slot-meta">
                  <div>{entry ? entry.name : "Open slot"}</div>
                  {entry?.isBot ? <span className="badge br">BOT</span> : null}
                  {entry && !entry.isBot && index === 0 ? <span className="badge bh">HOST</span> : null}
                </div>
                {entry?.isBot ? (
                  <button type="button" className="rwbtn" onClick={() => onRemoveBot(entry.id)}>
                    remove
                  </button>
                ) : null}
              </div>
            ))}
          </div>

          <div className="action-row">
            <button
              type="button"
              className="btn btn-gn"
              onClick={onAddBot}
              disabled={roster.length >= roomMax}
            >
              Add bot
            </button>
            <button type="button" className="btn btn-cy" onClick={onStart}>
              {isHost ? "Start match" : "Ready up"}
            </button>
            <button type="button" className="btn btn-dim" onClick={onBack}>
              Back
            </button>
          </div>

          <ChatPanel
            title="Room chat"
            messages={chatMessages}
            value={chatInput}
            onChange={setChatInput}
            onSubmit={onSendChat}
            placeholder="Say something before the round starts"
          />
        </section>
      </main>
    </div>
  )
}
