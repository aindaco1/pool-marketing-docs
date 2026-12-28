---
title: Operations
nav_order: 4
has_children: true
---

# Operations

## Last Updated

December 27, 2026

This section covers the admin dashboard, pledge Worker, local runtime options, quality gates, and the operational rules that protect checkout and fulfillment behavior.

## Local Runtime And Services

- [Admin Dashboard](/docs/operations/admin-dashboard/) for campaign saving, protected previews, deployment progress, conflicting-draft recovery, Stripe fee summaries and exports, media uploads, and user management.
- [Dashboard table controls](/docs/operations/admin-dashboard/#table-headers-and-row-counts) for saved row limits, loading more matches, and CSV export scope.
- [Pledge Worker](/docs/operations/worker/) for the Worker development entry point and links to its owning guides.
- [Payment Processor](/docs/operations/payment-processor/) for Stripe setup, canonical checkout, confirmation recovery, webhooks, settlement, and reconciliation.
- Super admins can [withdraw an unpaid duplicate if the original was paid](/docs/operations/payment-processor/#withdrawing-a-confirmed-unpaid-duplicate-after-the-deadline) or [recover one balance if the combined charge failed](/docs/operations/payment-processor/#recovering-one-of-two-failed-pledges). Reconcile uncertain payments first.
- [Email System](/docs/operations/email-system/) for sender setup, transactional and campaign email behavior, report subscriptions, scheduling, delivery, and retries.
- [Recovering interrupted checkout notifications](/docs/operations/email-system/#recovering-interrupted-checkout-notifications) for checking a missing confirmation or milestone email against the pledge, outbox, and provider records.
- [Podman Local Dev](/docs/operations/podman-local-dev/) for the containerized local stack, support matrix, and troubleshooting flow.

- [Verify a release](/docs/operations/deployment/#verify-a-release) to check which revision the site and Worker each serve.
- [Worker API](/docs/reference/worker-api/) for endpoint contracts and request/response examples.

## Quality, Security, And Release Checks

- [Testing Guide](/docs/operations/testing/) for automated gates, manual regression runs, test authoring, and the advisory Jev pilot.
- [Performance](/docs/operations/performance/) for public-page loading, generated asset minification, intent prefetching, and validation expectations.
- [Merge Smoke Checklist](/docs/operations/merge-smoke-checklist/) for operator-ready checkout, modify, and cancel verification before merge.
- [Security Guide](/docs/operations/security/) for current security boundaries, applied hardening, testing, and incident response.
- [Security Test Suite](/docs/operations/security-test-suite/) for the penetration-style checks that validate the security contract.

## Commerce And Platform Guardrails

- [Backup, Restore, and Recovery](/docs/operations/backup-restore/) for four-hour encrypted snapshots, verified off-device copies, reviewed retention plans, preview cleanup, restore order, Stripe reconciliation, and recovery evidence.
- [Shipping](/docs/operations/shipping/) for the Worker-first shipping model, USPS integration boundary, and fallback policy.
- [Tax Calculator](/docs/operations/tax-calculator/) explains the [estimate shown at checkout](/docs/operations/tax-calculator/#reading-a-tax-estimate) and [how to review a data refresh](/docs/operations/tax-calculator/#refresh-and-review).
- [Accessibility](/docs/operations/accessibility/) for current priorities, critical surfaces, coverage, and manual checks.
- [SEO](/docs/operations/seo/) for campaign sharing, social image metadata, indexing rules, structured data, and validation.
