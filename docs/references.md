# Reference Sources

These sources were used to shape the base architecture direction.

## Official Next.js Docs

### 1. Next.js Docs

Link: https://nextjs.org/docs

What we keep:

- Next.js is a fullstack framework, so one codebase for frontend and backend is a first-class model
- App Router is the default foundation

### 2. Server and Client Components

Link: https://nextjs.org/docs/app/building-your-application/rendering/server-components

What we keep:

- pages and layouts should stay server-first by default
- client components are opt-in only where interactivity is required

### 3. Server Actions and Mutations

Link: https://nextjs.org/docs/app/building-your-application/data-fetching/server-actions-and-mutations

What we keep:

- same-app mutations can stay close to the UI without needing a separate REST layer
- actions should still stay thin and call service code

### 4. Route Groups

Link: https://nextjs.org/docs/app/building-your-application/routing/route-groups

What we keep:

- route groups are useful for splitting public, auth, and dashboard areas cleanly

## GitHub Starters / Senior-Style Repos

### 1. `nextjs/saas-starter`

Link: https://github.com/nextjs/saas-starter

Patterns taken:

- production-oriented Next.js fullstack starter
- good example of keeping app concerns and product concerns separated
- useful direction for auth, billing, and SaaS conventions

### 2. `Blazity/next-enterprise`

Link: https://github.com/Blazity/next-enterprise

Patterns taken:

- production-ready project conventions
- clean repo organization
- good inspiration for standards, testing, and maintainability

### 3. `t3-oss/create-t3-app`

Link: https://github.com/t3-oss/create-t3-app

Patterns taken:

- clear separation for server concerns such as database and auth
- strong TypeScript-first developer experience
- practical fullstack boundaries instead of pushing everything into route files

### 4. `mickasmt/next-saas-stripe-starter`

Link: https://github.com/mickasmt/next-saas-stripe-starter

Patterns taken:

- realistic SaaS folder organization
- good example of combining Next.js, auth, Stripe, Prisma, and server actions
- confirms that feature growth quickly needs stronger separation than only `app/` + `lib/`

## What we intentionally do not copy blindly

- very opinionated tool choices that lock the architecture too early
- dumping all shared logic into a generic `lib` folder
- putting product workflows directly into pages or route handlers
- overengineering into microservices too soon

The chosen base is meant to take the strongest patterns from these references while keeping the codebase simple enough for a real product team.
