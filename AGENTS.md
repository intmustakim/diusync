<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# DIUSync API & Parser Synchronization Rule

Whenever any routine parser, script, utility, or CLI configuration is created or updated in `parser_engine/`:
You MUST ALWAYS simultaneously replicate and keep the exact same files updated in `diusync_api/`:
- `parser_engine/departments/...` <-> `diusync_api/departments/...`
- `parser_engine/cli.py` <-> `diusync_api/cli.py`
- Any dependencies in `requirements.txt` / `pyproject.toml`

The `diusync_api/` folder is deployed to the Render / FastAPI backend in production, while `parser_engine/` is used for local Python execution in development. Both must always be kept 100% in sync automatically.

# Mandatory Pre-Build & Pre-Push Verification Rule

Before pushing any code to GitHub or completing any build task:
1. ALWAYS run `npx tsc --noEmit` across the entire project to verify that:
   - There are zero missing imports (e.g. Lucide icons or component tags like `<Building2 />`).
   - There are zero undefined identifiers, missing types, or broken references.
   - All pages and components compile cleanly without runtime ReferenceErrors.
2. ALWAYS ensure `next.config.ts` enforces `typescript: { ignoreBuildErrors: false }` so that TypeScript validation is never silently ignored during Next.js builds.
3. ALWAYS run a full `npm run build` and confirm exit code 0 before committing and pushing to GitHub.
