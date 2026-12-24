# A second address for PAPYRUS

`worker.mjs` is a small Cloudflare Worker that passes each request to the live site and stores nothing. It is for internet connections where `*.vercel.app` doesn't open. It needs one setting, `SITE`, the address of the live site.

Sign-in attempts through it share one rate limit, because the site sees the Worker's address and not the visitor's. Links in emails still use the main address. A domain of our own replaces it.
