export default function ChatPanel({
  title = "Squad chat",
  messages = [],
  value,
  onChange,
  onSubmit,
  disabled = false,
  placeholder = "Type a message",
}) {
  return (
    <section className="panel chat-panel">
      <div className="ptitle">{title}</div>

      <div className="chat-list">
        {messages.length ? (
          messages.map((message) => (
            <div key={message.id} className={`chat-msg ${message.type === "system" ? "system" : ""}`}>
              <div className="chat-meta">
                <span className="chat-avatar">{message.avatar || "💬"}</span>
                <strong>{message.name}</strong>
              </div>
              <div className="chat-text">{message.text}</div>
            </div>
          ))
        ) : (
          <div className="subtle">No messages yet. Say hello to the squad.</div>
        )}
      </div>

      <form className="chat-form" onSubmit={onSubmit}>
        <input
          className="inp"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          maxLength={180}
          disabled={disabled}
        />
        <button type="submit" className="btn btn-out" disabled={disabled || !value.trim()}>
          Send
        </button>
      </form>
    </section>
  )
}
