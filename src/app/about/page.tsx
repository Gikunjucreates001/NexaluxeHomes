import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { RouteFooter, RouteHeader } from "@/components/commerce-ui";
import { categories } from "@/data/catalog";

export const metadata: Metadata = {
  title: "About Nexaluxe Homes | Considered finishes for every home",
  description: "Meet Nexaluxe Homes and explore doors, locks, electrical fittings, lighting and ceramic finishes for homes in Kenya.",
};

const socials = [
  { label: "Instagram", href: "https://www.instagram.com/nexaluxehomes?fqnt=dTA3Y3Y2bXBndWhy", note: "See the latest Nexaluxe updates" },
  { label: "TikTok", href: "https://www.tiktok.com/@nexaluxe.homes?_r=1&_t=ZS-9C474rC0FCz", note: "Browse more home-finish ideas" },
];

export default function AboutPage() {
  const gallery = [
    { image: categories.find((item) => item.id === "doors")!.image, label: "Doors", caption: "A considered first impression" },
    { image: categories.find((item) => item.id === "lighting")!.image, label: "Lighting", caption: "A warmer feel, room by room" },
    { image: categories.find((item) => item.id === "ceramics")!.image, label: "Ceramics & surfaces", caption: "Finishes for everyday spaces" },
  ];

  return (
    <>
      <RouteHeader />
      <main className="about-page">
        <section className="about-hero shell">
          <div className="about-hero-copy">
            <p className="eyebrow"><span /> Nexaluxe Homes · Ruiru, Kenya</p>
            <h1>The details that make a house <em>feel like home.</em></h1>
            <p>Explore doors, locks, electrical fittings, lighting and surfaces in one considered collection, with a local team ready to help you choose.</p>
            <div className="about-actions"><Link className="button button-dark" href="/shop">Explore the catalogue <span aria-hidden="true">→</span></Link><Link className="about-text-link" href="/contact">Talk to our team <span aria-hidden="true">↗</span></Link></div>
          </div>
          <div className="about-hero-image"><Image src={gallery[0].image} alt="Door design from the Nexaluxe Homes catalogue" fill priority sizes="(max-width: 760px) 100vw, 52vw" /></div>
          <div className="about-hero-note"><span>01</span><p>Start with the right details<br /><strong>for the way you live.</strong></p></div>
        </section>

        <section className="about-story shell">
          <div className="about-story-heading"><p className="eyebrow"><span /> The Nexaluxe approach</p><h2>Thoughtful choices,<br /><em>from entry to finish.</em></h2></div>
          <div className="about-story-copy"><p>A home comes together through the details. Nexaluxe Homes brings doors, locks and hardware, electrical fittings, lighting, ceramics and bath fittings into one place to explore.</p><p>Compare the available options, then speak with our team to confirm the specification, current price, stock and delivery for your project.</p><Link className="text-button" href="/contact">Talk through your project <span aria-hidden="true">→</span></Link></div>
        </section>

        <section className="about-values shell">
          <div className="about-section-heading"><div><p className="eyebrow"><span /> Why choose Nexaluxe</p><h2>Finishing, made <em>clearer.</em></h2></div><p>Find the essentials in one catalogue, understand your options and get help with the details before you order.</p></div>
          <div className="about-value-grid">
            <article><span>01</span><h3>A complete view</h3><p>Browse essential home-finish categories together, from a statement entrance to the final room details.</p></article>
            <article><span>02</span><h3>Details up front</h3><p>Review product descriptions, SKUs and listed prices, then confirm the exact options for your selection.</p></article>
            <article><span>03</span><h3>Local guidance</h3><p>Get help checking dimensions, material options, availability and delivery for your location.</p></article>
          </div>
        </section>

        <section className="about-quality shell">
          <div className="about-quality-image"><Image src={gallery[1].image} alt="Lighting from the Nexaluxe Homes product catalogue" fill sizes="(max-width: 760px) 100vw, 46vw" /></div>
          <div className="about-quality-copy"><p className="eyebrow"><span /> Choose with confidence</p><h2>Get the details<br />right for <em>your space.</em></h2><p>Finishes can vary by material, size and availability. Before ordering, check that the option fits your room and project requirements.</p><ul><li>Review measurements and installation requirements</li><li>Confirm material, colour and finish options</li><li>Check current price, availability and delivery</li></ul><p className="about-quality-note">Catalogue details help you compare. Confirm final specifications and availability with Nexaluxe before payment.</p></div>
        </section>

        <section className="about-gallery shell">
          <div className="about-section-heading"><div><p className="eyebrow"><span /> Explore the collection</p><h2>Details for <em>every room.</em></h2></div><Link className="text-button" href="/shop">Shop all products <span aria-hidden="true">→</span></Link></div>
          <div className="about-gallery-grid">{gallery.map((item, index) => <Link className="about-gallery-card" href={`/shop?category=${encodeURIComponent(item.label === "Ceramics & surfaces" ? "Ceramics & surfaces" : item.label)}`} key={item.label}><span className="about-gallery-image"><Image src={item.image} alt={`${item.label} from the Nexaluxe catalogue`} fill sizes="(max-width: 700px) 90vw, 32vw" /></span><span className="about-gallery-caption"><small>0{index + 1} · {item.label}</small><strong>{item.caption}</strong><i aria-hidden="true">↗</i></span></Link>)}</div>
          <p className="about-gallery-note">These images highlight products in the current catalogue. Follow Nexaluxe for more examples and project updates.</p>
        </section>

        <section className="about-social shell">
          <div><p className="eyebrow"><span /> Keep in touch</p><h2>More ideas from <em>Nexaluxe.</em></h2><p>Follow our social pages for new arrivals, home-finish inspiration and the latest updates.</p></div>
          <div className="about-social-links">{socials.map((item) => <a href={item.href} target="_blank" rel="noopener noreferrer" key={item.label}><span>{item.label}</span><small>{item.note}</small><b aria-hidden="true">↗</b></a>)}</div>
        </section>

        <section className="about-cta shell"><div><p className="eyebrow"><span /> Planning a project?</p><h2>Let’s find the right <em>finishing details.</em></h2><p>Share what you’re working on and our team can help you check the options.</p></div><Link className="button button-light" href="/contact">Talk to our team <span aria-hidden="true">→</span></Link></section>
      </main>
      <RouteFooter />
    </>
  );
}
