import type { Metadata } from "next";
import ShopExperience from "@/components/shop-experience";

export const metadata: Metadata = {
  title: "Shop home finishes | Nexaluxe Homes",
  description: "Browse doors and finishing materials from the Nexaluxe Homes catalogue.",
};

type ShopSearchParams = Promise<{ category?: string | string[]; q?: string | string[] }>;

export default async function ShopPage({ searchParams }: { searchParams: ShopSearchParams }) {
  const params = await searchParams;
  const category = Array.isArray(params.category) ? params.category[0] : params.category;
  const query = Array.isArray(params.q) ? params.q[0] : params.q;
  return <ShopExperience initialCategory={category ?? "All"} initialQuery={query ?? ""} />;
}
