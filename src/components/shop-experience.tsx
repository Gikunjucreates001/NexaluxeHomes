"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { RouteFooter, RouteHeader, ProductCard } from "@/components/commerce-ui";
import { useCatalog } from "@/components/catalog-provider";
import { doorFamilies, doorFamily, doorFamilySlug, normalizeDoorFamily, nexaluxeWhatsApp, products, productsForDoorFamily } from "@/data/catalog";

const filters = [
  { label: "All pieces", value: "All", slug: "all" },
  { label: "Doors", value: "Doors", slug: "doors" },
  { label: "Locks & hardware", value: "Locks & hardware", slug: "locks" },
  { label: "Electrical fittings", value: "Electrical fittings", slug: "electrical" },
  { label: "Lighting", value: "Lighting", slug: "lighting" },
  { label: "Ceramics & surfaces", value: "Ceramics & surfaces", slug: "ceramics" },
  { label: "Bath fittings", value: "Bath fittings", slug: "bath-fittings" },
];

function normalizeFilter(value: string) {
  const normalized = value.toLowerCase();
  return filters.find((filter) => filter.value.toLowerCase() === normalized || filter.slug === normalized)?.value ?? "All";
}

export default function ShopExperience({ initialCategory, initialFamily, initialQuery }: { initialCategory: string; initialFamily: string; initialQuery: string }) {
  const { products: catalogProducts } = useCatalog();
  const [category, setCategory] = useState(normalizeFilter(initialCategory));
  const [family, setFamily] = useState(normalizeDoorFamily(initialFamily));
  const [query, setQuery] = useState(initialQuery);
  const [sort, setSort] = useState("featured");
  const [itemsPerView, setItemsPerView] = useState(6);
  const [visibleCount, setVisibleCount] = useState(6);

  const visibleProducts = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const matches = catalogProducts.filter((product) => {
      const categoryMatches = category === "All" || product.category.toLowerCase() === category.toLowerCase();
      const familyMatches = category !== "Doors" || !family || doorFamily(product) === family;
      const searchText = `${product.name} ${product.model ?? ""} ${product.sku ?? ""} ${product.category} ${product.description}`.toLowerCase();
      return categoryMatches && familyMatches && (!normalizedQuery || searchText.includes(normalizedQuery));
    });
    if (sort === "price-low") return matches.sort((a, b) => (a.price ?? Number.MAX_SAFE_INTEGER) - (b.price ?? Number.MAX_SAFE_INTEGER));
    if (sort === "price-high") return matches.sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
    return matches;
  }, [catalogProducts, category, family, query, sort]);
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
            {filters.map((filter) => <button className={category === filter.value ? "filter-pill active" : "filter-pill"} type="button" key={filter.value} onClick={() => { setCategory(filter.value); if (filter.value !== "Doors") setFamily(undefined); setVisibleCount(itemsPerView); }}>{filter.label}</button>)}
          </div>
          <div className="shop-controls">
            <label className="shop-search"><span className="visually-hidden">Search products</span><input value={query} onChange={(event) => { setQuery(event.target.value); setVisibleCount(itemsPerView); }} placeholder="Search the catalogue" /><span aria-hidden="true">⌕</span></label>
            <label className="sort-select"><span className="visually-hidden">Sort products</span><select value={sort} onChange={(event) => setSort(event.target.value)}><option value="featured">Featured</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option></select></label>
          </div>
        </div>

        {category === "Doors" && <div className="shop-family-filter" role="group" aria-label="Filter door family">
          <span>Door styles</span>
          <button className={!family ? "door-style-chip active" : "door-style-chip"} type="button" onClick={() => { setFamily(undefined); setVisibleCount(itemsPerView); }}>All styles</button>
          {doorFamilies.map((doorType) => <button className={family === doorType ? "door-style-chip active" : "door-style-chip"} type="button" key={doorType} onClick={() => { setFamily(doorType); setVisibleCount(itemsPerView); }}>{doorType}</button>)}
        </div>}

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

        {category === "Doors" && <section className="explore-door-types" aria-label="Explore more door types">
          <div className="explore-door-heading"><div><p className="eyebrow"><span /> Find another look</p><h2>Explore more door types</h2></div><Link href="/shop?category=Doors">View every door <span aria-hidden="true">→</span></Link></div>
          <div className="explore-door-grid">
            {doorFamilies.map((doorType) => {
              const sample = productsForDoorFamily(doorType)[0];
              return <Link className={family === doorType ? "explore-door-card active" : "explore-door-card"} href={`/shop?category=Doors&family=${doorFamilySlug(doorType)}`} key={doorType}>
                <span className="explore-door-image"><Image src={sample.image} alt="" fill sizes="(max-width: 700px) 42vw, 18vw" /></span>
                <span className="explore-door-label"><strong>{doorType}</strong><small>{productsForDoorFamily(doorType).length} {productsForDoorFamily(doorType).length === 1 ? "design" : "designs"}</small></span>
              </Link>;
            })}
          </div>
        </section>}

        <div className="shop-note"><span /> Prices and availability may change. Our team will confirm your order details before payment.</div>
      </main>
      <RouteFooter />
    </>
  );
}
