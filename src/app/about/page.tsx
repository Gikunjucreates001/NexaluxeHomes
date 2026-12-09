import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { RouteFooter, RouteHeader } from "@/components/commerce-ui";
import { categories, products } from "@/data/catalog";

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
            <h1>Thoughtful finishes.<br /><em>Homes that feel like yours.</em></h1>
            <p>From the front door to the finishing touches, Nexaluxe brings together practical home products and helpful guidance for your next project.</p>
            <div className="about-actions"><Link className="button button-dark" href="/shop">Explore the catalogue <span aria-hidden="true">→</span></Link><Link className="about-text-link" href="/shop?category=Doors">Discover the door collection <span aria-hidden="true">↗</span></Link></div>
          </div>
          <div className="about-hero-image"><Image src={gallery[0].image} alt="Door design from the Nexaluxe Homes catalogue" fill priority sizes="(max-width: 760px) 100vw, 52vw" /></div>
          <div className="about-hero-note"><span>01</span><p>Make room for the details<br /><strong>that make a home yours.</strong></p></div>
        </section>

        <section className="about-story shell">
          <div className="about-story-heading"><p className="eyebrow"><span /> The Nexaluxe approach</p><h2>Good choices begin<br />with <em>the right details.</em></h2></div>
          <div className="about-story-copy"><p>Nexaluxe Homes helps you explore the finishes that bring a space together: doors, locks and hardware, electrical fittings, lighting, ceramics and bath fittings.</p><p>We keep product information and current prices easy to compare, then help you confirm specifications, availability and delivery before you place an order.</p><Link className="text-button" href="/contact">Talk through your project <span aria-hidden="true">→</span></Link></div>
        </section>

        <section className="about-values shell">
          <div className="about-section-heading"><div><p className="eyebrow"><span /> Why choose Nexaluxe</p><h2>Finishing, made <em>clearer.</em></h2></div><p>From first browse to final confirmation, get useful details and a real team to help with the next step.</p></div>
          <div className="about-value-grid">
            <article><span>01</span><h3>One place to explore</h3><p>Browse key home-finish categories together and compare the details that matter for your space.</p></article>
            <article><span>02</span><h3>Clear product details</h3><p>Use listed prices, descriptions and SKUs as a starting point, then confirm the final specification with our team.</p></article>
            <article><span>03</span><h3>Careful order checks</h3><p>We confirm stock, measurements, finish options and delivery arrangements before payment.</p></article>
          </div>
        </section>

        <section className="about-quality shell">
          <div className="about-quality-image"><Image src={gallery[1].image} alt="Lighting from the Nexaluxe Homes product catalogue" fill sizes="(max-width: 760px) 100vw, 46vw" /></div>
          <div className="about-quality-copy"><p className="eyebrow"><span /> Quality assurance</p><h2>Careful checks<br />before you <em>choose.</em></h2><p>Every project has its own measurements, finishes and delivery needs. Our team helps you review the product details and confirm availability before you commit.</p><ul><li>Check dimensions and fit for your space</li><li>Confirm material and finish options</li><li>Verify current price, stock and delivery</li></ul><p className="about-quality-note">Product listings are a guide. Final details are confirmed with Nexaluxe before payment.</p></div>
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
