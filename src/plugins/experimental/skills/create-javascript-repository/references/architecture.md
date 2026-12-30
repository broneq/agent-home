# Architecture

`architecture.mjs` is the one list of units and domains. The rules are generated from it.

## Units

A **unit** is an application (`apps/<name>`) or a package (`packages/<name>`). A repository without a workspace has one unit, `"."`. Each has a layout: `backend`, `frontend` or `flat`.

- `dependsOn` names the packages a unit may import. An application never imports an application.
- `dataModules` names the modules that reach stored data: the database driver, the ORM, `node:fs`; on a frontend, the HTTP client. A name covers its subpaths. A `flat` unit has no layers, so there it is `[]`.
- `externals` limits a package to the listed modules. Set it for a package that several runtimes load, such as `packages/contract`.

A new package needs one of three reasons: a unit must not get its dependencies, two applications run the code, or it is an engine that runs on its own. Tidiness is not a reason. Packages export TypeScript source through `exports`, with no build; a library that is published to a registry needs one.

Full-stack is `apps/api`, `apps/web` and `packages/contract` with the shared schemas and types. A Next.js application without a separate backend is only `apps/web`.

## Backend

```text
apps/api/src/
  app.ts                       composes the application from the facades
  main.ts                      starts it; tests import app.ts
  shared/                      operating system, framework glue; knows no domain
  domains/<domain>/
    facade.ts                  the contract: own types, own functions
    testing/                   builders and fakes for tests, see testing.md
    slices/<concept>/
      entry.ts                 named re-exports for the facade and the sibling slices
      commands/                CLI input
      http/                    HTTP input
      jobs/                    queue and schedule input
      use-cases/               one operation per file: add-product-to-wishlist.ts
      model/                   types and pure rules
      store/                   the only place that reaches stored data
      render/                  CLI output
```

- `commands/`, `http/` and `jobs/` check the input, call one use case and turn the result into an answer.
- Only a use case calls another domain, through its facade.
- A slice is a concept (`invoice`), never an operation (`pay-invoice`).
- A folder appears with its first file.
- A facade cannot hand out an inside function as it is. For routes it declares a function, such as `createLoanRoutes(): Hono`.
- `shared/` opens the database connection. The tables come from migrations in `<unit>/migrations/`, applied before the application starts, so no domain needs a use case only to create its tables.

## Frontend

```text
apps/web/src/
  app/                         routes of the framework; import only public.ts
  shared/                      design system, clients; knows no domain
  domains/<domain>/
    public.ts                  named re-exports, the only entry
    pages/                     compose a screen, with the interactive parts that need hooks
    hooks/                     state; the only bridge from components to data
    components/                get everything as props
    data/                      calls to the server, server actions included
    testing/                   Page Objects and fakes for tests
```

A domain has the same name as on the backend, and `dependsOn` gives its direction here too. Its layers are directly in its folder, with no `slices/` level. A screen that joins several domains is composed in `app/`, or is a domain of its own that depends on them.

## Flat

One `src/` with no inner boundaries. The limits, the naming rules and the graph rules still apply. When a second area appears, change the layout and add the domains.
