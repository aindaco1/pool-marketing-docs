# Maintain the Marketing and Documentation Site

This repository publishes The Pool's marketing pages and developer docs with
Jekyll and `just-the-docs`. Pool owns product behavior and imported procedures.
This directory owns the website's maintenance workflow and is excluded from
Jekyll output and Spanish page generation.

## Documentation Ownership

- Root `README.md` is the contributor entry point; `LICENSE` remains at root.
- Root `index.md`, `support.md`, and `confirmation.md` are Jekyll page sources.
  Keep their public URLs, layouts, and localization behavior intact.
- `docs/overview`, `docs/development`, `docs/operations`, and `docs/reference`
  contain published English pages. `es/docs` contains their Spanish counterparts.
- `scripts/sync_pool_docs.rb` owns the imported-page manifest and source map.
  Change Pool's owning guide first, then regenerate imported pages here.
- Section indexes, the FAQ, and the three legacy migration pages are maintained
  here. Update their reading paths when upstream ownership changes.
- [Site roadmap](roadmap.md) contains prospective work for this repository.
  [Support design QA](release-evidence/2026-08-25-support-design-qa.md) is dated
  evidence, not a current operational guide.

## Import From Pool

Both generators default to the sibling `../pool` checkout. An explicit
`POOL_SOURCE` overrides it; use the same checkout for both languages. Inspect
its status and revision before importing. The Source Map records its HEAD;
commit or otherwise review any source edits before treating that revision as
reproducible provenance. For a release refresh, check the [published release
notes](https://github.com/aindaco1/pool/releases/latest) for any changes they
explicitly include after the tag. Use a clean checkout of the selected revision
with its recorded submodules initialized. The [Reference index](../reference/index.md)
documents which revision this edition covers. The [Source Map](../reference/source-map.md)
links to the exact commit and its source files.

```bash
export POOL_SOURCE=/path/to/pool
git -C "$POOL_SOURCE" status --short --branch
git -C "$POOL_SOURCE" log -1 --oneline
ruby scripts/sync_pool_docs.rb
python3 scripts/build_spanish_docs.py
```

The Spanish generator requires Python packages `requests` and `PyYAML`
(run `python3 -m pip install -r scripts/requirements-docs-i18n.txt` in an
activated virtual environment).
It joins wrapped prose into complete paragraphs while preserving lists and code
blocks. It reuses committed translations and an ignored local translation cache, then
uses the configured translation service for changed prose. About and Terms
come from Pool's curated Spanish sources; missing sources fail explicitly.
Review changed translations and code examples before publication.
Keep reviewed technical wording in `scripts/reviewed_spanish_docs.json`, keyed
by the exact English translation unit. These entries override cached or machine
translations; retain inline code, links, and quantities from the source. Recheck
an entry when its English source changes. About and Terms continue to use Pool's
curated Spanish page sources.

A full sync writes the release tag from Pool’s `package.json` to
`_data/pool.json`. The homepage, development instructions and reference
index read that tag in both languages. Check that it matches the release
you selected. Keep the calculator’s planning assumptions separate from
checkout rates.

After importing, review the site-owned FAQ and section indexes, the homepage
fallback text in `_layouts/homepage.html`, and both `_data/i18n` catalogs. The
importer does not update these surfaces. Keep payment timing, estimate labels,
and Save/Preview/Publish descriptions consistent with Pool's owning guides.
Update About and Terms in Pool's English and curated Spanish sources before
regenerating them here; preserve their policy anchors and use the same effective
date in both languages. Record any uncommitted source changes alongside the
baseline revision so the Source Map does not imply an exact committed snapshot.

`POOL_DOCS=docs/ARCHITECTURE.md` selects English sources for a focused import;
`POOL_TRANSLATION_FILES=development/architecture.md` selects Spanish pages.
Run a full sync before publication to refresh the Source Map and source revision.
The manifest validates all active
sources before writing any page. Source-file links resolve to imported routes
where available and to the real Pool repository otherwise. The upstream
`docs/README.md` links to the site's maintained Development index.

Pool's Campaign Creator Checklist and release evidence remain in the source
repository. The retired Project Overview, Workflows, and Developer Notes URLs
contain short links to their current owning guides, without copied procedures.

## Preview and Validate

```bash
bundle install
ruby -c scripts/sync_pool_docs.rb
ruby scripts/test_sync_pool_docs.rb
python3 scripts/test_build_spanish_docs.py
bundle exec jekyll build --trace
python3 scripts/audit_docs_current_state.py
python3 scripts/audit_links.py
python3 scripts/audit_seo.py
python3 scripts/audit_support.py
bundle exec jekyll serve
```

The documentation audit checks locale parity and confirms that maintainer
notes and tooling stay out of the built site. Review the rendered navigation,
new guides, legacy URLs, language switcher, and public entry pages.

CI validates committed English and Spanish pages. It does not fetch live Pool
`main` or call translation services. Pushes to this repository's `main` run the
Pages deployment workflow; local validation alone does not establish deployment.

## Dust Wave Support contract

`_data/support.yml` is the single source for the support brand and checkout options. The support page renders that data with `_includes/support-options.html`, keeping provider configuration separate from The Pool's visual presentation. The contract intentionally supports one customer-chosen one-time amount (suggested at $10) and one fixed $5/month option.

`scripts/audit_support.py` validates the built page, UTM attribution, two required cadences, and direct Stripe-hosted checkout links. Production validation rejects Stripe test links. During a deliberate test-mode preview, use:

```bash
SUPPORT_ALLOW_TEST_LINKS=1 python3 scripts/audit_support.py
```

When checkout resources change, create and verify the replacement Product, Prices, and Payment Links first; then update `_data/support.yml` in a coordinated release. Do not archive an old recurring Price or Product while existing subscriptions still depend on it.

## Crowdfunding calculator

The public [calculator](../../calculator.md) lives on the marketing site.
The header and home page link to the same English and Spanish planner.
It calculates gross progress, estimated net funds and the gross pledges needed
to retain a target. No payment or mailing service receives inputs. A copied
URL includes every field in its fragment. Legacy three-field links still work.

Keep the 0% platform fee separate from editable US card processing costs.
Review [Stripe](https://stripe.com/payments/pricing), [Kickstarter](https://www.kickstarter.com/help/fees),
[Indiegogo](https://help.indiegogo.com/article/596-fees) and [BackerKit](https://www.backerkit.com/pricing)
before updating the comparison date. The optional [US sales tax reference](https://taxfoundation.org/data/all/state/2026-sales-tax-rates-midyear/)
applies to a user-selected share that starts at zero.

Run `node --test scripts/test_calculator.cjs`. Amounts are cents and rates
are basis points. The model rounds each expected cost per backer, weights
postage among physical rewards and applies a buffer only to fulfillment.
The fixed cost is deducted once. Nonpositive unit margin has no finite target.

To refresh the examples in the calculator layout, use the December 14, 2026
[Web Robots archive](https://webrobots.io/kickstarter-datasets/) or a newer
dated snapshot. Deduplicate by project ID and filter to successful US, USD
Film & Video campaigns with UTC deadlines from December 1, 2025 inclusive
to December 1, 2026 exclusive. Group by subcategory and exact goal. Show
the number of campaigns, median backer count, minimum and maximum for groups
with at least five observations. Update the date and caveats in both locales.

Verify English and Spanish, including at 320 px. A $5,000.01 goal at $50
per pledge requires 101 backers. Zero pledges must disable sharing. Change
the example, copy a link, reopen it and confirm that all values survive.
