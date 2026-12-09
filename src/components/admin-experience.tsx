"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { categories, type CatalogProductRow } from "@/data/catalog";
import { createClient } from "@/lib/supabase/client";

type AdminStatus = "unconfigured" | "signed-out" | "setup-pending" | "not-authorized" | "ready";
type Section = "overview" | "products" | "offers" | "announcements" | "coupons" | "orders" | "delivery" | "payments";
type ProductRecord = CatalogProductRow & { created_at: string; updated_at: string };
type OfferRecord = { id: string; title: string; description: string; kind: string; product_id: string | null; discount_percent: number; starts_at: string; ends_at: string | null; is_active: boolean };
type AnnouncementRecord = { id: string; title: string; message: string; kind: string; starts_at: string; ends_at: string | null; is_active: boolean };
type CouponRecord = { id: string; code: string; description: string; discount_type: "percent" | "fixed"; discount_amount: number; minimum_order: number; max_uses: number | null; used_count: number; first_order_only: boolean; starts_at: string; ends_at: string | null; is_active: boolean };
type OrderRecord = { id: string; public_reference: string; customer_first_name: string; customer_last_name: string; customer_email: string; customer_phone: string; fulfilment: "delivery" | "pickup"; shipping_address: Record<string, string>; items: Array<{ name?: string; quantity?: number; sku?: string; option?: string }>; coupon_code: string | null; subtotal: number; discount_total: number; shipping_total: number; total: number; currency: string; order_status: string; payment_status: string; payment_provider: string | null; payment_reference: string | null; created_at: string };
type DeliveryZone = { id: string; county: string; fee: number; is_active: boolean; updated_at: string };
type PaymentRecord = { id: string; order_reference: string | null; customer_name: string; customer_email: string; customer_phone: string; provider: string; provider_invoice_id: string; provider_reference: string | null; payment_method: string | null; amount: number; charges: number; net_amount: number; currency: string; status: string; event_type: string; failure_reason: string | null; created_at: string };

const sections: { id: Section; label: string; icon: string }[] = [
  { id: "overview", label: "Overview", icon: "◫" },
  { id: "products", label: "Products", icon: "▧" },
  { id: "offers", label: "Offers & sales", icon: "✳" },
  { id: "announcements", label: "Site messages", icon: "◉" },
  { id: "coupons", label: "Coupons", icon: "⌑" },
  { id: "orders", label: "Orders", icon: "▤" },
  { id: "delivery", label: "Delivery fees", icon: "⌖" },
  { id: "payments", label: "Payments", icon: "↗" },
];

const money = (value: number, currency = "KES") => new Intl.NumberFormat("en-KE", { style: "currency", currency, maximumFractionDigits: 0 }).format(value);
const asDateTime = (value: string | null) => value ? new Date(value).toLocaleString("en-KE", { dateStyle: "medium", timeStyle: "short" }) : "No end date";
const slugify = (value: string) => value.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function Field({ label, children, wide = false }: { label: string; children: ReactNode; wide?: boolean }) {
  return <label className={`admin-field${wide ? " admin-field-wide" : ""}`}><span>{label}</span>{children}</label>;
}

export default function AdminExperience({ initialStatus, email = "" }: { initialStatus: AdminStatus; email?: string }) {
  const router = useRouter();
  const [status, setStatus] = useState(initialStatus);
  const [activeEmail, setActiveEmail] = useState(email);
  const [section, setSection] = useState<Section>("overview");
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signin");
  const [authBusy, setAuthBusy] = useState(false);
  const [authMessage, setAuthMessage] = useState("");
  const [authError, setAuthError] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [offers, setOffers] = useState<OfferRecord[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementRecord[]>([]);
  const [coupons, setCoupons] = useState<CouponRecord[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [deliveryZones, setDeliveryZones] = useState<DeliveryZone[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [editingZone, setEditingZone] = useState<DeliveryZone | null>(null);
  const [editingProduct, setEditingProduct] = useState<ProductRecord | null | false>(false);
  const [imageUrl, setImageUrl] = useState("");
  const [uploadBusy, setUploadBusy] = useState(false);

  const loadData = useCallback(async () => {
    const supabase = createClient();
    if (!supabase) return;
    setLoading(true);
    setErrorMessage("");
    const [productRows, offerRows, announcementRows, couponRows, orderRows, zoneRows, paymentRows] = await Promise.all([
      supabase.from("products").select("*").order("category").order("name"),
      supabase.from("store_offers").select("*").order("created_at", { ascending: false }),
      supabase.from("store_announcements").select("*").order("created_at", { ascending: false }),
      supabase.rpc("admin_list_coupons"),
      supabase.from("orders").select("*").order("created_at", { ascending: false }).limit(100),
      supabase.from("delivery_zones").select("*").order("county"),
      supabase.from("payment_logs").select("*").order("created_at", { ascending: false }).limit(100),
    ]);
    const failed = [productRows, offerRows, announcementRows, couponRows, orderRows, zoneRows, paymentRows].find((result) => result.error);
    if (failed?.error) setErrorMessage(failed.error.message);
    else {
      setProducts((productRows.data ?? []) as ProductRecord[]);
      setOffers((offerRows.data ?? []) as OfferRecord[]);
      setAnnouncements((announcementRows.data ?? []) as AnnouncementRecord[]);
      setCoupons((couponRows.data ?? []) as CouponRecord[]);
      setOrders((orderRows.data ?? []) as OrderRecord[]);
      setDeliveryZones((zoneRows.data ?? []) as DeliveryZone[]);
      setPayments((paymentRows.data ?? []) as PaymentRecord[]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (status === "ready") void loadData();
  }, [status, loadData]);

  const activeOffers = useMemo(() => offers.filter((offer) => offer.is_active && new Date(offer.starts_at).getTime() <= Date.now() && (!offer.ends_at || new Date(offer.ends_at).getTime() > Date.now())).length, [offers]);
  const pendingOrders = useMemo(() => orders.filter((order) => order.payment_status === "paid" && !["completed", "cancelled", "refunded"].includes(order.order_status)).length, [orders]);
  const recordedRevenue = useMemo(() => payments.filter((payment) => payment.status === "succeeded" && payment.currency === "KES").reduce((total, payment) => total + Number(payment.amount), 0), [payments]);

  async function authenticate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const supabase = createClient();
    if (!supabase) { setAuthError("Supabase is not configured for this deployment yet."); return; }
    setAuthBusy(true);
    setAuthMessage("");
    setAuthError("");
    const data = new FormData(event.currentTarget);
    const userEmail = String(data.get("email") ?? "").trim().toLowerCase();
    const password = String(data.get("password") ?? "");
    async function verifyAdminAccess() {
      const { data: membership, error } = await supabase.from("admin_users").select("email").maybeSingle();
      if (error) {
        await supabase.auth.signOut();
        setAuthError("Admin access could not be verified. Please try again shortly.");
        return;
      }
      setActiveEmail(userEmail);
      if (!membership) {
        await supabase.auth.signOut();
        setStatus("not-authorized");
        return;
      }
      setStatus("ready");
      router.refresh();
    }
    if (authMode === "signin") {
      const { error } = await supabase.auth.signInWithPassword({ email: userEmail, password });
      if (error) setAuthError(error.message);
      else await verifyAdminAccess();
    } else {
      const { data: signup, error } = await supabase.auth.signUp({ email: userEmail, password });
      if (error) setAuthError(error.message);
      else if (signup.session) await verifyAdminAccess();
      else setAuthMessage("Check your email to confirm the account, then return here to sign in. Only the allowlisted Nexaluxe admin email can open the dashboard.");
    }
    setAuthBusy(false);
  }

  async function signOut() {
    const supabase = createClient();
    await supabase?.auth.signOut();
    setStatus("signed-out");
    router.refresh();
  }

  async function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const supabase = createClient();
    if (!supabase) return;
    setBusy(true);
    setErrorMessage("");
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") ?? "").trim();
    const id = String(form.get("id") ?? "").trim() || slugify(name);
    const materialLines = String(form.get("material_prices") ?? "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    const materialPrices = materialLines.map((line) => {
      const [optionName, priceText, regularText] = line.split("|").map((part) => part.trim());
      return { name: optionName, price: Number(priceText), regularPrice: Number(regularText || priceText) };
    }).filter((item) => item.name && Number.isFinite(item.price) && item.price > 0);
    const parsePrice = (value: FormDataEntryValue | null) => String(value ?? "").trim() === "" ? null : Number(value);
    const payload = {
      id,
      name,
      model: String(form.get("model") ?? "").trim() || null,
      category: String(form.get("category") ?? "Doors"),
      image_url: imageUrl || String(form.get("image_url") ?? "").trim(),
      price: parsePrice(form.get("price")),
      regular_price: parsePrice(form.get("regular_price")),
      sku: String(form.get("sku") ?? "").trim() || null,
      description: String(form.get("description") ?? "").trim(),
      in_stock: form.get("in_stock") === "on",
      materials: String(form.get("materials") ?? "").split(",").map((item) => item.trim()).filter(Boolean),
      material_prices: materialPrices,
      updated_at: new Date().toISOString(),
    };
    const { error } = await supabase.from("products").upsert(payload);
    if (error) setErrorMessage(error.message);
    else {
      setMessage(`${name} saved to the live catalogue.`);
      setEditingProduct(false);
      setImageUrl("");
      await loadData();
    }
    setBusy(false);
  }

  async function deleteProduct(product: ProductRecord) {
    if (!window.confirm(`Remove ${product.name} from the catalogue?`)) return;
    const supabase = createClient();
    const { error } = await supabase!.from("products").delete().eq("id", product.id);
    if (error) setErrorMessage(error.message);
    else { setMessage(`${product.name} removed.`); await loadData(); }
  }

  async function uploadImage(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 8 * 1024 * 1024) {
      setErrorMessage("Choose an image file under 8 MB.");
      return;
    }
    const supabase = createClient();
    if (!supabase) return;
    setUploadBusy(true);
    const safeName = file.name.toLowerCase().replace(/[^a-z0-9._-]+/g, "-");
    const path = `catalog/${crypto.randomUUID()}-${safeName}`;
    const { error } = await supabase.storage.from("nexaluxe-products").upload(path, file, { cacheControl: "3600", upsert: false });
    if (error) setErrorMessage(error.message);
    else {
      setImageUrl(supabase.storage.from("nexaluxe-products").getPublicUrl(path).data.publicUrl);
      setMessage("Image uploaded. Save the product to publish it.");
    }
    setUploadBusy(false);
  }

  async function createOffer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const supabase = createClient();
    if (!supabase) return;
    setBusy(true);
    const form = new FormData(event.currentTarget);
    const starts = String(form.get("starts_at") ?? "");
    const ends = String(form.get("ends_at") ?? "");
    const { error } = await supabase.from("store_offers").insert({
      title: String(form.get("title") ?? "").trim(),
      description: String(form.get("description") ?? "").trim(),
      kind: String(form.get("kind") ?? "sale"),
      product_id: String(form.get("product_id") ?? "") || null,
      discount_percent: Number(form.get("discount_percent")),
      starts_at: starts ? new Date(starts).toISOString() : new Date().toISOString(),
      ends_at: ends ? new Date(ends).toISOString() : null,
      is_active: true,
    });
    if (error) setErrorMessage(error.message);
    else { setMessage("Offer published. The shop will show the adjusted price while it is active."); (event.currentTarget as HTMLFormElement).reset(); await loadData(); }
    setBusy(false);
  }

  async function createAnnouncement(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const supabase = createClient();
    if (!supabase) return;
    setBusy(true);
    const form = new FormData(event.currentTarget);
    const starts = String(form.get("starts_at") ?? "");
    const ends = String(form.get("ends_at") ?? "");
    const { error } = await supabase.from("store_announcements").insert({
      title: String(form.get("title") ?? "").trim(),
      message: String(form.get("message") ?? "").trim(),
      kind: String(form.get("kind") ?? "notice"),
      starts_at: starts ? new Date(starts).toISOString() : new Date().toISOString(),
      ends_at: ends ? new Date(ends).toISOString() : null,
      is_active: true,
    });
    if (error) setErrorMessage(error.message);
    else { setMessage("Site message published to the announcement bar."); (event.currentTarget as HTMLFormElement).reset(); await loadData(); }
    setBusy(false);
  }

  async function createCoupon(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const supabase = createClient();
    if (!supabase) return;
    setBusy(true);
    const form = new FormData(event.currentTarget);
    const starts = String(form.get("starts_at") ?? "");
    const ends = String(form.get("ends_at") ?? "");
    const maxUsesText = String(form.get("max_uses") ?? "").trim();
    const { error } = await supabase.from("store_coupons").insert({
      code: String(form.get("code") ?? "").trim().toUpperCase(),
      description: String(form.get("description") ?? "").trim(),
      discount_type: String(form.get("discount_type") ?? "percent"),
      discount_amount: Number(form.get("discount_amount")),
      minimum_order: Number(form.get("minimum_order") ?? 0),
      max_uses: maxUsesText ? Number(maxUsesText) : null,
      first_order_only: form.get("first_order_only") === "on",
      starts_at: starts ? new Date(starts).toISOString() : new Date().toISOString(),
      ends_at: ends ? new Date(ends).toISOString() : null,
      is_active: true,
    });
    if (error) setErrorMessage(error.message);
    else { setMessage("Coupon added. It can now be applied in checkout."); (event.currentTarget as HTMLFormElement).reset(); await loadData(); }
    setBusy(false);
  }

  async function saveDeliveryZone(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const supabase = createClient();
    if (!supabase) return;
    setBusy(true);
    const form = new FormData(event.currentTarget);
    const county = String(form.get("county") ?? "").trim().toLowerCase();
    const fee = Number(form.get("fee"));
    const { error } = await supabase.from("delivery_zones").upsert({ county, fee, is_active: true, updated_at: new Date().toISOString() }, { onConflict: "county" });
    if (error) setErrorMessage(error.message);
    else { setMessage(`Delivery fee for ${county} saved.`); setEditingZone(null); (event.currentTarget as HTMLFormElement).reset(); await loadData(); }
    setBusy(false);
  }

  async function updateOrderStatus(order: OrderRecord, orderStatus: string) {
    const supabase = createClient();
    if (!supabase) return;
    const { error } = await supabase.from("orders").update({ order_status: orderStatus, updated_at: new Date().toISOString() }).eq("id", order.id);
    if (error) setErrorMessage(error.message);
    else { setMessage(`Order ${order.public_reference} updated.`); await loadData(); }
  }

  async function setActive(table: "store_offers" | "store_announcements" | "store_coupons" | "delivery_zones", id: string, active: boolean) {
    const supabase = createClient();
    const { error } = await supabase!.from(table).update({ is_active: active }).eq("id", id);
    if (error) setErrorMessage(error.message);
    else { setMessage(active ? "Item activated." : "Item paused."); await loadData(); }
  }

  async function deleteRow(table: "store_offers" | "store_announcements" | "store_coupons" | "delivery_zones", id: string) {
    const supabase = createClient();
    const { error } = await supabase!.from(table).delete().eq("id", id);
    if (error) setErrorMessage(error.message);
    else { setMessage("Item removed."); await loadData(); }
  }

  if (status !== "ready") {
    const setup = status === "unconfigured" || status === "setup-pending";
    const blocked = status === "not-authorized";
    return <main className="admin-entry-page">
      <div className="admin-entry-card">
        <Link className="admin-back-link" href="/">← Back to Nexaluxe Homes</Link>
        <p className="eyebrow"><span /> Nexaluxe Homes · Admin</p>
        <h1>{setup ? "Admin access is being prepared." : blocked ? "This account isn’t on the admin list." : authMode === "signin" ? "Welcome back." : "Create your admin sign-in."}</h1>
        <p className="admin-entry-copy">{setup ? "The secure Supabase connection or admin database migration is not ready yet. The public storefront remains available." : blocked ? `Signed in as ${activeEmail}. Ask the project owner to add this exact email to the admin allowlist.` : "Sign in with the email address approved for Nexaluxe administration."}</p>
        {!setup && !blocked && <form className="admin-auth-form" onSubmit={authenticate}>
          <Field label="Email address"><input type="email" name="email" autoComplete="email" required /></Field>
          <Field label="Password"><input type="password" name="password" autoComplete={authMode === "signin" ? "current-password" : "new-password"} minLength={8} required /></Field>
          {authError && <p className="admin-error" role="alert">{authError}</p>}
          {authMessage && <p className="admin-success" role="status">{authMessage}</p>}
          <button className="admin-primary-button" disabled={authBusy}>{authBusy ? "Please wait…" : authMode === "signin" ? "Sign in" : "Create sign-in"}<span aria-hidden="true">→</span></button>
          <button className="admin-link-button" type="button" onClick={() => { setAuthMode(authMode === "signin" ? "signup" : "signin"); setAuthError(""); setAuthMessage(""); }}>{authMode === "signin" ? "First time? Create an account" : "Already registered? Sign in"}</button>
        </form>}
        {blocked && <button className="admin-primary-button" type="button" onClick={signOut}>Sign out <span aria-hidden="true">→</span></button>}
        {setup && authError && <p className="admin-error" role="alert">{authError}</p>}
        {setup && <p className="admin-entry-note">Admin access is protected by Supabase Auth and database row-level policies.</p>}
      </div>
    </main>;
  }

  const activeSection = sections.find((item) => item.id === section) ?? sections[0];
  return <main className="admin-shell">
    <aside className="admin-sidebar">
      <Link className="admin-brand" href="/"><Image src="/nexaluxe-homes-logo-circle.png" alt="" width={48} height={48} /><span><strong>NEXALUXE</strong><small>HOMES · ADMIN</small></span></Link>
      <p className="admin-sidebar-label">WORKSPACE</p>
      <nav aria-label="Admin navigation">{sections.map((item) => <button className={section === item.id ? "active" : ""} type="button" key={item.id} onClick={() => { setSection(item.id); setMessage(""); setErrorMessage(""); }}><span aria-hidden="true">{item.icon}</span>{item.label}</button>)}</nav>
      <div className="admin-sidebar-bottom"><span>Signed in as</span><strong>{activeEmail}</strong><button type="button" onClick={signOut}>Sign out ↗</button><Link href="/">← View storefront</Link></div>
    </aside>

    <section className="admin-main">
      <header className="admin-topbar"><div><p className="eyebrow"><span /> Nexaluxe management</p><h1>{activeSection.label}</h1></div><div className="admin-top-actions"><Link href="/shop" target="_blank" rel="noopener noreferrer">View shop ↗</Link><span className="admin-live-indicator"><i /> Live data</span></div></header>
      <div className="admin-content">
        {message && <p className="admin-banner admin-banner-success" role="status">{message}<button type="button" onClick={() => setMessage("")}>×</button></p>}
        {errorMessage && <p className="admin-banner admin-banner-error" role="alert">{errorMessage}<button type="button" onClick={() => setErrorMessage("")}>×</button></p>}
        {loading && <div className="admin-loading"><span /> Refreshing live records…</div>}

        {section === "overview" && <>
          <div className="admin-welcome"><div><p className="eyebrow"><span /> YOUR STORE, AT A GLANCE</p><h2>Good day{email ? `, ${email.split("@")[0]}` : ""}.</h2><p>Manage the catalogue and the messages customers see across Nexaluxe Homes.</p></div><button type="button" className="admin-primary-button" onClick={() => setSection("products")}>Manage products <span>→</span></button></div>
          <div className="admin-metrics-grid">
            <Metric label="Catalogue products" value={products.length.toString()} detail="Live product records" icon="▧" />
            <Metric label="Active offers" value={activeOffers.toString()} detail={`${offers.length} offers created`} icon="✳" />
            <Metric label="Orders to fulfil" value={pendingOrders.toString()} detail={`${orders.length} orders recorded`} icon="▤" />
            <Metric label="Payments recorded" value={payments.length.toString()} detail={payments.length ? `${money(recordedRevenue)} confirmed in KES` : "No payment provider connected"} icon="↗" />
          </div>
          <div className="admin-overview-grid">
            <section className="admin-panel"><div className="admin-panel-heading"><div><p className="eyebrow"><span /> RECENT OFFERS</p><h2>Sales activity</h2></div><button type="button" onClick={() => setSection("offers")}>View all →</button></div>
              {offers.length ? <div className="admin-compact-list">{offers.slice(0, 4).map((offer) => <div key={offer.id}><span className="admin-list-icon">✳</span><span><strong>{offer.title}</strong><small>{offer.kind.replaceAll("_", " ")} · {offer.discount_percent}% off</small></span><b className={offer.is_active ? "status-active" : "status-paused"}>{offer.is_active ? "Active" : "Paused"}</b></div>)}</div> : <EmptyState text="No offers yet. Create a sale when you’re ready." />}
            </section>
            <section className="admin-panel"><div className="admin-panel-heading"><div><p className="eyebrow"><span /> CUSTOMER MESSAGES</p><h2>Announcement bar</h2></div><button type="button" onClick={() => setSection("announcements")}>Manage →</button></div>
              {announcements.length ? <div className="admin-compact-list">{announcements.slice(0, 4).map((item) => <div key={item.id}><span className="admin-list-icon">◉</span><span><strong>{item.title}</strong><small>{item.message}</small></span><b className={item.is_active ? "status-active" : "status-paused"}>{item.is_active ? "Live" : "Paused"}</b></div>)}</div> : <EmptyState text="No custom messages are scheduled." />}
            </section>
          </div>
          <div className="admin-provider-note"><span>i</span><p><strong>Payments stay unconfirmed until a provider webhook arrives.</strong> The customer checkout and payment provider are not connected yet. The dashboard will not record or mark payments as successful from a customer redirect.</p><button type="button" onClick={() => setSection("payments")}>Open payment log →</button></div>
        </>}

        {section === "products" && <>
          <div className="admin-section-intro"><div><h2>Catalogue</h2><p>Add and update the product details shown in the shop.</p></div><button className="admin-primary-button" type="button" onClick={() => { setEditingProduct(null); setImageUrl(""); }}>+ Add product</button></div>
          {editingProduct !== false && <form className="admin-panel admin-product-form" key={editingProduct?.id ?? "new-product"} onSubmit={saveProduct}>
            <div className="admin-panel-heading"><div><p className="eyebrow"><span /> PRODUCT RECORD</p><h2>{editingProduct ? "Edit product" : "New product"}</h2></div><button type="button" className="admin-close-button" onClick={() => { setEditingProduct(false); setImageUrl(""); }}>×</button></div>
            <div className="admin-form-grid">
              <Field label="Product name"><input name="name" defaultValue={editingProduct?.name ?? ""} required /></Field>
              <Field label="Product ID / URL slug"><input name="id" defaultValue={editingProduct?.id ?? ""} placeholder="Auto-generated from the name" /></Field>
              <Field label="Category"><select name="category" defaultValue={editingProduct?.category ?? "Doors"}>{categories.map((category) => <option key={category.id} value={category.name}>{category.name}</option>)}</select></Field>
              <Field label="Model"><input name="model" defaultValue={editingProduct?.model ?? ""} /></Field>
              <Field label="SKU"><input name="sku" defaultValue={editingProduct?.sku ?? ""} /></Field>
              <Field label="Current price · KSh"><input name="price" type="number" min="0" step="1" defaultValue={editingProduct?.price ?? ""} /></Field>
              <Field label="Regular price · KSh"><input name="regular_price" type="number" min="0" step="1" defaultValue={editingProduct?.regular_price ?? ""} /></Field>
              <Field label="Product image URL"><input name="image_url" value={imageUrl || editingProduct?.image_url || ""} onChange={(event) => setImageUrl(event.target.value)} required /></Field>
              <Field label="Upload image"><span className="admin-file-input"><input type="file" accept="image/*" disabled={uploadBusy} onChange={(event) => void uploadImage(event.target.files?.[0])} />{uploadBusy ? "Uploading image…" : "Choose an image · up to 8 MB"}</span></Field>
              <Field label="Material options"><input name="materials" defaultValue={editingProduct?.materials?.join(", ") ?? ""} placeholder="Solid, Semi-Solid" /></Field>
              <Field label="Material prices" wide><textarea name="material_prices" rows={3} defaultValue={(editingProduct?.material_prices ?? []).map((item) => `${item.name} | ${item.price} | ${item.regularPrice}`).join("\n")} placeholder="One option per line: Solid | 28800 | 30000" /><small>Format: option name | current KSh price | regular KSh price</small></Field>
              <Field label="Description" wide><textarea name="description" rows={3} defaultValue={editingProduct?.description ?? ""} required /></Field>
              <label className="admin-checkbox admin-field-wide"><input name="in_stock" type="checkbox" defaultChecked={editingProduct?.in_stock ?? true} /> Available to enquire about</label>
            </div>
            <div className="admin-form-actions"><button className="admin-primary-button" disabled={busy || uploadBusy}>{busy ? "Saving…" : "Save product"} <span>→</span></button><button className="admin-secondary-button" type="button" onClick={() => { setEditingProduct(false); setImageUrl(""); }}>Cancel</button></div>
          </form>}
          <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Product</th><th>Category</th><th>SKU</th><th>Price</th><th>Status</th><th /></tr></thead><tbody>{products.map((product) => <tr key={product.id}><td><span className="admin-product-cell"><Image src={product.image_url} alt="" width={48} height={48} /><span><strong>{product.name}</strong><small>{product.id}</small></span></span></td><td>{product.category}</td><td>{product.sku || "—"}</td><td>{product.price === null ? "Ask for price" : money(Number(product.price))}</td><td><span className={product.in_stock ? "admin-stock in-stock" : "admin-stock out-stock"}>{product.in_stock ? "Available" : "Unavailable"}</span></td><td><span className="admin-row-actions"><button type="button" onClick={() => { setEditingProduct(product); setImageUrl(product.image_url); }}>Edit</button><button type="button" onClick={() => void deleteProduct(product)}>Delete</button></span></td></tr>)}</tbody></table>{!products.length && !loading && <EmptyState text="No catalogue records found. Add the first product above." />}</div>
        </>}

        {section === "offers" && <>
          <div className="admin-section-intro"><div><h2>Offers & sales</h2><p>Create a product offer, flash sale or clearance price.</p></div></div>
          <form className="admin-panel admin-form-panel" onSubmit={createOffer}><div className="admin-panel-heading"><div><p className="eyebrow"><span /> NEW CAMPAIGN</p><h2>Publish an offer</h2></div></div><div className="admin-form-grid">
            <Field label="Offer title"><input name="title" placeholder="Weekend door sale" required /></Field><Field label="Offer type"><select name="kind"><option value="sale">Sale</option><option value="flash_sale">Flash sale</option><option value="clearance">Clearance</option></select></Field>
            <Field label="Apply to"><select name="product_id"><option value="">Entire catalogue</option>{products.map((product) => <option key={product.id} value={product.id}>{product.name} · {product.sku || product.id}</option>)}</select></Field><Field label="Discount %"><input name="discount_percent" type="number" min="1" max="100" step="0.5" placeholder="10" required /></Field>
            <Field label="Starts at"><input name="starts_at" type="datetime-local" /></Field><Field label="Ends at"><input name="ends_at" type="datetime-local" /></Field>
            <Field label="Customer message" wide><textarea name="description" rows={2} placeholder="A short detail customers should know" /></Field>
          </div><button className="admin-primary-button" disabled={busy}>Publish offer <span>→</span></button></form>
          <div className="admin-record-list">{offers.map((offer) => <article className="admin-record-card" key={offer.id}><span className="admin-record-icon">✳</span><div className="admin-record-main"><div className="admin-record-heading"><strong>{offer.title}</strong><span className={`admin-status-pill ${offer.is_active ? "active" : "paused"}`}>{offer.is_active ? "Active" : "Paused"}</span></div><p>{offer.kind.replaceAll("_", " ")} · {offer.discount_percent}% off · {offer.product_id ? products.find((item) => item.id === offer.product_id)?.name ?? "Selected product" : "Entire catalogue"}</p><small>{asDateTime(offer.starts_at)} — {asDateTime(offer.ends_at)}</small></div><div className="admin-record-actions"><button type="button" onClick={() => void setActive("store_offers", offer.id, !offer.is_active)}>{offer.is_active ? "Pause" : "Activate"}</button><button type="button" onClick={() => void deleteRow("store_offers", offer.id)}>Remove</button></div></article>)}{!offers.length && <EmptyState text="No promotions yet." />}</div>
        </>}

        {section === "announcements" && <>
          <div className="admin-section-intro"><div><h2>Site messages</h2><p>Schedule messages that appear in the moving announcement bar.</p></div></div>
          <form className="admin-panel admin-form-panel" onSubmit={createAnnouncement}><div className="admin-panel-heading"><div><p className="eyebrow"><span /> CUSTOMER-FACING MESSAGE</p><h2>New announcement</h2></div></div><div className="admin-form-grid">
            <Field label="Title"><input name="title" placeholder="Clearance week" required /></Field><Field label="Message type"><select name="kind"><option value="notice">Store update</option><option value="flash_sale">Flash sale</option><option value="clearance">Clearance</option></select></Field>
            <Field label="Message" wide><input name="message" placeholder="Selected finishes now on offer" required /></Field><Field label="Starts at"><input name="starts_at" type="datetime-local" /></Field><Field label="Ends at"><input name="ends_at" type="datetime-local" /></Field>
          </div><button className="admin-primary-button" disabled={busy}>Publish message <span>→</span></button></form>
          <div className="admin-record-list">{announcements.map((item) => <article className="admin-record-card" key={item.id}><span className="admin-record-icon">◉</span><div className="admin-record-main"><div className="admin-record-heading"><strong>{item.title}</strong><span className={`admin-status-pill ${item.is_active ? "active" : "paused"}`}>{item.is_active ? "Active" : "Paused"}</span></div><p>{item.message}</p><small>{asDateTime(item.starts_at)} — {asDateTime(item.ends_at)}</small></div><div className="admin-record-actions"><button type="button" onClick={() => void setActive("store_announcements", item.id, !item.is_active)}>{item.is_active ? "Pause" : "Activate"}</button><button type="button" onClick={() => void deleteRow("store_announcements", item.id)}>Remove</button></div></article>)}{!announcements.length && <EmptyState text="No custom messages yet. The regular shipping and brand messages stay visible." />}</div>
        </>}

        {section === "coupons" && <>
          <div className="admin-section-intro"><div><h2>Coupons</h2><p>Manage discount codes available in the order estimate.</p></div></div>
          <form className="admin-panel admin-form-panel" onSubmit={createCoupon}><div className="admin-panel-heading"><div><p className="eyebrow"><span /> PROMOTION CODE</p><h2>Create a coupon</h2></div></div><div className="admin-form-grid">
            <Field label="Coupon code"><input name="code" placeholder="NEXA20" required /></Field><Field label="Discount type"><select name="discount_type"><option value="percent">Percentage</option><option value="fixed">Fixed amount · KSh</option></select></Field>
            <Field label="Discount amount"><input name="discount_amount" type="number" min="1" step="1" required /></Field><Field label="Minimum order · KSh"><input name="minimum_order" type="number" min="0" step="1" defaultValue="0" /></Field>
            <Field label="Maximum uses"><input name="max_uses" type="number" min="1" step="1" placeholder="No limit" /></Field><Field label="Ends at"><input name="ends_at" type="datetime-local" /></Field>
            <Field label="Description" wide><input name="description" placeholder="For first-time customers" /></Field><label className="admin-checkbox admin-field-wide"><input name="first_order_only" type="checkbox" /> First order only · team confirms eligibility</label>
          </div><button className="admin-primary-button" disabled={busy}>Add coupon <span>→</span></button></form>
          <div className="admin-record-list">{coupons.map((coupon) => <article className="admin-record-card" key={coupon.id}><span className="admin-record-icon">⌑</span><div className="admin-record-main"><div className="admin-record-heading"><strong className="admin-coupon-code">{coupon.code}</strong><span className={`admin-status-pill ${coupon.is_active ? "active" : "paused"}`}>{coupon.is_active ? "Active" : "Paused"}</span></div><p>{coupon.discount_type === "percent" ? `${coupon.discount_amount}% off` : `${money(Number(coupon.discount_amount))} off`} · {coupon.description || "No description"}</p><small>{coupon.used_count} used{coupon.max_uses ? ` of ${coupon.max_uses}` : ""}{coupon.first_order_only ? " · first order only" : ""}</small></div><div className="admin-record-actions"><button type="button" onClick={() => void setActive("store_coupons", coupon.id, !coupon.is_active)}>{coupon.is_active ? "Pause" : "Activate"}</button><button type="button" onClick={() => void deleteRow("store_coupons", coupon.id)}>Remove</button></div></article>)}{!coupons.length && <EmptyState text="No coupons yet." />}</div>
        </>}

        {section === "orders" && <>
          <div className="admin-section-intro"><div><h2>Customer orders</h2><p>Review order details and update fulfilment status. Payment state is system-controlled.</p></div></div>
          <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Order / customer</th><th>Items</th><th>Delivery / pickup</th><th>Total</th><th>Payment</th><th>Fulfilment</th></tr></thead><tbody>{orders.map((order) => <tr key={order.id}><td><span className="admin-order-customer"><strong>{order.public_reference}</strong><span>{order.customer_first_name} {order.customer_last_name}</span><small>{order.customer_email} · {order.customer_phone}</small><small>{asDateTime(order.created_at)}</small></span></td><td>{(order.items ?? []).map((item) => `${item.name ?? "Item"}${item.option ? ` · ${item.option}` : ""} ×${item.quantity ?? 1}`).join(", ") || "Order items"}</td><td>{order.fulfilment === "pickup" ? "Shop pickup" : Object.values(order.shipping_address ?? {}).filter(Boolean).join(", ")}</td><td>{money(Number(order.total), order.currency)}</td><td><span className={`admin-status-pill ${order.payment_status === "paid" ? "active" : "paused"}`}>{order.payment_status}{order.payment_reference ? ` · ${order.payment_reference}` : ""}</span>{order.payment_provider && <small className="admin-table-subline">{order.payment_provider}</small>}</td><td><select className="admin-status-select" value={order.order_status} onChange={(event) => void updateOrderStatus(order, event.target.value)} aria-label={`Update fulfilment status for ${order.public_reference}`}><option value="pending_payment">Pending payment</option><option value="processing">Processing</option><option value="ready_for_pickup">Ready for pickup</option><option value="out_for_delivery">Out for delivery</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option><option value="refunded">Refunded</option></select></td></tr>)}</tbody></table>{!orders.length && <EmptyState text="No orders are recorded until checkout is connected to a payment provider." />}</div>
        </>}

        {section === "delivery" && <>
          <div className="admin-section-intro"><div><h2>Delivery fees</h2><p>Set the real delivery cost by county before enabling delivery payments. Shop pickup remains free.</p></div></div>
          <form className="admin-panel admin-form-panel admin-zone-form" key={editingZone?.id ?? "new-zone"} onSubmit={saveDeliveryZone}><div className="admin-panel-heading"><div><p className="eyebrow"><span /> SHIPPING CONFIGURATION</p><h2>{editingZone ? `Update ${editingZone.county}` : "Add a delivery area"}</h2></div>{editingZone && <button className="admin-close-button" type="button" onClick={() => setEditingZone(null)}>×</button>}</div><div className="admin-form-grid"><Field label="County / delivery area"><input name="county" defaultValue={editingZone?.county ?? ""} placeholder="Kiambu" required /></Field><Field label="Delivery fee · KSh"><input name="fee" type="number" min="0" step="1" defaultValue={editingZone?.fee ?? ""} required /></Field></div><button className="admin-primary-button" disabled={busy}>{editingZone ? "Save delivery fee" : "Add delivery fee"} <span>→</span></button></form>
          <div className="admin-record-list">{deliveryZones.map((zone) => <article className="admin-record-card" key={zone.id}><span className="admin-record-icon">⌖</span><div className="admin-record-main"><div className="admin-record-heading"><strong>{zone.county}</strong><span className={`admin-status-pill ${zone.is_active ? "active" : "paused"}`}>{zone.is_active ? "Available" : "Paused"}</span></div><p>{zone.fee === 0 ? "Free delivery" : money(Number(zone.fee))} · {zone.is_active ? "Shown at checkout" : "Hidden from checkout"}</p><small>Updated {asDateTime(zone.updated_at)}</small></div><div className="admin-record-actions"><button type="button" onClick={() => setEditingZone(zone)}>Edit fee</button><button type="button" onClick={() => void setActive("delivery_zones", zone.id, !zone.is_active)}>{zone.is_active ? "Pause" : "Activate"}</button><button type="button" onClick={() => void deleteRow("delivery_zones", zone.id)}>Remove</button></div></article>)}{!deliveryZones.length && <EmptyState text="No delivery rates are configured. Delivery checkout stays unavailable until you add accurate rates; pickup can still be offered." />}</div>
        </>}

        {section === "payments" && <>
          <div className="admin-section-intro"><div><h2>Payment records</h2><p>Each entry will be linked to its order and customer. Only verified provider events may change payment status.</p></div></div>
          <div className="admin-provider-note"><span>i</span><p><strong>No payment provider is connected yet.</strong> There are no payment records until a merchant account and signed webhook are configured. This page never accepts manual “paid” status changes.</p></div>
          <div className="admin-payment-summary"><div><span>Successful payments recorded</span><strong>{payments.filter((payment) => payment.status === "succeeded").length}</strong></div><div><span>Successful KSh total</span><strong>{money(recordedRevenue)}</strong></div><div><span>Recent payment events</span><strong>{payments.length}</strong></div></div>
          <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Customer / order</th><th>Payment method</th><th>Amount / net</th><th>Transaction reference</th><th>Status</th><th>Date</th></tr></thead><tbody>{payments.map((payment) => <tr key={payment.id}><td><span className="admin-order-customer"><strong>{payment.customer_name}</strong><small>{payment.customer_email}</small><small>{payment.customer_phone}</small><small>Order {payment.order_reference || "—"}</small></span></td><td>{payment.payment_method || payment.provider}</td><td>{money(Number(payment.amount), payment.currency)}<small className="admin-table-subline">Net {money(Number(payment.net_amount), payment.currency)}</small></td><td><span className="admin-payment-reference">{payment.provider_reference || payment.provider_invoice_id}</span><small className="admin-table-subline">Invoice {payment.provider_invoice_id}</small></td><td><span className={`admin-status-pill ${payment.status === "succeeded" ? "active" : "paused"}`}>{payment.status}</span>{payment.failure_reason && <small className="admin-table-subline">{payment.failure_reason}</small>}</td><td>{asDateTime(payment.created_at)}</td></tr>)}</tbody></table>{!payments.length && <EmptyState text="No provider-verified payment events have arrived." />}</div>
        </>}
      </div>
    </section>
  </main>;
}

function Metric({ label, value, detail, icon }: { label: string; value: string; detail: string; icon: string }) {
  return <article className="admin-metric"><span className="admin-metric-icon">{icon}</span><p>{label}</p><strong>{value}</strong><small>{detail}</small></article>;
}

function EmptyState({ text }: { text: string }) {
  return <div className="admin-empty-state"><span>✦</span><p>{text}</p></div>;
}
