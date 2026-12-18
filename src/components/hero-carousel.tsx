"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useCatalog } from "@/components/catalog-provider";
import { categories as visualCategories } from "@/data/catalog";

const slides = [
  { categorySlug: "doors", label: "DOORS, MADE DISTINCTIVE", title: "Make a lasting first impression.", description: "Explore interior and exterior doors for every room, entrance and style.", fallbackImage: visualCategories.find((category) => category.id === "doors")!.image, action: "Shop doors", imageMode: "product" },
  { categorySlug: "locks", label: "LOCKS & HARDWARE", title: "Secure the details.", description: "Find locks and hardware to complete your doors and entrances.", fallbackImage: visualCategories.find((category) => category.id === "locks")!.image, action: "Explore locks", imageMode: "room" },
  { categorySlug: "electrical", label: "ELECTRICAL FITTINGS", title: "Make every connection count.", description: "Shop sockets, switches and electrical fittings for the finishing details in every room.", fallbackImage: visualCategories.find((category) => category.id === "electrical")!.image, action: "Explore electricals", imageMode: "room" },
  { categorySlug: "lighting", label: "LIGHTING", title: "Set the mood with lighting.", description: "Find lighting that brings warmth, function and character to every room.", fallbackImage: visualCategories.find((category) => category.id === "lighting")!.image, action: "Explore lighting", imageMode: "room" },
  { categorySlug: "ceramics", label: "CERAMICS & SURFACES", title: "Find your perfect finish.", description: "Explore ceramic finishes for kitchens, bathrooms and living spaces.", fallbackImage: visualCategories.find((category) => category.id === "ceramics")!.image, action: "Explore ceramics", imageMode: "room" },
];

export default function HeroCarousel() {
  const [active, setActive] = useState(0);
  const { products, categories, isLive } = useCatalog();
  const config = slides[active];
  const category = categories.find((item) => item.slug === config.categorySlug || item.name.toLocaleLowerCase() === config.categorySlug);
  const featuredProduct = useMemo(() => {
    if (!isLive || !category) return undefined;
    return products.find((product) => product.category.toLocaleLowerCase() === category.name.toLocaleLowerCase());
  }, [category, isLive, products]);
  const image = featuredProduct?.image ?? config.fallbackImage;
  const imageAlt = featuredProduct?.name ?? `${category?.name ?? config.label} from the Nexaluxe Homes range`;
  const imageMode = featuredProduct ? "product" : config.imageMode;
  const href = featuredProduct ? `/products/${encodeURIComponent(featuredProduct.id)}` : category ? `/shop?category=${encodeURIComponent(category.slug)}` : "/shop";

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setTimeout(() => setActive((current) => (current + 1) % slides.length), 5600);
    return () => window.clearTimeout(timer);
  }, [active]);

  function move(direction: number) {
    setActive((current) => (current + direction + slides.length) % slides.length);
  }

  return (
    <section className="home-hero shell" aria-label="Featured home finishes">
      <div className={`home-hero-image home-hero-image-${imageMode}`} key={image}>
        <Image src={image} alt={imageAlt} fill priority={active === 0} sizes="100vw" />
      </div>
      <div className="home-hero-shade" />
      <div className="home-hero-copy" key={config.title}>
        <p className="home-hero-kicker">{config.label}</p>
        <h1>{config.title}</h1>
        <p className="home-hero-description">{config.description}</p>
        <Link className="home-hero-cta" href={href}>{config.action}<span aria-hidden="true">→</span></Link>
      </div>
      <button className="home-hero-arrow home-hero-previous" type="button" onClick={() => move(-1)} aria-label="Previous feature">‹</button>
      <button className="home-hero-arrow home-hero-next" type="button" onClick={() => move(1)} aria-label="Next feature">›</button>
      <div className="home-hero-indicators" role="group" aria-label="Choose a featured category">
        {slides.map((slide, index) => <button className={active === index ? "home-hero-indicator active" : "home-hero-indicator"} type="button" key={slide.categorySlug} onClick={() => setActive(index)} aria-label={`Show ${slide.label.toLocaleLowerCase()}`} aria-pressed={active === index}><span />{slide.categorySlug}</button>)}
      </div>
    </section>
  );
}
