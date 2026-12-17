# Security requirements and demo limits

This project uses fictional catalog data and an in-memory store. Do not enter real customer information, credentials, or payment details.

## Safe demo behavior implemented

- Passwords are hashed with Node.js `scrypt` and a random per-user salt; plaintext passwords are not stored or returned.
- Session tokens are cryptographically random, opaque bearer tokens. The server stores a SHA-256 digest of each token and supports logout invalidation.
- Login failures do not reveal whether an email address is registered.
- Request bodies are JSON-limited to 32 KB, and error responses do not reveal stack traces.
- Checkout only supports simulated `demo_card` and `cash_on_delivery` modes. It does not accept or process card data.
- The Express `X-Powered-By` header is disabled.

## Requirements for a real deployment (not implemented)

- TLS termination, secure deployment configuration, secret/key management, and security headers such as a configured Content Security Policy.
- Persistent identity and session storage, token expiry/rotation, session revocation across application instances, and a defined recovery procedure.
- Rate limiting, abuse monitoring, account lockout policy, and bot protection for registration and login.
- Email verification, multi-factor authentication, password reset, and account lifecycle controls.
- Production password policy and breach screening, plus independent security review and dependency monitoring.
- Authorization review, privacy retention/deletion workflows, consent and privacy notices, and auditable access controls.
- Payment provider integration using provider-hosted/tokenized flows and a documented PCI scope; the application must never store raw card data.
- Server-side inventory reservation, order durability, idempotency, and reconciliation for checkout.

The current in-memory session, cart, and order state is for local demonstrations only. It is lost when the process stops and is not suitable for deployment.
