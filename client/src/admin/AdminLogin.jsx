import { useState } from "react";
import { adminLogin } from "../lib/api";

export default function AdminLogin({ onLogin, notice }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const data = await adminLogin(email.trim(), password);
      onLogin(data.user);
    } catch (err) {
      setError(err.message || "Sign in failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="admin-login">
      <form className="admin-login-card" onSubmit={handleSubmit}>
        <h1>Ashray Admin</h1>
        <p>Sign in to manage the website content.</p>

        {error ? <div className="admin-error">{error}</div> : null}
        {!error && notice ? (
          <div className="admin-error">
            {notice}
            {notice.toLowerCase().includes("not available") ? (
              <>
                <br />
                <small>
                  In Vercel, set the project Root Directory to the repository root and add the
                  environment variables, then redeploy.
                </small>
              </>
            ) : null}
          </div>
        ) : null}

        <div className="admin-field">
          <label htmlFor="admin-email">Email</label>
          <input
            id="admin-email"
            className="admin-input"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </div>

        <div className="admin-field">
          <label htmlFor="admin-password">Password</label>
          <input
            id="admin-password"
            className="admin-input"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </div>

        <button className="admin-btn admin-btn--primary" type="submit" disabled={busy} style={{ width: "100%" }}>
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </div>
  );
}
