# PaperNova

Discover recent research relevant to you.

## Local development

With Node.js 24:

```sh
npm ci
npm run db:migrate:local
npm run dev
```

Open http://localhost:5173. To populate Latest, run `npm run dev:jobs` in another terminal, then run `curl --fail-with-body 'http://localhost:8788/cdn-cgi/local/scheduled?format=json&cron=*/30+*+*+*+*'` and reload the page.

Set `OPENALEX_API_KEY` in `apps/jobs/.dev.vars` to run OpenAlex enrichment locally.

For local email sign-in, put a random `BETTER_AUTH_SECRET` (at least 32 characters) in `apps/api/.dev.vars`. For Google, also set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` and register `http://localhost:5173/api/auth/callback/google` as a redirect URI.

## Checks

Run `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test`, and `npm run build`. Use `npm run format` to apply formatting.

## Deploy

GitHub Actions applies Terraform and deploys both Workers after CI passes on `main`. Create a private R2 bucket for state and a bucket-scoped Object Read & Write token. Set GitHub variables `CLOUDFLARE_ACCOUNT_ID` and `TF_STATE_BUCKET`, plus secrets `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, and `CLOUDFLARE_API_TOKEN` (D1 and Workers Scripts edit permissions). Disable Cloudflare Git builds for both Workers.

For production auth, set the GitHub variable `BETTER_AUTH_URL` to the public HTTPS origin and add the three auth values above as GitHub Secrets. Register `/api/auth/callback/google` on that origin in Google Cloud.
