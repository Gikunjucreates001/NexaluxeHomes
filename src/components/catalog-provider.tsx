"use client";

import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from "react";
import { productFromDatabase, productPriceLabel, productPriceNote, products, type CatalogProductRow, type Product } from "@/data/catalog";
import { createClient } from "@/lib/supabase/client";

export type StoreAnnouncement = {
  id: string;
  title: string;
  message: string;
  kind: "notice" | "flash_sale" | "clearance";
};

type StoreOfferRow = { is_active: boolean; starts_at: string; ends_at: string | null; product_id: string | null; discount_percent: number | string };
type StoreAnnouncementRow = StoreAnnouncement & { is_active: boolean; starts_at: string; ends_at: string | null };

type CatalogContextValue = {
  products: Product[];
  announcements: StoreAnnouncement[];
  isLive: boolean;
};

const CatalogContext = createContext<CatalogContextValue>({ products, announcements: [], isLive: false });

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [catalog, setCatalog] = useState(products);
  const [announcements, setAnnouncements] = useState<StoreAnnouncement[]>([]);
  const [isLive, setIsLive] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    if (!supabase) return;
    let active = true;

    async function loadCatalog() {
      const [productResult, offerResult, announcementResult] = await Promise.all([
        supabase!.from("products").select("*"),
        supabase!.from("store_offers").select("id,product_id,discount_percent,starts_at,ends_at,is_active"),
        supabase!.from("store_announcements").select("id,title,message,kind,starts_at,ends_at,is_active"),
      ]);
      if (!active) return;

      if (!productResult.error && productResult.data) {
        const currentTime = Date.now();
        const liveOffers = ((offerResult.data ?? []) as StoreOfferRow[]).filter((offer) =>
          offer.is_active && new Date(offer.starts_at).getTime() <= currentTime && (!offer.ends_at || new Date(offer.ends_at).getTime() > currentTime),
        );
        const discounts = new Map<string, number>();
        let catalogueDiscount = 0;
        for (const offer of liveOffers) {
          const discount = Number(offer.discount_percent);
          if (offer.product_id) discounts.set(offer.product_id, Math.max(discounts.get(offer.product_id) ?? 0, discount));
          else catalogueDiscount = Math.max(catalogueDiscount, discount);
        }

        const databaseProducts = (productResult.data as CatalogProductRow[]).map(productFromDatabase);
        setCatalog(databaseProducts.map((product) => {
          const discount = Math.max(discounts.get(product.id) ?? 0, catalogueDiscount);
          if (!discount || product.price === null) return product;
          const original = product.price;
          const discounted = { ...product, price: Math.round(original * (1 - discount / 100)), regularPrice: original };
          return {
            ...discounted,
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

    void loadCatalog();
    return () => { active = false; };
  }, []);

  const value = useMemo(() => ({ products: catalog, announcements, isLive }), [catalog, announcements, isLive]);
  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog() {
  return useContext(CatalogContext);
}
