# Official academic data

UNYDE never invents official university information. Study plans, courses and
prerequisites become "verified" only by importing a file that names its
official source.

1. Copy `official-plan.template.json` to a new file, e.g. `business-administration-2025.json`.
2. Fill it in from the official study plan document and replace every `REPLACE-ME`.
   - `source.note` is required: the document title, the office that issued it, and how you obtained it.
   - `prerequisites` is a list of groups. **Every** group must be met; inside a group, `min` (default 1) of `anyOf` is enough.
     - "A and B" → `[{ "anyOf": ["A"] }, { "anyOf": ["B"] }]`
     - "A or B"  → `[{ "anyOf": ["A", "B"] }]`
   - `corequisites` has the same shape. These courses are shown as "take together with"; they never lock a course.
3. Check it (this changes nothing): `npm run data:import -- data/business-administration-2025.json`
4. Import it: `npm run data:import -- data/business-administration-2025.json --apply`
5. When every specialization has an official plan, remove the demo data:
   `npm run data:remove-demo` (check), then `npm run data:remove-demo -- --apply`.

The import is all or nothing. Plans are never overwritten: a changed plan is imported with a new `version`.
Students already on an older plan keep it, and new students get the new one. Each import is recorded in the admin audit log
with its source note and the file's SHA-256.

With Docker: `docker compose --env-file .env.production run --rm -v "$PWD/data:/app/data:ro" --entrypoint npm app run data:import -- data/FILE.json`
