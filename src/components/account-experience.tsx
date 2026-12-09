"use client";

import { type FormEvent, type SyntheticEvent, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type AccountMode = "signin" | "create";

export default function AccountExperience({ open, anchor, onClose }: { open: boolean; anchor: { top: number; right: number; width: number; maxHeight: number }; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [mode, setMode] = useState<AccountMode>("signin");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [confirmationVisible, setConfirmationVisible] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (open && dialog && !dialog.open) dialog.showModal();
  }, [open]);

  function closeDialog() {
    dialogRef.current?.close();
    setMode("signin");
    setNotice("");
    setPasswordVisible(false);
    setConfirmationVisible(false);
    onClose();
  }

  function switchMode(nextMode: AccountMode) {
    setMode(nextMode);
    setNotice("");
    setPasswordVisible(false);
    setConfirmationVisible(false);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (mode === "create") {
      if (form.get("password") !== form.get("confirmPassword")) {
        setNotice("Those passwords don’t match. Check both fields and try again.");
        return;
      }
    }
    const supabase = createClient();
    if (!supabase) {
      setNotice("Account sign-in is unavailable because the Supabase connection is not configured.");
      return;
    }
    setBusy(true);
    setNotice("");
    const email = String(form.get("email") ?? "").trim().toLowerCase();
    const password = String(form.get("password") ?? "");
    if (mode === "create") {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: String(form.get("name") ?? "").trim() },
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/`,
        },
      });
      if (error) setNotice(error.message);
      else if (!data.session) setNotice("Check your email to confirm your account, then sign in here.");
      else { setNotice("Your account is ready. First-order coupon eligibility is checked at checkout."); router.refresh(); }
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setNotice(error.message);
      else { router.refresh(); closeDialog(); }
    }
    setBusy(false);
  }

  async function signInWithGoogle() {
    const supabase = createClient();
    if (!supabase) { setNotice("Google sign-in is unavailable because the Supabase connection is not configured."); return; }
    setBusy(true);
    setNotice("");
    const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${window.location.origin}/auth/callback?next=/` } });
    if (error) { setNotice(error.message); setBusy(false); }
  }

  async function sendPasswordReset() {
    const email = emailRef.current?.value.trim().toLowerCase();
    if (!email) { setNotice("Enter your email address first, then request a password reset."); return; }
    const supabase = createClient();
    if (!supabase) { setNotice("Password recovery is unavailable because the Supabase connection is not configured."); return; }
    setBusy(true);
    setNotice("");
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/auth/callback?next=/account/reset-password` });
    setNotice(error ? error.message : "If an account exists for this email, Supabase has sent a password reset link.");
    setBusy(false);
  }

  function handleCancel(event: SyntheticEvent<HTMLDialogElement>) {
    event.preventDefault();
    closeDialog();
  }

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      className="account-dialog"
      style={{ top: `${anchor.top}px`, right: `${anchor.right}px`, left: "auto", width: `${anchor.width}px`, maxWidth: "calc(100vw - 24px)", maxHeight: `${anchor.maxHeight}px` }}
      aria-labelledby="account-dialog-title"
      onCancel={handleCancel}
      onClick={(event) => { if (event.target === event.currentTarget) closeDialog(); }}
    >
      <div className="account-dialog-content">
        <button className="account-dialog-close" type="button" onClick={closeDialog} aria-label="Close account dialog" title="Close">
          <CloseIcon />
        </button>
        <p className="account-dialog-overline">NEXALUXE HOMES MEMBERS</p>
        <h2 id="account-dialog-title">{mode === "create" ? "Create your account" : "Welcome back"}</h2>
        <p className="account-form-intro">
          {mode === "create"
            ? "Create an account to keep your details and project selections together."
            : "Sign in to return to your saved details and selections."}
        </p>

        <form className="account-form" onSubmit={handleSubmit}>
          {mode === "create" && <label>Full name<input name="name" type="text" autoComplete="name" placeholder="Your name" required /></label>}
          <label>Email address<input ref={emailRef} name="email" type="email" autoComplete="email" placeholder="Email address" required /></label>
          <label>Password<span className="account-password-field"><input name="password" type={passwordVisible ? "text" : "password"} autoComplete={mode === "create" ? "new-password" : "current-password"} placeholder="Password" minLength={8} required /><button type="button" className="password-visibility-toggle" onClick={() => setPasswordVisible((visible) => !visible)} aria-label={passwordVisible ? "Hide password" : "Show password"} title={passwordVisible ? "Hide password" : "Show password"}><PasswordEye visible={passwordVisible} /></button></span></label>
          {mode === "create" && <label>Confirm password<span className="account-password-field"><input name="confirmPassword" type={confirmationVisible ? "text" : "password"} autoComplete="new-password" placeholder="Re-enter your password" minLength={8} required /><button type="button" className="password-visibility-toggle" onClick={() => setConfirmationVisible((visible) => !visible)} aria-label={confirmationVisible ? "Hide confirmed password" : "Show confirmed password"} title={confirmationVisible ? "Hide password" : "Show password"}><PasswordEye visible={confirmationVisible} /></button></span></label>}
          <button className="button button-dark account-submit" type="submit" disabled={busy}>{busy ? "Please wait…" : mode === "create" ? "Create account" : "Sign in"}<span aria-hidden="true">→</span></button>
        </form>

        {mode === "signin" ? (
          <button className="account-forgot" type="button" onClick={() => void sendPasswordReset()} disabled={busy}>Forgot password?</button>
        ) : (
          <p className="account-offer-note"><span>FIRST ORDER OFFER</span> NEXA20 is checked against first-order eligibility at checkout.</p>
        )}

        <div className="account-divider"><span>or continue with</span></div>
        <button className="google-account-button" type="button" onClick={() => void signInWithGoogle()} disabled={busy}><GoogleMark />Continue with Google</button>
        <p className="account-switch">
          {mode === "create" ? "Already have an account?" : "New here?"}
          <button type="button" onClick={() => switchMode(mode === "create" ? "signin" : "create")}>
            {mode === "create" ? "Sign in" : "Create an account"}
          </button>
        </p>
        {notice && <p className="account-notice" role="status">{notice}</p>}
        <p className="account-preview-note">Accounts are secured through Supabase. Google sign-in requires the Nexaluxe Google provider to be enabled.</p>
      </div>
    </dialog>
  );
}

function CloseIcon() {
  return <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>;
}

function PasswordEye({ visible }: { visible: boolean }) {
  return <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{visible ? <><path d="M3 3l18 18" /><path d="M10.6 10.7a2 2 0 0 0 2.7 2.7" /><path d="M9.9 5.3A10.8 10.8 0 0 1 12 5c5.4 0 9 5.2 9 7a9.7 9.7 0 0 1-2.1 3.3" /><path d="M6.2 6.2C3.8 7.7 3 10.3 3 12c0 1.8 3.6 7 9 7a9.8 9.8 0 0 0 3-.5" /></> : <><path d="M2.5 12s3.4-7 9.5-7 9.5 7 9.5 7-3.4 7-9.5 7-9.5-7-9.5-7Z" /><circle cx="12" cy="12" r="2.5" /></>}</svg>;
}

function GoogleMark() {
  return <svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true"><path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.6c3.9-3.6 6.1-8.8 6.1-15Z"/><path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.8l-6.6-5.1c-1.8 1.2-4.1 2-6.9 2-5.3 0-9.8-3.6-11.4-8.4H5.8v5.3C9.2 39.6 16 44 24 44Z"/><path fill="#FBBC05" d="M12.6 27.7a12 12 0 0 1 0-7.4V15H5.8a20 20 0 0 0 0 18Z"/><path fill="#EA4335" d="M24 11.9c3 0 5.7 1 7.8 3.1l5.9-5.9C34.1 5.8 29.5 4 24 4 16 4 9.2 8.4 5.8 15l6.8 5.3c1.6-4.8 6.1-8.4 11.4-8.4Z"/></svg>;
}
