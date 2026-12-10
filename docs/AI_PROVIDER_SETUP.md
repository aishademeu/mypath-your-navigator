# AI provider setup

MyPath's AI Mentor calls a server-only provider through `src/lib/ai-engine.server.ts`. The provider key must never be exposed to browser code.

## Supported providers

The server currently checks providers in this order:

1. `GEMINI_API_KEY` — Google Gemini 2.5 Flash
2. `OPENAI_API_KEY` — OpenAI chat completions using `gpt-4o-mini`
3. `LOVABLE_API_KEY` — Lovable AI Gateway using `google/gemini-2.5-flash`

If none is configured, or a provider request fails, Mentor uses the deterministic contextual fallback. The fallback is not a live generative AI model.

## Configure safely

1. The provider account and any billing agreement should be managed by the project owner or a parent/guardian where required by the provider's age rules.
2. Create the provider key in the provider's official dashboard.
3. In Vercel → MyPath → Settings → Environment Variables, add exactly one of the keys above.
4. Set the variable type to **Sensitive/Secret** and select **Preview** first. Add **Production** only after the Preview flow has been verified and the project owner approves the production release.
5. Redeploy the Preview deployment so the server runtime receives the variable.
6. Send a test Mentor message and verify server logs show a successful provider response without logging the key or prompt secrets.

Never paste provider keys into ChatGPT, GitHub source files, browser-visible `VITE_*` variables, screenshots, or public issue comments. Do not commit a local `.env` file.

## Current state

No provider key is currently configured for MyPath. The integration is present, but provider-backed responses remain unavailable until the project owner configures a key. Do not create an empty placeholder secret; it would make configuration look complete while requests still fail.
