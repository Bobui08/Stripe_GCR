# Feature Module Template

Use this structure whenever you add a new business feature.

```text
src/features/example/
  actions/
    create-example.action.ts
    update-example.action.ts
  components/
    example-form.tsx
    example-list.tsx
  hooks/
  schemas/
    example.schema.ts
  server/
    example.policy.ts
    example.repository.ts
    example.service.ts
  types/
    example.type.ts
  index.ts
```

## Rules

### `actions/`

- thin orchestration only
- parse input
- call auth check
- call service
- revalidate cache / redirect when needed

### `server/repository.ts`

- only persistence logic
- no UI logic
- no redirects
- no form concerns

### `server/service.ts`

- business workflows
- cross-step rules
- transaction orchestration if needed
- combines repository calls

### `server/policy.ts`

- central place for authorization checks
- avoids scattering permission logic across pages and actions

### `schemas/`

- Zod schemas for form input, params, filters, webhook payloads, DTO parsing

### `components/`

- feature-specific UI only
- if the component is generic enough for many features, move it to `src/components`

## Golden Rule

Pages, route handlers, and actions should read like orchestration.
If a file starts mixing validation, SQL/ORM, permissions, and business branching together, move that logic back into the feature module.
