"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useCart } from "@/components/cart-context";
import { useCatalog } from "@/components/catalog-provider";
import { useContactDropdown } from "@/components/contact-dropdown";
import { discountLabel, productPriceLabel, productPriceNote, productPricing, Product, products } from "@/data/catalog";
import { FlashSaleCountdown, MaterialSelect, ProductCard, ProductPromotionBadge, RouteFooter, RouteHeader } from "@/components/commerce-ui";

export default function ProductExperience({ product: initialProduct }: { product: Product }) {
  const { products: catalogProducts } = useCatalog();
  const product = catalogProducts.find((item) => item.id === initialProduct.id) ?? initialProduct;
  const { addItem } = useCart();
  const { openContact } = useContactDropdown();
  const [quantity, setQuantity] = useState(1);
  const [material, setMaterial] = useState("");
  const [materialError, setMaterialError] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const related = catalogProducts.filter((item) => item.id !== product.id).slice(0, 4);
  const pricing = productPricing(product, material || undefined);
  const requiresMaterial = product.materialPrices.length > 0;
  const canOrder = product.inStock && pricing.price !== null;
  const showAddToCart = product.inStock && (requiresMaterial ? !material || canOrder : canOrder);

  useEffect(() => {
    const requestedMaterial = new URLSearchParams(window.location.search).get("material");
    if (requestedMaterial && product.materials.includes(requestedMaterial)) setMaterial(requestedMaterial);
  }, [product.id, product.materials]);

  function selectMaterial(option: string) {
    setMaterial(option);
    setMaterialError(false);
  }

  function addToCart() {
    if (requiresMaterial && !material) {
      setMaterialError(true);
      return;
    }
    if (!canOrder) return;
    addItem(product, quantity, material || undefined);
  }

  return (
    <>
      <RouteHeader />
      <main className="product-page shell">
        <div className="breadcrumbs"><Link href="/">Home</Link><span>/</span><Link href="/shop">Shop</Link><span>/</span><span>{product.name}</span></div>
        <section className="product-detail-layout">
          <div className="product-detail-image">
            <Image src={product.image} alt={product.name} fill sizes="(max-width: 800px) 100vw, 55vw" priority />
            <span className="product-tag">{product.tag}</span>
            <ProductPromotionBadge product={product} />
          </div>
          <div className="product-detail-info">
            <p className="eyebrow"><span /> {product.category} {product.model && product.model !== product.sku && `· ${product.model}`}</p>
            <h1>{product.name}</h1>
            <div className="detail-price"><strong>{productPriceLabel(product, material || undefined)}</strong>{productPriceNote(product, material || undefined) && <del className="price-original">{productPriceNote(product, material || undefined)?.replace(/^Was\s+/, "")}</del>}{discountLabel(product, material || undefined) && <span className="sale-inline">{discountLabel(product, material || undefined)}</span>}</div>
            <p className="product-description">{product.description}</p>
            {product.promotion && <div className="product-promotion-panel"><strong>{product.promotion.title}</strong><span className="product-promotion-meta">{product.promotion.kind.replaceAll("_", " ")} · {product.promotion.discountPercent}% off</span>{product.promotion.description && <span>{product.promotion.description}</span>}</div>}

            <MaterialSelect product={product} value={material} onChange={selectMaterial} error={materialError} />

            {showAddToCart && <div className="detail-order-row">
              <div className="quantity-control"><button type="button" aria-label="Decrease quantity" onClick={() => setQuantity((value) => Math.max(1, value - 1))}>−</button><span>{quantity}</span><button type="button" aria-label="Increase quantity" onClick={() => setQuantity((value) => value + 1)}>+</button></div>
              <button className="button button-dark" type="button" onClick={addToCart}>Add to cart <span aria-hidden="true">→</span></button>
            </div>}
            {!product.inStock && <p className="product-stock-message">Currently unavailable. Contact our team for the latest stock update.</p>}
            {product.inStock && !canOrder && (!requiresMaterial || material) && <a className="button button-dark product-quote-button" href={`https://wa.me/254712229841?text=${encodeURIComponent(`Hello Nexaluxe Homes, please share the current price and availability for ${product.name}${product.sku ? ` (SKU ${product.sku})` : ""}.`)}`} target="_blank" rel="noreferrer">Request a quote <span aria-hidden="true">↗</span></a>}
            <div className="product-info-accordion">
              <button className="product-details-toggle" type="button" aria-expanded={detailsOpen} aria-controls={`product-details-${product.id}`} onClick={() => setDetailsOpen((open) => !open)}>
                <span>Product details</span><svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 7.5 5 5 5-5" /></svg>
              </button>
              <div className="product-info-accordion-content" id={`product-details-${product.id}`} hidden={!detailsOpen}>
                <dl>
                  <div><dt>Product</dt><dd>{product.name}</dd></div>
                  {product.sku && <div><dt>SKU</dt><dd>{product.sku}</dd></div>}
                  {product.model && product.model !== product.sku && <div><dt>Model</dt><dd>{product.model}</dd></div>}
                  <div><dt>Category</dt><dd>{product.category}</dd></div>
                  <div><dt>Listed price</dt><dd>{productPriceLabel(product, material || undefined)}</dd></div>
                  {requiresMaterial && <div><dt>Material options</dt><dd>{product.materials.join(" · ")}</dd></div>}
                  <div><dt>Availability</dt><dd>{product.inStock ? "Confirm with our team" : "Currently unavailable"}</dd></div>
                </dl>
                <p>Confirm the final price, dimensions, availability and delivery with the Nexaluxe team before payment.</p>
              </div>
            </div>
            {product.promotion?.kind === "flash_sale" && <FlashSaleCountdown endsAt={product.promotion.endsAt} />}

            <div className="product-detail-points"><div><span>01</span><p>Check dimensions and finish options before ordering.</p></div><div><span>02</span><p>Confirm stock and delivery with our team.</p></div></div>
            <button className="product-help-link" type="button" onClick={(event) => openContact(event.currentTarget)}>Need help choosing? <span>Talk to our team →</span></button>
          </div>
        </section>

        <section className="related-products"><div className="section-heading"><div><p className="eyebrow"><span /> More to explore</p><h2>Related <em>products.</em></h2></div><Link className="text-button" href="/shop">Shop all products <span>→</span></Link></div><div className="shop-product-grid">{related.map((item) => <ProductCard key={item.id} product={item} />)}</div></section>
      </main>
      <RouteFooter />
    </>
  );
}
