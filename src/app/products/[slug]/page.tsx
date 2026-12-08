import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProductExperience from "@/components/product-experience";
import { products } from "@/data/catalog";

type ProductParams = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return products.map((product) => ({ slug: product.id }));
}

export async function generateMetadata({ params }: ProductParams): Promise<Metadata> {
  const { slug } = await params;
  const product = products.find((item) => item.id === slug);
  return product
    ? { title: `${product.name} | Nexaluxe Homes`, description: product.description }
    : { title: "Product not found | Nexaluxe Homes" };
}

export default async function ProductPage({ params }: ProductParams) {
  const { slug } = await params;
  const product = products.find((item) => item.id === slug);
  if (!product) notFound();
  return <ProductExperience product={product} />;
}
