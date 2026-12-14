"use client";

import Link from "next/link";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Product, productPricing } from "@/data/catalog";
import { useCatalog } from "@/components/catalog-provider";

type CartEntry = { productId: string; quantity: number; option?: string };
export type CartLine = CartEntry & { product: Product; key: string; unitPrice: number; regularPrice: number | null };

type CartContextValue = {
  lines: CartLine[];
  count: number;
  subtotal: number;
  addItem: (product: Product, quantity?: number, option?: string) => void;
  setQuantity: (lineKey: string, quantity: number) => void;
  removeItem: (lineKey: string) => void;
  clearCart: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "nexaluxe-cart-v1";
const keyFor = (entry: CartEntry) => `${entry.productId}::${entry.option ?? ""}`;

export function CartProvider({ children }: { children: ReactNode }) {
  const { products } = useCatalog();
  const [entries, setEntries] = useState<CartEntry[]>([]);
  const [confirmation, setConfirmation] = useState<{ name: string; option?: string } | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as CartEntry[];
        setEntries(
          parsed.filter(
            (entry) =>
              products.some((product) => {
                if (product.id !== entry.productId || !product.inStock) return false;
                if (product.materialPrices.length && !entry.option) return false;
                return productPricing(product, entry.option).price !== null;
              }) &&
              Number.isInteger(entry.quantity) &&
              entry.quantity > 0 &&
              entry.quantity <= 99,
          ),
        );
      }
    } catch {
      setEntries([]);
    } finally {
      setReady(true);
    }
  }, [products]);

  useEffect(() => {
    if (ready) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  }, [entries, ready]);

  useEffect(() => {
    if (!confirmation) return;
    const timeout = window.setTimeout(() => setConfirmation(null), 4200);
    return () => window.clearTimeout(timeout);
  }, [confirmation]);

  const lines = useMemo(
    () =>
      entries.flatMap((entry) => {
        const product = products.find((item) => item.id === entry.productId);
        if (!product) return [];
        const { price, regularPrice } = productPricing(product, entry.option);
        if (price === null) return [];
        return [{ ...entry, key: keyFor(entry), product, unitPrice: price, regularPrice }];
      }),
    [entries, products],
  );
  const count = lines.reduce((total, line) => total + line.quantity, 0);
  const subtotal = lines.reduce((total, line) => total + line.unitPrice * line.quantity, 0);

  function addItem(product: Product, quantity = 1, option?: string) {
    const currentProduct = products.find((item) => item.id === product.id);
    if (!currentProduct || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) return;
    product = currentProduct;
    if (!product.inStock || productPricing(product, option).price === null) return;
    if (product.materialPrices.length && (!option || !product.materials.includes(option))) return;
    const selectedOption = option && product.materials.includes(option) ? option : undefined;
    setConfirmation({ name: product.name, option: selectedOption });
    const lineKey = keyFor({ productId: product.id, quantity, option: selectedOption });
    setEntries((current) => {
      const existing = current.find((entry) => keyFor(entry) === lineKey);
      return existing
        ? current.map((entry) =>
            keyFor(entry) === lineKey
              ? { ...entry, quantity: entry.quantity + quantity }
              : entry,
          )
        : [...current, { productId: product.id, quantity, option: selectedOption }];
    });
  }

  function setQuantity(lineKey: string, quantity: number) {
    setEntries((current) =>
      current
        .map((entry) =>
          keyFor(entry) === lineKey ? { ...entry, quantity: Math.max(0, Math.min(99, quantity)) } : entry,
        )
        .filter((entry) => entry.quantity > 0),
    );
  }

  function removeItem(lineKey: string) {
    setEntries((current) => current.filter((entry) => keyFor(entry) !== lineKey));
  }

  function clearCart() {
    setEntries([]);
  }

  return (
    <CartContext.Provider value={{ lines, count, subtotal, addItem, setQuantity, removeItem, clearCart }}>
      {children}
      {confirmation && (
        <div className="cart-added-toast" role="status" aria-live="polite" aria-atomic="true">
          <span className="cart-added-toast-icon" aria-hidden="true">✓</span>
          <span className="cart-added-toast-copy"><strong>Added to cart!</strong><small>{confirmation.name}{confirmation.option ? ` · ${confirmation.option}` : ""}</small><Link href="/cart">View cart <span aria-hidden="true">→</span></Link></span>
          <button className="cart-added-toast-close" type="button" aria-label="Dismiss cart confirmation" onClick={() => setConfirmation(null)}>×</button>
        </div>
      )}
    </CartContext.Provider>
  );
}

export function useCart() {
  const value = useContext(CartContext);
  if (!value) throw new Error("useCart must be used inside CartProvider");
  return value;
}
