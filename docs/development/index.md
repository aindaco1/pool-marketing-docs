---
title: Development
nav_order: 3
has_children: true
---

# Development

## Last Updated

December 21, 2026

## Get the release source

Clone the release with its pinned Dust Wave Platform and Jekyll Template dependencies.

```bash
git clone --branch v1.3.1 \
  --recurse-submodules \
  https://github.com/aindaco1/pool.git
cd pool
```

Follow [Development Setup](/docs/development/contributing/#development-setup) to install dependencies and start the local site and Worker.

## Recommended Path

1. [Platform README](/docs/development/platform-readme/) for a short introduction and quick start.
2. [Contributing](/docs/development/contributing/) for dependencies, local setup, contribution workflow, and implementation conventions.
3. [Architecture](/docs/development/architecture/) for ownership, shared Platform components, storage, campaign and pledge lifecycle, and the code map.
4. [Campaign Content Model](/docs/development/content-model/) for campaign fields, tiers, media, diary entries, and decisions.
5. [Worker API](/docs/reference/worker-api/) for endpoint contracts and request/response examples.
6. [Deployment](/docs/operations/deployment/) for first-time setup, credentials, and separate Pages and Worker release flows.
7. [Agents & Operator Guide](/docs/development/agents-operator-guide/) for repository rules and the source-of-truth boundaries.

## Guide Ownership

Keep detailed procedures in the guide that owns them. Architecture owns system
relationships; Campaign Content Model owns authoring fields; Worker API owns
endpoint contracts. Customization owns settings and mirrors. Provider setup
belongs in Payment Processor, Tax Calculator, Shipping, and Email. Deployment
owns release wiring, Testing owns test execution, and Merge Smoke owns operator
sign-off. The Platform and Worker READMEs are entry points to these guides.

## Configuration And Extension

- [Customization Guide](/docs/development/customization-guide/) for the supported `_config.yml` surface, design tokens, pricing, shipping, and fork branding knobs.
- [Internationalization](/docs/development/internationalization/) for locale config, routing, translation catalogs, and the language-addition workflow.
- [Campaign Embeds](/docs/development/campaign-embeds/) for hosted embed routes, resize behavior, and localization rules.
- [Add-On Products](/docs/development/add-on-products/) for platform and campaign catalogs, variant pricing, limited or unlimited inventory, and shipping behavior.
- [Product Video Workflow](/docs/development/product-video-workflow/) for local capture, rendering, verification, and publication boundaries.
- [Ethical Risk Review](/docs/development/ethical-risk-review/) for evaluating changes involving money, data, messaging, automation, admin power, visibility, and sharing.
- [Agents & Operator Guide](/docs/development/agents-operator-guide/) for repo invariants, source-of-truth guidance, and safe contributor/LLM workflows.

## Day-To-Day Use

This section is the right home base when you are opening your first PR, mapping a feature to existing architecture, or adapting The Pool into a branded fork.

| Task | Owning guide |
| --- | --- |
| Set the order, visibility, and descriptions of stretch goals | [Campaign Content Model](/docs/development/content-model/#stretch-goals) |
| Change the public or dashboard stylesheets | [Contributing guide to stylesheet ownership](/docs/development/contributing/#stylesheet-ownership) |
| Save a campaign, share a protected preview, or publish changes | [Dashboard: Saving and Publishing](/docs/operations/admin-dashboard/#saving-and-publishing) |
| Recover browser-local campaign edits | [Dashboard: Draft Recovery](/docs/operations/admin-dashboard/#recover-a-missing-browser-draft) |
| Run or recover automatic image optimization | [Performance: Media Optimization](/docs/operations/performance/#media-optimization) |
| Trace a pending pledge and see when the cart updates | [Checkout completion and webhook](/docs/operations/payment-processor/#4-completion-and-webhook) |
| Handle a corrected balance in Manage Pledge | [Payment recovery](/docs/operations/payment-processor/#recovering-one-of-two-failed-pledges) |
| Configure campaign share images and verify social previews | [SEO](/docs/operations/seo/#current-implementation) |
| Maintain editable checkout and shared preparation helpers | [Payment Processor: Editable Inline Checkout](/docs/operations/payment-processor/#editable-inline-checkout-and-shared-helpers) |
| Review postal consistency, partial tax coverage, and shared data updates | [Tax Calculator](/docs/operations/tax-calculator/) |
| Configure encrypted snapshots and verify recovery archives | [Backup, Restore, and Recovery](/docs/operations/backup-restore/) |
| Configure report recipients, opt-outs, and scheduled retries | [Email: Campaign Runner Reports](/docs/operations/email-system/#campaign-runner-reports) |
| Run the advisory supporter-message evaluation | [Testing: Advisory Jev Pilot](/docs/operations/testing/#advisory-jev-pilot) |
| Clean generated files while preserving local state and evidence | [Contributing: Local Workspace Cleanup](/docs/development/contributing/#local-workspace-cleanup) |
