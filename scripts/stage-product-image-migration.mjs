import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { tmpdir } from "node:os";

const projectRef = "gkxhhhqvoonemufmjhgp";
const bucket = "nexaluxe-products";
const productsPath = path.resolve("src/data/products.json");
const stagingPath = path.join(tmpdir(), "nexaluxe-product-image-migration");
const imagePath = path.join(stagingPath, "catalog");
const products = JSON.parse(await readFile(productsPath, "utf8"));
const sources = [...new Set(products.map((product) => product.image))];
const records = new Map();
const allowedTypes = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
  ["image/avif", "avif"],
]);

await mkdir(imagePath, { recursive: true });

async function download(source) {
  const response = await fetch(source, {
    headers: { "user-agent": "Nexaluxe Homes product photo migration" },
    signal: AbortSignal.timeout(45_000),
  });
  if (!response.ok) throw new Error(`${response.status} ${source}`);
  const contentType = (response.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
  const extension = allowedTypes.get(contentType);
  if (!extension) throw new Error(`Unsupported content type ${contentType || "unknown"}: ${source}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length < 128 || bytes.length > 10 * 1024 * 1024) throw new Error(`Unexpected image size ${bytes.length} bytes: ${source}`);
  const fileName = `${createHash("sha256").update(source).digest("hex").slice(0, 24)}.${extension}`;
  const objectPath = fileName;
  await writeFile(path.join(imagePath, fileName), bytes);
  records.set(source, {
    source,
    objectPath,
    contentType,
    bytes: bytes.length,
    publicUrl: `https://${projectRef}.supabase.co/storage/v1/object/public/${bucket}/${objectPath}`,
  });
}

let next = 0;
const workers = Array.from({ length: Math.min(6, sources.length) }, async () => {
  while (next < sources.length) {
    const source = sources[next++];
    await download(source);
    console.log(`Downloaded ${records.size}/${sources.length}`);
  }
});
await Promise.all(workers);

const updatedProducts = products.map((product) => ({
  ...product,
  image: records.get(product.image).publicUrl,
}));
const quote = (value) => `'${String(value).replaceAll("'", "''")}'`;
const valueRows = updatedProducts.map((product) => `  (${quote(product.id)}, ${quote(product.image)})`).join(",\n");
const sql = `update public.products as product\nset image_url = mapping.image_url\nfrom (values\n${valueRows}\n) as mapping(id, image_url)\nwhere product.id = mapping.id\nreturning product.id;\n`;

await writeFile(path.join(stagingPath, "manifest.json"), JSON.stringify([...records.values()], null, 2));
await writeFile(path.join(stagingPath, "products.updated.json"), `${JSON.stringify(updatedProducts, null, 2)}\n`);
await writeFile(path.join(stagingPath, "update-product-images.sql"), sql);
console.log(JSON.stringify({ stagingPath, photos: sources.length, products: products.length, files: sources.length }, null, 2));
