# Next.js Fullstack Architecture

## 1. Goal

Build a single Next.js codebase that handles both frontend and backend without becoming a "god folder" project after a few months.

The architecture should be:

- clean enough for onboarding
- clear enough for code reviews
- strict enough to avoid logic leaking into pages
- flexible enough to scale feature by feature

## 2. Architecture Style

Chosen style: `modular monolith`.

Why this direction:

- one deployable unit is faster for early and mid-stage product development
- Next.js App Router already gives us a strong fullstack boundary
- feature modules let us grow by domain instead of by technical folder sprawl
- if the app grows large later, features can be extracted more safely because boundaries already exist

This is not full clean architecture with too many abstract layers.
This is a practical version for product teams:

- thin transport layer
- explicit business layer
- isolated data access
- shared infrastructure kept separate from feature code

## 3. Core Principles

### 3.1 `src/app` is transport, not business logic

`src/app` should only contain:

- routing
- layouts
- pages
- route handlers
- loading / error / not-found UI
- provider composition

It should not contain:

- raw database queries
- complex permission rules
- business workflows
- validation rules mixed directly into page files

### 3.2 Server first by default

Use Server Components by default. Only mark components with `"use client"` when needed for:

- browser APIs
- interactive state
- event handlers
- client-only libraries

This keeps bundle size smaller and server data access simpler.

### 3.3 Mutations have two clear paths

Use `Server Actions` when:

- the mutation comes from the same web app
- the action is tied closely to a form or button flow
- we want simple end-to-end type flow without adding API boilerplate

Use `Route Handlers` when:

- the caller is external
- we need a public/internal HTTP API
- we handle webhooks like Stripe
- we need streaming, custom HTTP control, or machine-to-machine integration

### 3.4 Business logic belongs to features

Each business domain lives in `src/features/<feature-name>`.

Examples:

- `auth`
- `users`
- `billing`
- `workspaces`
- `notifications`

Each feature owns its own:

- UI components specific to that feature
- schemas
- actions
- service layer
- repository layer
- feature-specific types

### 3.5 Shared server infrastructure is horizontal

Put cross-cutting server concerns in `src/server`, for example:

- database client
- auth/session helpers
- permissions
- cache helpers
- logging
- env parsing
- shared server errors

This avoids a giant `lib` dump folder.

### 3.6 Validate all input boundaries

All input crossing a boundary should be validated with Zod or an equivalent schema layer:

- form input
- search params
- route params
- webhook payloads
- API request bodies

Validation should happen before the service layer executes business rules.

## 4. Proposed Folder Structure

```text
src/
  app/
    (public)/
    (auth)/
    (dashboard)/
    api/
    layout.tsx
    global-error.tsx
    not-found.tsx
    providers.tsx
  components/
    ui/
    common/
  features/
    auth/
      actions/
      components/
      hooks/
      schemas/
      server/
        auth.policy.ts
        auth.repository.ts
        auth.service.ts
      types/
      index.ts
    billing/
      actions/
      components/
      schemas/
      server/
        billing.repository.ts
        billing.service.ts
      types/
      index.ts
  server/
    auth/
    cache/
    db/
    env/
    errors/
    logger/
    permissions/
  shared/
    constants/
    types/
    utils/
    validations/
prisma/
tests/
  unit/
  integration/
  e2e/
```

## 5. Layer Responsibilities

### 5.1 `app`

Responsibilities:

- decide route structure
- call feature APIs/actions/services
- compose layouts and page-level data loading
- return UI or HTTP response

Rules:

- no direct ORM queries in page files
- no business rules embedded in route handlers
- pages stay readable in one screen whenever possible

### 5.2 `features`

Responsibilities:

- own business behavior by domain
- keep related UI and backend logic together
- expose a small public surface for the rest of the app

Typical structure inside a feature:

- `components/`: feature-specific UI
- `actions/`: server actions for the feature
- `schemas/`: Zod schemas, DTO parsing, form contracts
- `server/repository.ts`: persistence access
- `server/service.ts`: business workflows
- `server/policy.ts`: authorization rules if needed
- `types/`: feature-level types
- `index.ts`: safe public exports

### 5.3 `server`

Responsibilities:

- shared infrastructure used by multiple features
- app-wide server-only utilities
- reusable low-level helpers

Examples:

- `server/db/client.ts`
- `server/auth/session.ts`
- `server/env/env.ts`
- `server/errors/app-error.ts`

### 5.4 `components`

Split into:

- `components/ui`: design-system primitives such as button, input, dialog
- `components/common`: shared app-level components such as header, logo, empty-state, table shell

Rule:

- no business logic in `components/ui`

### 5.5 `shared`

Pure shared code that can be used broadly:

- utility functions
- constants
- generic types
- validation helpers that are not business-specific

Rule:

- `shared` must not depend on feature code

## 6. Dependency Rules

Recommended dependency direction:

```text
app -> features -> server/shared
components/common -> components/ui + shared
features/*/server -> server/*
shared -> nobody inside business domain
```

Rules to enforce:

1. Client components must not import `src/server/*`.
2. Page files should not talk to the database directly.
3. Route handlers should call services, not repositories directly, except for very small infrastructure endpoints like `health`.
4. Repositories handle persistence only.
5. Services handle business rules and orchestration.
6. Schemas validate data before it reaches services.

## 7. Request Flow Patterns

### 7.1 Page render flow

```text
page.tsx -> feature query/service -> repository -> database
```

Use this for server-rendered pages and dashboards.

### 7.2 Mutation via Server Action

```text
form -> action -> schema.parse -> auth check -> service -> repository -> revalidate/redirect
```

Keep actions thin. They should orchestrate, not become mini-services.

### 7.3 Public API or webhook flow

```text
route.ts -> signature/auth validation -> schema.parse -> service -> repository -> Response
```

This is the right pattern for Stripe webhooks and third-party callbacks.

## 8. Recommended Base Stack

Default recommendation for this project:

- Next.js App Router
- TypeScript strict mode
- PostgreSQL
- Prisma as default ORM for fast team onboarding
- Auth.js for authentication
- Zod for schema validation
- Tailwind CSS + shadcn/ui for UI foundation
- React Hook Form for complex forms if needed
- Vitest for unit/integration tests
- Playwright for e2e tests

Why Prisma for the base:

- fast onboarding for most teams
- mature ecosystem
- repository layer keeps ORM choice isolated enough to swap later if needed

If the project becomes heavily SQL-centric, we can move to Drizzle later without changing the high-level architecture.

## 9. Naming Conventions

- `*.schema.ts`: input/output validation
- `*.service.ts`: business logic and orchestration
- `*.repository.ts`: persistence access
- `*.policy.ts`: authorization rules
- `*.action.ts`: server actions
- `*.query.ts`: read models or query helpers if needed
- `index.ts`: controlled public exports

Recommended style:

- feature names use singular or stable domain language, not random UI labels
- files are named by responsibility, not by vague words like `helper` or `utils2`
- prefer small public APIs from each feature

## 10. Anti-Patterns To Avoid

- one giant `lib/` folder for everything
- calling Prisma directly from `page.tsx`
- putting validation, auth, DB, and redirect logic all in one file
- mixing feature logic across unrelated folders
- overusing client components
- exposing raw database models directly to all UI layers

## 11. First Features To Build Next

Recommended order:

1. `server/env`, `server/db`, `server/auth`
2. `components/ui`, `components/common`
3. `features/auth`
4. `features/users`
5. `features/billing`
6. `app/api/webhooks/stripe`

This order sets the foundation first, then vertical slices.
