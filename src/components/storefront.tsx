"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useCart } from "@/components/cart-context";
import { useCatalog } from "@/components/catalog-provider";
import { useAccountModal } from "@/components/account-modal-context";
import { useContactDropdown } from "@/components/contact-dropdown";
import { openNexaGuide } from "@/components/nexa-guide";
import { AnnouncementBar, CategoryMegaMenu, DoorMegaMenu, FlashSaleCountdown, MaterialSelect, ProductCardActions, ProductPromotionBadge } from "@/components/commerce-ui";
import HeroCarousel from "@/components/hero-carousel";
import ThemeToggle from "@/components/theme-toggle";
import { brandLogo, categories, discountLabel, nexaluxeEmail, nexaluxePhone, nexaluxeWhatsApp, Product, productPriceLabel, productPriceNote, productPricing } from "@/data/catalog";

const money = (value: number) =>
  new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 0,
  }).format(value);

function Icon({
  name,
  size = 20,
}: {
  name: "search" | "bag" | "cart" | "user" | "menu" | "close" | "arrow" | "spark" | "chat" | "plus" | "minus" | "chevron" | "robot" | "check";
  size?: number;
}) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };

  const paths = {
    search: <><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4.5 4.5" /></>,
    bag: <><path d="M5 8h14l1 12H4L5 8Z" /><path d="M9 9V6a3 3 0 0 1 6 0v3" /></>,
    cart: <><circle cx="9" cy="20" r="1.4" /><circle cx="18" cy="20" r="1.4" /><path d="M3 4h2l2.2 11.1a2 2 0 0 0 2 1.6h8.6a2 2 0 0 0 1.9-1.5L21 8H6" /></>,
    user: <><circle cx="12" cy="8" r="3.6" /><path d="M4.5 21a7.5 7.5 0 0 1 15 0" /></>,
    menu: <><path d="M4 7h16M4 12h16M4 17h16" /></>,
    close: <><path d="m6 6 12 12M18 6 6 18" /></>,
    arrow: <><path d="M4 12h15M13 5l7 7-7 7" /></>,
    spark: <><path d="m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3Z" /><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z" /></>,
    chat: <><path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H5l1.4-3.2A7.5 7.5 0 1 1 20 11.5Z" /><path d="M8.5 11.5h7M8.5 8.5h5" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    minus: <path d="M5 12h14" />,
    chevron: <path d="m8 10 4 4 4-4" />,
    robot: <><path d="M12 3v2.5" /><circle cx="12" cy="2.5" r="1" /><rect x="4" y="6" width="16" height="14" rx="4" /><path d="M8 12v.1M16 12v.1M9 16h6" strokeWidth="2.4" /><path d="M2.5 11v4M21.5 11v4" /></>,
    check: <path d="m5 12 4.4 4.4L19 7" />,
  };

  return <svg {...common}>{paths[name]}</svg>;
}

const homeShelves = [
  {
    id: "doors",
    name: "Doors",
    overline: "THE DOOR COLLECTION",
    title: "Doors that set the tone.",
    description: "Shop interior and exterior designs, then check sizes, finishes and availability with our team.",
    image: categories.find((category) => category.id === "doors")!.image,
    href: "/shop?category=Doors",
    action: "Shop door designs",
    tone: "charcoal",
  },
  {
    id: "locks",
    name: "Locks & hardware",
    overline: "LOCKS & HARDWARE",
    title: "Secure the details.",
    description: "Find locks and hardware for your doors. Our team can confirm the current range and fit.",
    image: categories.find((category) => category.id === "locks")!.image,
    href: "/shop?category=locks",
    action: "Explore locks & hardware",
    tone: "gold",
  },
  {
    id: "lighting",
    name: "Lighting",
    overline: "LIGHTING",
    title: "Light every room well.",
    description: "Choose lighting that adds practical function and a warmer feel to your space.",
    image: categories.find((category) => category.id === "lighting")!.image,
    href: "/shop?category=lighting",
    action: "Explore lighting",
    tone: "paper",
  },
  {
    id: "electrical",
    name: "Electrical fittings",
    overline: "ELECTRICAL FITTINGS",
    title: "The details that make a room work.",
    description: "Shop sockets, switches and electrical fittings for everyday use.",
    image: categories.find((category) => category.id === "electrical")!.image,
    href: "/shop?category=electrical",
    action: "Explore electrical fittings",
    tone: "charcoal",
  },
  {
    id: "ceramics",
    name: "Ceramics & surfaces",
    overline: "CERAMICS & SURFACES",
    title: "Find your finish.",
    description: "Explore ceramic surfaces to shape the look of kitchens, bathrooms and living spaces.",
    image: categories.find((category) => category.id === "ceramics")!.image,
    href: "/shop?category=ceramics",
    action: "Explore ceramics & surfaces",
    tone: "gold",
  },
];

export default function Storefront() {
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState("All");
  const [cartOpen, setCartOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedMaterial, setSelectedMaterial] = useState("");
  const [selectedMaterialError, setSelectedMaterialError] = useState(false);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const previousOverflow = document.body.style.overflow;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileMenuOpen(false);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    if (!selectedProduct) return;
    const previousOverflow = document.body.style.overflow;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelectedProduct(null);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [selectedProduct]);
  const { products: catalogProducts, categories: storeCategories, isLive } = useCatalog();
  const liveProducts = isLive ? catalogProducts : [];
  const doorsCategory = storeCategories.find((category) => category.slug === "doors" || category.name.toLocaleLowerCase() === "doors");
  const featuredDoorModels = liveProducts.filter((product) => product.category.toLocaleLowerCase() === doorsCategory?.name.toLocaleLowerCase()).slice(0, 3);
  const { openAccount, accountEmail } = useAccountModal();
  const { openContact } = useContactDropdown();
  const { lines: cartLines, count: cartCount, subtotal: cartTotal, addItem, setQuantity, removeItem } = useCart();

  const filteredProducts = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const matches = liveProducts.filter((product) => {
      const matchesCategory = activeCategory === "All" || product.category === activeCategory;
      const searchable = `${product.name} ${product.model ?? ""} ${product.sku ?? ""} ${product.category} ${product.description}`.toLowerCase();
      return matchesCategory && (!normalizedQuery || searchable.includes(normalizedQuery));
    });
    const readyToOrder = matches.filter((product) => product.inStock && product.price !== null);
    const otherListings = matches.filter((product) => !product.inStock || product.price === null);
    return (activeCategory === "All" && !normalizedQuery ? readyToOrder : [...readyToOrder, ...otherListings]).slice(0, 4);
  }, [activeCategory, liveProducts, query]);

  function openProduct(product: Product, material = "") {
    setSelectedMaterial(material);
    setSelectedMaterialError(false);
    setSelectedProduct(product);
  }

  function addToCart(product: Product, material = selectedMaterial) {
    if (product.materialPrices.length > 0 && !material) {
      setSelectedMaterialError(true);
      return;
    }
    if (!product.inStock || productPricing(product, material || undefined).price === null) return;
    addItem(product, 1, material || undefined);
    setSelectedMaterialError(false);
    setSelectedProduct(null);
    setCartOpen(true);
  }

  function changeQuantity(lineKey: string, delta: number) {
    const line = cartLines.find((entry) => entry.key === lineKey);
    if (line) setQuantity(lineKey, line.quantity + delta);
  }

  return (
    <>
      <AnnouncementBar />

      <header className="site-header">
        <a className="brand" href="#top" aria-label="Nexaluxe Homes home">
          <Image src={brandLogo} alt="Nexaluxe Homes" width={78} height={78} priority />
        </a>

        <nav className="desktop-nav" aria-label="Main navigation">
          <Link href="/shop">Shop all</Link>
          {storeCategories.map((category) => category.slug === "doors" || category.name.toLocaleLowerCase() === "doors"
            ? <DoorMegaMenu key={category.id} name={category.name} slug={category.slug} />
            : <CategoryMegaMenu key={category.id} category={category} />)}
        </nav>

        <div className="header-actions">
          <button
            className="icon-button search-toggle"
            type="button"
            aria-label={searchOpen ? "Close search" : "Open search"}
            onClick={() => { setMobileMenuOpen(false); setSearchOpen((open) => !open); }}
          >
            <Icon name={searchOpen ? "close" : "search"} />
          </button>
          <button className="cart-button" type="button" onClick={() => { setMobileMenuOpen(false); setCartOpen(true); }} aria-label={`Open cart, ${cartCount} items`} title="Open cart">
            <Icon name="cart" /> <span className="cart-label">Cart</span>
            <span className="cart-count" aria-label={`${cartCount} items in cart`}>{cartCount}</span>
          </button>
          <ThemeToggle />
          <button className="account-button" type="button" onClick={(event) => { setMobileMenuOpen(false); openAccount(event.currentTarget); }} aria-label={accountEmail ? "Open signed-in account" : "Sign in or create an account"} title={accountEmail ?? "Account"} data-signed-in={Boolean(accountEmail)}><Icon name="user" /><span>{accountEmail ? "Account" : "Sign in"}</span></button>
          <button
            className="icon-button mobile-menu-toggle"
            type="button"
            aria-label={mobileMenuOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={mobileMenuOpen}
            aria-controls="storefront-mobile-navigation"
            onClick={() => { setSearchOpen(false); setMobileMenuOpen((open) => !open); }}
          >
            <Icon name={mobileMenuOpen ? "close" : "menu"} />
          </button>
        </div>

        <nav className="mobile-category-nav" aria-label="Shop categories">
          <Link href="/shop">Shop all</Link>
          {storeCategories.map((category) => <Link href={`/shop?category=${encodeURIComponent(category.slug)}`} key={category.id}>{category.name}</Link>)}
        </nav>

        {mobileMenuOpen && (
          <nav className="mobile-nav-panel" id="storefront-mobile-navigation" aria-label="Mobile navigation">
            <Link href="/shop" onClick={() => setMobileMenuOpen(false)}>Shop all <Icon name="arrow" size={15} /></Link>
            {storeCategories.map((category) => <Link href={`/shop?category=${encodeURIComponent(category.slug)}`} key={category.id} onClick={() => setMobileMenuOpen(false)}>{category.name} <Icon name="arrow" size={15} /></Link>)}
            <button className="mobile-nav-account" type="button" onClick={(event) => { setMobileMenuOpen(false); openAccount(event.currentTarget); }}>{accountEmail ? "My account" : "Sign in / create account"} <Icon name="arrow" size={15} /></button>
            <a href="#projects" onClick={() => setMobileMenuOpen(false)}>For your project <Icon name="arrow" size={15} /></a>
            <button className="mobile-nav-contact" type="button" onClick={(event) => { openContact(event.currentTarget); setMobileMenuOpen(false); }}>Talk to our team <Icon name="arrow" size={15} /></button>
          </nav>
        )}

        {searchOpen && (
          <div className="search-panel">
            <label htmlFor="site-search">What are you looking for?</label>
            <div className="search-field">
              <Icon name="search" size={18} />
              <input
                id="site-search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Try ‘wooden door’"
                autoFocus
              />
              {query && <button type="button" onClick={() => setQuery("")}>Clear</button>}
            </div>
            <p>Search the current Nexaluxe catalogue.</p>
          </div>
        )}
      </header>

      {mobileMenuOpen && <button className="mobile-nav-scrim" type="button" aria-label="Close navigation menu" onClick={() => setMobileMenuOpen(false)} />}

      <main id="top">
        <HeroCarousel />

        <section className="category-shelves shell" aria-label="Shop by category">
          {homeShelves.map((shelf) => {
            const category = storeCategories.find((item) => item.slug === shelf.id || item.name.toLocaleLowerCase() === shelf.name.toLocaleLowerCase());
            const shelfHref = category ? `/shop?category=${encodeURIComponent(category.slug)}` : "/shop";
            const shelfProducts = shelf.id === "doors" ? featuredDoorModels : shelf.id === "locks" && isLive
              ? liveProducts.filter((product) => product.category.toLocaleLowerCase() === category?.name.toLocaleLowerCase()).slice(0, 3)
              : [];
            return (
            <article className={`category-shelf category-shelf-${shelf.tone}`} key={shelf.id} id={`category-${shelf.id}`}>
              <div className="category-shelf-copy">
                <p className="category-shelf-overline">{shelf.overline}</p>
                <h2>{shelf.title}</h2>
                <p>{shelf.description}</p>
                <Link href={shelfHref} className="category-shelf-cta">{shelf.action}<span aria-hidden="true">→</span></Link>
              </div>
              {shelfProducts.length ? (
                <div className="category-shelf-door-gallery" aria-label={`${shelf.name} from the live catalogue`}>
                  {shelfProducts.map((product) => (
                    <Link className="category-shelf-door-card" href={`/products/${encodeURIComponent(product.id)}`} key={product.id} aria-label={`View ${product.name}`}>
                      <span className="category-shelf-door-badge-row"><ProductPromotionBadge product={product} /></span>
                      <span className="category-shelf-door-image"><Image src={product.image} alt={product.name} fill sizes="(max-width: 760px) 30vw, 18vw" /></span>
                      <span className="category-shelf-door-caption"><strong>{product.model && product.model !== product.sku ? product.model : product.sku || product.name}</strong><small>{product.priceLabel}</small></span>
                    </Link>
                  ))}
                </div>
              ) : shelf.id === "doors" && isLive ? (
                <div className="category-shelf-product-empty">Door listings will appear here as they are added to the live catalogue.</div>
              ) : (
                <Link className="category-shelf-image" href={shelfHref} aria-label={`Explore ${shelf.name}`}>
                  <Image src={shelf.image} alt={`${shelf.name} from Nexaluxe Homes`} fill sizes="(max-width: 760px) 88vw, 48vw" />
                  <span>Explore {shelf.name}<b aria-hidden="true">↗</b></span>
                </Link>
              )}
            </article>
          );})}
        </section>

        <section className="section featured-section" id="featured">
          <div className="shell">
            <div className="section-heading featured-heading">
              <div>
                <p className="eyebrow"><span /> Shop the latest designs</p>
                <h2>New <em>in.</em></h2>
              </div>
              <div className="catalogue-tools">
                <div className="filter-pills" aria-label="Filter products">
                  {["All", ...storeCategories.map((category) => category.name)].map((category) => (
                    <button
                      type="button"
                      className={activeCategory === category ? "filter-pill active" : "filter-pill"}
                      key={category}
                      onClick={() => setActiveCategory(category)}
                    >
                      {category === "All" ? "All pieces" : category}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {query && <p className="results-note">Showing matches for <strong>“{query}”</strong></p>}

            {filteredProducts.length > 0 ? (
              <>
                <div className="product-grid">
                  {filteredProducts.map((product, index) => (
                    <article className="product-card" key={product.id}>
                      <button className="product-image-button" type="button" onClick={() => openProduct(product)} aria-label={`View ${product.name}`}>
                        <div className="product-image-wrap">
                          <Image src={product.image} alt={product.name} fill sizes="(max-width: 700px) 80vw, 30vw" />
                          {product.tag && <span className="product-tag">{product.tag}</span>}
                          <ProductPromotionBadge product={product} />
                          <span className="product-index">0{index + 1}</span>
                        </div>
                      </button>
                      <div className="product-meta">
                        <div className="product-category">{product.category} {product.model && product.model !== product.sku && <span>· {product.model}</span>}</div>
                        <Link className="product-title product-title-link" href={`/products/${encodeURIComponent(product.id)}`}>{product.name}</Link>
                        <span className="product-sku">SKU {product.sku ?? "Not listed"}</span>
                        <div className="product-buy-row">
                          <div className="product-price-stack"><strong>{product.priceLabel}</strong>{product.priceNote && <del className="price-original">{product.priceNote.replace(/^Was\s+/, "")}</del>}{product.promotion && <span className="product-promotion-note"><b>{product.promotion.title}</b>{product.promotion.description && ` · ${product.promotion.description}`}</span>}</div>
                          {!product.inStock ? <span className="product-card-status">Unavailable</span> : <ProductCardActions product={product} onDetails={(material) => openProduct(product, material)} onAdd={() => addToCart(product)} />}
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
                <div className="view-all-row"><Link className="text-button" href="/shop">Browse all {catalogProducts.length} catalogue items <Icon name="arrow" size={16} /></Link></div>
              </>
            ) : (
              <div className="empty-products">
                <div className="empty-icon"><Icon name="robot" size={26} /></div>
                <div><h3>We’re preparing this range.</h3><p>Ask our product guide about {activeCategory.toLowerCase()} or browse the door collection for now.</p></div>
                <button className="button button-dark" type="button" onClick={openNexaGuide}>Ask Nexa Guide <Icon name="arrow" size={16} /></button>
              </div>
            )}

            <div className="catalogue-footnote"><span /> Product details shown here are from the current Nexaluxe catalogue. Please confirm availability and the final price before ordering.</div>
          </div>
        </section>

        <section className="project-section shell" id="projects">
          <div className="project-copy">
            <p className="eyebrow light"><span /> A little help goes a long way</p>
            <h2>Making a home of it is a <em>process.</em></h2>
            <p>Share your plans, measurements or finish ideas. Our team can help you compare options and confirm what works for your space.</p>
            <button className="button button-light" type="button" onClick={openNexaGuide}>Plan with Nexa Guide <Icon name="arrow" size={17} /></button>
            <span className="project-caption">From one finishing detail to a full home update.</span>
          </div>
          <div className="project-visual">
            <Image src="https://nexaluxe.co.ke/wp-content/uploads/2026/01/cema-1024x1024.png" alt="Ceramic finish selection" fill sizes="(max-width: 800px) 100vw, 42vw" />
            <div className="project-visual-label"><span>NEXALUXE HOMES</span><strong>Finishes for every room.</strong></div>
            <span className="project-visual-mark">N.</span>
          </div>
        </section>

        <section className="assistant-banner shell">
          <div className="assistant-banner-icon"><Icon name="robot" size={25} /></div>
          <div><p className="eyebrow">Need a hand?</p><h2>Let’s find the right fit.</h2><p>Ask us about a product, room or measurement. We’ll help you choose what to look at next.</p></div>
          <button className="button button-dark" type="button" onClick={openNexaGuide}>Chat with Nexa Guide <Icon name="arrow" size={17} /></button>
        </section>
      </main>

      <footer className="site-footer" id="contact">
        <div className="shell footer-main">
          <div className="footer-brand-block">
            <Image src={brandLogo} alt="Nexaluxe Homes" width={96} height={96} />
            <p>Doors and finishing details for homes across Kenya.</p>
            <button className="footer-chat-link" type="button" onClick={openNexaGuide}>Ask Nexa Guide <Icon name="arrow" size={15} /></button>
          </div>
          <div className="footer-links"><h3>Explore</h3><a href="#category-doors">Shop by category</a><a href="#featured">Featured pieces</a><a href="#projects">Project guidance</a></div>
          <div className="footer-links">
            <h3>Get in touch</h3>
            <a href={`tel:${nexaluxePhone.replaceAll(" ", "")}`}>Call {nexaluxePhone}</a>
            <a href={`mailto:${nexaluxeEmail}`}>{nexaluxeEmail}</a>
            <a href={`https://wa.me/${nexaluxeWhatsApp}`} target="_blank" rel="noreferrer">WhatsApp our team</a>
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
          <span>Built around the details that matter.</span>
          <span className="footer-credit">Website designed and created by <a href="https://gikunjucreates.work.gd/" target="_blank" rel="noopener noreferrer">@GikunjuCreates</a></span>
        </div>
      </footer>

      {cartOpen && (
        <div className="overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setCartOpen(false); }}>
          <aside className="drawer" role="dialog" aria-modal="true" aria-labelledby="cart-title">
            <div className="drawer-header"><div><p className="eyebrow">Your selections</p><h2 id="cart-title">Your cart <span>({cartCount})</span></h2></div><button className="icon-button" type="button" onClick={() => setCartOpen(false)} aria-label="Close cart"><Icon name="close" /></button></div>
            {cartLines.length ? (
              <>
                <div className="cart-items">
                  {cartLines.map(({ product, quantity, option, key, unitPrice }) => (
                    <div className="cart-line" key={key}>
                      <div className="cart-line-image"><Image src={product.image} alt="" fill sizes="80px" /></div>
                      <div className="cart-line-info"><span>{product.category}</span><strong>{product.name}</strong>{option && <small>Material: {option}</small>}<small>{money(unitPrice)} each</small>
                        <div className="quantity-control"><button type="button" aria-label="Remove one" onClick={() => changeQuantity(key, -1)}><Icon name="minus" size={13} /></button><span>{quantity}</span><button type="button" aria-label="Add one" onClick={() => changeQuantity(key, 1)}><Icon name="plus" size={13} /></button></div>
                      </div>
                      <button className="remove-line" type="button" onClick={() => removeItem(key)}>Remove</button>
                    </div>
                  ))}
                </div>
                <div className="cart-summary"><div><span>Estimated subtotal</span><strong>{money(cartTotal)}</strong></div><p>Final pricing, availability, delivery and any selected options are confirmed before payment.</p>
                  <Link className="button button-dark full-button" href="/checkout" onClick={() => setCartOpen(false)}>Continue to checkout <Icon name="arrow" size={17} /></Link>
                  <button className="continue-link" type="button" onClick={() => setCartOpen(false)}>Continue exploring</button>
                </div>
              </>
            ) : (
              <div className="empty-cart"><div className="empty-icon"><Icon name="bag" size={25} /></div><h3>Your cart is waiting.</h3><p>Start with a door or explore the finishing categories.</p><button className="button button-dark" type="button" onClick={() => { setCartOpen(false); document.getElementById("featured")?.scrollIntoView({ behavior: "smooth" }); }}>Explore featured pieces <Icon name="arrow" size={16} /></button></div>
            )}
          </aside>
        </div>
      )}

      {selectedProduct && (
        <div className="overlay product-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedProduct(null); }}>
          <section className="product-modal" role="dialog" aria-modal="true" aria-labelledby="product-dialog-title">
            <button className="icon-button modal-close" type="button" onClick={() => setSelectedProduct(null)} aria-label="Close product details"><Icon name="close" /></button>
            <div className="modal-product-image"><Image src={selectedProduct.image} alt={selectedProduct.name} fill sizes="(max-width: 720px) 90vw, 45vw" /></div>
            <div className="modal-product-info"><p className="eyebrow"><span /> {selectedProduct.category} {selectedProduct.model && selectedProduct.model !== selectedProduct.sku && `· ${selectedProduct.model}`}</p><h2 id="product-dialog-title">{selectedProduct.name}</h2><div className="detail-price"><strong className="modal-price">{productPriceLabel(selectedProduct, selectedMaterial || undefined)}</strong>{productPriceNote(selectedProduct, selectedMaterial || undefined) && <del className="price-original">{productPriceNote(selectedProduct, selectedMaterial || undefined)?.replace(/^Was\s+/, "")}</del>}{discountLabel(selectedProduct, selectedMaterial || undefined) && <span className="sale-inline">{discountLabel(selectedProduct, selectedMaterial || undefined)}</span>}</div><p>{selectedProduct.description}</p>{selectedProduct.promotion && <p className="product-promotion-panel"><strong>{selectedProduct.promotion.title}</strong><span className="product-promotion-meta">{selectedProduct.promotion.kind.replaceAll("_", " ")} · {selectedProduct.promotion.discountPercent}% off</span>{selectedProduct.promotion.description && <span>{selectedProduct.promotion.description}</span>}</p>}<span className="product-sku">SKU {selectedProduct.sku ?? "Not listed"}</span>
              <MaterialSelect product={selectedProduct} value={selectedMaterial} onChange={(material) => { setSelectedMaterial(material); setSelectedMaterialError(false); }} error={selectedMaterialError} />
              <div className="detail-note"><Icon name="check" size={17} /><span>Confirm measurements, finish and availability with the Nexaluxe team before ordering.</span></div>
              {!selectedProduct.inStock ? <p className="product-stock-message">Currently unavailable. Contact our team for the latest stock update.</p> : productPricing(selectedProduct, selectedMaterial || undefined).price === null && (!selectedProduct.materialPrices.length || selectedMaterial) ? <a className="button button-dark full-button" href={`https://wa.me/${nexaluxeWhatsApp}?text=${encodeURIComponent(`Hello Nexaluxe Homes, please share the current price and availability for ${selectedProduct.name}${selectedProduct.sku ? ` (SKU ${selectedProduct.sku})` : ""}.`)}`} target="_blank" rel="noreferrer">Request a quote <Icon name="arrow" size={17} /></a> : <button className="button button-dark full-button" type="button" onClick={() => addToCart(selectedProduct)}>Add to cart <Icon name="arrow" size={17} /></button>}
              {selectedProduct.promotion?.kind === "flash_sale" && <FlashSaleCountdown endsAt={selectedProduct.promotion.endsAt} />}
            </div>
          </section>
        </div>
      )}

    </>
  );
}
