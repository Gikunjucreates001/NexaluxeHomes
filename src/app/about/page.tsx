import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { RouteFooter, RouteHeader } from "@/components/commerce-ui";
import {
  categories,
  nexaluxeAddress,
  nexaluxeEmail,
  nexaluxeMapUrl,
  nexaluxePhone,
  nexaluxeWhatsApp,
} from "@/data/catalog";

export const metadata: Metadata = {
  title: "About Nexaluxe Homes | Finishes for homes and projects",
  description: "Explore Nexaluxe Homes' doors, locks, electrical fittings, lighting, ceramics and bath finishes for home projects and trade orders in Kenya.",
};

const socialLinks = [
  { label: "Instagram", href: "https://www.instagram.com/nexaluxehomes?fqnt=dTA3Y3Y2bXBndWhy", note: "Project inspiration and updates" },
  { label: "TikTok", href: "https://www.tiktok.com/@nexaluxe.homes?_r=1&_t=ZS-9C474rC0FCz", note: "More product and home ideas" },
];

const bulkQuoteUrl = "https://wa.me/" + nexaluxeWhatsApp + "?text=" + encodeURIComponent(
  "Hello Nexaluxe Homes, I would like a bulk quote. I can share my Bill of Quantities and delivery location.",
);

export default function AboutPage() {
  const gallery = categories.filter((item) => ["doors", "lighting", "ceramics"].includes(item.id));

  return (
    <>
      <RouteHeader />
      <main className="about-page">
        <section className="about-hero shell">
          <div className="about-hero-copy">
            <p className="eyebrow"><span /> NEXALUXE HOMES · KENYA</p>
            <h1>Finishes that bring a home <em>together.</em></h1>
            <p>
              Nexaluxe Homes supplies security and interior doors, locks, electrical fittings, lighting,
              porcelain and ceramic surfaces, and bathroom finishes. We serve homeowners renovating or
              building, as well as contractors, developers and interior designers sourcing for projects.
            </p>
            <div className="about-actions">
              <Link className="button button-dark" href="/shop">Shop the catalogue <span aria-hidden="true">→</span></Link>
              <a className="about-text-link" href={bulkQuoteUrl} target="_blank" rel="noopener noreferrer">Request a bulk quote <span aria-hidden="true">↗</span></a>
            </div>
          </div>
          <div className="about-hero-image">
            <Image src={gallery[0].image} alt="Door finish from the Nexaluxe Homes catalogue" fill priority sizes="(max-width: 760px) 100vw, 52vw" />
          </div>
          <div className="about-hero-note"><span>01</span><p>For your home,<br /><strong>or your next project.</strong></p></div>
        </section>

        <section className="about-story shell">
          <div className="about-story-heading">
            <p className="eyebrow"><span /> WHAT WE SUPPLY</p>
            <h2>From the entrance<br /><em>to the final finish.</em></h2>
          </div>
          <div className="about-story-copy">
            <p>Explore door designs, mortise and other lock options, sockets and switches, lighting, ceramic and porcelain surfaces, and bath fittings in one catalogue.</p>
            <p>Compare listed product details, then ask the team to confirm the exact specification, current availability, final price and delivery or pickup arrangement for your location.</p>
            <Link className="text-button" href="/shop">Explore all categories <span aria-hidden="true">→</span></Link>
          </div>
        </section>

        <section className="about-values shell">
          <div className="about-section-heading">
            <div><p className="eyebrow"><span /> WHO WE SERVE</p><h2>One catalogue,<br /><em>many kinds of projects.</em></h2></div>
            <p>Whether you are choosing one detail for home or coordinating finishes across a development, start with the options and confirm the details with our team.</p>
          </div>
          <div className="about-value-grid">
            <article><span>01</span><h3>Homeowners</h3><p>Find finishes for a new build, renovation or room refresh, with help comparing options before you order.</p></article>
            <article><span>02</span><h3>Contractors & developers</h3><p>Request project pricing, volume options and scheduled deliveries for multi-unit or site orders.</p></article>
            <article><span>03</span><h3>Interior designers</h3><p>Review the range together and check samples, colours, dimensions and availability for your specification.</p></article>
          </div>
        </section>

        <section className="about-quality shell">
          <div className="about-quality-image"><Image src={gallery[1].image} alt="Lighting product from the Nexaluxe Homes catalogue" fill sizes="(max-width: 760px) 100vw, 46vw" /></div>
          <div className="about-quality-copy">
            <p className="eyebrow"><span /> QUALITY & AUTHENTICITY</p>
            <h2>Know what you’re<br />choosing <em>before you buy.</em></h2>
            <p>Product standards, brands, materials and warranties vary by item. Ask us to confirm the manufacturer, material grade, applicable certifications and warranty terms for the specific SKU you are considering.</p>
            <ul>
              <li>Check dimensions, finish and installation requirements</li>
              <li>Confirm product brand, material and relevant standards</li>
              <li>Get warranty, returns and damaged-delivery terms in writing</li>
            </ul>
            <p className="about-quality-note">We only confirm a certification, warranty or return guarantee when it applies to the selected product and is verified by the team.</p>
          </div>
        </section>

        <section className="about-location shell">
          <div className="about-location-copy">
            <p className="eyebrow"><span /> VISIT OR GET IN TOUCH</p>
            <h2>Based in <em>Ruiru, Kenya.</em></h2>
            <p>Our listed location is {nexaluxeAddress}. Contact us before travelling to confirm the exact showroom or warehouse pin, current opening hours and whether your chosen item is available to view or collect.</p>
            <div className="about-location-actions">
              <a className="button button-dark" href={nexaluxeMapUrl} target="_blank" rel="noopener noreferrer">Open Google Maps <span aria-hidden="true">↗</span></a>
              <a className="about-text-link" href={"tel:" + nexaluxePhone.replaceAll(" ", "")}>Call {nexaluxePhone}</a>
            </div>
          </div>
          <div className="about-location-facts">
            <article><small>LOCATION</small><strong>Ruiru, Kenya</strong><span>Ask for the exact visit or pickup pin.</span></article>
            <article><small>OPENING HOURS</small><strong>Confirm before visiting</strong><span>Call or message the team for current hours.</span></article>
            <article><small>BUSINESS DOCUMENTS</small><strong>For trade orders</strong><span>Request the registered business name and KRA invoice details from the team before purchase.</span></article>
          </div>
        </section>

        <section className="about-delivery shell">
          <div className="about-section-heading">
            <div><p className="eyebrow"><span /> DELIVERY & TRADE ORDERS</p><h2>Plan the order<br /><em>around your site.</em></h2></div>
            <p>For heavy finishes or larger quantities, confirm logistics before checkout so the delivery plan matches the destination and project schedule.</p>
          </div>
          <div className="about-delivery-grid">
            <article><span>01</span><h3>Delivery or pickup</h3><p>Delivery coverage, charges and turnaround depend on the destination and item. Ask us to confirm the available delivery or shop pickup arrangement before ordering.</p></article>
            <article><span>02</span><h3>Bulk pricing & BQs</h3><p>Send your Bill of Quantities, product list and site location for a project quote. Volume pricing and scheduled site deliveries are confirmed against the order.</p></article>
            <article><span>03</span><h3>Before dispatch</h3><p>Confirm stock, quantities, dimensions, delivery access and any handling requirements with the team before payment and dispatch.</p></article>
          </div>
        </section>

        <section className="about-gallery shell">
          <div className="about-section-heading">
            <div><p className="eyebrow"><span /> A LOOK AT THE RANGE</p><h2>Finishes for <em>real spaces.</em></h2></div>
            <Link className="text-button" href="/shop">Shop all products <span aria-hidden="true">→</span></Link>
          </div>
          <div className="about-gallery-grid">
            {gallery.map((item, index) => (
              <Link className="about-gallery-card" href={"/shop?category=" + encodeURIComponent(item.name)} key={item.id}>
                <span className="about-gallery-image"><Image src={item.image} alt={item.name + " product catalogue image"} fill sizes="(max-width: 700px) 90vw, 32vw" /></span>
                <span className="about-gallery-caption"><small>0{index + 1} · CATALOGUE</small><strong>{item.name}</strong><i aria-hidden="true">↗</i></span>
              </Link>
            ))}
          </div>
          <p className="about-gallery-note">These are catalogue product images, not photos of completed Nexaluxe installations. Follow the social pages for project photos and updates; share your own installation photos with the team for future features.</p>
        </section>

        <section className="about-social shell">
          <div><p className="eyebrow"><span /> PROJECTS & SOCIAL</p><h2>See more from <em>Nexaluxe.</em></h2><p>Browse the social pages for product updates, project inspiration and customer installation photos.</p></div>
          <div className="about-social-links">{socialLinks.map((item) => <a href={item.href} target="_blank" rel="noopener noreferrer" key={item.label}><span>{item.label}</span><small>{item.note}</small><b aria-hidden="true">↗</b></a>)}</div>
        </section>

        <section className="about-cta shell">
          <div><p className="eyebrow"><span /> READY TO GET STARTED?</p><h2>Let’s make the next step <em>simple.</em></h2><p>Browse the catalogue for a home order, or send your BQ and location for a trade quote.</p></div>
          <div className="about-cta-actions">
            <Link className="button button-light" href="/shop">Shop catalogue <span aria-hidden="true">→</span></Link>
            <a className="button about-cta-secondary" href={bulkQuoteUrl} target="_blank" rel="noopener noreferrer">Request a bulk quote <span aria-hidden="true">↗</span></a>
          </div>
        </section>
      </main>
      <RouteFooter />
    </>
  );
}
