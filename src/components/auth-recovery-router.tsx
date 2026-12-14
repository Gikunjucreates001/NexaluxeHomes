"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { AuthChangeEvent, Session } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";

/** Keeps customer password-recovery links on the storefront account flow. */
export default function AuthRecoveryRouter() {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const supabase = createClient();
    if (!supabase) return;

    let routed = false;
    const query = new URLSearchParams(window.location.search);
    const fragment = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const recoveryUrl = query.get("type") === "recovery"
      || query.get("recovery") === "1"
      || fragment.get("type") === "recovery";

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event: AuthChangeEvent, session: Session | null) => {
      if (!session || routed || !(event === "PASSWORD_RECOVERY" || (event === "INITIAL_SESSION" && recoveryUrl))) return;
      routed = true;
      const destination = "/account/reset-password?recovery=1";
      if (window.location.pathname + window.location.search !== destination) router.replace(destination);
      else if (window.location.hash) window.history.replaceState(null, "", destination);
    });

    return () => subscription.unsubscribe();
  }, [pathname, router]);

  return null;
}
