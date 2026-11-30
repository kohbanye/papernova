# PaperNova

- Keep the README short and in English. Include commands needed to get started and verify changes.
- Use arrow functions in TypeScript, including React components and Worker handlers.
- Declare TypeScript types with `type`. Decode HTTP inputs in route modules and validate domain values with Zod schemas defined in the domain.
- Organize the API by bounded context under `apps/api/src/modules`. Keep domain models independent of Hono, Cloudflare, and Drizzle. Put use cases and their ports in application, D1 implementations in infrastructure, and HTTP mapping in route modules. Mount feature routers in `app.ts` with `app.route()`. Wire production adapters in `index.ts` and pass request-scoped dependencies through typed Hono middleware.
- Before submitting changes, run lint, formatting checks, type checks, and the build.
