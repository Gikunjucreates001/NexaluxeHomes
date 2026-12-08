"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { categories, products } from "@/data/catalog";

const featuredDoor = products.find((product) => product.model === "NEX-18") ?? products[0];
const slides = [
  {
    label: "DOORS, MADE DISTINCTIVE",
    title: "Make a lasting first impression.",
    description: "Explore interior and exterior doors for every room, entrance and style.",
    image: featuredDoor.image,
    imageAlt: featuredDoor.name,
    href: "/shop?category=Doors",
    action: "Shop doors",
    imageMode: "product",
  },
  {
    label: "LOCKS & HARDWARE",
    title: "Secure the details.",
    description: "Find locks and hardware to complete your doors and entrances.",
    image: categories.find((category) => category.id === "locks")!.image,
    imageAlt: "Locks and hardware from the Nexaluxe Homes range",
    href: "/shop?category=locks",
    action: "Explore locks",
    imageMode: "room",
  },
  {
    label: "ELECTRICAL FITTINGS",
    title: "Make every connection count.",
    description: "Shop sockets, switches and electrical fittings for the finishing details in every room.",
    image: categories.find((category) => category.id === "electrical")!.image,
    imageAlt: "Electrical fittings from the Nexaluxe Homes range",
    href: "/shop?category=electrical",
    action: "Explore electricals",
    imageMode: "room",
  },
  {
    label: "LIGHTING",
    title: "Set the mood with lighting.",
    description: "Find lighting that brings warmth, function and character to every room.",
    image: categories.find((category) => category.id === "lighting")!.image,
    imageAlt: "Lighting from the Nexaluxe Homes catalogue",
    href: "/shop?category=lighting",
    action: "Explore lighting",
    imageMode: "room",
  },
  {
    label: "CERAMICS & SURFACES",
    title: "Find your perfect finish.",
    description: "Explore ceramic finishes for kitchens, bathrooms and living spaces.",
    image: categories.find((category) => category.id === "ceramics")!.image,
    imageAlt: "Ceramic surfaces from the Nexaluxe Homes catalogue",
    href: "/shop?category=ceramics",
    action: "Explore ceramics",
    imageMode: "room",
  },
];

export default function HeroCarousel() {
  const [active, setActive] = useState(0);
  const slide = slides[active];

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setActive((current) => (current + 1) % slides.length);
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [active]);

  function move(direction: number) {
    setActive((current) => (current + direction + slides.length) % slides.length);
  }

  return (
    <section className="home-hero shell" aria-label="Featured home finishes">
      <div className={`home-hero-image home-hero-image-${slide.imageMode}`} key={slide.image}>
        <Image src={slide.image} alt={slide.imageAlt} fill priority={active === 0} sizes="100vw" />
      </div>
      <div className="home-hero-shade" />
      <div className="home-hero-copy" key={slide.title}>
        <p className="home-hero-kicker">{slide.label}</p>
        <h1>{slide.title}</h1>
        <p className="home-hero-description">{slide.description}</p>
        <Link className="home-hero-cta" href={slide.href}>{slide.action}<span aria-hidden="true">→</span></Link>
      </div>
      <button className="home-hero-arrow home-hero-previous" type="button" onClick={() => move(-1)} aria-label="Previous feature">‹</button>
      <button className="home-hero-arrow home-hero-next" type="button" onClick={() => move(1)} aria-label="Next feature">›</button>
      <div className="home-hero-bottom">
        <div className="home-hero-progress" role="group" aria-label="Choose a featured category">
          {slides.map((item, index) => (
            <button type="button" key={item.label} className={`home-hero-progress-item${active === index ? " active" : ""}`} onClick={() => setActive(index)} aria-label={`Show ${item.label.toLowerCase()}`} aria-current={active === index ? "true" : undefined}>
              <span />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
