# Stacks

Notes for the stacks that need more than the template. For another framework, read its current documentation and keep the same layers.

## Node server

- `app.ts` mounts the routes that the facades create, and `main.ts` listens. A facade names types of the HTTP framework only for this.
- `dataModules`: the driver or the ORM, plus `node:fs`.

## React

- Dev dependencies: `eslint-plugin-react-hooks` in the root; `jsdom`, `@testing-library/react` and the React types in the unit.
- Add to `eslint.config.mjs`, for the files of the unit: `extends: [reactHooks.configs.flat.recommended]`.
- A component test starts with `// @vitest-environment jsdom`.
- The API client reaches the components through a React context, so that a test passes a fake.
- `tsconfig.json` of the unit: `"module": "esnext"`, `"moduleResolution": "bundler"`, `"jsx": "react-jsx"`, and the `dom` libraries.

## Next.js

- React as above, plus `@next/eslint-plugin-next` with `extends: [next.configs["core-web-vitals"]]` and `settings: { next: { rootDir: "apps/web" } }`.
- Routes are in `src/app/`. A page file only re-exports a page from the `public.ts` of a domain, or composes several.
- `agentRules: false` in `next.config.ts`: otherwise `next dev` writes a second `AGENTS.md` into the unit. The root `AGENTS.md` then points at `node_modules/next/dist/docs/`, because the version may be newer than what the agent knows.
- `.gitignore`: `.next/`, `next-env.d.ts`, `*.tsbuildinfo`.
- Without a separate backend, server code that owns data goes to `data/`, and the driver to `dataModules`.
