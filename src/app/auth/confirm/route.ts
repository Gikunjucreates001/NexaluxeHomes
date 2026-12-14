import type { EmailOtpType } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const headers = { "X-Robots-Tag": "noindex, nofollow, noarchive, nosnippet", "Cache-Control": "no-store" };

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const tokenHash = params.get("token_hash");
  const code = params.get("code");
  const otpType = params.get("type");
  const recovery = otpType === "recovery" || params.get("next") === "/account/reset-password";
  const destination = recovery ? "/account/reset-password?recovery=1" : "/?auth=confirmed";
  const failedDestination = recovery ? "/account/reset-password?recovery=invalid" : "/?auth=failed";
  const supabase = await createClient();
  if (!supabase) return NextResponse.redirect(new URL(failedDestination, request.url), { headers });

  let error = false;
  if (tokenHash && (otpType === "email" || otpType === "magiclink" || otpType === "recovery")) {
    const result = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: otpType as EmailOtpType });
    error = Boolean(result.error);
  } else if (code) {
    const result = await supabase.auth.exchangeCodeForSession(code);
    error = Boolean(result.error);
  } else {
    error = true;
  }

  if (!error) {
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (!user || userError) error = true;
    else if (user.email) {
      const { data: membership, error: membershipError } = await supabase
        .from("admin_users")
        .select("email")
        .ilike("email", user.email.toLowerCase())
        .maybeSingle();
      if (membershipError || membership) {
        await supabase.auth.signOut();
        return NextResponse.redirect(new URL("/?auth=use-adminspace", request.url), { headers });
      }
    }
  }

  return NextResponse.redirect(new URL(error ? failedDestination : destination, request.url), { headers });
}
