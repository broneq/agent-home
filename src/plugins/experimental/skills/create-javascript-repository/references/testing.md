# Testing

The rules for agents are in the "Tests" section of [agent-rules.md](agent-rules.md). This file has the reasons, the places and the shape of the code. Create each file with the first test that needs it.

## Levels

Each behaviour is tested at one level, the lowest that can see it fail.

| Level                    | Covers                                    | Runs with                                        |
| ------------------------ | ----------------------------------------- | ------------------------------------------------ |
| `model/`                 | Rules and calculations                    | Builders                                         |
| `use-cases/`             | A whole operation                         | A real, empty database for each test, fakes      |
| `store/`, other adapters | Queries, parsing, protocol                | The real database, a local server, saved answers |
| `http/`, `commands/`     | Input checks, status, shape of the answer | A request to the routes, without a port          |
| Page                     | States and interactions of a screen       | jsdom, a Page Object, a fake API client          |
| End-to-end               | A few journeys that must never break      | Playwright, the running system, Page Objects     |

Add Playwright with the first real screen, not with the scaffold. `testMatch` is `**/*.e2e.ts`, a name that Vitest does not collect.

## Places

```text
apps/api/src/domains/<domain>/testing/
  invoice-builder.ts           Test Data Builder
  invoices-mother.ts           Object Mother
  saved-invoices.ts            saves built objects through store/
  fake-payment-gateway.ts      fake of a port
apps/web/src/domains/<domain>/testing/invoice-page-object.tsx
apps/web/src/app/testing/      Page Objects of the pages in app/
<unit>/src/shared/testing/     fakes of ports in shared/
packages/contract/src/testing/ builders of API answers, exported as "./testing"
e2e/                           *.e2e.ts, and the Page Objects in pages/
```

The domain that owns the data owns its builder. A test keeps the borders of the code next to it, plus `testing/` of its own domain and of the domains it depends on. `testing/` reaches every layer of its own domain, so another domain never needs its `store/`.

## Test Data Builder and Object Mother

```ts
export class InvoiceBuilder {
  private readonly invoice: Invoice;

  constructor(invoice: Invoice = DEFAULTS) {
    this.invoice = invoice;
  }

  withCustomer(customer: Customer): InvoiceBuilder {
    return this.with({ customer });
  }

  dueAt(dueAt: Date): InvoiceBuilder {
    return this.with({ dueAt });
  }

  build(): Invoice {
    return structuredClone(this.invoice);
  }

  private with(change: Partial<Invoice>): InvoiceBuilder {
    return new InvoiceBuilder({ ...this.invoice, ...change });
  }
}

export function anInvoice(): InvoiceBuilder {
  return new InvoiceBuilder();
}
```

```ts
export function anOverdueInvoice(): InvoiceBuilder {
  return anInvoice().dueAt(new Date("2020-01-01T00:00:00Z"));
}
```

- Written by hand, with no library and no base class. `erasableSyntaxOnly` forbids parameter properties, so the field is declared.
- Constant defaults, identifiers and dates included: a failure repeats, and a test that needs two objects shows how they differ.
- The Mother returns a builder, so that a test can still change a field.

## Page Object

```tsx
export class InvoicePageObject {
  static open(apiClient: ApiClient): InvoicePageObject {
    onTestFinished(cleanup);
    render(
      <ApiClientContext value={apiClient}>
        <InvoicePage />
      </ApiClientContext>,
    );
    return new InvoicePageObject();
  }

  async pay(): Promise<void> {
    await userEvent.click(await screen.findByRole("button", { name: "Pay" }));
  }

  async status(): Promise<string | null> {
    return (await screen.findByRole("status")).textContent;
  }
}
```

Testing Library and Playwright have different APIs, so a screen has one Page Object for each. A shared abstraction over both costs more than the few repeated names.

## Doubles

- A fake replaces only a port that the repository owns and that leaves the process or is not repeatable: a client of another service, a model, alerts, the clock, randomness. The database and other domains are real.
- The port is passed in: an argument on the backend, a React context on the frontend. That is why `vi.mock` and `vi.stubGlobal` are not needed, and ESLint reports them.
- The real adapter has its own test, for an HTTP client against a `node:http` server on port 0. In a frontend unit this needs `@types/node` and `/// <reference types="node" />` in the test.

## End-to-end data

Fill the database file with the builders and `testing/` functions before the API starts. An endpoint only for tests would be code in production.
