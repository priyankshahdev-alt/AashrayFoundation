import { useState } from "react";
import { adminLogin } from "../lib/api";
import { BRAND, Icon } from "./ui";

export default function AdminLogin({ onLogin, notice }) {
  const [email, setEmail] = useState("");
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
    <div className="studio-root relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#eef1fa] px-5 py-10">
      <div className="pointer-events-none absolute -left-24 -top-24 h-[400px] w-[400px] rounded-full bg-[#c6dbef]/70 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-28 -right-20 h-[440px] w-[440px] rounded-full bg-[#f8e9c9]/80 blur-3xl" />
      <div className="pointer-events-none absolute right-[16%] top-[10%] h-44 w-44 rounded-full bg-[#dfe7fb] blur-2xl" />

      <div className="relative w-full max-w-[440px]">
        <div className="flex flex-col items-center">
          <span className="flex h-[64px] w-[64px] items-center justify-center overflow-hidden rounded-[18px] border border-line bg-white p-2 shadow-card">
            <img src={BRAND.logo} alt={BRAND.fullName} className="h-full w-full object-contain" />
          </span>
          <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-line bg-white/85 px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-sunStrong shadow-soft backdrop-blur">
            <Icon name="lock" style={{ fontSize: 13 }} />
            Admin access
          </span>
        </div>

        <form
          onSubmit={handleSubmit}
          className="mt-4 rounded-[26px] border border-line bg-white p-7 shadow-[0_24px_70px_rgba(20,18,51,0.12)] sm:p-8"
        >
          <h1 className="s-title text-[30px]">Content Studio</h1>
          <p className="s-help mt-2 text-[13px] leading-relaxed">
            Sign in to update photos, stories and page content on the live Ashray for Life
            Foundation website.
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
                name="person"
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
                placeholder="Your admin username"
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
                name="key"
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
                placeholder="Your password"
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
            className="s-btn s-btn-dark mt-6 w-full py-3.5 text-[13px]"
          >
            {busy ? "Signing in…" : "Sign in"}
            {!busy ? <Icon name="arrow_forward" style={{ fontSize: 17 }} /> : null}
          </button>
        </form>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 px-1 text-[11.5px] text-muted">
          <span>Private area · not linked on the public site</span>
          <a
            href="/"
            className="flex items-center gap-1 font-semibold text-ink hover:text-indigo"
          >
            View website
            <Icon name="open_in_new" style={{ fontSize: 13 }} />
          </a>
        </div>
      </div>
    </div>
  );
}
