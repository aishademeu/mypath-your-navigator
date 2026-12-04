# MyPath billing provider contract

**Status:** architecture prepared; no provider is connected and no payments are accepted.

## Non-negotiable release requirements

1. The operating business and representative must be legally eligible to use the provider. A minor must not independently create or bind a payment-processing business account; a parent/legal guardian or other authorized adult must handle the legal and financial setup where required.
2. Choose a provider that supports the actual operating entity's country, the customer payment methods, KZT pricing/settlement, recurring subscriptions, cancellations, retries, refunds, disputes, and customer receipts.
3. Verify the provider's current terms and local tax/accounting requirements with the responsible adult and qualified professionals.
4. Keep checkout disabled until signed webhooks and end-to-end cancellation/refund flows pass in a provider sandbox.
5. Never treat a browser redirect or a client-supplied receipt as proof of payment.

## Server contract

The server-side subscription evaluator is authoritative. Entitlements require an active Pro subscription with a valid future period end.

The migration `20261205030000_strategy_and_billing_rpcs.sql` adds an idempotent `apply_provider_subscription_event` database function. A provider adapter must:
- Verify the provider's webhook signature before calling the RPC.
- Map provider event IDs to a stable unique event ID.
- Resolve the customer to a MyPath user using a server-stored provider customer/subscription mapping, never a client-supplied user ID.
- Map successful recurring invoices, payment failures, cancellations, period-end changes, and refunds to explicit internal states.
- Ignore duplicate webhook deliveries safely.
- Record refund IDs and statuses, and reconcile failed or partial refunds.
- Never activate Pro on a checkout-created or payment-pending event.

## Current Stripe limitation

Stripe's official global availability page does not list Kazakhstan as a supported country for opening a Stripe business account. KZT is listed as a presentment currency, but that does not make a Kazakhstan-registered business eligible to open a Stripe account. Do not use borrowed addresses, identities, or another person's account to bypass eligibility.

References:
- https://stripe.com/global
- https://docs.stripe.com/currencies

## Current implementation state

- Price target: 5,000 ₸ / month.
- Server-side expiry checks and tests exist.
- Checkout is fail-closed unless an approved provider and all required server secrets are configured.
- No webhook endpoint is connected.
- Cancellation, retries, invoices, and refunds are not live.
- Public purchase CTA must remain disabled until the full flow is tested.
