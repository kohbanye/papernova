# PaperNova

Discover recent research relevant to you.

## Local development

With Node.js 24:

```sh
npm ci
npm run db:migrate:local
npm run dev
```

Open http://localhost:5173. To populate Latest, run `npm run dev:ingestion` in another terminal, then run `curl --fail-with-body http://localhost:8788/__scheduled` and reload the page.

## Ingestion

Apply D1 migrations before deploying the Ingestion Worker. Cron Triggers run incremental arXiv ingestion every 30 minutes and reserve a separate slot for a daily seven-day rescan. Workers Logs report progress and failures.

## Checks

Run `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test`, and `npm run build`. Use `npm run format` to apply formatting.
