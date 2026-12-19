import { useId, useState, type FormEvent } from "react";
import { api, ApiError } from "../api";
import { usePrefs } from "../i18n";
import AuthBackground from "./AuthBackground";
import { Pause, Play } from "./Icons";
import Settings from "./Settings";

type Mode = "signIn" | "register";

export default function AuthScreen({ onSignedIn, sessionExpired }: { onSignedIn: (token: string) => void; sessionExpired: boolean }) {
  const { t } = usePrefs();
  const [mode, setMode] = useState<Mode>("signIn");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const hintId = useId();
  // Background movement starts paused for people who ask their device for less motion.
  const [paused, setPaused] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);

  const isRegister = mode === "register";

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (isRegister) await api.register(fullName.trim(), email.trim(), password);
      const { access_token } = await api.login(email.trim(), password);
      onSignedIn(access_token);
    } catch (err) {
      if (!(err instanceof ApiError)) setError(String(err));
      else if (err.status === 0) setError(t.networkError);
      else if (err.status === 401) setError(t.badLogin);
      else if (err.status === 409) setError(t.emailTaken);
      else setError(err.message);
      setBusy(false);
    }
  }

  function switchMode() {
    setMode(isRegister ? "signIn" : "register");
    setError(null);
  }

  return (
    <div className={`auth-page${paused ? " is-paused" : ""}`}>
      <AuthBackground paused={paused} />
      <header className="auth-top">
        <span className="wordmark">{t.appName}</span>
        <div className="auth-tools">
          <button type="button" className="icon-btn" aria-pressed={paused}
            aria-label={paused ? t.playMotion : t.pauseMotion} title={paused ? t.playMotion : t.pauseMotion}
            onClick={() => setPaused(!paused)}>
            {paused ? <Play /> : <Pause />}
          </button>
          <Settings />
        </div>
      </header>
      <main className="auth-card">
        <h1>{isRegister ? t.createAccount : t.signIn}</h1>
        {sessionExpired && !error && <p className="notice">{t.sessionExpired}</p>}
        <form onSubmit={handleSubmit} className="form" noValidate={false}>
          {isRegister && (
            <div className="field">
              <label htmlFor="full-name">{t.fullName}</label>
              <input id="full-name" className="input" autoComplete="name" required maxLength={100}
                value={fullName} onChange={(e) => setFullName(e.target.value)} />
            </div>
          )}
          <div className="field">
            <label htmlFor="email">{t.email}</label>
            <input id="email" className="input" type="email" autoComplete="email" dir="ltr" required
              value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="password">{t.password}</label>
            <input id="password" className="input" type="password" dir="ltr" required
              autoComplete={isRegister ? "new-password" : "current-password"}
              minLength={isRegister ? 8 : undefined} maxLength={128}
              aria-describedby={isRegister ? hintId : undefined}
              value={password} onChange={(e) => setPassword(e.target.value)} />
            {isRegister && <p id={hintId} className="hint">{t.passwordHint}</p>}
          </div>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="btn btn-primary" type="submit" disabled={busy}>
            {busy ? (isRegister ? t.creatingAccount : t.signingIn) : isRegister ? t.createAccount : t.signIn}
          </button>
        </form>
        <p className="auth-switch">
          {isRegister ? t.haveAccount : t.noAccount}{" "}
          <button type="button" className="btn-link" onClick={switchMode}>
            {isRegister ? t.signIn : t.createAccount}
          </button>
        </p>
      </main>
    </div>
  );
}
