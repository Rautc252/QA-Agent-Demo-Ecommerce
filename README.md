# QA Agent Demo Ecommerce

A small Node.js, Express, and JavaScript e-commerce demo for demonstrating AI-powered QA test case generation. It includes a responsive storefront, runnable Jest and Supertest examples, and an explicit set of implemented behaviors and intentional requirement-to-implementation gaps.

> **Demo only:** use fictional data. Do not enter real customer information, passwords you use elsewhere, or payment details. No payment provider is connected.

## Requirements

- Node.js 18 or later
- pnpm 11.25.0 (also works with npm)

## Setup and run

```bash
pnpm install
pnpm test
pnpm start
```

The storefront and API listen on port `3000` by default. Set `PORT` to use another port. Visit `http://localhost:3000` for the storefront and `GET /health` for a simple health response.

## Storefront

The storefront is served from `public/` by Express. It provides product search and category chips, a responsive product grid, account registration and login, an authenticated shopping bag, quantity controls, and address-validated demo checkout. Checkout supports only the API's simulated `demo_card` and `cash_on_delivery` options; it never collects card numbers or processes a real payment. The account token is kept in the browser session for the demo.

## Project structure

```text
src/
  app.js                    Express app and shared error handling
  server.js                 Local HTTP server entry point
  store.js                  In-memory demo state
  http.js                   Shared request and error helpers
  auth/                     Registration, login, logout, and bearer auth
  products/                 Fictional catalog, search, and product details
  cart/                     Authenticated cart actions and totals
  checkout/                 Address/payment validation and demo order placement
public/
  index.html                Storefront structure and accessible dialogs
  styles.css                Responsive storefront styling
  app.js                    Storefront behavior and API integration
tests/                      Jest and Supertest API tests
requirements/                Acceptance criteria and security requirements
```

## API overview

All request bodies are JSON. Errors use `{ "error": { "code": "...", "message": "..." } }`.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Register with `{ "name", "email", "password" }` |
| `POST` | `/api/auth/login` | Log in and receive an opaque bearer token |
| `POST` | `/api/auth/logout` | Invalidate the current bearer token |
| `GET` | `/api/products` | List products; optional `?q=` search |
| `GET` | `/api/products/:productId` | Retrieve product details |
| `GET` | `/api/cart` | View the authenticated user's cart and subtotal |
| `POST` | `/api/cart/items` | Add `{ "productId", "quantity?" }`; quantity defaults to 1 |
| `PUT` | `/api/cart/items/:productId` | Set `{ "quantity" }` from 1 through 10 |
| `DELETE` | `/api/cart/items/:productId` | Remove an item |
| `POST` | `/api/checkout` | Place an order from a non-empty cart |

Send `Authorization: Bearer <token>` for logout, cart, and checkout endpoints. Checkout accepts the payment methods `demo_card` and `cash_on_delivery`. `demo_card` is a simulation and does not collect card data.

### Example checkout body

```json
{
  "address": {
    "fullName": "Demo Recipient",
    "line1": "10 Example Street",
    "city": "Sampleville",
    "postalCode": "12345",
    "countryCode": "US"
  },
  "paymentMethod": "demo_card"
}
```

## QA demonstration gaps

The demo intentionally leaves acceptance criteria unimplemented so a QA agent can compare documented requirements with observed behavior. The full traceable list and IDs are in [`requirements/acceptance-criteria.md`](requirements/acceptance-criteria.md). Key examples:

- Product category filters, sorting, and pagination are absent.
- Product stock availability and live inventory enforcement are absent.
- Cart and order data are not durable across process restarts.
- Checkout does not calculate tax, shipping, or discounts and does not support guest checkout.
- Payment is simulated; provider authorization, order history, and cancellation are absent.
- Email verification and password recovery are absent.
- Request correlation IDs and structured audit logs are absent.

These gaps are deliberate scope omissions, not failing tests. Tests assert the behavior that is implemented, including invalid input and error cases.

## Security notes

The demo uses `scrypt` password hashes, random opaque sessions, token digest storage, generic credential errors, and bounded JSON bodies. The service has no database, TLS configuration, token expiry, rate limiting, verification/recovery flow, real payment integration, or production security review. Review [`requirements/security-requirements.md`](requirements/security-requirements.md) before adapting this code for any real service. Do not add real secrets or real customer data to this repository.

## Tests

`pnpm test` runs automated API tests for positive paths, negative paths, boundary values, input validation, authorization, and error handling. Test data is fictional and state resets between tests.
