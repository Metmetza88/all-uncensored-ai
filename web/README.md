# WORAMET AI CENTER 0.2.0 — Standard + Local AI

Independent Thai web adaptation. Original uai CLI, installers, model catalog, and MIT copyright (../LICENSE) remain untouched. Demo is not real AI. Model license and capabilities are separate; "Uncensored" is a user-selected model label, not a guarantee of unrestricted or accurate answers. Both real modes use a shared safe-use system prompt. No browser-side gateway tokens, model installation, public Ollama ports, payment, account database or chat persistence.

## Run on your computer (Windows/macOS/Linux)
1. Install Node.js 22 and Ollama from their official sites. Open Ollama and install two distinct licensed text models appropriate for your hardware. Use `ollama list` to see installed models. Review each model's license and choose an original model for Standard and your approved local model for Local.
2. From the repository's `web/` directory run `npm run setup:local`. The setup reads the real local Ollama model list, asks which two models to use, and creates an ignored `.env.local` with two generated access codes. It never overwrites an existing file or automatically downloads models. Keep this file private; read your code locally. For an existing file, set AI_STANDARD_MODEL and AI_LOCAL_MODEL and generate separate random codes of at least 24 characters; never send them to ChatGPT or GitHub.
3. Run `npm run local`, then open http://127.0.0.1:8787 on the same computer. Use Standard with a member or owner code; use Local only with the owner code. Demo needs no code. Click "ทดสอบ AI จริง" to send a fixed benign prompt and confirm an actual nonempty completed model response.
4. In a second terminal in web/, run `npm run check:local`. It checks Ollama /api/tags, installed models, access denial, member isolation, and actual responses from both models. It does not print credentials or conversations. If it fails, check Ollama, model names and configuration. No raw Ollama port or web app port needs to be exposed to the Internet. Do not change the local bind address.

## Hosted preview / Vercel
Root Directory: web, Other framework, output public, build npm run build. Demo remains available with no configuration. Hosted standard and local routes use separate authenticated HTTPS gateways implementing Ollama POST /api/chat. Configure environment variables directly in the Vercel UI, not in this repository:
- AI_OWNER_CODE: random 24+ character secret (owner can use both modes)
- AI_MEMBER_CODE: separate optional 24+ character secret (standard only)
- AI_STANDARD_MODEL / AI_LOCAL_MODEL: exact approved installed model identifiers
- AI_STANDARD_GATEWAY_URL / AI_LOCAL_GATEWAY_URL: separate authenticated HTTPS endpoints ending in /api/chat
- AI_STANDARD_GATEWAY_TOKEN / AI_LOCAL_GATEWAY_TOKEN: separate service credentials
Legacy AI_ACCESS_CODE and AI_MODEL_FAST / AI_GATEWAY_URL / AI_GATEWAY_TOKEN are accepted for Standard if the code is at least 24 characters. No automatic fallback to another route. Without a configured gateway, the corresponding mode is disabled. Do not use a public unauthenticated tunnel or expose Ollama directly. The local server binds to loopback only; it is not a hosted gateway. A separate secured gateway is required for private remote access, and is not provisioned by this PR.

## Security / tests
Run `npm test`: configuration, role isolation, validation, real HTTP integration using an Ollama-compatible test fixture, and separate hosted route tests. Fixture tests do not prove model inference. The local smoke script checks real inference on the owner's hardware. Server-side allowlisted models; no client-provided endpoints, no fallback, bounded input/output and local process request limits. Codes are shared role credentials, not individual accounts. In-memory limits are not durable or distributed. For multi-user production, require user authentication, authorization, durable quotas, abuse prevention, gateway limits, privacy notices, monitoring, license review, and verified live inference. Do not promote the demo until these gates pass.
