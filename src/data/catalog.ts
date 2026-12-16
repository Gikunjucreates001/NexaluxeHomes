import productSnapshot from "./products.json";

export const brandLogo = "/nexaluxe-logo-transparent.png";
export const nexaluxeWhatsApp = "254712229841";
export const nexaluxePhone = "+254 712 229841";
export const nexaluxeEmail = "info@nexaluxe.co.ke";
export const nexaluxeAddress = "Ruiru, Nairobi, Kenya";
export const nexaluxeMapUrl = "https://maps.google.com/maps?q=Nexaluxe%20Homes";

export const heroImage = "https://nexaluxe.co.ke/wp-content/uploads/2026/01/hero.png";

export type Category = {
  id: string;
  name: string;
  description: string;
  image: string;
  number: string;
};

export const categories: Category[] = [
  {
    id: "doors",
    name: "Doors",
    description: "A first impression built to last.",
    image: "https://nexaluxe.co.ke/wp-content/uploads/2026/01/doro-1024x1024.png",
    number: "01",
  },
  {
    id: "locks",
    name: "Locks & hardware",
    description: "The details that secure every entrance.",
    image: "https://nexaluxe.co.ke/wp-content/uploads/2026/02/etdorr.png",
    number: "02",
  },
  {
    id: "electrical",
    name: "Electrical fittings",
    description: "Sockets, switches and the details around them.",
    image: "https://nexaluxe.co.ke/wp-content/uploads/2026/01/fixing-1024x1024.png",
    number: "03",
  },
  {
    id: "lighting",
    name: "Lighting",
    description: "The finishing detail that changes a room.",
    image: "https://nexaluxe.co.ke/wp-content/uploads/2026/01/lighting-2-2.png",
    number: "04",
  },
  {
    id: "ceramics",
    name: "Ceramics & surfaces",
    description: "For everyday spaces and lasting style.",
    image: "https://nexaluxe.co.ke/wp-content/uploads/2026/01/cema-1024x1024.png",
    number: "05",
  },
  {
    id: "bath-fittings",
    name: "Bath fittings",
    description: "Practical finishing details for bathrooms.",
    image: "https://nexaluxe.co.ke/wp-content/uploads/2026/01/cema-1024x1024.png",
    number: "06",
  },
];

export type MaterialPrice = {
  name: string;
  price: number;
  regularPrice: number;
};

export type Product = {
  id: string;
  name: string;
  model?: string | null;
  category: string;
  doorType?: "interior" | "exterior" | null;
  image: string;
  price: number | null;
  regularPrice: number | null;
  sku: string | null;
  description: string;
  inStock: boolean;
  materials: string[];
  materialPrices: MaterialPrice[];
  priceLabel: string;
  priceNote?: string;
  tag?: string;
  promotion?: {
    id: string;
    title: string;
    description: string;
    kind: "sale" | "flash_sale" | "clearance";
    discountPercent: number;
    endsAt: string | null;
  };
};

type ProductSnapshot = Omit<Product, "priceLabel" | "priceNote" | "tag">;

const formatKes = (price: number) =>
  `KSh ${new Intl.NumberFormat("en-KE", { maximumFractionDigits: 0 }).format(price)}`;

export function productPricing(product: Product, material?: string) {
  const option = product.materialPrices.find((item) => item.name === material);
  return {
    price: option?.price ?? product.price,
    regularPrice: option?.regularPrice ?? product.regularPrice,
  };
}

export function productPriceLabel(product: Product, material?: string) {
  if (material) {
    const price = productPricing(product, material).price;
    return price === null ? "Price on request" : formatKes(price);
  }
  if (product.price === null) return "Price on request";
  if (!product.materialPrices.length) return formatKes(product.price);
  const prices = product.materialPrices.map((option) => option.price);
  return `${formatKes(Math.min(...prices))} – ${formatKes(Math.max(...prices))}`;
}

export function productPriceNote(product: Product, material?: string) {
  if (material) {
    const { price, regularPrice } = productPricing(product, material);
    return regularPrice !== null && price !== null && regularPrice > price ? `Was ${formatKes(regularPrice)}` : undefined;
  }
  if (product.materialPrices.length) {
    const regular = product.materialPrices.map((option) => option.regularPrice);
    return `Was ${formatKes(Math.min(...regular))} – ${formatKes(Math.max(...regular))}`;
  }
  return product.regularPrice !== null && product.price !== null && product.regularPrice > product.price
    ? `Was ${formatKes(product.regularPrice)}`
    : undefined;
}

export function discountPercent(product: Product, material?: string) {
  const options = material
    ? [productPricing(product, material)]
    : product.materialPrices.length
      ? product.materialPrices
      : [productPricing(product)];
  return Math.max(
    0,
    ...options.map(({ price, regularPrice }) =>
      price !== null && regularPrice !== null && regularPrice > price
        ? Math.round(((regularPrice - price) / regularPrice) * 100)
        : 0,
    ),
  );
}

export function discountLabel(product: Product, material?: string) {
  const percent = discountPercent(product, material);
  if (!percent) return undefined;
  return `${product.materialPrices.length && !material ? "UP TO " : ""}${percent}% OFF`;
}

export const products: Product[] = (productSnapshot as ProductSnapshot[]).map((product) => ({
  ...product,
  priceLabel: productPriceLabel(product as Product, undefined),
  priceNote: productPriceNote(product as Product, undefined),
  tag: product.category === "Doors" ? (product.name.toLowerCase().includes("steel") ? "Exterior" : "Interior") : product.category,
}));

export type CatalogProductRow = {
  id: string;
  name: string;
  model: string | null;
  category: string;
  door_type?: "interior" | "exterior" | null;
  image_url: string;
  price: number | string | null;
  regular_price: number | string | null;
  sku: string | null;
  description: string;
  in_stock: boolean;
  materials: string[] | null;
  material_prices: MaterialPrice[] | null;
  created_at?: string | null;
  updated_at?: string | null;
};

export function productFromDatabase(row: CatalogProductRow): Product {
  const product: Product = {
    id: row.id,
    name: row.name,
    model: row.model,
    category: row.category,
    doorType: row.door_type ?? null,
    image: row.image_url?.trim() || "/nexaluxe-logo-transparent.png",
    price: row.price === null ? null : Number(row.price),
    regularPrice: row.regular_price === null ? null : Number(row.regular_price),
    sku: row.sku,
    description: row.description,
    inStock: row.in_stock,
    materials: row.materials ?? [],
    materialPrices: row.material_prices ?? [],
    priceLabel: "",
  };
  return {
    ...product,
    priceLabel: productPriceLabel(product),
    priceNote: productPriceNote(product),
    tag: product.category.toLocaleLowerCase() === "doors" ? (row.door_type === "exterior" ? "Exterior" : row.door_type === "interior" ? "Interior" : product.name.toLowerCase().includes("steel") ? "Exterior" : "Interior") : product.category,
  };
}

export function doorFamily(productOrName: Product | string) {
  const name = typeof productOrName === "string" ? productOrName : productOrName.name;
  return name.replace(/\s+(?:wooden\s+)?door(?:\s+.*)?$/i, "").trim() || "Other doors";
}

export const doorFamilies = Array.from(
  new Set(products.filter((product) => product.category === "Doors").map(doorFamily)),
);

export function doorFamilySlug(family: string) {
  return family.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function normalizeDoorFamily(value?: string) {
  if (!value) return undefined;
  const normalized = value.toLowerCase();
  return doorFamilies.find((family) => family.toLowerCase() === normalized || doorFamilySlug(family) === normalized);
}

export function productsForDoorFamily(family?: string) {
  return products.filter((product) => product.category === "Doors" && (!family || doorFamily(product) === family));
}

export function productsForCategory(category: string) {
  return products.filter((product) => product.category.toLowerCase() === category.toLowerCase());
}
