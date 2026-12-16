import { allowRequest, getGuideCategories, getGuideInstructions, getGuideProducts, getRequestIp, invokeNexaGuideFunction, isSameOriginRequest, privateJson } from "@/lib/nexa-guide-api";

export const dynamic = "force-dynamic";
export const maxDuration = 20;

type Body = { question?: unknown; history?: unknown };

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return privateJson({ error: "This request could not be verified." }, 403);
  const ip = getRequestIp(request);
  if (!allowRequest(`chat:${ip}`, 10, 60_000)) return privateJson({ error: "Please wait a moment before asking another question." }, 429);
  let body: Body;
  try {
    const raw = await request.text();
    if (new TextEncoder().encode(raw).byteLength > 9000) return privateJson({ error: "Please keep your question shorter." }, 413);
    body = JSON.parse(raw) as Body;
  } catch { return privateJson({ error: "Please send a valid question." }, 400); }
  const question = typeof body.question === "string" ? body.question.trim().slice(0, 800) : "";
  if (!question) return privateJson({ error: "Please enter a question first." }, 400);
  try {
    const [products, categories, instructions] = await Promise.all([getGuideProducts(question), getGuideCategories(), getGuideInstructions()]);
    const history = Array.isArray(body.history)
      ? body.history.slice(-6).filter((entry): entry is { role: "user" | "assistant"; text: string } => Boolean(entry && typeof entry === "object" && ((entry as { role?: unknown }).role === "user" || (entry as { role?: unknown }).role === "assistant") && typeof (entry as { text?: unknown }).text === "string")).map((entry) => ({ role: entry.role, text: entry.text.slice(0, 500) }))
      : [];
    const result = await invokeNexaGuideFunction({ action: "chat", question, history, instructions, categories, products });
    if (!result.ok) return privateJson({ error: "Nexa Guide couldn’t reach the catalogue just now. Please try again or contact our team." }, result.status === 429 ? 429 : 503);
    const reply = typeof result.data.reply === "string" ? result.data.reply.slice(0, 1800) : "";
    if (!reply) return privateJson({ error: "Nexa Guide couldn’t prepare a reply just now. Please try again or contact our team." }, 503);
    return privateJson({ reply, products: products.map(({ id, name, sku, category, priceLabel, inStock, url }) => ({ id, name, sku, category, priceLabel, inStock, url })) });
  } catch {
    return privateJson({ error: "Nexa Guide couldn’t reach the catalogue just now. Please try again or contact our team." }, 503);
  }
}
