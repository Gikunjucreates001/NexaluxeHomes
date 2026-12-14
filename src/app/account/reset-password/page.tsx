"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { RouteFooter, RouteHeader } from "@/components/commerce-ui";
import { createClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function updatePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") ?? "");
    if (password !== String(form.get("confirmPassword") ?? "")) { setMessage("The passwords don’t match."); return; }
    const supabase = createClient();
    if (!supabase) { setMessage("Password updates are unavailable because the Supabase connection is not configured."); return; }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setMessage(error ? error.message : "Password updated. You can now sign in with it.");
    setBusy(false);
  }

  return <><RouteHeader /><main className="reset-password-page shell"><p className="eyebrow"><span /> Account security</p><h1>Choose a new <em>password.</em></h1><p>Use at least eight characters and enter the same password twice.</p><form className="reset-password-form" onSubmit={updatePassword}><label>New password<input type="password" name="password" minLength={8} autoComplete="new-password" required /></label><label>Confirm new password<input type="password" name="confirmPassword" minLength={8} autoComplete="new-password" required /></label><button className="button button-dark" type="submit" disabled={busy}>{busy ? "Updating…" : "Update password"}<span aria-hidden="true">→</span></button>{message && <p role="status">{message}</p>}</form><Link className="text-button" href="/">Return to Nexaluxe Homes <span aria-hidden="true">→</span></Link></main><RouteFooter /></>;
}
