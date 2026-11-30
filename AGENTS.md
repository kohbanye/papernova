# PaperNova

- Keep the README short and in English. Include commands needed to get started and verify changes.
- Decode HTTP inputs in route modules and validate domain values with Zod schemas defined in the domain.
- Organize the API by bounded context under `apps/api/src/modules`. Keep domain models independent of Hono, Cloudflare, and Drizzle. Put use cases and their ports in application, D1 implementations in infrastructure, and HTTP mapping in route modules. Mount feature routers in `app.ts` with `app.route()`. Compose modules in `index.ts` and wire production adapters and request-scoped middleware in each module entry point.
- Organize Jobs by feature under `apps/jobs/src/modules`. Keep use cases and their ports in `application`, external service and D1 adapters in `infrastructure`, and scheduled event handling in `triggers`. Wire production dependencies in each module entry point. Keep domain models under `packages/domain`.
- Before submitting changes, run lint, formatting checks, type checks, unit tests, and the build.
