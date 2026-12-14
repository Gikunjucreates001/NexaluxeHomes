import { readFile } from "node:fs/promises";
import path from "node:path";
import { tmpdir } from "node:os";

const stagingPath = path.join(tmpdir(), "nexaluxe-product-image-migration");
const images = JSON.parse(await readFile(path.join(stagingPath, "manifest.json"), "utf8"));
let next = 0;
let verified = 0;
const workers = Array.from({ length: Math.min(8, images.length) }, async () => {
  while (next < images.length) {
    const image = images[next++];
    const response = await fetch(image.publicUrl, { method: "HEAD", signal: AbortSignal.timeout(30_000) });
    if (!response.ok) throw new Error(`Storage image returned ${response.status}: ${image.publicUrl}`);
    verified += 1;
  }
});
await Promise.all(workers);
console.log(`Verified ${verified}/${images.length} public product images in Supabase Storage.`);
