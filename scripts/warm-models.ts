// Downloads the local embedding model into EMBEDDINGS_CACHE_DIR ahead of time
// (used by the Docker build so the first upload doesn't wait for a download).
import "./load-env";
import { embedQuery } from "@/lib/rag/embeddings";

embedQuery("warm up")
  .then((v) => console.log(`✓ embedding model ready (${v.length} dimensions)`))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
