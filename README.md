# Viralytics website

Next.js 16 (App Router, Cache Components) · TypeScript · Tailwind CSS 4 · Motion · Lucide · Simple Icons.

## Run

```bash
npm install
npm run dev      # http://localhost:3000
npm run build && npm start
```

## Where to edit

| What | File |
| --- | --- |
| Links, email, founders, clipper count, policy date | `src/lib/site.ts` |
| Campaign models (reposting / creative / end-to-end) | `src/content/campaigns.ts` |
| Case studies (set `published: false` to hide one) | `src/content/caseStudies.ts` |
| Home FAQ | `src/content/faq.ts` |
| Docs articles | `src/content/docs.tsx` |
| Audiences, process steps | `src/content/audiences.ts`, `src/content/process.ts` |
| Colours, fonts, animations | `src/app/globals.css` |

## Live data

- **Discord counts** (`src/lib/discord.ts`) come from the public invite API, cached for minutes. If Discord is unreachable the site falls back to "1,000+".
- **System status** (`/status`, `src/lib/status.ts`) runs real server-side checks of Cal.com, the Discord invite and FormSubmit.
- **`/api/health`** returns a JSON health response for uptime monitors.

## Forms

Inquiry and support forms post to FormSubmit (`https://formsubmit.co/ajax/<email>`), which emails the inbox in `site.ts`.
FormSubmit asks the inbox owner to confirm the first submission from a new domain. Until that's confirmed, or if the
request fails, the form shows an error with a pre-filled email link — it never shows a fake success message.

## Legal pages

`/privacy`, `/terms`, `/cookies`, `/data-deletion`, `/security` and `/trust` are written from how the site actually works
(first-party visit stats with one `vx_b` cookie, FormSubmit, Cal.com, Discord, Gmail). Have them reviewed by a lawyer for your jurisdiction before
relying on them.

