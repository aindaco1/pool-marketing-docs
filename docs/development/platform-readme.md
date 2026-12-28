---
title: "Platform README"
parent: "Development"
nav_order: 11
render_with_liquid: false
---

# The Pool

## Last Updated

December 27, 2026

**Open-source crowdfunding platform starter**

The current release is **[v1.4.0](https://github.com/aindaco1/pool/releases/tag/v1.4.0)**. See the [Changelog](/docs/reference/changelog/) for release
history and [release evidence](https://github.com/aindaco1/pool/blob/main/docs/release-evidence/v1.4.0.md) for validation records.
Prospective work belongs in the [Roadmap](/docs/reference/roadmap/).

The Pool combines a static Jekyll site, a first-party browser cart, and a
Cloudflare Worker for all-or-nothing creative crowdfunding. Supporters save a
card through an on-site Stripe payment step. Funded campaigns charge after
their deadline; unsuccessful campaigns do not charge. A checkout can include
multiple campaigns, each persisted and settled as a separate campaign pledge.

## Features

- Accountless pledging and order-scoped magic links to manage, cancel, or update a card.
- Worker-verified pricing, shipping, optional platform tips, and limited-reward inventory.
- [Local tax estimates](/docs/operations/tax-calculator/#reading-a-tax-estimate) for eligible US ZIP codes, with a visible warning when local rates may be missing.
- Physical and digital tiers, campaign and platform add-ons, variant prices, and fulfillment reports.
- Daily pledge summaries and CSV exports with actual or estimated Stripe fees and campaign amounts after fees.
- Campaign timelines, stretch goals, production diaries, and supporter-only decisions.
- A private, role-scoped dashboard for campaigns, settings, products, reports, supporters, analytics, marketing, and users.
- [Project Save, protected Preview, and explicit Publish](/docs/operations/admin-dashboard/#saving-and-publishing) for new campaigns and unpublished revisions of live campaigns.
- Localized English and Spanish public pages, supporter flows, dashboard controls, and emails.
- Consent-based launch and checkout reminders, campaign updates, and durable email delivery through Resend.
- Campaign embeds, social share cards, source-preserving media optimization, and configurable branding.
- Batched settlement, payment reconciliation, encrypted backup/recovery tooling, and executable release checks.

## Architecture

| Layer | Responsibility |
| --- | --- |
| Jekyll / GitHub Pages | Static public pages, localized routes, campaign content, and browser assets |
| Cloudflare Worker | Canonical checkout, pledge persistence, live statistics, administration, email, and scheduled settlement |
| Stripe | Secure payment fields, saved payment methods, and off-session charges |
| Git / YAML / Markdown | Reviewable platform configuration, campaigns, and media source |

The recorded gitlinks pin immutable Dust Wave Platform and Jekyll Template
revisions. Pool retains its product models, routes, storage, content,
localization, credentials, provider policy, deployment, and rollback.
See [Architecture](/docs/development/architecture/) for ownership and lifecycle details.

### Follow a change through The Pool

| Task | Start here |
| --- | --- |
| Find what a creator saved and what a supporter can see | [System map](/docs/development/architecture/#system-map) and [campaign publication check](/docs/development/architecture/#verify-a-published-campaign) |
| Explain a card setup, pending pledge or delayed charge | [Pledge lifecycle](/docs/development/architecture/#campaign-and-pledge-lifecycle) and [supporter troubleshooting](/docs/reference/worker-api/#troubleshoot-a-pledge) |
| Check a price, inventory count or funding total | [Money and inventory](/docs/development/architecture/#money-and-inventory) and [tax estimates](/docs/operations/tax-calculator/) |
| Test a specific code path | [Focused checks](/docs/operations/testing/#choose-a-test-by-change) |
| Identify which site and Worker revisions are live | [Release verification](/docs/operations/deployment/#verify-a-release) |

## Quick Start

Run from the repository root with the Node version in [.nvmrc](https://github.com/aindaco1/pool/blob/main/.nvmrc) and Podman:

```bash
git submodule update --init --recursive
npm ci
npm run setup:deploy -- --mode=local
npm run podman:doctor
./scripts/dev.sh --podman
```

The site runs at `http://127.0.0.1:4000`; the Worker runs at
`http://127.0.0.1:8787`. [Podman setup](/docs/operations/podman-local-dev/) covers prerequisites,
platform support, containers, and troubleshooting.
[Contributing](/docs/development/contributing/) covers dependency installation, the host
fallback, development patterns, and the contribution workflow.

Canonical fork settings live in [_config.yml](https://github.com/aindaco1/pool/blob/main/_config.yml).
`_config.local.yml` contains machine-local overrides.
Worker credentials belong in ignored `worker/.dev.vars` locally and in
Cloudflare Worker secrets when deployed. Follow
[Customization](/docs/development/customization-guide/) and the provider runbooks linked there.

## Verification and Deployment

Use the narrowest relevant check while developing. The complete pre-merge gate is:

```bash
npm run test:premerge
```

[Testing](/docs/operations/testing/) covers suites and local verification;
[Merge Smoke](/docs/operations/merge-smoke-checklist/) owns operator sign-off.

Merging to `main` refreshes GitHub Pages unless only campaign drafts changed.
The manual **Deploy Production** workflow releases both
services from the selected revision. Follow [Deployment](/docs/operations/deployment/)
for setup, credentials, release steps, and post-deploy checks.

## Documentation

Start with the [documentation index](/docs/development/), organized by task and audience.
Creators preparing a launch can use the
[Campaign Creator Checklist](https://github.com/aindaco1/pool/blob/main/creator-campaign-checklist.md), also available
[in Spanish](https://github.com/aindaco1/pool/blob/main/es/creator-campaign-checklist.md).

Repository-wide change guidance lives in [AGENTS.md](/docs/development/agents-operator-guide/).
The project uses the [MIT license](https://github.com/aindaco1/pool/blob/main/LICENSE).
