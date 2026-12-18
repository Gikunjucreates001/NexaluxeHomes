"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { RouteFooter, RouteHeader } from "@/components/commerce-ui";
import { useCart } from "@/components/cart-context";
import { nexaluxeAddress } from "@/data/catalog";
import { createClient } from "@/lib/supabase/client";

const money = (value: number) =>
  new Intl.NumberFormat("en-KE", { style: "currency", currency: "KES", maximumFractionDigits: 0 }).format(value);

type Fulfilment = "delivery" | "pickup";
type PaymentMethod = "mpesa" | "visa" | "mastercard";
type Coupon = { code: string; discount_type: "percent" | "fixed"; discount_amount: number; first_order_only: boolean };

export default function CheckoutExperience() {
  const { lines, count, subtotal } = useCart();
  const [fulfilment, setFulfilment] = useState<Fulfilment>("delivery");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("mpesa");
  const [couponCode, setCouponCode] = useState("");
  const [coupon, setCoupon] = useState<Coupon | null>(null);
  const [couponMessage, setCouponMessage] = useState("");
  const [couponOpen, setCouponOpen] = useState(false);
  const [checkoutMessage, setCheckoutMessage] = useState("");
  const [checkingCoupon, setCheckingCoupon] = useState(false);
  const discount = coupon && !coupon.first_order_only
    ? coupon.discount_type === "percent"
      ? Math.round(subtotal * Number(coupon.discount_amount) / 100)
      : Math.min(subtotal, Number(coupon.discount_amount))
    : 0;
  const estimatedTotal = subtotal - discount;

  async function applyCoupon() {
    const code = couponCode.trim().toUpperCase();
    if (!code) { setCouponMessage("Enter a coupon code first."); return; }
    const supabase = createClient();
    if (!supabase) { setCouponMessage("Coupon lookup is unavailable because the catalogue connection is not configured."); return; }
    setCheckingCoupon(true);
    setCoupon(null);
    setCouponMessage("");
    const { data, error } = await supabase.from("store_coupons")
      .select("code,discount_type,discount_amount,minimum_order,first_order_only,starts_at,ends_at")
      .eq("code", code).eq("is_active", true).maybeSingle();
    setCheckingCoupon(false);
    if (error || !data) { setCouponMessage("That coupon is not currently available."); return; }
    const now = Date.now();
    if (new Date(data.starts_at).getTime() > now || (data.ends_at && new Date(data.ends_at).getTime() <= now)) {
      setCouponMessage("That coupon is outside its active dates."); return;
    }
    if (subtotal < Number(data.minimum_order)) {
      setCouponMessage(`This coupon requires an order subtotal of ${money(Number(data.minimum_order))}.`);
      return;
    }
    const nextCoupon: Coupon = {
      code: data.code,
      discount_type: data.discount_type,
      discount_amount: Number(data.discount_amount),
      first_order_only: data.first_order_only,
    };
    setCoupon(nextCoupon);
    setCouponMessage(data.first_order_only
      ? `${data.code} is active. First-order eligibility must be verified by the secure checkout service before applying the discount.`
      : `${data.code} is active. This is an estimate; the secure checkout service will confirm the final total.`);
  }

  function handleCheckout(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!lines.length) return;
    setCheckoutMessage(`Online checkout is not connected yet. Your selected ${paymentMethod === "mpesa" ? "M-Pesa" : paymentMethod === "visa" ? "Visa" : "Mastercard"} method has not been charged; we did not send your details or create an order.`);
  }

  return (
    <>
      <RouteHeader />
      <main className="checkout-page shell">
        <div className="breadcrumbs"><Link href="/">Home</Link><span>/</span><Link href="/cart">Your cart</Link><span>/</span><span>Checkout</span></div>
        <section className="checkout-card">
          <div className="checkout-main">
            <p className="eyebrow"><span /> Checkout</p>
            <h1>Complete your <em>order.</em></h1>
            <p className="checkout-lead">Add your details, choose delivery or pickup, then review your order.</p>

            <div className="checkout-stepper" aria-label="Order steps">
              <span className="active"><i>01</i> Your details</span><b aria-hidden="true" /><span className="active"><i>02</i> {fulfilment === "pickup" ? "Pickup" : "Delivery"}</span><b aria-hidden="true" /><span><i>03</i> Payment</span>
            </div>

            {lines.length ? (
              <form className="checkout-form" onSubmit={handleCheckout}>
                <section className="checkout-section">
                  <div className="checkout-section-heading"><span>01</span><div><h2>Contact details</h2><p>We’ll use these details for order updates.</p></div></div>
                  <div className="checkout-form-grid">
                    <label className="checkout-field">First name *<input name="firstName" autoComplete="given-name" required /></label>
                    <label className="checkout-field">Last name *<input name="lastName" autoComplete="family-name" required /></label>
                    <label className="checkout-field checkout-field-wide">Company name <small>Optional</small><input name="company" autoComplete="organization" /></label>
                    <label className="checkout-field">Phone number *<input name="phone" type="tel" autoComplete="tel" placeholder="+254" required /></label>
                    <label className="checkout-field">Email address *<input name="email" type="email" autoComplete="email" placeholder="you@example.com" required /></label>
                  </div>
                </section>

                <section className="checkout-section">
                  <div className="checkout-section-heading"><span>02</span><div><h2>Delivery or pickup</h2><p>Choose how you’d like to receive your items.</p></div></div>
                  <div className="fulfilment-options" role="radiogroup" aria-label="Delivery or shop pickup">
                    <button type="button" role="radio" aria-checked={fulfilment === "delivery"} className={fulfilment === "delivery" ? "fulfilment-option selected" : "fulfilment-option"} onClick={() => setFulfilment("delivery")}><span className="fulfilment-radio" /><strong>Deliver to my address</strong><small>Delivery fee and timing depend on your location.</small></button>
                    <button type="button" role="radio" aria-checked={fulfilment === "pickup"} className={fulfilment === "pickup" ? "fulfilment-option selected" : "fulfilment-option"} onClick={() => setFulfilment("pickup")}><span className="fulfilment-radio" /><strong>Pick up from the shop</strong><small>{nexaluxeAddress} · no delivery fee.</small></button>
                  </div>
                  {fulfilment === "delivery" ? <div className="checkout-form-grid checkout-address-fields">
                    <label className="checkout-field checkout-field-wide">Street address *<input name="address" autoComplete="street-address" placeholder="House number and street name" required /></label>
                    <label className="checkout-field checkout-field-wide">Apartment, suite, unit <small>Optional</small><input name="apartment" autoComplete="address-line2" /></label>
                    <label className="checkout-field">Town / City *<input name="town" autoComplete="address-level2" required /></label>
                    <label className="checkout-field">County *<select name="county" autoComplete="address-level1" defaultValue="Kiambu" required><option>Kiambu</option><option>Nairobi</option><option>Machakos</option><option>Kajiado</option><option>Other</option></select></label>
                    <label className="checkout-field checkout-field-wide">Postcode / ZIP <small>Optional</small><input name="postcode" autoComplete="postal-code" /></label>
                  </div> : <div className="pickup-address"><span className="pickup-pin" aria-hidden="true">⌖</span><div><strong>Nexaluxe Homes · {nexaluxeAddress}</strong><p>Collection timing and directions will be provided when ordering is enabled.</p></div></div>}
                </section>

                <section className="checkout-section checkout-coupon-section">
                  <button className="checkout-disclosure" type="button" aria-expanded={couponOpen} aria-controls="checkout-coupon-fields" onClick={() => setCouponOpen((open) => !open)}>
                    <span><strong>{coupon ? `Coupon applied · ${coupon.code}` : "Have a coupon?"}</strong><small>{coupon ? "Your estimate is updated below." : "Add a code to check for a discount."}</small></span>
                    <span>{couponOpen ? "Close" : coupon ? "View" : "Add code"}<b aria-hidden="true">{couponOpen ? "−" : "+"}</b></span>
                  </button>
                  {couponOpen && <div id="checkout-coupon-fields" className="checkout-coupon-fields">
                    <div className="checkout-coupon-row"><label className="visually-hidden" htmlFor="checkout-coupon">Coupon code</label><input id="checkout-coupon" value={couponCode} onChange={(event) => setCouponCode(event.target.value)} placeholder="Enter coupon code" /><button type="button" onClick={() => void applyCoupon()} disabled={checkingCoupon}>{checkingCoupon ? "Checking…" : "Apply"}</button></div>
                    {couponMessage && <p className={coupon ? "coupon-feedback success" : "coupon-feedback"} role="status">{couponMessage}</p>}
                  </div>}
                </section>

                <section className="checkout-section">
                  <div className="checkout-section-heading"><span>03</span><div><h2>Payment method</h2><p>Choose how you plan to pay. Secure payment setup is not active yet.</p></div></div>
                  <div className="payment-method-options" role="radiogroup" aria-label="Payment method">
                    {([ ["mpesa", "M-Pesa"], ["visa", "Visa"], ["mastercard", "Mastercard"] ] as const).map(([id, label]) => <button type="button" role="radio" aria-checked={paymentMethod === id} aria-label={`${label} payment method`} className={paymentMethod === id ? "payment-method-option selected" : "payment-method-option"} key={id} onClick={() => { setPaymentMethod(id); setCheckoutMessage(""); }}><span className="payment-method-choice-mark" aria-hidden="true" /><PaymentMark method={id} /><span className="payment-method-label">{label}</span></button>)}
                  </div>
                  <p className="payment-selection-note"><span aria-hidden="true">i</span>{paymentMethod === "mpesa" ? "M-Pesa is selected. Secure payment will start after the payment service is connected." : `${paymentMethod === "visa" ? "Visa" : "Mastercard"} is selected. Card details will be collected only on the secure payment provider.`}</p>
                </section>

                <details className="checkout-notes">
                  <summary><span><strong>Add an order note</strong><small>Optional · measurements or delivery directions</small></span><b aria-hidden="true">+</b></summary>
                  <label className="checkout-field checkout-notes-field">Order notes<textarea name="notes" rows={3} placeholder="Add measurements, directions or finish preferences." /></label>
                </details>
                <button className="button button-dark checkout-submit" type="submit">Review order <span aria-hidden="true">→</span></button>
                {checkoutMessage && <p className="checkout-privacy" role="status">{checkoutMessage}</p>}
                <p className="checkout-privacy">You won’t be charged here. Secure payment will be enabled when the payment provider is connected.</p>
              </form>
            ) : (
              <div className="checkout-empty"><p>Your cart is empty, so there’s nothing to check out yet.</p><Link className="button button-dark" href="/shop">Browse the catalogue <span aria-hidden="true">→</span></Link></div>
            )}
          </div>

          <aside className="checkout-summary">
            <p className="eyebrow"><span /> Order summary</p>
            <h2>{count} {count === 1 ? "item" : "items"}</h2>
            <div className="checkout-summary-lines">
              {lines.map(({ product, quantity, option, key, unitPrice }) => <div className="checkout-summary-item" key={key}>
                <Image className="checkout-summary-image" src={product.image} alt="" width={62} height={72} unoptimized />
                <div><strong>{product.name}</strong><span>{product.sku ? `SKU ${product.sku}` : "SKU not listed"}{option ? ` · ${option}` : ""} · Qty {quantity}</span></div><b>{money(unitPrice * quantity)}</b>
              </div>)}
            </div>
            <div className="summary-row"><span>Subtotal</span><strong>{money(subtotal)}</strong></div>
            {coupon && discount > 0 && <div className="summary-row checkout-discount"><span>Coupon · {coupon.code}</span><strong>−{money(discount)}</strong></div>}
            <div className="summary-row"><span>{fulfilment === "pickup" ? "Shop pickup" : "Delivery"}</span><span>{fulfilment === "pickup" ? "Free collection" : "Fee confirmed later"}</span></div>
            <div className="summary-row checkout-payment-summary"><span>Payment</span><strong><PaymentMark method={paymentMethod} />{paymentMethod === "mpesa" ? "M-Pesa" : paymentMethod === "visa" ? "Visa" : "Mastercard"}</strong></div>
            <div className="summary-row summary-total"><span>Estimated items total</span><strong>{money(estimatedTotal)}</strong></div>
            <p>Coupon and item amounts are estimates until a secure payment provider recalculates the order. Delivery cost is confirmed by location. No charge is made on this page yet.</p>
            <Link href="/cart" className="text-button">Edit cart <span>→</span></Link>
          </aside>
        </section>
      </main>
      <RouteFooter />
    </>
  );
}

function PaymentMark({ method }: { method: PaymentMethod }) {
  if (method === "mpesa") return <Image className="payment-brand-mark payment-brand-mpesa" src="/mpesa-brand.png" width={112} height={58} alt="" aria-hidden="true" />;
  if (method === "visa") return <Image className="payment-brand-mark payment-brand-visa" src="/visa-brand.svg" width={72} height={28} alt="" aria-hidden="true" />;
  return <svg className="payment-brand-mark payment-brand-mastercard" viewBox="0 0 60 38" aria-hidden="true">
    <circle cx="21" cy="19" r="17" fill="#eb001b" />
    <circle cx="39" cy="19" r="17" fill="#f79e1b" />
    <path d="M30 5.1a17 17 0 0 1 0 27.8 17 17 0 0 1 0-27.8" fill="#ff5f00" />
  </svg>;
}
