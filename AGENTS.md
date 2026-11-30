# PaperNova

- Keep the README short and in English. Include commands needed to get started and verify changes.
- Decode HTTP inputs in route modules and validate domain values with Zod schemas defined in the domain.
- Organize the API by bounded context under `apps/api/src/modules`. Keep domain models independent of Hono, Cloudflare, and Drizzle. Put use cases and their ports in application, D1 implementations in infrastructure, and HTTP mapping in route modules. Mount feature routers in `app.ts` with `app.route()`. Compose modules in `index.ts` and wire production adapters and request-scoped middleware in each module entry point.
- Organize Jobs by feature under `apps/jobs/src/modules`. Keep use cases and their ports in `application`, external service and D1 adapters in `infrastructure`, and scheduled event handling in `triggers`. Wire production dependencies in each module entry point. Keep domain models under `packages/domain`.
- Before submitting changes, run lint, formatting checks, type checks, unit tests, and the build.

## Design for planned extensions

- Name modules, use cases, and Workers after the responsibility they own. Use `paper-ingestion` for a workflow that will ingest preprints and published papers, and `papernova-jobs` for a Worker that hosts multiple background jobs. Split Workers when they need independent deployment, scaling, or operational isolation.
- When a second provider or trigger is on the roadmap, check where it would fit before writing the first. Adding a paper source should usually mean adding an adapter and wiring it in. Keep provider formats, identifier parsing, and rate limits in provider-specific code. Keep the workflow reusable from Cron, a Queue, or an API-triggered job.
- Share business rules and models by context in `packages/domain` and boundary schemas in `packages/contract`. Extract infrastructure to a shared package when multiple apps need the same adapter and behavior.
- Choose the smallest design that supports the planned extension. Add abstractions where a concrete variation calls for them and keep unused extension points out of the code.
