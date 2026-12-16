"use client";

import Image from "next/image";
import Link from "next/link";
import ThemeToggle from "@/components/theme-toggle";
import { useEffect, useRef, useState } from "react";
import { useAccountModal } from "@/components/account-modal-context";
import { useContactDropdown } from "@/components/contact-dropdown";
import { useCart } from "@/components/cart-context";
import { useCatalog } from "@/components/catalog-provider";
import { brandLogo, categories as visualCategories, discountLabel, doorFamily, doorFamilySlug, nexaluxeEmail, nexaluxePhone, Product, productPricing } from "@/data/catalog";
import type { StoreCategory } from "@/components/catalog-provider";

export function ProductPromotionBadge({ product }: { product: Product }) {
  const promotion = product.promotion;
  const fallbackLabel = discountLabel(product);
  if (!promotion && !fallbackLabel) return null;
  const kind = promotion?.kind ?? "sale";
  const icon = kind === "flash_sale" ? "ϟ" : kind === "clearance" ? "▣" : "↘";
  const title = kind === "flash_sale" ? "Flash sale" : kind === "clearance" ? "Stock clearance" : "Sale";
  return <span className={`sale-tag sale-tag-${kind}`} aria-label={`${title}${promotion ? `, ${promotion.discountPercent}% off` : `, ${fallbackLabel}`}`}><span aria-hidden="true">{icon}</span>{title}{promotion ? ` · ${promotion.discountPercent}% off` : ` · ${fallbackLabel}`}</span>;
}

export function FlashSaleCountdown({ endsAt }: { endsAt: string | null | undefined }) {
  const [remaining, setRemaining] = useState("--:--:--");
  useEffect(() => {
    if (!endsAt) return;
    const update = () => {
      const seconds = Math.max(0, Math.floor((new Date(endsAt).getTime() - Date.now()) / 1000));
      const days = Math.floor(seconds / 86_400);
      const hours = Math.floor((seconds % 86_400) / 3600);
      const minutes = Math.floor((seconds % 3600) / 60);
      const tail = seconds % 60;
      setRemaining(days ? `${days}d ${String(hours).padStart(2, "0")}h ${String(minutes).padStart(2, "0")}m` : `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(tail).padStart(2, "0")}`);
    };
    update();
    const interval = window.setInterval(update, 1000);
    return () => window.clearInterval(interval);
  }, [endsAt]);
  if (!endsAt) return null;
  return <div className="flash-sale-countdown" role="timer"><span>Flash sale ends in</span><strong>{remaining}</strong></div>;
}

function HeaderIcon({ name }: { name: "user" | "cart" | "menu" | "close" }) {
  const common = { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true as const };
  const paths = {
    user: <><circle cx="12" cy="8" r="3.6" /><path d="M4.5 21a7.5 7.5 0 0 1 15 0" /></>,
    cart: <><circle cx="9" cy="20" r="1.4" /><circle cx="18" cy="20" r="1.4" /><path d="M3 4h2l2.2 11.1a2 2 0 0 0 2 1.6h8.6a2 2 0 0 0 1.9-1.5L21 8H6" /></>,
    menu: <path d="M4 7h16M4 12h16M4 17h16" />,
    close: <path d="m6 6 12 12M18 6 6 18" />,
  };
  return <svg {...common}>{paths[name]}</svg>;
}

export function DoorMegaMenu({ name = "Doors", slug = "doors" }: { name?: string; slug?: string } = {}) {
  const { products: catalogProducts, isLive } = useCatalog();
  const [open, setOpen] = useState(false);
  const [activeFamily, setActiveFamily] = useState("Classic Redwood");
  const [previewId, setPreviewId] = useState<string | null>(null);
  const closeTimer = useRef<number | null>(null);
  const liveDoorProducts = isLive ? catalogProducts.filter((product) => product.category.toLocaleLowerCase() === name.toLocaleLowerCase()) : [];
  const families = Array.from(new Set(liveDoorProducts.map(doorFamily))).sort((left, right) => left.localeCompare(right));
  const selectedFamily = families.includes(activeFamily) ? activeFamily : families[0] ?? "";
  const familyProducts = liveDoorProducts.filter((product) => !selectedFamily || doorFamily(product) === selectedFamily);
  const preview = familyProducts.find((product) => product.id === previewId) ?? familyProducts[0];
  const allDoorsHref = `/shop?category=${encodeURIComponent(slug)}`;

  function selectFamily(family: string) {
    setActiveFamily(family);
    setPreviewId(null);
  }

  function keepOpen() {
    if (closeTimer.current !== null) window.clearTimeout(closeTimer.current);
    setOpen(true);
  }

  function closeSoon() {
    if (closeTimer.current !== null) window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setOpen(false), 280);
  }

  return (
    <div className="door-mega-nav" onMouseEnter={keepOpen} onMouseLeave={closeSoon} onKeyDown={(event) => { if (event.key === "Escape") setOpen(false); }}>
      <button className="desktop-nav-trigger" type="button" aria-expanded={open} aria-controls="door-mega-panel" onClick={() => setOpen((value) => !value)} onFocus={keepOpen}>
        {name}<span className={open ? "door-chevron open" : "door-chevron"} aria-hidden="true"><svg viewBox="0 0 16 16"><path d="m4 6 4 4 4-4" /></svg></span>
      </button>
      {open && <div className="door-mega-panel" id="door-mega-panel" onMouseEnter={keepOpen} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) closeSoon(); }}>
        <div className="door-mega-layout">
          <div className="door-mega-families">
            <p className="door-mega-overline">Browse {name.toLocaleLowerCase()}</p>
            <Link className="door-mega-all" href={allDoorsHref} onMouseEnter={() => selectFamily(families[0] ?? "")}>All door designs <span>→</span></Link>
            <div className="door-mega-family-list">
              {families.map((family) => (
                <Link className={selectedFamily === family ? "door-family-link active" : "door-family-link"} key={family} href={`${allDoorsHref}&family=${doorFamilySlug(family)}`} onMouseEnter={() => selectFamily(family)} onFocus={() => selectFamily(family)}>
                  <span>{family}</span><small>{liveDoorProducts.filter((product) => doorFamily(product) === family).length}</small>
                </Link>
              ))}
              {!families.length && <p className="category-mega-no-products">Door styles will appear here as they are added to the live catalogue.</p>}
            </div>
          </div>
          <div className="door-mega-products">
            <div className="door-mega-heading"><div><p className="door-mega-overline">Choose a style</p><h2>{selectedFamily ? `${selectedFamily} doors` : "Available door designs"}</h2></div><Link href={selectedFamily ? `${allDoorsHref}&family=${doorFamilySlug(selectedFamily)}` : allDoorsHref}>Shop this style <span>→</span></Link></div>
            <div className="door-mega-product-grid">
              {familyProducts.slice(0, 4).map((product) => (
                <Link className={preview?.id === product.id ? "door-mega-product active" : "door-mega-product"} href={`/products/${encodeURIComponent(product.id)}`} key={product.id} onMouseEnter={() => setPreviewId(product.id)} onFocus={() => setPreviewId(product.id)}>
                  <span className="door-mega-thumb"><Image src={product.image} alt="" fill sizes="(max-width: 1100px) 18vw, 150px" /></span>
                  <span className="door-mega-product-name">{product.name}</span>
                  <span className="door-mega-product-price">{product.priceLabel}</span>
                </Link>
              ))}
            </div>
          </div>
          {preview && <Link className="door-mega-preview" href={`/products/${encodeURIComponent(preview.id)}`}>
            <span className="door-mega-preview-image"><Image src={preview.image} alt={preview.name} fill sizes="(max-width: 1100px) 25vw, 260px" /></span>
            <span className="door-mega-preview-caption">Quick preview · {preview.model && preview.model !== preview.sku ? preview.model : preview.sku ?? "Door design"}</span>
            <strong>{preview.name}</strong><span>{preview.priceLabel}</span>
          </Link>}
        </div>
      </div>}
    </div>
  );
}

const categorySubgroups: Record<string, Array<{ label: string; query: string }>> = {
  locks: [{ label: "Door locks", query: "lock" }, { label: "Handles & knobs", query: "handle" }, { label: "Security hardware", query: "security" }],
  electrical: [{ label: "Sockets", query: "socket" }, { label: "Switches", query: "switch" }, { label: "Electrical fittings", query: "electrical" }],
  lighting: [{ label: "Ceiling lights", query: "ceiling" }, { label: "Wall lights", query: "wall" }, { label: "LED lighting", query: "led" }],
  ceramics: [{ label: "Basins", query: "basin" }, { label: "Toilets", query: "toilet" }, { label: "Mirrors & surfaces", query: "mirror" }],
  "bath-fittings": [{ label: "Basins", query: "basin" }, { label: "Showers", query: "shower" }, { label: "Bathroom fittings", query: "bath" }],
};

export function CategoryMegaMenu({ category }: { category: StoreCategory }) {
  const { products: catalogProducts, isLive } = useCatalog();
  const { openContact } = useContactDropdown();
  const [open, setOpen] = useState(false);
  const { id, name, slug } = category;
  const subgroups = categorySubgroups[slug] ?? [];
  const [activeSubgroup, setActiveSubgroup] = useState<string>(subgroups[0]?.query ?? "");
  const [previewId, setPreviewId] = useState<string | null>(null);
  const closeTimer = useRef<number | null>(null);
  const categoryVisual = visualCategories.find((item) => item.id === slug || item.id === name.toLocaleLowerCase()) ?? visualCategories.find((item) => item.id === "ceramics");
  const categoryProducts = isLive ? catalogProducts.filter((product) => product.category.toLocaleLowerCase() === name.toLocaleLowerCase()) : [];
  const activeQuery = subgroups.find((item) => item.query === activeSubgroup)?.query ?? "";
  const rangeProducts = activeQuery
    ? categoryProducts.filter((product) => `${product.name} ${product.model ?? ""} ${product.sku ?? ""} ${product.description}`.toLowerCase().includes(activeQuery))
    : categoryProducts;
  const range = rangeProducts.slice(0, 3);
  const preview = range.find((product) => product.id === previewId) ?? range[0];
  const href = `/shop?category=${encodeURIComponent(slug)}`;

  function selectSubgroup(query: string) {
    setActiveSubgroup(query);
    setPreviewId(null);
  }

  function keepOpen() {
    if (closeTimer.current !== null) window.clearTimeout(closeTimer.current);
    setOpen(true);
  }

  function closeSoon() {
    if (closeTimer.current !== null) window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setOpen(false), 280);
  }

  return (
    <div className="door-mega-nav category-mega-nav" onMouseEnter={keepOpen} onMouseLeave={closeSoon} onKeyDown={(event) => { if (event.key === "Escape") setOpen(false); }}>
      <button className="desktop-nav-trigger" type="button" aria-expanded={open} aria-controls={`${id}-mega-panel`} onClick={() => setOpen((value) => !value)} onFocus={keepOpen}>
        {name}<span className={open ? "door-chevron open" : "door-chevron"} aria-hidden="true"><svg viewBox="0 0 16 16"><path d="m4 6 4 4 4-4" /></svg></span>
      </button>
      {open && <div className="door-mega-panel category-mega-panel" id={`${id}-mega-panel`} onMouseEnter={keepOpen} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) closeSoon(); }}>
        <div className="category-mega-layout">
          <div className="category-mega-copy">
            <p className="door-mega-overline">Browse {name.toLocaleLowerCase()}</p>
            <h2>{categoryVisual?.description ?? `Details for every room.`}</h2>
            <p>{categoryProducts.length ? "See the current listings, specifications and availability for this collection." : "Ask our team for the latest pieces, finishes and availability in this range."}</p>
            <Link className="door-mega-all" href={href} onMouseEnter={() => selectSubgroup("")} onFocus={() => selectSubgroup("")} onClick={() => setOpen(false)}>Shop all {name.toLocaleLowerCase()} <span>→</span></Link>
            <div className="category-mega-subgroups" role="group" aria-label={`Browse ${name.toLocaleLowerCase()} types`}>
              {subgroups.map((item) => {
                const count = categoryProducts.filter((product) => `${product.name} ${product.model ?? ""} ${product.sku ?? ""} ${product.description}`.toLowerCase().includes(item.query)).length;
                return <Link className={activeSubgroup === item.query ? "door-family-link category-mega-subgroup active" : "door-family-link category-mega-subgroup"} href={`${href}&q=${encodeURIComponent(item.query)}`} key={item.query} onMouseEnter={() => selectSubgroup(item.query)} onFocus={() => selectSubgroup(item.query)} onClick={() => setOpen(false)}><span>{item.label}</span><small>{count}</small></Link>;
              })}
            </div>
          </div>
          <div className="category-mega-products">
            {range.length ? range.map((product) => (
              <Link className={preview?.id === product.id ? "category-mega-product active" : "category-mega-product"} href={`/products/${encodeURIComponent(product.id)}`} key={product.id} onMouseEnter={() => setPreviewId(product.id)} onFocus={() => setPreviewId(product.id)}>
                <span className="category-mega-image"><Image src={product.image} alt="" fill sizes="(max-width: 1100px) 25vw, 210px" /></span>
                <strong>{product.name}</strong><small>{product.priceLabel} · {product.inStock ? "Confirm availability" : "Currently unavailable"}</small>
              </Link>
            )) : <div className="category-mega-empty"><Image src={categoryVisual?.image ?? "/nexaluxe-logo-transparent.png"} alt="" fill sizes="(max-width: 1100px) 34vw, 300px" /><span>{categoryProducts.length ? `No listed ${subgroups.find((item) => item.query === activeSubgroup)?.label.toLowerCase() ?? "items"} yet.` : "New pieces are being added to this range."}</span><button type="button" onClick={(event) => openContact(event.currentTarget)}>Ask about this range <b aria-hidden="true">↗</b></button></div>}
          </div>
          {preview && <Link className="door-mega-preview category-mega-preview" href={`/products/${encodeURIComponent(preview.id)}`}>
            <span className="door-mega-preview-image"><Image src={preview.image} alt={preview.name} fill sizes="(max-width: 1100px) 25vw, 260px" /></span>
            <span className="door-mega-preview-caption">Quick preview · {preview.sku ?? name}</span>
            <strong>{preview.name}</strong><span>{preview.priceLabel}</span>
          </Link>}
        </div>
      </div>}
    </div>
  );
}

export function AnnouncementBar() {
  const { openContact } = useContactDropdown();
  const { announcements } = useCatalog();
  const messages = [
    ...announcements.map((item) => `${item.title}: ${item.message}`),
    "Doors. Lighting. Thoughtful finishing touches.",
    "Delivery costs are confirmed by location",
  ];
  return (
    <div className="announcement">
      <div className="announcement-window" aria-label={messages.join(". ")}>
        <div className="announcement-track" aria-hidden="true">
          {[0, 1].map((copy) => <span className="announcement-message-group" key={copy}>
            {messages.map((message, index) => <span className="announcement-message" key={`${copy}-${index}`}>
              {index > 0 && <i>✦</i>}{message}
            </span>)}
          </span>)}
        </div>
      </div>
      <button className="announcement-contact" type="button" onClick={(event) => openContact(event.currentTarget)}>Talk to our team <span aria-hidden="true">↗</span></button>
    </div>
  );
}

export function RouteHeader() {
  const { count } = useCart();
  const { openAccount, accountEmail } = useAccountModal();
  const { openContact } = useContactDropdown();
  const { categories: storeCategories } = useCatalog();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <>
      <AnnouncementBar />
      <header className="site-header route-header">
        <Link className="brand" href="/" aria-label="Nexaluxe Homes home">
          <Image src={brandLogo} alt="Nexaluxe Homes" width={78} height={78} priority />
        </Link>
        <nav className="desktop-nav" aria-label="Main navigation">
          <Link href="/shop">Shop all</Link>
          {storeCategories.map((category) => category.slug === "doors" || category.name.toLocaleLowerCase() === "doors"
            ? <DoorMegaMenu key={category.id} name={category.name} slug={category.slug} />
            : <CategoryMegaMenu key={category.id} category={category} />)}
          <button className="desktop-nav-trigger contact-nav-trigger" type="button" onClick={(event) => openContact(event.currentTarget)}>Contact</button>
        </nav>
        <div className="header-actions">
          <button className="mobile-menu-toggle route-menu-toggle" type="button" onClick={() => setMenuOpen((open) => !open)} aria-expanded={menuOpen} aria-label={menuOpen ? "Close menu" : "Open menu"}>
            <HeaderIcon name={menuOpen ? "close" : "menu"} />
          </button>
          <ThemeToggle />
          <button className="account-button" type="button" onClick={(event) => openAccount(event.currentTarget)} aria-label={accountEmail ? "Open signed-in account" : "Sign in or create an account"} title={accountEmail ?? "Account"} data-signed-in={Boolean(accountEmail)}><HeaderIcon name="user" /><span>{accountEmail ? "Account" : "Sign in"}</span></button>
          <Link className="cart-button" href="/cart" aria-label={`Open cart, ${count} items`} title="Open cart"><HeaderIcon name="cart" /><span className="cart-label">Cart</span><span className="cart-count">{count}</span></Link>
        </div>
        <nav className="mobile-category-nav" aria-label="Shop categories">
          <Link href="/shop">Shop all</Link>
          {storeCategories.map((category) => <Link href={`/shop?category=${encodeURIComponent(category.slug)}`} key={category.id}>{category.name}</Link>)}
        </nav>
        {menuOpen && <nav className="mobile-nav-panel" aria-label="Mobile navigation"><Link href="/shop" onClick={() => setMenuOpen(false)}>Shop all</Link>{storeCategories.map((category) => <Link href={`/shop?category=${encodeURIComponent(category.slug)}`} key={category.id} onClick={() => setMenuOpen(false)}>{category.name}</Link>)}<button type="button" onClick={(event) => { setMenuOpen(false); openAccount(event.currentTarget); }}>{accountEmail ? "My account" : "Sign in / create account"}</button><Link href="/#projects" onClick={() => setMenuOpen(false)}>Project guidance</Link><button type="button" onClick={(event) => { openContact(event.currentTarget); setMenuOpen(false); }}>Talk to our team</button></nav>}
      </header>
    </>
  );
}

export function RouteFooter() {
  const { openContact } = useContactDropdown();
  return (
    <footer className="site-footer">
      <div className="shell footer-main">
        <div className="footer-brand-block">
          <Link href="/"><Image src={brandLogo} alt="Nexaluxe Homes" width={96} height={96} /></Link>
          <p>Doors and finishing details for homes across Kenya.</p>
        </div>
          <div className="footer-links"><h3>Explore</h3><Link href="/shop">Shop all</Link><Link href="/shop?category=Doors">Doors</Link><Link href="/about">About Nexaluxe</Link><Link href="/#projects">Project guidance</Link></div>
        <div className="footer-links">
          <h3>Support</h3>
          <Link href="/cart">Your cart</Link><Link href="/checkout">Order inquiry</Link><button className="footer-contact-trigger" type="button" onClick={(event) => openContact(event.currentTarget)}>Contact and location</button>
          <a href={`tel:${nexaluxePhone.replaceAll(" ", "")}`}>Call {nexaluxePhone}</a><a href={`mailto:${nexaluxeEmail}`}>{nexaluxeEmail}</a>
          <div className="footer-socials">
            <span className="footer-social-heading">Follow Nexaluxe</span>
            <a className="footer-social-link footer-social-link-instagram" href="https://www.instagram.com/nexaluxehomes?fqnt=dTA3Y3Y2bXBndWhy" target="_blank" rel="noopener noreferrer" aria-label="Follow Nexaluxe Homes on Instagram">
              <svg viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="instagram-brand-gradient" x1="3" y1="21" x2="21" y2="3" gradientUnits="userSpaceOnUse"><stop stopColor="#FED373" /><stop offset=".38" stopColor="#F15245" /><stop offset=".7" stopColor="#D92E7F" /><stop offset="1" stopColor="#515ECF" /></linearGradient></defs><rect x="3.5" y="3.5" width="17" height="17" rx="5" fill="none" stroke="url(#instagram-brand-gradient)" strokeWidth="2.2" /><circle cx="12" cy="12" r="4" fill="none" stroke="url(#instagram-brand-gradient)" strokeWidth="2.2" /><circle cx="17.7" cy="6.6" r="1" fill="#F15245" /></svg>
              Instagram
            </a>
            <a className="footer-social-link footer-social-link-tiktok" href="https://www.tiktok.com/@nexaluxe.homes?_r=1&_t=ZS-9C474rC0FCz" target="_blank" rel="noopener noreferrer" aria-label="Follow Nexaluxe Homes on TikTok">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3v11.1a4.2 4.2 0 1 1-3.3-4.1v3.3a1 1 0 1 0 0 .1V3h3.3c.2 2.6 1.6 4.3 4 4.8v3.3A9 9 0 0 1 14 9.5" fill="none" stroke="#25F4EE" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" transform="translate(-.65 .3)" /><path d="M14 3v11.1a4.2 4.2 0 1 1-3.3-4.1v3.3a1 1 0 1 0 0 .1V3h3.3c.2 2.6 1.6 4.3 4 4.8v3.3A9 9 0 0 1 14 9.5" fill="none" stroke="#FE2C55" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" transform="translate(.65 -.25)" /><path d="M14 3v11.1a4.2 4.2 0 1 1-3.3-4.1v3.3a1 1 0 1 0 0 .1V3h3.3c.2 2.6 1.6 4.3 4 4.8v3.3A9 9 0 0 1 14 9.5" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
              TikTok
            </a>
          </div>
        </div>
        <div className="footer-note"><span className="footer-mark">N.</span><p>Good details.<br />A home that feels right.</p></div>
      </div>
      <div className="shell footer-bottom">
        <span>© {new Date().getFullYear()} Nexaluxe Homes</span>
        <span>Prices and availability are confirmed before order.</span>
        <span className="footer-credit">Website designed and created by <a href="https://gikunjucreates.work.gd/" target="_blank" rel="noopener noreferrer">@GikunjuCreates</a></span>
      </div>
    </footer>
  );
}

export function ProductCardActions({
  product,
  onDetails,
  onAdd,
  added = false,
}: {
  product: Product;
  onDetails?: (material?: string) => void;
  onAdd?: () => void;
  added?: boolean;
}) {
  if (product.materialPrices.length > 0) return null;
  if (product.price === null) {
    return onDetails
      ? <button className="product-option-button" type="button" onClick={() => onDetails()}>Request price <span aria-hidden="true">→</span></button>
      : <Link className="product-option-button" href={`/products/${encodeURIComponent(product.id)}`}>Request price <span aria-hidden="true">→</span></Link>;
  }
  return <button className="add-button" type="button" onClick={onAdd} aria-label={`${added ? "Added" : "Add"} ${product.name} to cart`} title={added ? "Added to cart" : "Add to cart"}>{added ? "✓" : "+"}</button>;
}

export function MaterialSelect({ product, value, onChange, error = false }: { product: Product; value: string; onChange: (material: string) => void; error?: boolean }) {
  if (!product.materialPrices.length) return null;
  const id = `material-select-${product.id}`;
  return (
    <fieldset className="variant-field">
      <legend>Choose material <span aria-hidden="true">*</span></legend>
      <div className="material-select-wrap">
        <select id={id} className="material-select" value={value} aria-invalid={error && !value} aria-describedby={error && !value ? `${id}-error` : undefined} onChange={(event) => onChange(event.target.value)}>
          <option value="">Choose material</option>
          {product.materials.map((material) => {
            const price = productPricing(product, material).price;
            const labelPrice = price === null ? "Price on request" : `KSh ${new Intl.NumberFormat("en-KE").format(price)}`;
            return <option key={material} value={material}>{material} · {labelPrice}</option>;
          })}
        </select>
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 7.5 5 5 5-5" /></svg>
      </div>
      {error && !value && <p className="material-selection-error" id={`${id}-error`} role="alert">Please choose material.</p>}
    </fieldset>
  );
}

export function ProductCard({ product }: { product: Product }) {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);

  function add() {
    addItem(product, 1, product.materials?.[0]);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1400);
  }

  return (
    <article className="product-card">
      <Link className="product-image-button" href={`/products/${encodeURIComponent(product.id)}`} aria-label={`View ${product.name}`}>
        <div className="product-image-wrap">
          <Image src={product.image} alt={product.name} fill sizes="(max-width: 700px) 80vw, 30vw" />
          <span className="product-tag">{product.tag}</span>
          <ProductPromotionBadge product={product} />
        </div>
      </Link>
      <div className="product-meta">
        <div className="product-category">{product.category} {product.model && product.model !== product.sku && <span>· {product.model}</span>}</div>
        <Link className="product-title product-title-link" href={`/products/${encodeURIComponent(product.id)}`}>{product.name}</Link>
        <span className="product-sku">SKU {product.sku ?? "Not listed"}</span>
        <div className="product-buy-row">
          <div className="product-price-stack"><strong>{product.priceLabel}</strong>{product.priceNote && <del className="price-original">{product.priceNote.replace(/^Was\s+/, "")}</del>}{product.promotion && <span className="product-promotion-note"><b>{product.promotion.title}</b>{product.promotion.description && ` · ${product.promotion.description}`}</span>}</div>
          {!product.inStock ? <span className="product-card-status">Unavailable</span> : <ProductCardActions product={product} onAdd={add} added={added} />}
        </div>
      </div>
    </article>
  );
}
