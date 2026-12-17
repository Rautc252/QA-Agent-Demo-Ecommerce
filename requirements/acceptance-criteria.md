# Demo acceptance criteria

This file is the behavioral contract for the demo. Items marked **Implemented** are covered by the API and automated tests. Items marked **Intentional gap** are acceptance-criteria gaps for a QA agent to discover and report.

## Authentication

| ID | Acceptance criterion | Status |
| --- | --- | --- |
| AUTH-01 | A user can register with a name, valid email, and password from 8 through 128 characters. | Implemented |
| AUTH-02 | Email matching is case-insensitive and duplicate registration returns a conflict. | Implemented |
| AUTH-03 | Login returns an opaque session token; invalid credentials use a generic error. | Implemented |
| AUTH-04 | Logout invalidates the bearer token. | Implemented |
| AUTH-05 | A user can verify their email before using account features. | Intentional gap |
| AUTH-06 | A user can recover or reset a forgotten password. | Intentional gap |

## Products

| ID | Acceptance criterion | Status |
| --- | --- | --- |
| PROD-01 | A visitor can list the available products and retrieve product details. | Implemented |
| PROD-02 | Search is case-insensitive and matches product name, description, or category. | Implemented |
| PROD-03 | A visitor can filter the loaded storefront catalog by category. | Implemented |
| PROD-04 | Product listing API supports category filters, sorting, and bounded pagination. | Intentional gap |
| PROD-05 | Product details expose stock availability and backorder eligibility. | Intentional gap |

## Cart

| ID | Acceptance criterion | Status |
| --- | --- | --- |
| CART-01 | An authenticated user can view a cart, add a product, update its quantity, and remove it. | Implemented |
| CART-02 | Quantity must be a whole number and each product is limited to 10 per cart. | Implemented |
| CART-03 | Cart totals use integer minor currency units. | Implemented |
| CART-04 | A cart survives process restarts and is synchronized across devices. | Intentional gap |
| CART-05 | The service prevents adding quantities beyond live inventory. | Intentional gap |

## Checkout

| ID | Acceptance criterion | Status |
| --- | --- | --- |
| CHECK-01 | Checkout validates required address fields, postal code, and two-letter country code. | Implemented |
| CHECK-02 | Checkout accepts only `demo_card` or `cash_on_delivery`; no card details are requested. | Implemented |
| CHECK-03 | A non-empty authenticated cart can be placed as a demo order and is then cleared. | Implemented |
| CHECK-04 | The customer can check tax, shipping, and discount calculations before ordering. | Intentional gap |
| CHECK-05 | A guest can check out without creating an account. | Intentional gap |
| CHECK-06 | Payment is authorized by a payment provider before the order is confirmed. | Intentional gap |
| CHECK-07 | Orders are durably stored and can be viewed or cancelled by the customer. | Intentional gap |

## API quality

| ID | Acceptance criterion | Status |
| --- | --- | --- |
| API-01 | Invalid JSON, invalid fields, missing resources, and unknown routes return structured errors. | Implemented |
| API-02 | All endpoints apply a common request correlation ID and structured audit log. | Intentional gap |
