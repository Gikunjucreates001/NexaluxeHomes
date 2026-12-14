"use client";

import { createContext, type ReactNode, useCallback, useContext, useEffect, useRef, useState } from "react";
import AccountExperience from "@/components/account-experience";
import { createClient } from "@/lib/supabase/client";
import type { SupabaseClient } from "@supabase/supabase-js";

type AccountAnchor = { top: number; right: number; width: number; maxHeight: number };
type AccountModalContextValue = { openAccount: (anchor?: HTMLElement | null) => void; accountEmail: string | null; signOutAccount: () => Promise<void> };
const AccountModalContext = createContext<AccountModalContextValue | null>(null);

export function AccountModalProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [accountEmail, setAccountEmail] = useState<string | null>(null);
  const [anchor, setAnchor] = useState<AccountAnchor>({ top: 92, right: 24, width: 500, maxHeight: 700 });
  const anchorElement = useRef<HTMLElement | null>(null);

  const measureAnchor = useCallback((element: HTMLElement | null): AccountAnchor => {
    const viewportWidth = Math.min(window.innerWidth, window.visualViewport?.width ?? window.innerWidth);
    const viewportHeight = Math.min(window.innerHeight, window.visualViewport?.height ?? window.innerHeight);
    const width = Math.max(0, Math.min(500, viewportWidth - 24));
    const maxRight = Math.max(12, viewportWidth - width - 12);
    const bounds = element?.getBoundingClientRect();
    const desiredRight = bounds ? viewportWidth - bounds.right : 24;
    const right = Math.max(12, Math.min(desiredRight, maxRight));
    const maxTop = Math.max(12, viewportHeight - 180);
    const desiredTop = bounds ? bounds.bottom + 10 : 92;
    const top = Math.max(12, Math.min(desiredTop, maxTop));
    const maxHeight = Math.max(120, viewportHeight - top - 12);
    return { top, right, width, maxHeight };
  }, []);

  const openAccount = useCallback((element?: HTMLElement | null) => {
    anchorElement.current = element ?? null;
    setAnchor(measureAnchor(anchorElement.current));
    setOpen(true);
  }, [measureAnchor]);
  const closeAccount = useCallback(() => setOpen(false), []);
  const signOutAccount = useCallback(async () => {
    const supabase = createClient();
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    setAccountEmail(null);
    setOpen(false);
  }, []);

  useEffect(() => {
    const supabase = createClient();
    if (!supabase) return;
    const client = supabase as SupabaseClient;
    let active = true;
    void client.auth.getUser().then(({ data: { user } }) => {
      if (active) setAccountEmail(user?.email ?? null);
    });
    const { data: { subscription } } = client.auth.onAuthStateChange((_event, session) => {
      setAccountEmail(session?.user.email ?? null);
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const reposition = () => setAnchor(measureAnchor(anchorElement.current));
    window.addEventListener("resize", reposition);
    window.visualViewport?.addEventListener("resize", reposition);
    return () => {
      window.removeEventListener("resize", reposition);
      window.visualViewport?.removeEventListener("resize", reposition);
    };
  }, [open, measureAnchor]);

  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("account") !== "open") return;
    setAnchor(measureAnchor(null));
    setOpen(true);
    url.searchParams.delete("account");
    window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
  }, [measureAnchor]);

  return (
    <AccountModalContext.Provider value={{ openAccount, accountEmail, signOutAccount }}>
      {children}
      <AccountExperience open={open} anchor={anchor} accountEmail={accountEmail} onSignOut={signOutAccount} onClose={closeAccount} />
    </AccountModalContext.Provider>
  );
}

export function useAccountModal() {
  const context = useContext(AccountModalContext);
  if (!context) throw new Error("useAccountModal must be used inside AccountModalProvider");
  return context;
}
