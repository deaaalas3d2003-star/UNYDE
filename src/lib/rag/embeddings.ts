import "server-only";
import path from "node:path";
import { env } from "@/lib/env";

/**
 * Local multilingual embeddings (Xenova/multilingual-e5-small, 384 dims).
 * Supports Arabic ↔ English cross-lingual retrieval with no API key.
 * The model (~120 MB) downloads once into EMBEDDINGS_CACHE_DIR.
 */
type Extractor = (texts: string[], opts: { pooling: "mean"; normalize: boolean }) => Promise<{ tolist(): number[][] }>;

const MODEL = "Xenova/multilingual-e5-small";
let extractorPromise: Promise<Extractor> | null = null;

async function getExtractor(): Promise<Extractor> {
  extractorPromise ??= (async () => {
    const { pipeline, env: hf } = await import("@huggingface/transformers");
    hf.cacheDir = path.resolve(env.EMBEDDINGS_CACHE_DIR);
    return (await pipeline("feature-extraction", MODEL, { dtype: "q8" })) as unknown as Extractor;
  })();
  return extractorPromise;
}

async function embed(texts: string[]): Promise<number[][]> {
  const extractor = await getExtractor();
  const out: number[][] = [];
  for (let i = 0; i < texts.length; i += 16) {
    const batch = texts.slice(i, i + 16);
    const res = await extractor(batch, { pooling: "mean", normalize: true });
    out.push(...res.tolist());
  }
  return out;
}

export const embedPassages = (texts: string[]) => embed(texts.map((t) => `passage: ${t}`));
export const embedQuery = async (q: string) => (await embed([`query: ${q}`]))[0];
