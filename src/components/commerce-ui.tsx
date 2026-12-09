"use client";

import Image from "next/image";
import Link from "next/link";
import ThemeToggle from "@/components/theme-toggle";
import { useRef, useState } from "react";
import { useAccountModal } from "@/components/account-modal-context";
import { useContactDropdown } from "@/components/contact-dropdown";
import { useCart } from "@/components/cart-context";
import { useCatalog } from "@/components/catalog-provider";
import { brandLogo, categories, discountLabel, doorFamilies, doorFamilySlug, nexaluxeEmail, nexaluxePhone, Product, productPricing, productsForDoorFamily, productsForCategory } from "@/data/catalog";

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

export function DoorMegaMenu() {
  const { products: catalogProducts } = useCatalog();
  const [open, setOpen] = useState(false);
  const [activeFamily, setActiveFamily] = useState("Classic Redwood");
  const [previewId, setPreviewId] = useState<string | null>(null);
  const closeTimer = useRef<number | null>(null);
  const familyProducts = catalogProducts.filter((product) => product.category === "Doors" && product.name.replace(/\s+(?:wooden\s+)?door(?:\s+.*)?$/i, "").trim() === activeFamily);
  const preview = familyProducts.find((product) => product.id === previewId) ?? familyProducts[0];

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
        Doors <span className={open ? "door-chevron open" : "door-chevron"} aria-hidden="true"><svg viewBox="0 0 16 16"><path d="m4 6 4 4 4-4" /></svg></span>
      </button>
      {open && <div className="door-mega-panel" id="door-mega-panel" onMouseEnter={keepOpen} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) closeSoon(); }}>
        <div className="door-mega-layout">
          <div className="door-mega-families">
            <p className="door-mega-overline">Browse doors</p>
            <Link className="door-mega-all" href="/shop?category=Doors" onMouseEnter={() => selectFamily(doorFamilies[0] ?? "")}>All door designs <span>→</span></Link>
            <div className="door-mega-family-list">
              {doorFamilies.map((family) => (
                <Link className={activeFamily === family ? "door-family-link active" : "door-family-link"} key={family} href={`/shop?category=Doors&family=${doorFamilySlug(family)}`} onMouseEnter={() => selectFamily(family)} onFocus={() => selectFamily(family)}>
                  <span>{family}</span><small>{productsForDoorFamily(family).length}</small>
                </Link>
              ))}
            </div>
          </div>
          <div className="door-mega-products">
            <div className="door-mega-heading"><div><p className="door-mega-overline">Choose a style</p><h2>{activeFamily} doors</h2></div><Link href={`/shop?category=Doors&family=${doorFamilySlug(activeFamily)}`}>Shop this style <span>→</span></Link></div>
            <div className="door-mega-product-grid">
              {familyProducts.slice(0, 4).map((product) => (
                <Link className={preview?.id === product.id ? "door-mega-product active" : "door-mega-product"} href={`/products/${product.id}`} key={product.id} onMouseEnter={() => setPreviewId(product.id)} onFocus={() => setPreviewId(product.id)}>
                  <span className="door-mega-thumb"><Image src={product.image} alt="" fill sizes="(max-width: 1100px) 18vw, 150px" /></span>
                  <span className="door-mega-product-name">{product.name}</span>
                  <span className="door-mega-product-price">{product.priceLabel}</span>
                </Link>
              ))}
            </div>
          </div>
          {preview && <Link className="door-mega-preview" href={`/products/${preview.id}`}>
            <span className="door-mega-preview-image"><Image src={preview.image} alt={preview.name} fill sizes="(max-width: 1100px) 25vw, 260px" /></span>
            <span className="door-mega-preview-caption">Quick preview · {preview.model ?? "Door design"}</span>
            <strong>{preview.name}</strong><span>{preview.priceLabel}</span>
          </Link>}
        </div>
      </div>}
    </div>
  );
}

const categorySubgroups: Record<string, string[]> = {
  "Locks & hardware": ["Door locks", "Handles & knobs", "Security hardware"],
  "Electrical fittings": ["Sockets", "Switches", "Electrical fittings"],
  Lighting: ["Ceiling lights", "Wall lights", "LED lighting"],
  "Ceramics & surfaces": ["Basins", "Toilets", "Mirrors & surfaces"],
};

export function CategoryMegaMenu({ id, label, name }: { id: string; label: string; name: string }) {
  const { products: catalogProducts } = useCatalog();
  const [open, setOpen] = useState(false);
  const closeTimer = useRef<number | null>(null);
  const category = categories.find((item) => item.id === id);
  const range = catalogProducts.filter((product) => product.category.toLowerCase() === name.toLowerCase()).slice(0, 3);
  const href = `/shop?category=${encodeURIComponent(name)}`;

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
        {label}<span className={open ? "door-chevron open" : "door-chevron"} aria-hidden="true"><svg viewBox="0 0 16 16"><path d="m4 6 4 4 4-4" /></svg></span>
      </button>
      {open && <div className="door-mega-panel category-mega-panel" id={`${id}-mega-panel`} onMouseEnter={keepOpen} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) closeSoon(); }}>
        <div className="category-mega-layout">
          <div className="category-mega-copy">
            <p className="door-mega-overline">Browse {label.toLowerCase()}</p>
            <h2>{category?.description ?? `Details for every room.`}</h2>
            <p>{range.length ? "See the current listings, specifications and availability for this collection." : "Ask our team for the latest pieces, finishes and availability in this range."}</p>
            <Link className="door-mega-all" href={href}>Shop all {label.toLowerCase()} <span>→</span></Link>
            <div className="category-mega-subgroups">{(categorySubgroups[name] ?? []).map((item) => <Link href={`${href}&q=${encodeURIComponent(item)}`} key={item}>{item}<span>→</span></Link>)}</div>
          </div>
          <div className="category-mega-products">
            {range.length ? range.map((product) => (
              <Link className="category-mega-product" href={`/products/${product.id}`} key={product.id}>
                <span className="category-mega-image"><Image src={product.image} alt="" fill sizes="(max-width: 1100px) 25vw, 210px" /></span>
                <strong>{product.name}</strong><small>{product.priceLabel} · {product.inStock ? "Confirm availability" : "Currently unavailable"}</small>
              </Link>
            )) : <div className="category-mega-empty"><Image src={category?.image ?? "/nexaluxe-homes-logo-circle.png"} alt="" fill sizes="(max-width: 1100px) 34vw, 300px" /><span>New pieces are being added to this range.</span></div>}
          </div>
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
  const { openAccount } = useAccountModal();
  const { openContact } = useContactDropdown();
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
          <DoorMegaMenu />
          <CategoryMegaMenu id="locks" label="Locks" name="Locks & hardware" />
          <CategoryMegaMenu id="electrical" label="Electrical" name="Electrical fittings" />
          <CategoryMegaMenu id="lighting" label="Lighting" name="Lighting" />
          <CategoryMegaMenu id="ceramics" label="Ceramics" name="Ceramics & surfaces" />
          <button className="desktop-nav-trigger contact-nav-trigger" type="button" onClick={(event) => openContact(event.currentTarget)}>Contact</button>
        </nav>
        <div className="header-actions">
          <button className="mobile-menu-toggle route-menu-toggle" type="button" onClick={() => setMenuOpen((open) => !open)} aria-expanded={menuOpen} aria-label={menuOpen ? "Close menu" : "Open menu"}>
            <HeaderIcon name={menuOpen ? "close" : "menu"} />
          </button>
          <ThemeToggle />
          <button className="account-button" type="button" onClick={(event) => openAccount(event.currentTarget)} aria-label="Sign in or create an account" title="Account"><HeaderIcon name="user" /><span>Sign in</span></button>
          <Link className="cart-button" href="/cart" aria-label={`Open cart, ${count} items`} title="Open cart"><HeaderIcon name="cart" /><span className="cart-label">Cart</span><span className="cart-count">{count}</span></Link>
        </div>
        <nav className="mobile-category-nav" aria-label="Shop categories">
          <Link href="/shop">Shop all</Link>
          <Link href="/shop?category=Doors">Doors</Link>
          <Link href="/shop?category=Locks">Locks</Link>
          <Link href="/shop?category=Electrical">Electrical</Link>
          <Link href="/shop?category=Lighting">Lighting</Link>
          <Link href="/shop?category=Ceramics">Ceramics</Link>
        </nav>
        {menuOpen && <nav className="mobile-nav-panel" aria-label="Mobile navigation"><Link href="/shop" onClick={() => setMenuOpen(false)}>Shop all</Link><Link href="/shop?category=Doors" onClick={() => setMenuOpen(false)}>Doors</Link><Link href="/shop?category=Locks" onClick={() => setMenuOpen(false)}>Locks</Link><Link href="/shop?category=Electrical" onClick={() => setMenuOpen(false)}>Electrical</Link><Link href="/shop?category=Lighting" onClick={() => setMenuOpen(false)}>Lighting</Link><Link href="/shop?category=Ceramics" onClick={() => setMenuOpen(false)}>Ceramics</Link><button type="button" onClick={(event) => { setMenuOpen(false); openAccount(event.currentTarget); }}>Sign in / create account</button><Link href="/#projects" onClick={() => setMenuOpen(false)}>Project guidance</Link><button type="button" onClick={(event) => { openContact(event.currentTarget); setMenuOpen(false); }}>Talk to our team</button></nav>}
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
            <a className="footer-social-link" href="https://www.instagram.com/nexaluxehomes?fqnt=dTA3Y3Y2bXBndWhy" target="_blank" rel="noopener noreferrer" aria-label="Follow Nexaluxe Homes on Instagram">
              <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.7" cy="6.6" r=".8" fill="currentColor" stroke="none" /></svg>
              Instagram
            </a>
            <a className="footer-social-link" href="https://www.tiktok.com/@nexaluxe.homes?_r=1&_t=ZS-9C474rC0FCz" target="_blank" rel="noopener noreferrer" aria-label="Follow Nexaluxe Homes on TikTok">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3v11.1a4.2 4.2 0 1 1-3.3-4.1v3.3a1 1 0 1 0 0 .1V3h3.3c.2 2.6 1.6 4.3 4 4.8v3.3A9 9 0 0 1 14 9.5" /></svg>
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
      : <Link className="product-option-button" href={`/products/${product.id}`}>Request price <span aria-hidden="true">→</span></Link>;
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
      <Link className="product-image-button" href={`/products/${product.id}`} aria-label={`View ${product.name}`}>
        <div className="product-image-wrap">
          <Image src={product.image} alt={product.name} fill sizes="(max-width: 700px) 80vw, 30vw" />
          <span className="product-tag">{product.tag}</span>
          {discountLabel(product) && <span className="sale-tag">{discountLabel(product)}</span>}
        </div>
      </Link>
      <div className="product-meta">
        <div className="product-category">{product.category} {product.model && <span>· {product.model}</span>}</div>
        <Link className="product-title product-title-link" href={`/products/${product.id}`}>{product.name}</Link>
        <span className="product-sku">SKU {product.sku ?? "Not listed"}</span>
        <div className="product-buy-row">
          <div className="product-price-stack"><strong>{product.priceLabel}</strong>{product.priceNote && <del className="price-original">{product.priceNote.replace(/^Was\s+/, "")}</del>}</div>
          {!product.inStock ? <span className="product-card-status">Unavailable</span> : <ProductCardActions product={product} onAdd={add} added={added} />}
        </div>
      </div>
    </article>
  );
}
