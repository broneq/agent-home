/**
 * Planted violations. Each entry has an offence that its rule must report and a twin that it must
 * allow. The tree uses its own architecture, so a change to architecture.mjs breaks no canary.
 */

export const CANARY_ARCHITECTURE = {
  standard: 2,
  units: {
    "apps/api": {
      layout: "backend",
      dependsOn: ["packages/contract"],
      dataModules: ["node:fs"],
    },
    "apps/web": {
      layout: "frontend",
      dependsOn: ["packages/contract"],
      dataModules: ["node:http"],
    },
    "packages/contract": {
      layout: "flat",
      dependsOn: [],
      dataModules: [],
      externals: ["node:url"],
    },
  },
  domains: {
    billing: { dependsOn: ["people"], owns: ["invoices"] },
    people: { dependsOn: [], owns: ["users"] },
  },
};

const API = "apps/api/src";
const WEB = "apps/web/src";
const BILLING = `${API}/domains/billing`;
const INVOICE = `${BILLING}/slices/invoice`;
const PEOPLE = `${API}/domains/people`;

const VALUE = "export const value = 1;\n";

/** The files that the planted imports resolve to. */
export const TARGETS = {
  "packages/contract/src/index.ts": VALUE,
  [`${API}/shared/clock.ts`]: VALUE,
  [`${BILLING}/facade.ts`]: VALUE,
  [`${BILLING}/slices/refund/entry.ts`]: VALUE,
  [`${INVOICE}/entry.ts`]: `
export interface InvoiceRow { id: string; secret: string; lines: { sku: string; cost: number }[] }
export declare function readInvoice(id: string): Promise<InvoiceRow>;
`,
  [`${INVOICE}/http/invoice-routes.ts`]: VALUE,
  [`${INVOICE}/use-cases/send-invoice.ts`]: VALUE,
  [`${INVOICE}/store/invoices.ts`]: VALUE,
  [`${INVOICE}/model/invoice.ts`]: VALUE,
  [`${BILLING}/slices/refund/store/refunds.ts`]: VALUE,
  [`${BILLING}/slices/refund/use-cases/refund-invoice.ts`]: VALUE,
  [`${BILLING}/testing/invoice-builder.ts`]: VALUE,
  [`${PEOPLE}/testing/user-builder.ts`]: VALUE,
  [`${PEOPLE}/slices/user/store/users.ts`]: VALUE,
  [`${PEOPLE}/facade.ts`]: VALUE,
  [`${PEOPLE}/slices/user/entry.ts`]: VALUE,
  [`${WEB}/shared/button.ts`]: VALUE,
  [`${WEB}/domains/billing/public.ts`]: VALUE,
  [`${WEB}/domains/billing/data/invoices.ts`]: VALUE,
  [`${WEB}/domains/billing/components/invoice-row.ts`]: VALUE,
  [`${WEB}/domains/people/public.ts`]: VALUE,
  [`${WEB}/domains/people/data/users.ts`]: VALUE,
};

const DEPENDENCIES = "boundaries/dependencies";

/** An import that the rule reports, and the import to write instead. */
function importCanary(title, path, offence, allowed) {
  return {
    title,
    rule: DEPENDENCIES,
    path,
    code: `import "${offence}";\n`,
    allowed: { code: `import "${allowed}";\n` },
  };
}

const BOUNDARY_CANARIES = [
  importCanary(
    "the root enters a domain through its facade",
    `${API}/main.ts`,
    "./domains/billing/slices/invoice/entry.ts",
    "./domains/billing/facade.ts",
  ),
  importCanary(
    "a facade uses only the entry of a slice",
    `${BILLING}/facade.ts`,
    "./slices/invoice/use-cases/send-invoice.ts",
    "./slices/invoice/entry.ts",
  ),
  importCanary(
    "a domain enters another domain through its facade",
    `${INVOICE}/use-cases/pay-invoice.ts`,
    "../../../../people/slices/user/entry.ts",
    "../../../../people/facade.ts",
  ),
  {
    title: "a domain imports only the domains it depends on",
    rule: DEPENDENCIES,
    path: `${PEOPLE}/slices/user/use-cases/remove-user.ts`,
    code: 'import "../../../../billing/facade.ts";\n',
    allowed: {
      path: `${INVOICE}/use-cases/pay-invoice.ts`,
      code: 'import "../../../../people/facade.ts";\n',
    },
  },
  importCanary(
    "only a use case calls another domain",
    `${INVOICE}/http/pay-route.ts`,
    "../../../../people/facade.ts",
    "../use-cases/send-invoice.ts",
  ),
  importCanary(
    "a slice enters another slice through its entry",
    `${INVOICE}/use-cases/pay-invoice.ts`,
    "../../refund/store/refunds.ts",
    "../../refund/entry.ts",
  ),
  importCanary(
    "http/ reaches the store through a use case",
    `${INVOICE}/http/pay-route.ts`,
    "../store/invoices.ts",
    "../use-cases/send-invoice.ts",
  ),
  importCanary(
    "the model imports no layer",
    `${INVOICE}/model/total.ts`,
    "../store/invoices.ts",
    "./invoice.ts",
  ),
  importCanary(
    "an entry does not show the store",
    // The facade canaries read the types of invoice/entry.ts, so nothing is planted there.
    `${BILLING}/slices/refund/entry.ts`,
    "./store/refunds.ts",
    "./use-cases/refund-invoice.ts",
  ),
  importCanary(
    "shared/ knows no domain",
    `${API}/shared/report.ts`,
    "../domains/billing/facade.ts",
    "./clock.ts",
  ),
  {
    title: "a data module is only for the store",
    rule: DEPENDENCIES,
    path: `${INVOICE}/use-cases/pay-invoice.ts`,
    code: 'import "node:fs";\n',
    allowed: { path: `${INVOICE}/store/files.ts` },
  },
  importCanary(
    "a frontend domain enters another domain through public.ts",
    `${WEB}/domains/billing/pages/invoice-page.ts`,
    "../../people/data/users.ts",
    "../../people/public.ts",
  ),
  importCanary(
    "a component gets its data as props",
    `${WEB}/domains/billing/components/invoice-list.ts`,
    "../data/invoices.ts",
    "./invoice-row.ts",
  ),
  {
    title: "a frontend domain imports only the domains it depends on",
    rule: DEPENDENCIES,
    path: `${WEB}/domains/people/pages/user-page.ts`,
    code: 'import "../../billing/public.ts";\n',
    allowed: { code: 'import "../data/users.ts";\n' },
  },
  importCanary(
    "an application does not import an application",
    `${WEB}/main.ts`,
    "../../api/src/shared/clock.ts",
    "../../../packages/contract/src/index.ts",
  ),
  {
    title: "each layer imports a package that its unit depends on",
    rule: DEPENDENCIES,
    path: "packages/contract/src/schema.ts",
    code: 'import "../../../apps/api/src/shared/clock.ts";\n',
    allowed: {
      path: `${INVOICE}/http/pay-route.ts`,
      code: 'import "../../../../../../../../packages/contract/src/index.ts";\n',
    },
  },
  importCanary(
    "a package with an externals list imports only them",
    "packages/contract/src/schema.ts",
    "node:fs",
    "node:url",
  ),
  importCanary(
    "a test uses testing/ of another domain, not its inside",
    `${INVOICE}/use-cases/pay-invoice.test.ts`,
    "../../../../people/slices/user/store/users.ts",
    "../../../../people/testing/user-builder.ts",
  ),
  importCanary(
    "a test uses testing/ only of a domain that its domain depends on",
    `${PEOPLE}/slices/user/use-cases/remove-user.test.ts`,
    "../../../../billing/testing/invoice-builder.ts",
    "../../../testing/user-builder.ts",
  ),
  importCanary(
    "testing/ reaches the inside of its own domain only",
    `${BILLING}/testing/saved-invoices.ts`,
    "../../people/slices/user/store/users.ts",
    "../slices/invoice/store/invoices.ts",
  ),
  {
    title: "a test of a use case reaches no data module, testing/ does",
    rule: DEPENDENCIES,
    path: `${INVOICE}/use-cases/pay-invoice.test.ts`,
    code: 'import "node:fs";\n',
    allowed: { path: `${BILLING}/testing/saved-invoices.ts` },
  },
  {
    title: "a file outside every unit is unknown",
    rule: "boundaries/no-unknown-dependencies",
    path: `${API}/main.ts`,
    code: 'import "../../../loose/file.ts";\n',
    allowed: { code: 'import "./shared/clock.ts";\n' },
  },
];

const FACADE_IMPORT = 'import { readInvoice } from "./slices/invoice/entry.ts";\n';
const FACADE_TYPES = `
export interface Line { sku: string }
export interface Invoice { id: string; lines: Line[] }
`;

function facadeCanary(title, code) {
  return {
    title,
    rule: "local/facade-contract",
    path: `${BILLING}/facade.ts`,
    code,
    allowed: {
      code: `${FACADE_IMPORT}${FACADE_TYPES}
export async function getInvoice(id: string): Promise<Invoice> {
  const row = await readInvoice(id);
  return { id: row.id, lines: row.lines.map(({ sku }) => ({ sku })) };
}
`,
    },
  };
}

const FACADE_CANARIES = [
  facadeCanary("a re-export", 'export { readInvoice } from "./slices/invoice/entry.ts";\n'),
  facadeCanary("a re-export of an import", `${FACADE_IMPORT}export { readInvoice };\n`),
  facadeCanary(
    "an inside function as a value",
    `${FACADE_IMPORT}export const get = readInvoice;\n`,
  ),
  facadeCanary(
    "a type of a slice",
    'import type { InvoiceRow } from "./slices/invoice/entry.ts";\nexport type Invoice = InvoiceRow;\n',
  ),
  facadeCanary(
    "a function with no return type",
    `${FACADE_IMPORT}export function getInvoice(id: string) { return readInvoice(id); }\n`,
  ),
  facadeCanary(
    "a result with extra fields",
    `${FACADE_IMPORT}${FACADE_TYPES}export function getInvoice(id: string): Promise<Invoice> { return readInvoice(id); }\n`,
  ),
  facadeCanary(
    "a nested extra field",
    `${FACADE_IMPORT}${FACADE_TYPES}export async function getInvoice(id: string): Promise<Invoice> { const row = await readInvoice(id); return { id, lines: row.lines }; }\n`,
  ),
  facadeCanary(
    "an extra field behind a typed variable",
    `${FACADE_IMPORT}${FACADE_TYPES}export async function getInvoice(id: string): Promise<Invoice> { const invoice: Invoice = await readInvoice(id); return invoice; }\n`,
  ),
  facadeCanary(
    "an extra field from a method of a typed object",
    `${FACADE_IMPORT}${FACADE_TYPES}interface Facade { get(id: string): Promise<Invoice> }\nexport const facade: Facade = { get(id) { return readInvoice(id); } };\n`,
  ),
  facadeCanary(
    "an assertion",
    `${FACADE_IMPORT}${FACADE_TYPES}export async function getInvoice(id: string): Promise<Invoice> { return (await readInvoice(id)) as Invoice; }\n`,
  ),
];

const repeat = (count, text) => Array.from({ length: count }, (_, index) => text(index)).join("\n");

const QUALITY_CANARIES = [
  {
    title: "a comment that explains the code",
    rule: "local/comment-needs-reason",
    code: "// adds one\nexport const one = 1;\n",
    allowed: { code: "// Reason: the vendor counts\n// from one.\nexport const one = 1;\n" },
  },
  {
    title: "a comment that turns a rule off",
    rule: "local/comment-needs-reason",
    code: "/* eslint-disable */\nexport const one = 1;\n",
    allowed: { code: VALUE },
  },
  {
    title: "a vague file name",
    rule: "local/precise-name",
    path: `${API}/shared/date-utils.ts`,
    code: VALUE,
    allowed: { path: `${API}/shared/date-range.ts` },
  },
  {
    title: "a vague function name",
    rule: "local/precise-name",
    code: "export function handlePayment() {}\n",
    allowed: { code: "export function refundPayment() {}\n" },
  },
  {
    title: "a file name that is not kebab-case",
    rule: "local/precise-name",
    path: `${API}/shared/DateRange.ts`,
    code: VALUE,
    allowed: { path: `${API}/shared/date-range.ts` },
  },
  {
    title: "a use case with another name than its file",
    rule: "local/use-case-file",
    path: `${INVOICE}/use-cases/pay-invoice.ts`,
    code: "export function pay() {}\n",
    allowed: { code: "export interface Payment { id: string }\nexport function payInvoice() {}\n" },
  },
  {
    title: "a complex function",
    rule: "sonarjs/cognitive-complexity",
    code: "export function f(a: number) { if (a) { for (;;) { if (a > 1) { while (a) { if (a > 2) { a--; } } } } } }\n",
    allowed: { code: "export function f(a: number) { if (a) { a--; } }\n" },
  },
  {
    title: "code in a comment",
    rule: "sonarjs/no-commented-code",
    code: "// const total = price * 2;\n// return total;\nexport const one = 1;\n",
    allowed: { code: VALUE },
  },
  {
    title: "deep nesting",
    rule: "max-depth",
    code: "export function f(a: number) { if (a) { if (a > 1) { if (a > 2) { if (a > 3) { a--; } } } } }\n",
    allowed: { code: VALUE },
  },
  {
    title: "many parameters",
    rule: "max-params",
    code: "export function f(a: 1, b: 1, c: 1, d: 1) { return [a, b, c, d]; }\n",
    allowed: { code: "export function f(a: 1, b: 1, c: 1) { return [a, b, c]; }\n" },
  },
  {
    title: "two classes in a file",
    rule: "max-classes-per-file",
    code: "export class A {}\nexport class B {}\n",
    allowed: { code: "export class A {}\n" },
  },
  {
    title: "a class with many methods",
    rule: "local/max-class-methods",
    code: `export class A {\n${repeat(11, (index) => `m${index}() {}`)}\n}\n`,
    allowed: { code: `export class A {\n${repeat(10, (index) => `m${index}() {}`)}\n}\n` },
  },
  {
    title: "a class with many methods, unless it is a builder",
    rule: "local/max-class-methods",
    code: `export class A {\n${repeat(11, (index) => `m${index}() {}`)}\n}\n`,
    allowed: { path: `${BILLING}/testing/invoice-builder.ts` },
  },
  ...["mock", "doMock", "stubGlobal"].map((method) => ({
    title: `vi.${method}`,
    rule: "no-restricted-properties",
    path: `${API}/shared/planted.test.ts`,
    code: `import { vi } from "vitest";\nvi.${method}("fetch");\n`,
    allowed: { code: 'import { vi } from "vitest";\nvi.fn();\n' },
  })),
  ...["app", "domains/billing/pages"].map((folder) => ({
    title: `a page test in ${folder}/ that finds elements`,
    rule: "no-restricted-imports",
    path: `${WEB}/${folder}/invoice-page.test.ts`,
    code: 'import { screen } from "@testing-library/react";\nscreen.debug();\n',
    allowed: { path: `${WEB}/domains/billing/testing/invoice-page-object.ts` },
  })),
  {
    title: "a browser test that finds elements",
    rule: "no-restricted-syntax",
    path: "e2e/pay-invoice.e2e.ts",
    code: 'declare const page: { getByRole(role: string): void };\npage.getByRole("button");\n',
    allowed: { path: "e2e/pages/invoice-page.ts" },
  },
  {
    title: "a long function",
    rule: "max-lines-per-function",
    code: `export function f() {\n${repeat(51, () => "f();")}\n}\n`,
    allowed: { code: `export function f() {\n${repeat(40, () => "f();")}\n}\n` },
  },
  {
    title: "a long file",
    rule: "max-lines",
    code: `${repeat(301, (index) => `export const v${index} = 1;`)}\n`,
    allowed: { code: VALUE },
  },
].map((canary) => ({ path: `${API}/shared/planted.ts`, ...canary }));

export const ESLINT_CANARIES = [...BOUNDARY_CANARIES, ...FACADE_CANARIES, ...QUALITY_CANARIES];

export const DEPENDENCY_CRUISER_CANARIES = [
  {
    rule: "no-circular",
    files: {
      "apps/api/src/a.ts": 'import "./b.ts";\n',
      "apps/api/src/b.ts": 'import "./a.ts";\n',
    },
    allowedFiles: { "apps/api/src/a.ts": 'import "./b.ts";\n', "apps/api/src/b.ts": VALUE },
  },
  {
    rule: "no-orphans",
    files: { "apps/api/src/a.ts": VALUE },
    allowedFiles: { "apps/api/src/a.ts": 'import "./b.ts";\n', "apps/api/src/b.ts": VALUE },
  },
  {
    rule: "not-to-test",
    files: { "apps/api/src/a.ts": 'import "./b.test.ts";\n', "apps/api/src/b.test.ts": VALUE },
    allowedFiles: { "apps/api/src/a.test.ts": 'import "./b.ts";\n', "apps/api/src/b.ts": VALUE },
  },
  {
    rule: "not-to-test",
    files: {
      "apps/api/src/a.ts": 'import "./testing/b.ts";\n',
      "apps/api/src/testing/b.ts": VALUE,
    },
    allowedFiles: {
      "e2e/a.e2e.ts": 'import "../apps/api/src/testing/b.ts";\n',
      "apps/api/src/testing/b.ts": VALUE,
    },
  },
  {
    rule: "not-to-unresolvable",
    files: { "apps/api/src/a.ts": 'import "./missing.ts";\n' },
    allowedFiles: { "apps/api/src/a.ts": 'import "./b.ts";\n', "apps/api/src/b.ts": VALUE },
  },
  {
    rule: "model-reaches-no-data-apps/api",
    files: {
      [`${INVOICE}/model/invoice.ts`]: 'import "./price.ts";\n',
      [`${INVOICE}/model/price.ts`]: 'import "node:fs/promises";\n',
    },
    allowedFiles: {
      [`${INVOICE}/model/invoice.ts`]: 'import "./price.ts";\n',
      [`${INVOICE}/model/price.ts`]: VALUE,
    },
  },
];
