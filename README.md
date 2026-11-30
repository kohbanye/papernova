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

## Checks

Run `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test`, and `npm run build`. Use `npm run format` to apply formatting.

## Deploy

GitHub Actions deploys both Workers after CI passes on `main`. Set the GitHub variable `CLOUDFLARE_ACCOUNT_ID` and secret `CLOUDFLARE_API_TOKEN` with D1 and Workers Scripts edit permissions. Disable Cloudflare Git builds for these Workers to give GitHub Actions sole control of production deployments.
