"use client";

import { type FormEvent, type SyntheticEvent, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type AccountMode = "signin" | "create";
type CustomerProfile = {
  userId: string;
  fullName: string;
  phoneNumber: string;
  town: string;
  county: string;
};

const AUTH_SITE_ORIGIN = "https://nexaluxe-homes.vercel.app";

function authReturnUrl(path: string) {
  const local = ["localhost", "127.0.0.1"].includes(window.location.hostname);
  return new URL(path, local ? window.location.origin : AUTH_SITE_ORIGIN).toString();
}

function emailAuthError(message: string) {
  const lower = message.toLowerCase();
  return lower.includes("email rate limit") || lower.includes("over_email_send_rate_limit")
    ? "Supabase has paused account emails after reaching this project’s hourly limit. Wait for it to reset, or ask the owner to configure custom SMTP."
    : message;
}

export default function AccountExperience({ open, anchor, accountEmail, onSignOut, onClose }: { open: boolean; anchor: { top: number; right: number; width: number; maxHeight: number }; accountEmail: string | null; onSignOut: () => Promise<void>; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [mode, setMode] = useState<AccountMode>("signin");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [confirmationVisible, setConfirmationVisible] = useState(false);
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileBusy, setProfileBusy] = useState(false);
  const [copiedUid, setCopiedUid] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (open && dialog && !dialog.open) dialog.showModal();
  }, [open]);

  useEffect(() => {
    if (!open || !accountEmail) {
      setProfile(null);
      setProfileLoading(false);
      return;
    }
    let active = true;
    const supabase = createClient();
    if (!supabase) {
      setProfileLoading(false);
      return;
    }
    setProfileLoading(true);
    void supabase.auth.getUser().then((result: { data: { user: unknown }; error: unknown }) => {
      if (!active) return;
      const user = result.data?.user as { id: string; email?: string; user_metadata?: Record<string, unknown> } | null;
      if (result.error || !user) {
        setProfile(null);
        setNotice("We couldn’t load your account details. Please sign in again.");
      } else {
        const metadata = user.user_metadata ?? {};
        setProfile({
          userId: user.id,
          fullName: String(metadata.full_name ?? metadata.name ?? ""),
          phoneNumber: String(metadata.phone_number ?? ""),
          town: String(metadata.town ?? ""),
          county: String(metadata.county ?? ""),
        });
      }
      setProfileLoading(false);
    }).catch(() => {
      if (!active) return;
      setProfileLoading(false);
      setNotice("We couldn’t load your account details. Please try again.");
    });
    return () => { active = false; };
  }, [open, accountEmail]);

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

  async function handleSignOut() {
    setBusy(true);
    setNotice("");
    try {
      await onSignOut();
    } catch {
      setNotice("We couldn’t sign you out just now. Please try again.");
    } finally {
      setBusy(false);
    }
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
    try {
      if (mode === "create") {
        const fullName = String(form.get("name") ?? "").trim();
        const phoneNumber = String(form.get("phone") ?? "").trim();
        const town = String(form.get("town") ?? "").trim();
        const county = String(form.get("county") ?? "").trim();
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName, phone_number: phoneNumber, town, county },
            emailRedirectTo: authReturnUrl("/auth/callback?next=/"),
          },
        });
        if (error) setNotice(emailAuthError(error.message));
        else if (!data.session) setNotice("Account created successfully. Confirm your email using the link we sent; it will sign you in and return you to the shop, so you won’t need to sign in again.");
        else {
          setNotice("Account created successfully. Your first-order offer is checked at checkout.");
          router.refresh();
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) {
          setNotice(error.message === "Email not confirmed"
            ? "Please confirm your email using the link we sent, then sign in again."
            : error.message);
        } else {
          const { data: { user }, error: userError } = await supabase.auth.getUser();
          if (userError) {
            await supabase.auth.signOut();
            setNotice("We couldn’t verify your account. Please try signing in again.");
            return;
          }
          if (user?.email) {
            const { data: membership, error: membershipError } = await supabase
              .from("admin_users")
              .select("email")
              .ilike("email", user.email.toLowerCase())
              .maybeSingle();
            if (membershipError) {
              await supabase.auth.signOut();
              setNotice("We couldn’t verify Adminspace access. Please use the Adminspace sign-in and try again.");
              return;
            }
            if (membership) {
              await supabase.auth.signOut();
              setNotice("This address is reserved for store administration. Sign in through the separate Adminspace app.");
              return;
            }
          }
          router.refresh();
          closeDialog();
        }
      }
    } catch {
      setNotice("We couldn’t reach the account service. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function signInWithGoogle() {
    const supabase = createClient();
    if (!supabase) { setNotice("Google sign-in is unavailable because the Supabase connection is not configured."); return; }
    setBusy(true);
    setNotice("");
    try {
      const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: authReturnUrl("/auth/callback?next=/") } });
      if (error) { setNotice(error.message); setBusy(false); }
    } catch {
      setNotice("We couldn’t start Google sign-in. Please try again shortly.");
      setBusy(false);
    }
  }

  async function sendPasswordReset() {
    const email = emailRef.current?.value.trim().toLowerCase();
    if (!email) { setNotice("Enter your email address first, then request a password reset."); return; }
    const supabase = createClient();
    if (!supabase) { setNotice("Password recovery is unavailable because the Supabase connection is not configured."); return; }
    setBusy(true);
    setNotice("");
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: authReturnUrl("/auth/callback?next=/account/reset-password") });
      setNotice(error ? emailAuthError(error.message) : "If an account exists for this email, Supabase has sent a password reset link.");
    } catch {
      setNotice("We couldn’t reach the account service. Please try again shortly.");
    } finally {
      setBusy(false);
    }
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile) return;
    const form = new FormData(event.currentTarget);
    const fullName = String(form.get("profileName") ?? "").trim();
    const phoneNumber = String(form.get("profilePhone") ?? "").trim();
    const town = String(form.get("profileTown") ?? "").trim();
    const county = String(form.get("profileCounty") ?? "").trim();
    const supabase = createClient();
    if (!supabase) {
      setNotice("Account updates are unavailable because the account service is not configured.");
      return;
    }
    setProfileBusy(true);
    setNotice("");
    try {
      const { data, error } = await supabase.auth.updateUser({
        data: { full_name: fullName, phone_number: phoneNumber, town, county },
      });
      if (error) {
        setNotice("We couldn’t save your details. Please check your connection and try again.");
        return;
      }
      setProfile({
        userId: data.user?.id ?? profile.userId,
        fullName,
        phoneNumber,
        town,
        county,
      });
      setNotice("Your account details have been saved.");
      router.refresh();
    } catch {
      setNotice("We couldn’t reach the account service. Please try again shortly.");
    } finally {
      setProfileBusy(false);
    }
  }

  async function copyUserId() {
    if (!profile?.userId) return;
    try {
      await navigator.clipboard.writeText(profile.userId);
      setCopiedUid(true);
      window.setTimeout(() => setCopiedUid(false), 1800);
    } catch {
      setNotice("Your account ID is shown below. Select and copy it from the account details.");
    }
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
        {accountEmail ? (
          <div className="account-signed-in">
            <span className="account-signed-in-mark" aria-hidden="true">✓</span>
            <h2 id="account-dialog-title">You’re signed in.</h2>
            <p className="account-form-intro">Manage the contact details used for your Nexaluxe orders.</p>
            {profileLoading ? <p className="account-profile-loading" role="status">Loading account details…</p> : profile ? <>
              <div className="account-profile-identity">
                <span>Email address</span><strong>{accountEmail}</strong>
                <span>Customer ID</span>
                <div className="account-profile-uid"><code>{profile.userId}</code><button type="button" onClick={() => void copyUserId()} aria-label="Copy customer ID">{copiedUid ? "Copied" : "Copy ID"}</button></div>
              </div>
              <form className="account-profile-form" onSubmit={saveProfile}>
                <label>Full name<input name="profileName" autoComplete="name" defaultValue={profile.fullName} required /></label>
                <label>Phone number<input name="profilePhone" type="tel" autoComplete="tel" placeholder="+254 7XX XXX XXX" defaultValue={profile.phoneNumber} required /></label>
                <div className="account-profile-grid">
                  <label>Town or city<input name="profileTown" autoComplete="address-level2" defaultValue={profile.town} /></label>
                  <label>County<input name="profileCounty" autoComplete="address-level1" defaultValue={profile.county} /></label>
                </div>
                <button className="button button-dark account-submit" type="submit" disabled={profileBusy}>{profileBusy ? "Saving details…" : "Save account details"}<span aria-hidden="true">→</span></button>
              </form>
            </> : <p className="account-profile-loading">Sign in again to view your account details.</p>}
            {notice && <p className="account-notice account-notice-success" role="status">{notice}</p>}
            <button className="button button-dark account-submit" type="button" disabled={busy} onClick={() => void handleSignOut()}>{busy ? "Please wait…" : "Sign out"}<span aria-hidden="true">→</span></button>
          </div>
        ) : <>
        <h2 id="account-dialog-title">{mode === "create" ? "Create your account" : "Welcome back"}</h2>
        <p className="account-form-intro">
          {mode === "create"
            ? "Create an account to keep your contact details and project selections together."
            : "Sign in to return to your saved details and selections."}
        </p>

        <form className="account-form" onSubmit={handleSubmit}>
          {mode === "create" && <label>Full name<input name="name" type="text" autoComplete="name" placeholder="Your name" required /></label>}
          {mode === "create" && <label>Phone number<input name="phone" type="tel" autoComplete="tel" placeholder="+254 7XX XXX XXX" required /></label>}
          {mode === "create" && <div className="account-profile-grid"><label>Town or city<input name="town" autoComplete="address-level2" placeholder="e.g. Ruiru" /></label><label>County<input name="county" autoComplete="address-level1" placeholder="e.g. Kiambu" /></label></div>}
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
        <p className="account-preview-note">Accounts are secured through Supabase.</p>
        </>}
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
