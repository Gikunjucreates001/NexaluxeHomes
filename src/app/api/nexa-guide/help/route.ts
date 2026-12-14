import { hashRequestIp, getRequestIp, getServerSupabase, isSameOriginRequest, privateJson } from "@/lib/nexa-guide-api";

export const dynamic = "force-dynamic";

type HelpBody = { name?: unknown; email?: unknown; message?: unknown; company?: unknown };

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return privateJson({ error: "This request could not be verified." }, 403);
  let body: HelpBody;
  try { body = await request.json() as HelpBody; } catch { return privateJson({ error: "Please check the help request and try again." }, 400); }
  if (typeof body.company === "string" && body.company.trim()) return privateJson({ ok: true });
  const name = typeof body.name === "string" ? body.name.trim().slice(0, 100) : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase().slice(0, 254) : "";
  const message = typeof body.message === "string" ? body.message.trim().slice(0, 1800) : "";
  if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 10) return privateJson({ error: "Please enter your name, a valid email and a short message." }, 400);
  const supabase = getServerSupabase();
  const ipHash = hashRequestIp(getRequestIp(request));
  if (!supabase || !ipHash) return privateJson({ error: "The help inbox is not configured yet. Please call or email our team." }, 503);
  const { error } = await supabase.rpc("submit_store_help_request", {
    p_customer_name: name,
    p_customer_email: email,
    p_message: message,
    p_ip_hash: ipHash,
  });
  if (error) {
    if (error.message.includes("help_rate_limited")) return privateJson({ error: "We’ve received several requests from this connection. Please try again later." }, 429);
    return privateJson({ error: "We couldn’t send that request just now. Please call or email our team." }, 503);
  }
  return privateJson({ ok: true, message: "Your request has reached the Nexaluxe team." }, 201);
}
