import ChatPanel from "./ChatPanel"
import { MAX_ENERGY, getRowMeta } from "../utils/gameHelpers"

export default function GameScreen({
  roomCode,
  puzzle,
  scores,
  solvedMap,
  foggedSet,
  timeLeft,
  panicMode,
  energy,
  currentUserName,
  selectedCell,
  answerInput,
  setAnswerInput,
  chatMessages,
  chatInput,
  setChatInput,
  onSendChat,
  onSelectCell,
  onCloseModal,
  onSubmitAnswer,
  flashCell,
  comboFlash,
}) {
  const rows = [0, 1, 2]

  return (
    <div className="game-wrap wrap">
      <div className="grid-bg" />
      <div className="scan" />
      <div className={`panic-border ${panicMode ? "on" : ""}`} />

      {comboFlash ? <div className="combo-flash">{comboFlash}</div> : null}

      <header className="ghdr">
        <div>
          <div className="eyebrow">room // {roomCode}</div>
          <h2 className="screen-title">Live round</h2>
        </div>
        <div className={`timer ${panicMode ? "panic" : ""}`}>{timeLeft}</div>
      </header>

      <div className="sbar">
        {Object.entries(scores).map(([name, score]) => (
          <div key={name} className={`schip ${name === currentUserName ? "me" : ""}`}>
            <span>{name}</span>
            <strong>{score}</strong>
          </div>
        ))}
      </div>

      <div className="ebar">
        <span className="fl">Energy</span>
        {Array.from({ length: MAX_ENERGY }, (_, index) => (
          <span key={index} className={`epip ${index < energy ? "on" : ""}`} />
        ))}
        <span className="subtle">Full drain fogs one random tile.</span>
      </div>

      <main className="puzzle-area">
        {rows.map((row) => {
          const meta = getRowMeta(row)
          const rowCells = puzzle.filter((cell) => cell.row === row)

          return (
            <section className="prow" key={row}>
              <div className="row-hdr">
                <span className={`rlbl ${meta.className}`}>{meta.label}</span>
                <span className="subtle">{meta.tip}</span>
              </div>

              <div className="cells">
                {rowCells.map((cell) => {
                  const solvedBy = solvedMap[cell.id]
                  const isFogged = foggedSet.has(cell.id)
                  const isMine = solvedBy === currentUserName
                  const classes = [
                    "cell",
                    cell.difficulty,
                    solvedBy ? "solved" : "",
                    isMine ? "sme" : "",
                    isFogged ? "fogged" : "",
                    flashCell?.id === cell.id ? flashCell.type : "",
                  ]
                    .filter(Boolean)
                    .join(" ")

                  return (
                    <button
                      key={cell.id}
                      type="button"
                      className={classes}
                      onClick={() => onSelectCell(cell)}
                      disabled={Boolean(solvedBy) || isFogged}
                    >
                      {isFogged ? (
                        <>
                          <div className="cfog">◼◼</div>
                          <div className="cpts">SIGNAL LOST</div>
                        </>
                      ) : (
                        <>
                          <div className="cq">{cell.question}</div>
                          <div className="cpts">+{cell.points} PTS</div>
                          {solvedBy ? <div className="cwho">Solved by {solvedBy}</div> : null}
                        </>
                      )}
                    </button>
                  )
                })}
              </div>
            </section>
          )
        })}

        <div className="prow chat-wrap">
          <ChatPanel
            title="Live chat"
            messages={chatMessages}
            value={chatInput}
            onChange={setChatInput}
            onSubmit={onSendChat}
            placeholder="Message the room"
          />
        </div>
      </main>

      {selectedCell ? (
        <div className="modal-bg">
          <div className="modal">
            <div className="ptitle">Solve tile</div>
            <p className="modal-question">{selectedCell.question}</p>
            <form onSubmit={onSubmitAnswer}>
              <div className="fg">
                <label className="fl" htmlFor="answerInput">
                  answer
                </label>
                <input
                  id="answerInput"
                  className="inp"
                  autoFocus
                  value={answerInput}
                  onChange={(event) => setAnswerInput(event.target.value)}
                  placeholder="Type the result"
                />
              </div>

              <div className="action-row">
                <button type="submit" className="btn btn-cy">
                  Submit
                </button>
                <button type="button" className="btn btn-dim" onClick={onCloseModal}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  )
}
