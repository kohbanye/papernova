# PaperNova

- Keep the README short and in English.
- Organize API and Jobs by feature. Keep use cases and ports in `application`, adapters in `infrastructure`, and HTTP or Cron entry points in `http` or `triggers`. Wire dependencies in `module.ts` and mount Hono feature routers with `app.route()`.
- Put shared models and Zod business rules in `packages/domain` and boundary schemas in `packages/contract`. Parse incoming data at the boundary. Share infrastructure when apps need the same adapter behavior.
- Name modules and Workers for their responsibility. Plan for the next known source or trigger with the smallest useful design. Share workflows with the same responsibility through one use case. Inject adapters for differences in providers, persistence, or pagination, and reuse the use case across triggers. Split Workers when they need to be operated independently.
- Avoid React effects for fetching, derived state, and user actions. Use `useEffect` only when external synchronization requires it.
- Before submitting, run lint, format checks, type checks, tests, and the build.
