import "server-only";

import { createHash } from "node:crypto";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { productFromDatabase, productPriceLabel, type CatalogProductRow } from "@/data/catalog";

const windows = new Map<string, { start: number; count: number }>();
const DEFAULT_INSTRUCTIONS = "Speak calmly, warmly, and clearly. Help shoppers browse Nexaluxe Homes, compare products, and understand how to use the site. Keep answers concise and useful. Never invent prices, stock, specifications, warranties, delivery promises, or policies. Use only the supplied current catalogue facts; say when something needs confirmation. Offer a direct link when a matching product is supplied. Never ask for passwords or payment card details.";

export function privateJson(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: {
    "Cache-Control": "private, no-store, max-age=0",
    "X-Content-Type-Options": "nosniff",
    "X-Robots-Tag": "noindex, nofollow, noarchive, nosnippet",
  } });
}

export function isSameOriginRequest(request: Request) {
  const origin = request.headers.get("origin");
  if (origin) return origin === new URL(request.url).origin;
  return request.headers.get("sec-fetch-site") === "same-origin";
}

export function getRequestIp(request: Request) {
  return request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim()
    || request.headers.get("x-real-ip")?.trim()
    || request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    || "unknown";
}

export function allowRequest(key: string, max: number, durationMs: number) {
  const now = Date.now();
  const current = windows.get(key);
  if (!current || now - current.start >= durationMs) {
    windows.set(key, { start: now, count: 1 });
    return true;
  }
  if (current.count >= max) return false;
  current.count += 1;
  if (windows.size > 5000) {
    for (const [itemKey, value] of windows) if (now - value.start >= durationMs) windows.delete(itemKey);
  }
  return true;
}

export function getServerSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createSupabaseClient(url, key, { auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false } });
}

export function hashRequestIp(ip: string) {
  const salt = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!salt) return null;
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex");
}

type NexaGuideFunctionResult = { ok: boolean; status: number; data: Record<string, unknown> };

export async function invokeNexaGuideFunction(payload: Record<string, unknown>): Promise<NexaGuideFunctionResult> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serverSecret = process.env.NEXA_GUIDE_SERVER_SECRET;
  if (!url || !key || !serverSecret) return { ok: false, status: 503, data: {} };
  try {
    const response = await fetch(`${url.replace(/\/$/, "")}/functions/v1/nexa-guide`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: key, "x-nexa-server-key": serverSecret },
      body: JSON.stringify(payload),
      cache: "no-store",
      signal: AbortSignal.timeout(17_000),
    });
    const parsed: unknown = await response.json().catch(() => ({}));
    const data = parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed as Record<string, unknown> : {};
    return { ok: response.ok, status: response.status, data };
  } catch {
    return { ok: false, status: 503, data: {} };
  }
}

export async function getGuideInstructions() {
  const supabase = getServerSupabase();
  if (!supabase) return process.env.NEXA_GUIDE_INSTRUCTIONS?.slice(0, 4000) || DEFAULT_INSTRUCTIONS;
  const { data, error } = await supabase.from("nexa_guide_settings").select("instructions").eq("id", true).maybeSingle();
  if (error) return process.env.NEXA_GUIDE_INSTRUCTIONS?.slice(0, 4000) || DEFAULT_INSTRUCTIONS;
  return String(data?.instructions || process.env.NEXA_GUIDE_INSTRUCTIONS || DEFAULT_INSTRUCTIONS).slice(0, 4000);
}

type OfferRow = { id: string; title: string; description: string; kind: "sale" | "flash_sale" | "clearance"; product_id: string | null; product_ids?: string[] | null; target_category?: string | null; discount_percent: number | string; starts_at: string; ends_at: string | null; is_active: boolean };
export type GuideProduct = {
  id: string;
  name: string;
  model: string | null;
  category: string;
  doorType: "interior" | "exterior" | null;
  sku: string | null;
  description: string;
  priceLabel: string;
  regularPriceLabel: string;
  materials: string[];
  materialPrices: Array<{ name: string; price: number; regularPrice: number }>;
  inStock: boolean;
  url: string;
  keywords: string;
};

export type GuideCategory = { name: string; slug: string };

export async function getGuideCategories(): Promise<GuideCategory[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return [];
  const supabase = createSupabaseClient(url, key, { auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false } });
  const { data, error } = await supabase.from("categories").select("name,slug").eq("is_active", true).order("sort_order").order("name").limit(100);
  if (error) throw new Error("categories_unavailable");
  return (data ?? []).map((item) => ({ name: item.name, slug: item.slug }));
}

export async function getGuideProducts(question: string): Promise<GuideProduct[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return [];
  const supabase = createSupabaseClient(url, key, { auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false } });
  const [productsResult, offersResult] = await Promise.all([
    supabase.from("products").select("id,name,model,category,door_type,image_url,price,regular_price,sku,description,in_stock,materials,material_prices").limit(1500),
    supabase.from("store_offers").select("id,title,description,kind,product_id,product_ids,target_category,discount_percent,starts_at,ends_at,is_active").limit(500),
  ]);
  if (productsResult.error || !productsResult.data) throw new Error("catalogue_unavailable");
  const now = Date.now();
  const liveOffers = ((offersResult.data ?? []) as OfferRow[]).filter((offer) => offer.is_active && Date.parse(offer.starts_at) <= now && (!offer.ends_at || Date.parse(offer.ends_at) > now));
  const words = question.toLowerCase().match(/[a-z0-9-]{2,}/g) ?? [];
  const stopWords = new Set(["the", "and", "for", "with", "can", "you", "please", "show", "find", "price", "cost", "what", "how", "much", "want", "need", "looking", "help", "have", "that", "this", "are", "any", "some"]);
  const terms = words.filter((word) => !stopWords.has(word));
  const synonyms: Record<string, string[]> = {
    lock: ["locks", "locks & hardware", "hardware"], locks: ["lock", "locks & hardware", "hardware"], hardware: ["locks", "locks & hardware"],
    switch: ["electrical", "electrical fittings"], socket: ["electrical", "electrical fittings"], electricals: ["electrical", "electrical fittings"],
    tile: ["ceramics", "ceramics & surfaces"], tiles: ["ceramics", "ceramics & surfaces"], ceramic: ["ceramics", "ceramics & surfaces"],
    basin: ["bath fittings", "ceramics", "ceramics & surfaces"], shower: ["bath fittings"], light: ["lighting"], lights: ["lighting"],
  };
  const scored = (productsResult.data as CatalogProductRow[]).map((row) => {
    const product = productFromDatabase(row);
    const offer = liveOffers.filter((item) => !item.product_id && !(item.product_ids?.length) && !item.target_category || item.product_id === row.id || Boolean(item.product_ids?.includes(row.id)) || item.target_category === row.category)
      .sort((a, b) => Number(b.discount_percent) - Number(a.discount_percent))[0];
    const discount = offer ? Number(offer.discount_percent) : 0;
    const listed = discount && (product.price !== null || product.materialPrices.length) ? {
      ...product,
      price: product.price === null ? null : Math.round(product.price * (1 - discount / 100)),
      regularPrice: product.price === null ? product.regularPrice : product.price,
      materialPrices: product.materialPrices.map((option) => ({
        ...option,
        price: Math.round(option.price * (1 - discount / 100)),
        regularPrice: option.price,
      })),
    } : product;
    const search = `${product.name} ${product.model ?? ""} ${product.category} ${product.sku ?? ""} ${product.description} ${product.materials.join(" ")}`.toLowerCase();
    const score = terms.reduce((total, term) => total + (search.includes(term) ? (product.name.toLowerCase().includes(term) ? 4 : 1) : 0) + (synonyms[term]?.some((synonym) => search.includes(synonym)) ? 2 : 0), 0);
    const regularPriceLabel = product.materialPrices.length
      ? (() => {
        const regular = product.materialPrices.map((option) => option.regularPrice);
        const low = Math.min(...regular);
        const high = Math.max(...regular);
        return low === high ? `KSh ${new Intl.NumberFormat("en-KE").format(low)}` : `KSh ${new Intl.NumberFormat("en-KE").format(low)} – KSh ${new Intl.NumberFormat("en-KE").format(high)}`;
      })()
      : product.regularPrice === null ? "Not listed" : `KSh ${new Intl.NumberFormat("en-KE").format(product.regularPrice)}`;
    return { score, value: {
      id: product.id,
      name: product.name,
      model: product.model ?? null,
      category: product.category,
      doorType: product.doorType ?? null,
      sku: product.sku,
      description: product.description,
      priceLabel: productPriceLabel(listed),
      regularPriceLabel,
      materials: product.materials,
      materialPrices: product.materialPrices,
      inStock: product.inStock,
      url: `/products/${encodeURIComponent(product.id)}`,
      keywords: search.slice(0, 500),
    } };
  });
  return scored.filter((item) => item.score > 0).sort((a, b) => b.score - a.score).slice(0, 5).map((item) => item.value);
}

export const DEFAULT_GUIDE_INSTRUCTIONS = DEFAULT_INSTRUCTIONS;
