import type { Metadata } from "next";
import AdminExperience from "@/components/admin-experience";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Nexaluxe Adminspace",
  description: "Private Nexaluxe Homes store workspace.",
  robots: { index: false, follow: false, noarchive: true, nosnippet: true },
};

export default async function AdminspacePage() {
  if (!isSupabaseConfigured()) return <AdminExperience initialStatus="unconfigured" />;
  const supabase = await createClient();
  if (!supabase) return <AdminExperience initialStatus="unconfigured" />;

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return <AdminExperience initialStatus="signed-out" />;

  const { data: membership, error } = await supabase.from("admin_users").select("email").maybeSingle();
  if (error) return <AdminExperience initialStatus="setup-pending" email={user.email ?? ""} />;
  if (!membership) return <AdminExperience initialStatus="not-authorized" email={user.email ?? ""} />;
  return <AdminExperience initialStatus="ready" email={user.email ?? ""} />;
}
