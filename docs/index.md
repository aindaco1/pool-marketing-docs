---
title: FAQ
nav_order: 1
description: Frequently asked questions and a recommended reading path for The Pool.
---

# FAQ

## Last Updated

December 21, 2026

This page is the **fastest way to get oriented** before you dive into the full docs.

## Common Questions

### What is The Pool?

The Pool is an **all-or-nothing crowdfunding platform** for film, media, and other artist-driven projects. It is designed to feel *lightweight for supporters* while still giving maintainers real infrastructure for pledges, fulfillment, and ongoing updates.

For the full public framing, read [About The Pool](/docs/overview/about-the-pool/).

### How does all-or-nothing pledging work?

Supporters save a payment method through Stripe during a campaign window. Cards are **charged only after a funded campaign reaches its deadline**. If the goal is not met, the campaign closes without collecting funds. A checkout containing several campaigns creates separate campaign pledges, which settle separately.

That supporter-facing explanation lives in [About The Pool](/docs/overview/about-the-pool/), and the implementation details live in [Architecture](/docs/development/architecture/).

### When can I see a campaign’s stretch goals?

A creator can show all public stretch goals from the start or reveal them one at a time. In a staged reveal, reaching the base funding goal reveals the first stretch goal. Reaching that goal reveals the next. A goal earns its **reached** label when pledges cover its own target. If supporters reduce or cancel pledges, the label and the goals on display can change. [Stretch-goal settings](/docs/development/content-model/#stretch-goals)

### Do supporters need an account?

No. Supporters manage pledges through secure email links instead of usernames and passwords.

If you want the technical version of that flow, start with [Architecture](/docs/development/architecture/) and then [Worker API](/docs/reference/worker-api/).

### How do magic links work?

Your confirmation email contains a private link to manage that pledge. You can change or cancel your pledge until the campaign deadline, even after the campaign reaches its goal.

Read [About The Pool](/docs/overview/about-the-pool/) for the plain-language explanation and [Architecture](/docs/development/architecture/) plus [Security Guide](/docs/operations/security/) for the engineering model.

### What happens when I edit checkout details?

Contact and address fields stay available while payment fields load. Complete details prepare payment automatically after a short pause. Editing the email or destination refreshes payment setup, tax, and shipping without replacing the form. Preparing payment does not confirm a pledge or charge a card; the supporter must still complete confirmation.

See [Payment Processor](/docs/operations/payment-processor/#editable-inline-checkout-and-shared-helpers) for readiness, reservation release, and retry behavior.

### What if my pledge is still pending?

Checkout and the return page check the same pledge automatically. After 20 seconds, a message explains the delay. When automatic checks stop, choose **Check pledge status**. A pledge can be saved even if the email is delayed. If you’re still unsure, contact campaign support with your reference before pledging again.

Once [confirmation succeeds](/docs/operations/payment-processor/#4-completion-and-webhook), the cart removes only the quantities you submitted. Items you added while waiting stay in your cart, even in another tab.

### Why did I get a payment request for a corrected pledge?

If you pledged twice for the same reward and the combined charge failed, a super admin can [cancel the duplicate and pause automatic retries](/docs/operations/payment-processor/#recovering-one-of-two-failed-pledges). Open **Manage Pledge** from the private email link and check the original total, including the tip. Opening the link won’t charge you. If the details match, choose **Pay** and confirm the amount. If they don’t, contact campaign support.

### How do I share a campaign on Instagram?

Select Instagram on the public campaign page. Choose **Story** (9:16) or **Post** (4:5), then download the artwork or share it from a supported device. Copy the campaign link separately. It keeps the page language, referral code, and supported UTM parameters.

### Are tax and shipping amounts always exact?

The Worker calculates the checkout totals. Tax depends on the configured provider and available destination data. Bundled U.S. ZIP rates have partial coverage and remain estimates; a state-only fallback can omit local taxes even with a complete address. Known ZIP/state conflicts must be corrected, while suggested city names are optional. Shipping uses the configured carrier quote or fallback rules.

See [Tax Calculator](/docs/operations/tax-calculator/), [Shipping](/docs/operations/shipping/), and [Terms & Creative Guidelines](/docs/overview/terms-and-guidelines/). Refreshing reference data does not reprice already confirmed pledges.

### Does saving a campaign publish it?

No. **Save** stores a shared working copy; **Preview** lets authorized reviewers inspect it; **Publish** releases it to the public site. The dashboard follows deployment of the saved revision before reporting Live. Browser-local drafts are separate recovery copies. Conflicting edits remain available for comparison instead of overwriting a newer working copy.

Read [Saving and Publishing](/docs/operations/admin-dashboard/#saving-and-publishing) and [Draft Recovery](/docs/operations/admin-dashboard/#recover-a-missing-browser-draft).

### Who can see my campaign draft on GitHub?

If your campaign uses a public GitHub repository, anyone can read a draft you save there and see campaign media you upload, even before you choose **Publish**. Email addresses you add as campaign report recipients can also appear in the repository. Use a project address you are comfortable sharing. Removing an item from the site or editing it later can leave the earlier version visible in GitHub’s history.

### Do campaign reports include Stripe fees?

Yes. Daily pledge emails, report previews, and pledge CSVs show the campaign's share of Stripe fees and its amount after those fees. Recorded fees take precedence; planning estimates are clearly labeled. Gross goal progress is unchanged, and the amount after fees is not a guaranteed payout. Current fee figures appear once per pledge in CSV ledger exports, even when that pledge has several history rows.

See [Daily Pledge Summary](/docs/operations/admin-dashboard/#daily-pledge-summary) for the estimate, allocation, and export rules.

### Which rows are included when I download a CSV?

Pledge and fulfillment report CSVs include every matching row, even if the preview shows only 25. Analytics and Supporters export the rows on screen. Choose **All** to export every match from those tables. [Dashboard table controls](/docs/operations/admin-dashboard/#table-headers-and-row-counts)

### How are pledges and email protected during recovery?

If checkout is interrupted after a pledge is saved, the scheduler can resume its confirmation email and any eligible milestone messages. It checks for cancellations and honors campaign unsubscribes on milestone mail. Automatic delivery retries stop 23 hours after the first possible provider send. Operators can check uncertain outcomes before resending. [Email recovery](/docs/operations/email-system/#recovering-interrupted-checkout-notifications)

Operators can configure encrypted production snapshots every four hours, verify the remote archive, and follow a documented restore and Stripe-reconciliation process. Off-device copies are checked against the selected archive's checksum. Retention pruning and preview cleanup validate the complete reviewed set before deleting records or snapshots. A successful backup check does not establish that a restore has been tested. See [Email System](/docs/operations/email-system/) and [Backup, Restore, and Recovery](/docs/operations/backup-restore/).

### Who is The Pool for?

It is built for creators who want **direct campaign support** without turning the experience into a conventional account-heavy commerce platform. It is also designed so forks can adapt the system to other branded crowdfunding projects.

The public context is in [About The Pool](/docs/overview/about-the-pool/), and the fork-facing customization surface is in [Customization Guide](/docs/development/customization-guide/).

### How is it built?

Jekyll builds the public site for GitHub Pages. A Cloudflare Worker owns checkout totals, pledge storage, administration, and settlement; Stripe saves payment methods and processes charges, and Resend delivers email. Podman supports local development. Pinned Dust Wave Platform packages supply shared checkout, block editing, postal/tax, media, and other helpers while Pool owns campaign and pledge rules.

Start with [About The Pool](/docs/overview/about-the-pool/) and [Architecture](/docs/development/architecture/) for the system map.

### Is it open source?

Yes. The Pool is **open source** and documented for contributors, maintainers, and forks.

## Recommended Reading Path

1. [About The Pool](/docs/overview/about-the-pool/) for product scope, supporter model, stack, and deployment shape.
2. [Architecture](/docs/development/architecture/) for the system map and architecture boundaries.
3. [Worker API](/docs/reference/worker-api/) for endpoint contracts and request/response examples.
4. [Payment Processor](/docs/operations/payment-processor/) for canonical checkout, Stripe webhooks, settlement, and reconciliation.
5. [Deployment](/docs/operations/deployment/) for setup, credentials, and the site/Worker release workflow.
6. [Admin Dashboard](/docs/operations/admin-dashboard/) when you are editing campaigns, settings, add-ons, reports, analytics, marketing links, media, or users.
7. [Testing Guide](/docs/operations/testing/) before shipping any behavioral change.

## Browse By Section

Start with the section that matches the kind of work you are doing:

- [Overview](/docs/overview/) for public-facing context, platform framing, and policy pages.
- [Development](/docs/development/) for contributor setup, architecture, customization, embeds, localization, ethical review, and extension work.
- [Operations](/docs/operations/) for Worker and payment setup, email, backup/recovery, local environments, shipping, security, accessibility, SEO, and merge readiness.
- [Reference](/docs/reference/) for release notes, prospective work, shared process templates, and the Pool-to-marketing source map.
