import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProductExperience from "@/components/product-experience";
import { type CatalogProductRow, productFromDatabase, products } from "@/data/catalog";
import { createClient } from "@/lib/supabase/server";

type ProductParams = { params: Promise<{ slug: string }> };

export const dynamic = "force-dynamic";
export const dynamicParams = true;

const publicProductColumns = "id,name,model,category,door_type,image_url,price,regular_price,sku,description,in_stock,materials,material_prices";

async function findProduct(slug: string) {
  const productId = slug.trim();
  const supabase = await createClient();

  if (supabase && productId) {
    const { data, error } = await supabase
      .from("products")
      .select(publicProductColumns)
      .eq("id", productId)
      .maybeSingle();

    if (!error && data) return productFromDatabase(data as CatalogProductRow);
  }

  return products.find((product) => product.id === productId)
    ?? products.find((product) => product.id.toLowerCase() === productId.toLowerCase());
}

export async function generateMetadata({ params }: ProductParams): Promise<Metadata> {
  const { slug } = await params;
  const product = await findProduct(slug);
  return product
    ? { title: `${product.name} | Nexaluxe Homes`, description: product.description }
    : { title: "Product not found | Nexaluxe Homes" };
}

export default async function ProductPage({ params }: ProductParams) {
  const { slug } = await params;
  const product = await findProduct(slug);
  if (!product) notFound();
  return <ProductExperience product={product} />;
}
