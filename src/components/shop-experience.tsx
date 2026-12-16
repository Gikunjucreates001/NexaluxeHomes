"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { RouteFooter, RouteHeader, ProductCard } from "@/components/commerce-ui";
import { useCatalog } from "@/components/catalog-provider";
import { doorFamily, doorFamilySlug, normalizeDoorFamily, nexaluxeWhatsApp } from "@/data/catalog";

function normalizeFilter(value: string, categories: Array<{ name: string; slug: string }>) {
  const normalized = value.toLowerCase();
  return categories.find((category) => category.name.toLowerCase() === normalized || category.slug === normalized)?.name ?? "All";
}

export default function ShopExperience({ initialCategory, initialFamily, initialQuery }: { initialCategory: string; initialFamily: string; initialQuery: string }) {
  const { products: catalogProducts, categories } = useCatalog();
  const [category, setCategory] = useState("All");
  const [family, setFamily] = useState(normalizeDoorFamily(initialFamily));
  const [query, setQuery] = useState(initialQuery);
  const [sort, setSort] = useState("featured");
  const [itemsPerView, setItemsPerView] = useState(6);
  const [visibleCount, setVisibleCount] = useState(6);

  useEffect(() => {
    setCategory(normalizeFilter(initialCategory, categories));
    setQuery(initialQuery);
    setVisibleCount(6);
  }, [initialCategory, initialQuery, categories]);

  const selectedCategory = categories.find((item) => item.name.toLocaleLowerCase() === category.toLocaleLowerCase());
  const selectedIsDoorCategory = selectedCategory?.slug === "doors" || selectedCategory?.name.toLocaleLowerCase() === "doors";
  const doorStyles = useMemo(() => Array.from(new Set(catalogProducts.filter((product) => product.category.toLocaleLowerCase() === selectedCategory?.name.toLocaleLowerCase()).map(doorFamily))).sort((a, b) => a.localeCompare(b)), [catalogProducts, selectedCategory]);

  useEffect(() => {
    const normalized = initialFamily.trim().toLocaleLowerCase();
    setFamily(doorStyles.find((style) => doorFamilySlug(style) === normalized || style.toLocaleLowerCase() === normalized) ?? normalizeDoorFamily(initialFamily));
  }, [doorStyles, initialFamily]);

  const visibleProducts = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const matches = catalogProducts.filter((product) => {
      const categoryMatches = category === "All" || product.category.toLowerCase() === category.toLowerCase();
      const familyMatches = !selectedIsDoorCategory || !family || doorFamily(product) === family;
      const searchText = `${product.name} ${product.model ?? ""} ${product.sku ?? ""} ${product.category} ${product.description}`.toLowerCase();
      return categoryMatches && familyMatches && (!normalizedQuery || searchText.includes(normalizedQuery));
    });
    if (sort === "price-low") return matches.sort((a, b) => (a.price ?? Number.MAX_SAFE_INTEGER) - (b.price ?? Number.MAX_SAFE_INTEGER));
    if (sort === "price-high") return matches.sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
    return matches;
  }, [catalogProducts, category, family, query, selectedIsDoorCategory, selectedCategory]);
  const shownProducts = visibleProducts.slice(0, visibleCount);

  return (
    <>
      <RouteHeader />
      <main className="shop-page shell">
        <div className="breadcrumbs"><Link href="/">Home</Link><span>/</span><span>Shop</span></div>
        <div className="shop-intro">
          <div><p className="eyebrow"><span /> Shop Nexaluxe Homes</p><h1>{family ? <>{family} <em>doors.</em></> : <>Find your <em>finish.</em></>}</h1><p>{family ? `Explore ${family.toLowerCase()} doors and compare available designs.` : "Browse doors and home finishes, with product details and current prices."}</p></div>
          <div className="shop-count"><strong>{visibleProducts.length.toString().padStart(2, "0")}</strong><span>products</span></div>
        </div>

        <div className="shop-toolbar">
          <div className="shop-filters" role="group" aria-label="Filter by category">
            <button className={category === "All" ? "filter-pill active" : "filter-pill"} type="button" onClick={() => { setCategory("All"); setFamily(undefined); setVisibleCount(itemsPerView); }}>All pieces</button>
            {categories.map((item) => <button className={category === item.name ? "filter-pill active" : "filter-pill"} type="button" key={item.id} onClick={() => { setCategory(item.name); setFamily(undefined); setVisibleCount(itemsPerView); }}>{item.name}</button>)}
          </div>
          <div className="shop-controls">
            <label className="shop-search"><span className="visually-hidden">Search products</span><input value={query} onChange={(event) => { setQuery(event.target.value); setVisibleCount(itemsPerView); }} placeholder="Search the catalogue" /><span aria-hidden="true">⌕</span></label>
            <label className="sort-select"><span className="visually-hidden">Sort products</span><select value={sort} onChange={(event) => setSort(event.target.value)}><option value="featured">Featured</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option></select></label>
          </div>
        </div>

        {visibleProducts.length > 0 ? (
          <>
            <div className="shop-product-grid">{shownProducts.map((product) => <ProductCard product={product} key={product.id} />)}</div>
            <div className="shop-results-footer" aria-live="polite">
              <label className="shop-page-size">Items to show
                <select value={itemsPerView} onChange={(event) => { const count = Number(event.target.value); setItemsPerView(count); setVisibleCount(count); }} aria-label="Choose how many products to show">
                  <option value={6}>6</option><option value={12}>12</option><option value={24}>24</option><option value={48}>48</option>
                </select>
              </label>
              <p className="shop-visible-count">Showing <strong>{shownProducts.length}</strong> of {visibleProducts.length} {visibleProducts.length === 1 ? "product" : "products"}</p>
              {shownProducts.length < visibleProducts.length && <button type="button" className="button button-light shop-show-more" onClick={() => setVisibleCount((count) => count + 6)}>Show 6 more <span aria-hidden="true">↓</span></button>}
            </div>
          </>
        ) : (
          <section className="shop-empty-state">
            <p className="eyebrow"><span /> Category update</p>
            <h2>{query ? "No matches for that search." : `${category} listings are being prepared.`}</h2>
            <p>We’re updating this range. Check back soon or ask our team about current options and availability.</p>
            <a className="text-button shop-ask-link" href={`https://wa.me/${nexaluxeWhatsApp}?text=${encodeURIComponent(`Hello Nexaluxe Homes, please share current ${category} products and availability.`)}`} target="_blank" rel="noreferrer">Ask the team about this range <span>↗</span></a>
            <button type="button" className="button button-dark" onClick={() => { setCategory("All"); setQuery(""); }}>View available doors <span aria-hidden="true">→</span></button>
          </section>
        )}

        <div className="shop-note"><span /> Prices and availability may change. Our team will confirm your order details before payment.</div>
      </main>
      <RouteFooter />
    </>
  );
}
