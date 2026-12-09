import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

function safeNextPath(value: string | null) {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return "/";
  return value;
}

function safeOrigin(request: NextRequest) {
  if (process.env.NODE_ENV !== "production") {
    const host = request.nextUrl.hostname.toLowerCase();
    if (["localhost", "127.0.0.1", "169.254.83.107"].includes(host)) return request.nextUrl.origin;
  }

  try {
    const origin = new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://nexaluxe.co.ke");
    if (origin.protocol === "https:" && origin.username === "" && origin.password === "") return origin.origin;
  } catch {
    // Fall through to the fixed Nexaluxe production origin when configuration is invalid.
  }
  return "https://nexaluxe.co.ke";
}

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const next = safeNextPath(url.searchParams.get("next"));
  const origin = safeOrigin(request);
  const code = url.searchParams.get("code");
  const supabase = await createClient();
  if (code && supabase) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) return NextResponse.redirect(new URL("/?auth=failed", origin));
  }
  return NextResponse.redirect(new URL(next, origin));
}
