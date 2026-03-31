export default function AuthScreen({
  authTab,
  setAuthTab,
  aUsr,
  setAUsr,
  aAvatar,
  setAAvatar,
  aEmail,
  setAEmail,
  aPass,
  setAPass,
  aErr,
  inviteCode,
  onSubmit,
}) {
  return (
    <div className="wrap">
      <div className="grid-bg" />
      <div className="scan" />

      <main className="page-shell auth-layout">
        <section className="hero-block">
          <p className="eyebrow">cyber math arena</p>
          <h1 className="hero-title glitch" data-t="NEON NUMERIX">
            NEON NUMERIX
          </h1>
          <p className="hero-copy">
            Split into clean modules, polished with bots, countdowns, scoreboards, and a neon arcade UI.
          </p>
          <div className="mini-note">
            Demo login: <strong>demo@arena.dev</strong> / <strong>123456</strong>
          </div>
        </section>

        <section className="panel auth-panel">
          {inviteCode ? (
            <div className="alert as">Invite detected for room {inviteCode}. Sign in and you will jump straight in.</div>
          ) : null}

          <div className="tabs">
            <button
              type="button"
              className={`tab ${authTab === "login" ? "on" : ""}`}
              onClick={() => setAuthTab("login")}
            >
              Login
            </button>
            <button
              type="button"
              className={`tab ${authTab === "signup" ? "on" : ""}`}
              onClick={() => setAuthTab("signup")}
            >
              Sign up
            </button>
          </div>

          {aErr ? <div className="alert ae">{aErr}</div> : null}

          <form onSubmit={onSubmit}>
            {authTab === "signup" ? (
              <>
                <div className="fg">
                  <label className="fl" htmlFor="username">
                    pilot name
                  </label>
                  <input
                    id="username"
                    className="inp"
                    placeholder="Enter your handle"
                    value={aUsr}
                    onChange={(event) => setAUsr(event.target.value)}
                  />
                </div>

                <div className="fg">
                  <label className="fl">avatar</label>
                  <div className="avatar-grid">
                    {["⚡", "🤖", "🚀", "🧠", "🔥", "👾", "🎯", "🦾"].map((avatar) => (
                      <button
                        key={avatar}
                        type="button"
                        className={`avatar-option ${aAvatar === avatar ? "on" : ""}`}
                        onClick={() => setAAvatar(avatar)}
                      >
                        {avatar}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            ) : null}

            <div className="fg">
              <label className="fl" htmlFor="email">
                email
              </label>
              <input
                id="email"
                type="email"
                className="inp"
                placeholder="pilot@arena.dev"
                value={aEmail}
                onChange={(event) => setAEmail(event.target.value)}
              />
            </div>

            <div className="fg">
              <label className="fl" htmlFor="password">
                passcode
              </label>
              <input
                id="password"
                type="password"
                className="inp"
                placeholder="••••••"
                value={aPass}
                onChange={(event) => setAPass(event.target.value)}
              />
            </div>

            <button type="submit" className="btn btn-cy btn-full">
              {authTab === "login" ? "Enter arena" : "Create account"}
            </button>
          </form>
        </section>
      </main>
    </div>
  )
}
