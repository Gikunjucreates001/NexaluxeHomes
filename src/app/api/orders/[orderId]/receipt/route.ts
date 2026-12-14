import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const NO_STORE_HEADERS = {
  "Cache-Control": "private, no-store, max-age=0",
  "X-Robots-Tag": "noindex, nofollow, noarchive, nosnippet",
};

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: NO_STORE_HEADERS });
}

export async function GET(_request: NextRequest, { params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params;
  if (!UUID_PATTERN.test(orderId)) return jsonError("Receipt not found.", 404);

  const userClient = await createClient();
  if (!userClient) return jsonError("Receipt access is unavailable.", 503);

  const { data: { user }, error: userError } = await userClient.auth.getUser();
  if (userError || !user) return jsonError("Sign in to access this receipt.", 401);

  // The user-scoped RLS policy permits this lookup only for orders owned by this user.
  const { data: order, error: orderError } = await userClient
    .from("orders")
    .select("id")
    .eq("id", orderId)
    .maybeSingle();
  if (orderError || !order) return jsonError("Receipt not found.", 404);

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) return jsonError("Receipt delivery is not configured.", 503);

  const serviceClient = createSupabaseClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  });
  const bucket = serviceClient.storage.from("invoices-receipts");
  const { data: files, error: listError } = await bucket.list(orderId, { limit: 20 });
  if (listError) return jsonError("Receipt is unavailable right now.", 503);
  const receipt = (files ?? [])
    .filter((file) => !file.name.includes("/") && file.name.toLowerCase().endsWith(".pdf"))
    .sort((a, b) => (b.created_at ?? "").localeCompare(a.created_at ?? ""))[0];
  if (!receipt) return jsonError("No receipt is available for this order yet.", 404);

  const { data: signed, error: signedUrlError } = await bucket.createSignedUrl(`${orderId}/${receipt.name}`, 60);
  if (signedUrlError || !signed?.signedUrl) return jsonError("Receipt is unavailable right now.", 503);

  return NextResponse.json({ url: signed.signedUrl, expiresInSeconds: 60 }, { headers: NO_STORE_HEADERS });
}
