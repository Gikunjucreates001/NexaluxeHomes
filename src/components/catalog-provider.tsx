"use client";

import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from "react";
import { categories as staticCategories, productFromDatabase, productPriceLabel, productPriceNote, products, type CatalogProductRow, type Product } from "@/data/catalog";
import { createClient } from "@/lib/supabase/client";

export type StoreAnnouncement = {
  id: string;
  title: string;
  message: string;
  kind: "notice" | "flash_sale" | "clearance";
};

type StoreOfferRow = { id: string; title: string; description: string; kind: "sale" | "flash_sale" | "clearance"; is_active: boolean; starts_at: string; ends_at: string | null; product_id: string | null; product_ids: string[] | null; target_category: string | null; discount_percent: number | string };
type StoreAnnouncementRow = StoreAnnouncement & { is_active: boolean; starts_at: string; ends_at: string | null };
export type StoreCategory = { id: string; name: string; slug: string; sortOrder: number; isActive: boolean };
type StoreCategoryRow = { id: string; name: string; slug: string; sort_order: number; is_active: boolean };

const fallbackCategories: StoreCategory[] = staticCategories.map((category, index) => ({
  id: category.id,
  name: category.name,
  slug: category.id,
  sortOrder: index * 10,
  isActive: true,
}));

type CatalogContextValue = {
  products: Product[];
  categories: StoreCategory[];
  announcements: StoreAnnouncement[];
  isLive: boolean;
};

const CatalogContext = createContext<CatalogContextValue>({ products, categories: fallbackCategories, announcements: [], isLive: false });

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [catalog, setCatalog] = useState(products);
  const [categories, setCategories] = useState<StoreCategory[]>(fallbackCategories);
  const [announcements, setAnnouncements] = useState<StoreAnnouncement[]>([]);
  const [isLive, setIsLive] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    if (!supabase) return;
    let active = true;

    async function loadCatalog() {
      const [productResult, offerResult, announcementResult, categoryResult] = await Promise.all([
        supabase!.from("products").select("*"),
        supabase!.from("store_offers").select("id,title,description,kind,product_id,product_ids,target_category,discount_percent,starts_at,ends_at,is_active"),
        supabase!.from("store_announcements").select("id,title,message,kind,starts_at,ends_at,is_active"),
        supabase!.from("categories").select("id,name,slug,sort_order,is_active").eq("is_active", true).order("sort_order").order("name"),
      ]);
      if (!active) return;

      if (!categoryResult.error && categoryResult.data) {
        const liveCategories = (categoryResult.data as StoreCategoryRow[]).map((category) => ({
          id: category.id,
          name: category.name,
          slug: category.slug,
          sortOrder: category.sort_order,
          isActive: category.is_active,
        }));
        setCategories(liveCategories);
      }

      if (!productResult.error && productResult.data) {
        const currentTime = Date.now();
        const liveOffers = ((offerResult.data ?? []) as StoreOfferRow[]).filter((offer) =>
          offer.is_active && new Date(offer.starts_at).getTime() <= currentTime && (!offer.ends_at || new Date(offer.ends_at).getTime() > currentTime),
        );
        const activeCategoryNames = !categoryResult.error && categoryResult.data
          ? new Set((categoryResult.data as StoreCategoryRow[]).map((category) => category.name.toLocaleLowerCase()))
          : null;
        const databaseProducts = (productResult.data as CatalogProductRow[])
          .filter((row) => !activeCategoryNames || activeCategoryNames.has(row.category.toLocaleLowerCase()))
          .sort((left, right) => Date.parse(right.updated_at ?? right.created_at ?? "") - Date.parse(left.updated_at ?? left.created_at ?? ""))
          .map(productFromDatabase);
        setCatalog(databaseProducts.map((product) => {
          const offer = liveOffers
            .filter((item) => {
              const isWholeCatalogue = !item.product_id && !item.target_category && !(item.product_ids?.length);
              return isWholeCatalogue
                || item.product_id === product.id
                || Boolean(item.product_ids?.includes(product.id))
                || item.target_category === product.category;
            })
            .sort((left, right) => {
              const discountDifference = Number(right.discount_percent) - Number(left.discount_percent);
              if (discountDifference) return discountDifference;
              const specificity = (offer: StoreOfferRow) => offer.product_id ? 3 : (offer.product_ids?.length ? 2 : offer.target_category ? 2 : 0);
              const specificityDifference = specificity(right) - specificity(left);
              if (specificityDifference) return specificityDifference;
              return new Date(right.starts_at).getTime() - new Date(left.starts_at).getTime();
            })[0];
          if (!offer) return product;
          const discount = Number(offer.discount_percent);
          const discounted = product.price === null && !product.materialPrices.length ? product : {
            ...product,
            price: product.price === null ? null : Math.round(product.price * (1 - discount / 100)),
            regularPrice: product.price === null ? product.regularPrice : product.price,
            materialPrices: product.materialPrices.map((option) => ({
              ...option,
              price: Math.round(option.price * (1 - discount / 100)),
              regularPrice: option.price,
            })),
          };
          return {
            ...discounted,
            promotion: {
              id: offer.id,
              title: offer.title,
              description: offer.description,
              kind: offer.kind,
              discountPercent: discount,
              endsAt: offer.ends_at,
            },
            priceLabel: productPriceLabel(discounted),
            priceNote: productPriceNote(discounted),
          };
        }));
        setIsLive(true);
      }

      if (!announcementResult.error && announcementResult.data) {
        const currentTime = Date.now();
        setAnnouncements((announcementResult.data as StoreAnnouncementRow[])
          .filter((item) => item.is_active && new Date(item.starts_at).getTime() <= currentTime && (!item.ends_at || new Date(item.ends_at).getTime() > currentTime))
          .map(({ id, title, message, kind }) => ({ id, title, message, kind: kind as StoreAnnouncement["kind"] })));
      }
    }

    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") void loadCatalog();
    };
    let realtimeRefreshTimer: number | undefined;
    const scheduleRealtimeRefresh = () => {
      if (realtimeRefreshTimer !== undefined) window.clearTimeout(realtimeRefreshTimer);
      realtimeRefreshTimer = window.setTimeout(() => void loadCatalog(), 180);
    };
    const catalogChannel = supabase
      .channel("storefront-live-catalog")
      .on("postgres_changes", { event: "*", schema: "public", table: "products" }, scheduleRealtimeRefresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "categories" }, scheduleRealtimeRefresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "store_offers" }, scheduleRealtimeRefresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "store_announcements" }, scheduleRealtimeRefresh)
      .subscribe();
    void loadCatalog();
    window.addEventListener("focus", refreshWhenVisible);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    const refreshInterval = window.setInterval(refreshWhenVisible, 60_000);
    return () => {
      active = false;
      if (realtimeRefreshTimer !== undefined) window.clearTimeout(realtimeRefreshTimer);
      void supabase!.removeChannel(catalogChannel);
      window.removeEventListener("focus", refreshWhenVisible);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
      window.clearInterval(refreshInterval);
    };
  }, []);

  const value = useMemo(() => ({ products: catalog, categories, announcements, isLive }), [catalog, categories, announcements, isLive]);
  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog() {
  return useContext(CatalogContext);
}
