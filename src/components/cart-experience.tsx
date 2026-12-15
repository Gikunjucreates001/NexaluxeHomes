"use client";

import Image from "next/image";
import Link from "next/link";
import { RouteFooter, RouteHeader } from "@/components/commerce-ui";
import { useCart } from "@/components/cart-context";

const money = (value: number) => new Intl.NumberFormat("en-KE", { style: "currency", currency: "KES", maximumFractionDigits: 0 }).format(value);

export default function CartExperience() {
  const { lines, count, subtotal, setQuantity, removeItem } = useCart();

  return (
    <>
      <RouteHeader />
      <main className="cart-page shell">
        <div className="breadcrumbs"><Link href="/">Home</Link><span>/</span><span>Your cart</span></div>
        <div className="cart-page-heading"><div><p className="eyebrow"><span /> Your selections</p><h1>Your cart <em>({count})</em></h1></div><Link className="text-button" href="/shop">Continue browsing <span>→</span></Link></div>
        {lines.length ? (
          <div className="cart-page-layout">
            <section className="cart-page-lines" aria-label="Cart items">
              {lines.map(({ product, quantity, option, key, unitPrice }) => (
                <article className="cart-page-line" key={key}>
                  <Link className="cart-page-image" href={`/products/${encodeURIComponent(product.id)}`}><Image src={product.image} alt={product.name} fill sizes="(max-width: 700px) 24vw, 150px" /></Link>
                  <div className="cart-page-info"><span className="product-category">{product.category} {product.model && `· ${product.model}`}</span><Link href={`/products/${encodeURIComponent(product.id)}`} className="cart-page-product-name">{product.name}</Link><small>SKU {product.sku ?? "Not listed"}</small>{option && <small className="cart-selected-option">Material: {option}</small>}<strong>{money(unitPrice)}</strong></div>
                  <div className="cart-page-actions"><div className="quantity-control"><button type="button" aria-label={`Decrease ${product.name} quantity`} onClick={() => setQuantity(key, quantity - 1)}>−</button><span>{quantity}</span><button type="button" aria-label={`Increase ${product.name} quantity`} onClick={() => setQuantity(key, quantity + 1)}>+</button></div><button className="remove-line" type="button" onClick={() => removeItem(key)}>Remove</button></div>
                  <strong className="cart-line-total">{money(unitPrice * quantity)}</strong>
                </article>
              ))}
            </section>
            <aside className="cart-order-summary"><p className="eyebrow"><span /> Order summary</p><h2>Almost there.</h2><div className="summary-row"><span>Items ({count})</span><strong>{money(subtotal)}</strong></div><div className="summary-row"><span>Delivery</span><span>Based on location</span></div><div className="summary-row summary-total"><span>Estimated subtotal</span><strong>{money(subtotal)}</strong></div><p>Item prices are from the current catalogue. Delivery fees depend on your location and will be shown before any payment.</p><Link className="button button-dark full-button" href="/checkout">Continue to checkout <span>→</span></Link><Link className="continue-link" href="/shop">Continue shopping</Link></aside>
          </div>
        ) : (
          <div className="empty-cart-page"><div className="empty-icon">N.</div><h2>Your cart is waiting.</h2><p>Start with the current door collection or explore the other finish categories.</p><Link className="button button-dark" href="/shop">Explore the catalogue <span>→</span></Link></div>
        )}
      </main>
      <RouteFooter />
    </>
  );
}
