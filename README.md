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

## Jobs

Both Workers use `cf` and share local D1 state in `.cloudflare/state`. Before deploying, set the D1 ID in both Worker configs and apply the migrations to that database. Cron Triggers run incremental arXiv ingestion every 30 minutes and reserve a separate slot for a daily seven-day rescan. Workers Logs report progress and failures.

## Checks

Run `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test`, and `npm run build`. Use `npm run format` to apply formatting.
