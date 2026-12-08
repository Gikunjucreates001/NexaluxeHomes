"use client";

import type { FormEvent } from "react";
import { useState } from "react";
import Link from "next/link";
import { RouteFooter, RouteHeader } from "@/components/commerce-ui";
import { useCart } from "@/components/cart-context";
import { nexaluxeAddress, nexaluxeWhatsApp } from "@/data/catalog";

const money = (value: number) =>
  new Intl.NumberFormat("en-KE", { style: "currency", currency: "KES", maximumFractionDigits: 0 }).format(value);

type Fulfilment = "delivery" | "pickup";

export default function CheckoutExperience() {
  const { lines, count, subtotal } = useCart();
  const [fulfilment, setFulfilment] = useState<Fulfilment>("delivery");
  const [couponCode, setCouponCode] = useState("");
  const [couponApplied, setCouponApplied] = useState(false);
  const [couponMessage, setCouponMessage] = useState("");
  const discount = couponApplied ? Math.round(subtotal * 0.2) : 0;
  const estimatedTotal = subtotal - discount;

  function applyCoupon() {
    if (couponCode.trim().toUpperCase() === "NEXA20") {
      setCouponApplied(true);
      setCouponCode("NEXA20");
      setCouponMessage("NEXA20 applied · 20% first-order estimate");
      return;
    }
    setCouponApplied(false);
    setCouponMessage("That code isn’t available in this preview. Check the code or ask our team.");
  }

  function sendOrderInquiry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!lines.length) return;

    const form = new FormData(event.currentTarget);
    const firstName = String(form.get("firstName") ?? "").trim();
    const lastName = String(form.get("lastName") ?? "").trim();
    const fullName = `${firstName} ${lastName}`.trim();
    const address = fulfilment === "pickup"
      ? `Shop pickup at ${nexaluxeAddress} (please confirm collection time)`
      : [form.get("address"), form.get("apartment"), form.get("town"), form.get("county"), form.get("postcode")]
          .map((part) => String(part ?? "").trim())
          .filter(Boolean)
          .join(", ");
    const itemDetails = lines.map(({ product, quantity, option, unitPrice }) => {
      const material = option ? ` · ${option}` : "";
      return `• ${product.name}${material}${product.sku ? ` · SKU ${product.sku}` : ""} × ${quantity} — ${money(unitPrice * quantity)}`;
    }).join("\n");

    const message = [
      "Hello Nexaluxe Homes, I’d like to request this order.",
      "",
      `Name: ${fullName}`,
      `Phone: ${String(form.get("phone") ?? "").trim()}`,
      `Email: ${String(form.get("email") ?? "").trim() || "Not provided"}`,
      `${fulfilment === "pickup" ? "Collection" : "Delivery address"}: ${address}`,
      String(form.get("company") ?? "").trim() ? `Company: ${String(form.get("company")).trim()}` : "",
      String(form.get("notes") ?? "").trim() ? `Order notes: ${String(form.get("notes")).trim()}` : "",
      "",
      "Cart:",
      itemDetails,
      "",
      `Subtotal: ${money(subtotal)}`,
      couponApplied ? `Coupon: NEXA20 (20% first-order estimate, ${money(discount)} off)` : "",
      `Estimated total before delivery quote: ${money(estimatedTotal)}`,
      fulfilment === "pickup" ? "Collection: Free shop pickup; please confirm collection time." : "Delivery: Please confirm the delivery fee and timing for my area.",
      "Please confirm current availability and final pricing before payment. I understand this website does not take payment online.",
    ].filter(Boolean).join("\n");

    window.location.assign(`https://wa.me/${nexaluxeWhatsApp}?text=${encodeURIComponent(message)}`);
  }

  return (
    <>
      <RouteHeader />
      <main className="checkout-page shell">
        <div className="breadcrumbs"><Link href="/">Home</Link><span>/</span><Link href="/cart">Your cart</Link><span>/</span><span>Checkout</span></div>
        <section className="checkout-card">
          <div className="checkout-main">
            <p className="eyebrow"><span /> Nexaluxe order request</p>
            <h1>Delivery, collection, <em>your way.</em></h1>
            <p className="checkout-lead">Share your details and preferred fulfilment. Our team will confirm stock, delivery cost and final pricing with you on WhatsApp.</p>

            <div className="checkout-stepper" aria-label="Order steps">
              <span className="active"><i>01</i> Billing details</span><b aria-hidden="true" /><span className={fulfilment === "delivery" ? "active" : ""}><i>02</i> {fulfilment === "pickup" ? "Shop pickup" : "Delivery"}</span><b aria-hidden="true" /><span><i>03</i> Review & confirm</span>
            </div>

            {lines.length ? (
              <form className="checkout-form" onSubmit={sendOrderInquiry}>
                <section className="checkout-section">
                  <div className="checkout-section-heading"><span>01</span><div><h2>Your details</h2><p>We’ll use these to follow up about your order.</p></div></div>
                  <div className="checkout-form-grid">
                    <label className="checkout-field">First name *<input name="firstName" autoComplete="given-name" required /></label>
                    <label className="checkout-field">Last name *<input name="lastName" autoComplete="family-name" required /></label>
                    <label className="checkout-field checkout-field-wide">Company name <small>Optional</small><input name="company" autoComplete="organization" /></label>
                    <label className="checkout-field checkout-field-wide">Phone number *<input name="phone" type="tel" autoComplete="tel" placeholder="+254" required /></label>
                    <label className="checkout-field checkout-field-wide">Email address<input name="email" type="email" autoComplete="email" placeholder="you@example.com" /></label>
                  </div>
                </section>

                <section className="checkout-section">
                  <div className="checkout-section-heading"><span>02</span><div><h2>How would you like to receive it?</h2><p>Choose delivery or collect from the Nexaluxe shop.</p></div></div>
                  <div className="fulfilment-options" role="radiogroup" aria-label="Delivery or shop pickup">
                    <button type="button" role="radio" aria-checked={fulfilment === "delivery"} className={fulfilment === "delivery" ? "fulfilment-option selected" : "fulfilment-option"} onClick={() => setFulfilment("delivery")}><span className="fulfilment-radio" /><strong>Deliver to my address</strong><small>Delivery fee and timing confirmed with our team.</small></button>
                    <button type="button" role="radio" aria-checked={fulfilment === "pickup"} className={fulfilment === "pickup" ? "fulfilment-option selected" : "fulfilment-option"} onClick={() => setFulfilment("pickup")}><span className="fulfilment-radio" /><strong>Pick up from the shop</strong><small>{nexaluxeAddress} · no delivery fee.</small></button>
                  </div>
                  {fulfilment === "delivery" ? <div className="checkout-form-grid checkout-address-fields">
                    <label className="checkout-field checkout-field-wide">Street address *<input name="address" autoComplete="street-address" placeholder="House number and street name" required /></label>
                    <label className="checkout-field checkout-field-wide">Apartment, suite, unit <small>Optional</small><input name="apartment" autoComplete="address-line2" /></label>
                    <label className="checkout-field">Town / City *<input name="town" autoComplete="address-level2" required /></label>
                    <label className="checkout-field">County *<select name="county" autoComplete="address-level1" defaultValue="Kiambu" required><option>Kiambu</option><option>Nairobi</option><option>Machakos</option><option>Kajiado</option><option>Other</option></select></label>
                    <label className="checkout-field checkout-field-wide">Postcode / ZIP <small>Optional</small><input name="postcode" autoComplete="postal-code" /></label>
                  </div> : <div className="pickup-address"><span className="pickup-pin" aria-hidden="true">⌖</span><div><strong>Nexaluxe Homes · {nexaluxeAddress}</strong><p>We’ll share collection timing and any directions when we confirm your order.</p></div></div>}
                </section>

                <section className="checkout-section checkout-coupon-section">
                  <div className="checkout-section-heading"><span>03</span><div><h2>Have a coupon?</h2><p>Enter a code to apply it to this estimate.</p></div></div>
                  <div className="checkout-coupon-row"><label className="visually-hidden" htmlFor="checkout-coupon">Coupon code</label><input id="checkout-coupon" value={couponCode} onChange={(event) => setCouponCode(event.target.value)} placeholder="Enter coupon code" /><button type="button" onClick={applyCoupon}>{couponApplied ? "Applied" : "Apply coupon"}</button></div>
                  {couponMessage && <p className={couponApplied ? "coupon-feedback success" : "coupon-feedback"} role="status">{couponMessage}</p>}
                  <p className="coupon-preview-note">NEXA20 is a first-order offer preview. The team will confirm eligibility and final order total.</p>
                </section>

                <label className="checkout-field checkout-notes-field">Order notes <small>Optional</small><textarea name="notes" rows={3} placeholder="Add measurements, directions or finish preferences." /></label>
                <button className="button button-dark checkout-submit" type="submit">Review order on WhatsApp <span aria-hidden="true">→</span></button>
                <p className="checkout-privacy">WhatsApp opens with your request details filled in. Review the message before sending. No payment is collected on this website.</p>
              </form>
            ) : (
              <div className="checkout-empty"><p>Your cart is empty, so there’s nothing to quote yet.</p><Link className="button button-dark" href="/shop">Browse the catalogue <span aria-hidden="true">→</span></Link></div>
            )}
          </div>

          <aside className="checkout-summary">
            <p className="eyebrow"><span /> Order summary</p>
            <h2>{count} {count === 1 ? "item" : "items"}</h2>
            <div className="checkout-summary-lines">
              {lines.map(({ product, quantity, option, key, unitPrice }) => <div className="checkout-summary-item" key={key}>
                <div><strong>{product.name}</strong><span>{product.sku ? `SKU ${product.sku}` : "SKU not listed"}{option ? ` · ${option}` : ""} · Qty {quantity}</span></div><b>{money(unitPrice * quantity)}</b>
              </div>)}
            </div>
            <div className="summary-row"><span>Subtotal</span><strong>{money(subtotal)}</strong></div>
            {couponApplied && <div className="summary-row checkout-discount"><span>First-order offer · 20%</span><strong>−{money(discount)}</strong></div>}
            <div className="summary-row"><span>{fulfilment === "pickup" ? "Shop pickup" : "Delivery"}</span><span>{fulfilment === "pickup" ? "Free collection" : "Quoted next"}</span></div>
            <div className="summary-row summary-total"><span>Estimated total</span><strong>{money(estimatedTotal)}</strong></div>
            <p>Delivery cost is confirmed by location. This is an order request, not a payment confirmation.</p>
            <Link href="/cart" className="text-button">Edit cart <span>→</span></Link>
          </aside>
        </section>
      </main>
      <RouteFooter />
    </>
  );
}
