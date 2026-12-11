# WORAMET AI CENTER — Thai preview
Separate web app; the upstream uai CLI, model catalog, installers and MIT copyright remain untouched. This is an independent adaptation of 51bodila/all-uncensored-ai (see ../LICENSE). Demo responses are clearly labeled placeholders and never call AI. Live mode is owner-only and disabled unless configured. It is text-only; no image upload or generation, payment, account system or persistent chat storage.

## Preview
From web/: npm test; then serve public/ with python -m http.server 8000 --directory public for a local demo. For Vercel import this repo with Root Directory web, framework Other, output public, build npm run build. Test preview before releasing. Node 22+.

## Real chat (private owner testing only)
Use an authenticated HTTPS gateway implementing Ollama POST /api/chat. Keep Ollama itself on loopback; do NOT publish port 11434. Configure Vercel preview environment variables directly in the project UI:
- AI_GATEWAY_URL: full HTTPS URL ending in /api/chat
- AI_GATEWAY_TOKEN: service credential for gateway
- AI_ACCESS_CODE: randomly generated access code (at least 16 characters), shared only with authorized owner
- AI_MODEL_FAST and/or AI_MODEL_SMART: exact installed model identifiers, choose licensed original models appropriate for Thai text
No credentials belong in GitHub or browser storage. The access code is typed in the page and used only for requests; gateway token stays server-side. Configured does not prove connectivity. Verify model output with a benign Thai prompt and check invalid access gives 401. Gateway must enforce its own durable rate limits, request size, timeout, authentication, quota and safe-use policy; the demo code is not a multi-user production security system. Public production additionally requires user auth, abuse controls, privacy/retention notices, model license review, cost limits, monitoring, and smoke tests. No paid infrastructure or DNS changes are included.
