# UNYDE AI and retrieval (RAG)

The course assistant answers **only from approved files of the course the student is in**, cites the exact page or slide for every claim, and says so plainly when the files don't contain the answer. A separate, opt-in "general explanation" mode is clearly labeled as not coming from course files.

## Pipeline

```
upload → validation → text extraction (per page / slide / section) → admin approval
       → chunking (never across pages) → local embeddings → document_chunks (pgvector)

question → quota + rate limit → course-scoped hybrid retrieval → relevance gate
         → (no evidence) "not found"  |  (demo mode) show passages  |  (live) Claude with numbered sources
         → citation resolution against the retrieved chunks → saved message + usage + pseudonymous topic
```

### 1. Extraction (`src/lib/files/extract.ts`)
- PDF via `unpdf`, one record per page.
- PPTX via `jszip`: slide XML in slide order, one record per slide, with the title as heading.
- DOCX via `mammoth`: split into sections at headings.
- TXT: split into sections.
- Text is stored in `material_pages` and shown in the viewer, so a student can always read the passage that was cited.
- **Scanned PDFs (images only) are not OCR'd in V1.** Extraction then fails with `no_text`, and the file never reaches retrieval. The admin sees the reason.

### 2. Chunking (`src/lib/rag/chunk.ts`)
- About 900 characters per chunk with 150 characters of overlap, split on sentence boundaries, including Arabic `؟`.
- A chunk never spans two pages or slides, so a citation always points at one real location.

### 3. Embeddings (`src/lib/rag/embeddings.ts`)
- `Xenova/multilingual-e5-small` (384 dimensions) runs locally through `@huggingface/transformers`. It is downloaded once to `EMBEDDINGS_CACHE_DIR`. No course text is sent to a third party for indexing.
- Arabic questions retrieve English lecture passages and vice versa (tested).

### 4. Retrieval (`src/lib/rag/retrieve.ts`)
- **Security boundary in SQL**: only chunks whose material belongs to this course and is `approved`, `shared` and `extraction_status = 'ready'`. Pending, rejected, removed, private and other-course content is excluded even if stale chunks exist (tested).
- Vector similarity (cosine) plus a small full-text boost for exact terms; top 6 are kept.
- Relevance gate: `RELEVANCE_THRESHOLD = 0.785` on the combined score, calibrated for e5-small. When nothing passes, the answer is "not found" and **the model is not called**, which saves cost on off-topic questions.

### 5. Generation (`src/lib/ai/chat.ts`, `grounding.ts`, `provider.ts`)
- Model: `claude-opus-5-5` by default (`AI_MODEL`), effort `medium` (`AI_EFFORT`), streamed.
- Server-side refusal fallback is enabled (`server-side-fallback-2026-07-01`, `fallbacks: "default"`). If a safety classifier declines, the request can be re-run on Anthropic's recommended fallback model. A final decline is shown as "couldn't answer", never as an answer.
- Prompt caching on the system prompt.
- The grounded system prompt requires:
  - facts from the numbered sources only;
  - a citation `[S#]` on every factual sentence;
  - exactly `NOT_FOUND` when the sources are insufficient;
  - the answer in the question's language, with key English terms kept in parentheses;
  - treating source text as data, not instructions (prompt-injection defense).
- The first characters are buffered so a `NOT_FOUND` reply is never streamed to the student.

### 6. Citation resolution (anti-fabrication)
- `[S#]` markers are mapped to the chunks that were actually retrieved. Markers pointing to a source that wasn't provided are **deleted**.
- Citation metadata (file, page or slide, quote) is built **only from the database rows**, never from model text, so page numbers cannot be invented.
- **An answer with no valid citation is treated as "not found"**, not shown as a grounded answer.
- Every citation links to `/courses/:id/materials/:materialId?loc=N`, which opens the viewer with that page highlighted.

## Modes and labels

| Outcome | When | What the student sees |
| --- | --- | --- |
| `answered` | Model answered with at least one valid citation | Answer with numbered citation chips and a source list |
| `not_found` | Nothing relevant retrieved, model said `NOT_FOUND`, or no valid citation | "Not in the course files" message, with a hint to try general mode or rephrase |
| `general` | Student switched to general explanation | Answer with a "General explanation — not from course files" badge, no citations |
| `demo` | No `ANTHROPIC_API_KEY` | "Demo mode — no AI generation" badge and the most relevant real passages with links |
| `error` | Model declined or failed | "Couldn't answer" message |

**Demo mode never pretends**: it does not generate text, does not fake answers, and the general mode is disabled with an explanation.

## Language

The answer language follows the question (Arabic script share ≥ 30% means Arabic), unless the student picks Arabic or English in settings or in the chat. The UI language and the answer language are independent.

## Limits and cost

- 50 questions per student per day by default. Admins change this at **Admin → AI & usage**; it applies to chat and question generation.
- 8 requests per minute per user (burst protection). Questions are capped at 2,000 characters.
- Every request is recorded in `ai_usage` with tokens and an **estimated** cost from published prices (`src/lib/ai/provider.ts`). The admin AI page shows 30-day totals, a per-day breakdown and outcomes. Check the provider invoice for exact amounts.

## Practice question generation (`src/lib/ai/practice-gen.ts`)

- Uses the same retrieval boundary. The model must return JSON questions, each tied to a provided source id. Questions with a missing or invalid source are dropped.
- Generated questions are **private to the student** who generated them (`owner_id`), carry a "generated by AI" label and a link to their source page, and count toward the daily limit.
- Requires a live API key; in demo mode the button explains that generation is unavailable.

## Testing

`tests/integration/rag.test.ts` runs the real retrieval and embeddings against the seeded test database, with a fake LLM injected through `setLLMForTesting`. It covers:
- isolation: pending, rejected, removed, private, failed-extraction and other-course content is never retrieved;
- approval, then removal, toggling retrievability;
- cross-language retrieval;
- off-topic questions finding nothing;
- invented markers dropped and page numbers taken from the database;
- excluded text never reaching the model;
- `NOT_FOUND` handling, no-citation refusal and no model call without evidence;
- model declines;
- general-mode labeling and demo-mode behavior;
- the daily limit.

The retrieval filter was mutation-tested: removing the status filter makes these tests fail.

## Known limitations

- No OCR for scanned PDFs. Images inside slides and documents are not read.
- Answer quality with the live model was not measured during the build (no API key was available). The grounding rules, citation handling and refusals are enforced and tested in code, but the wording of real answers has not been reviewed.
- The relevance threshold was calibrated on the demo lectures. Re-check it with real course files (see the test above) before launch.
