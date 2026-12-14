import type { EmailOtpType } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const robotsHeader = "noindex, nofollow, noarchive, nosnippet";
const allowedNext = new Set(["/", "/account/reset-password", "/account/reset-password?recovery=1"]);

function safeOrigin(request: NextRequest) {
  const requestedOrigin = request.nextUrl.origin;
  const hostname = request.nextUrl.hostname.toLowerCase();
  if (process.env.NODE_ENV !== "production" && ["localhost", "127.0.0.1", "169.254.83.107"].includes(hostname)) return requestedOrigin;
  if (requestedOrigin === "https://nexaluxe-homes.vercel.app") return requestedOrigin;
  const vercelHost = process.env.VERCEL_URL?.replace(/^https?:\/\//, "").toLowerCase();
  if (vercelHost && hostname === vercelHost) return requestedOrigin;
  return "https://nexaluxe-homes.vercel.app";
}

function redirect(request: NextRequest, path: string) {
  const response = NextResponse.redirect(new URL(path, safeOrigin(request)));
  response.headers.set("X-Robots-Tag", robotsHeader);
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const code = params.get("code");
  const tokenHash = params.get("token_hash");
  const otpType = params.get("type");
  const requestedNext = params.get("next") ?? "";
  const safeNext = allowedNext.has(requestedNext) ? requestedNext : "";
  const recoveryIntent = otpType === "recovery" || safeNext.startsWith("/account/reset-password");
  const failurePath = recoveryIntent ? "/account/reset-password?recovery=invalid" : "/?auth=failed";

  const supabase = await createClient();
  if (!supabase) return redirect(request, failurePath);

  let exchangeError: { message: string } | null = null;
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    exchangeError = error;
  } else if (tokenHash && (otpType === "email" || otpType === "magiclink" || otpType === "recovery")) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: otpType as EmailOtpType });
    exchangeError = error;
  } else {
    return redirect(request, failurePath);
  }
  if (exchangeError) return redirect(request, failurePath);

  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (!user || userError) {
    await supabase.auth.signOut();
    return redirect(request, failurePath);
  }

  // Store accounts must not enter the customer area with the store administration identity.
  if (user.email) {
    const { data: membership, error: membershipError } = await supabase
      .from("admin_users")
      .select("email")
      .ilike("email", user.email.toLowerCase())
      .maybeSingle();
    if (membershipError || membership) {
      await supabase.auth.signOut();
      return redirect(request, "/?auth=use-adminspace");
    }
  }

  if (recoveryIntent) return redirect(request, "/account/reset-password?recovery=1");
  return redirect(request, safeNext || "/");
}
