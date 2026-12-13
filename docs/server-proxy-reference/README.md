# Server proxy (reference only — not used by the GitHub Pages build)

The static GitHub Pages export has no server, so `src/app/api/ai/*` route
handlers and `src/lib/ai/server/*` cannot run there (Next.js static exports
only support prerendered GET handlers). The deployed app calls providers
directly from the browser instead (see `src/lib/ai/client.ts`).

These files are kept for anyone self-hosting with `next start`: restore
`src/lib/ai/server/` and `src/app/api/ai/` and switch `src/lib/ai/client.ts`
back to `DefaultChatTransport` + `fetch('/api/ai/...')`.
