import { useState } from "react";
import { adminLogin } from "../lib/api";
import { BRAND, Icon } from "./ui";

export default function AdminLogin({ onLogin, notice }) {
  const [email, setEmail] = useState(BRAND.email);
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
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

  const shownError = error || notice;

  return (
    <div className="studio-root relative flex min-h-screen items-center justify-center overflow-hidden bg-[#eef1fa] p-5">
      <div className="pointer-events-none absolute -left-24 -top-24 h-[380px] w-[380px] rounded-full bg-[#c6dbef]/70 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-28 -right-20 h-[420px] w-[420px] rounded-full bg-[#f8e9c9]/80 blur-3xl" />
      <div className="pointer-events-none absolute right-[18%] top-[12%] h-40 w-40 rounded-full bg-[#dfe7fb] blur-2xl" />

      <form
        onSubmit={handleSubmit}
        className="relative w-full max-w-[420px] rounded-[28px] border border-white/70 bg-white/95 p-8 shadow-[0_24px_70px_rgba(20,18,51,0.12)]"
      >
        <div className="mb-6 flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-[14px] border border-line bg-white shadow-soft">
            <img src={BRAND.logo} alt="" className="h-9 w-9 object-contain" />
          </span>
          <div>
            <p className="s-font text-[13px] font-bold leading-tight text-ink">{BRAND.name}</p>
            <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-muted">
              {BRAND.studio}
            </p>
          </div>
        </div>

        <p className="s-eyebrow">Admin access</p>
        <h1 className="s-title mt-2 text-[30px]">Content Studio</h1>
        <p className="s-help mt-2">
          Sign in to update photos, stories and page content for the Ashray website.
        </p>

        {shownError ? (
          <div className="mt-5 flex items-start gap-2.5 rounded-[14px] border border-dangerLine bg-dangerBg px-3.5 py-3 text-[12.5px] text-danger">
            <Icon name="error" style={{ fontSize: 18 }} className="mt-[1px]" />
            <div>
              <p className="font-semibold">{shownError}</p>
              {shownError.toLowerCase().includes("not available") ? (
                <p className="mt-1 text-[11.5px] leading-relaxed text-danger/80">
                  The admin service is not reachable on this deployment. Check the Vercel
                  environment variables and redeploy.
                </p>
              ) : null}
            </div>
          </div>
        ) : null}

        <div className="mt-6">
          <label htmlFor="admin-email" className="s-label">
            Username
          </label>
          <div className="relative">
            <Icon
              name="mail"
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
              style={{ fontSize: 18 }}
            />
            <input
              id="admin-email"
              type="email"
              autoComplete="username"
              className="s-input pl-10"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="ashray@admin.com"
              required
            />
          </div>
        </div>

        <div className="mt-4">
          <label htmlFor="admin-password" className="s-label">
            Password
          </label>
          <div className="relative">
            <Icon
              name="lock"
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
              style={{ fontSize: 18 }}
            />
            <input
              id="admin-password"
              type={show ? "text" : "password"}
              autoComplete="current-password"
              className="s-input pl-10 pr-11"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
              required
            />
            <button
              type="button"
              onClick={() => setShow((value) => !value)}
              className="absolute right-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:bg-soft"
              aria-label={show ? "Hide password" : "Show password"}
            >
              <Icon name={show ? "visibility_off" : "visibility"} style={{ fontSize: 18 }} />
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={busy}
          className="s-btn s-btn-dark mt-6 w-full py-3 text-[13px]"
        >
          {busy ? "Signing in…" : "Sign in"}
          {!busy ? <Icon name="arrow_forward" style={{ fontSize: 17 }} /> : null}
        </button>

        <p className="mt-5 text-center text-[11px] text-muted">
          Authorised administrators only · Ashray for Life Foundation
        </p>
      </form>
    </div>
  );
}
