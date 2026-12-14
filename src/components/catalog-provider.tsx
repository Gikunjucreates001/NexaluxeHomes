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

type StoreOfferRow = { id: string; title: string; description: string; kind: "sale" | "flash_sale" | "clearance"; is_active: boolean; starts_at: string; ends_at: string | null; product_id: string | null; product_ids: string[] | null; target_category: string | null; discount_percent: number | string };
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
        supabase!.from("store_offers").select("id,title,description,kind,product_id,product_ids,target_category,discount_percent,starts_at,ends_at,is_active"),
        supabase!.from("store_announcements").select("id,title,message,kind,starts_at,ends_at,is_active"),
      ]);
      if (!active) return;

      if (!productResult.error && productResult.data) {
        const currentTime = Date.now();
        const liveOffers = ((offerResult.data ?? []) as StoreOfferRow[]).filter((offer) =>
          offer.is_active && new Date(offer.starts_at).getTime() <= currentTime && (!offer.ends_at || new Date(offer.ends_at).getTime() > currentTime),
        );
        const databaseProducts = (productResult.data as CatalogProductRow[]).map(productFromDatabase);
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
    void loadCatalog();
    window.addEventListener("focus", refreshWhenVisible);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    const refreshInterval = window.setInterval(refreshWhenVisible, 60_000);
    return () => {
      active = false;
      window.removeEventListener("focus", refreshWhenVisible);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
      window.clearInterval(refreshInterval);
    };
  }, []);

  const value = useMemo(() => ({ products: catalog, announcements, isLive }), [catalog, announcements, isLive]);
  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog() {
  return useContext(CatalogContext);
}
