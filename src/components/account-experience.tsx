"use client";

import { type FormEvent, type SyntheticEvent, useEffect, useRef, useState } from "react";

type AccountMode = "signin" | "create";

export default function AccountExperience({ open, anchor, onClose }: { open: boolean; anchor: { top: number; right: number; width: number; maxHeight: number }; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [mode, setMode] = useState<AccountMode>("signin");
  const [notice, setNotice] = useState("");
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

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (mode === "create") {
      const formData = new FormData(event.currentTarget);
      if (formData.get("password") !== formData.get("confirmPassword")) {
        setNotice("Those passwords don’t match. Check both fields and try again.");
        return;
      }
    }
    setNotice(mode === "create"
      ? "Account setup is not connected yet. Your details were not sent or saved. New accounts will be able to claim 20% off their first order when sign-in is enabled."
      : "Sign-in is not connected yet. Your details were not sent or saved.");
  }

  function showProviderNotice() {
    setNotice("Google sign-in will be available when Nexaluxe connects an account provider.");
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
          <label>Email address<input name="email" type="email" autoComplete="email" placeholder="Email address" required /></label>
          <label>Password<span className="account-password-field"><input name="password" type={passwordVisible ? "text" : "password"} autoComplete={mode === "create" ? "new-password" : "current-password"} placeholder="Password" minLength={8} required /><button type="button" className="password-visibility-toggle" onClick={() => setPasswordVisible((visible) => !visible)} aria-label={passwordVisible ? "Hide password" : "Show password"} title={passwordVisible ? "Hide password" : "Show password"}><PasswordEye visible={passwordVisible} /></button></span></label>
          {mode === "create" && <label>Confirm password<span className="account-password-field"><input name="confirmPassword" type={confirmationVisible ? "text" : "password"} autoComplete="new-password" placeholder="Re-enter your password" minLength={8} required /><button type="button" className="password-visibility-toggle" onClick={() => setConfirmationVisible((visible) => !visible)} aria-label={confirmationVisible ? "Hide confirmed password" : "Show confirmed password"} title={confirmationVisible ? "Hide password" : "Show password"}><PasswordEye visible={confirmationVisible} /></button></span></label>}
          <button className="button button-dark account-submit" type="submit">{mode === "create" ? "Create account" : "Sign in"}<span aria-hidden="true">→</span></button>
        </form>

        {mode === "signin" ? (
          <button className="account-forgot" type="button" onClick={() => setNotice("Password recovery will be available when Nexaluxe connects an account provider.")}>Forgot password?</button>
        ) : (
          <p className="account-offer-note"><span>FIRST ORDER OFFER</span> New accounts receive 20% off their first order.</p>
        )}

        <div className="account-divider"><span>or continue with</span></div>
        <button className="google-account-button" type="button" onClick={showProviderNotice}><GoogleMark />Continue with Google</button>
        <p className="account-switch">
          {mode === "create" ? "Already have an account?" : "New here?"}
          <button type="button" onClick={() => switchMode(mode === "create" ? "signin" : "create")}>
            {mode === "create" ? "Sign in" : "Create an account"}
          </button>
        </p>
        {notice && <p className="account-notice" role="status">{notice}</p>}
        <p className="account-preview-note">Account access is being prepared. This preview does not save or send your details.</p>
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
