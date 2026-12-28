#!/usr/bin/env ruby
# frozen_string_literal: true

require "minitest/autorun"
require "tmpdir"
require_relative "sync_pool_docs"

class PoolDocsSyncTest < Minitest::Test
  def with_fixture
    Dir.mktmpdir("pool-docs-sync") do |directory|
      root = Pathname(directory).join("site")
      pool = Pathname(directory).join("pool")
      FileUtils.mkdir_p(root.join("scripts"))
      FileUtils.cp(ROOT.join("scripts/sync_pool_docs.rb"), root.join("scripts"))
      DOCS.each do |doc|
        source = pool.join(doc[:src])
        FileUtils.mkdir_p(source.dirname)
        source.write("# #{doc[:title]}\n\nFixture content.\n")
      end
      pool.join("package.json").write(JSON.generate(version: "1.2.3"))
      yield root, pool
    end
  end

  def run_sync(root, source = nil)
    Open3.capture3(
      { "POOL_SOURCE" => source&.to_s, "POOL_DOCS" => nil },
      RbConfig.ruby, root.join("scripts/sync_pool_docs.rb").to_s
    )
  end

  def test_full_import_uses_sibling_source_and_is_repeatable
    with_fixture do |root, pool|
      pool.join("docs/ARCHITECTURE.md").write(<<~MARKDOWN)
        # Architecture

        [Fields](CONTENT_MODEL.md#campaign-fields)
        [Routes](WORKER_API.md#routes)
        [Releases](DEPLOYMENT.md)
        [Index](README.md)
        [Source](https://github.com/aindaco1/pool/blob/main/worker/src/index.js)

        Clone `aindaco1/pool` for `https://pool.dustwave.xyz`.
      MARKDOWN
      pool.join("worker/src").mkpath
      pool.join("worker/src/index.js").write("// fixture\n")
      pool.join("worker/README.md").write("# Worker\n\n[Source](src/index.js)\n")
      _out, err, status = run_sync(root)
      assert status.success?, err
      page = root.join("docs/development/architecture.md").read
      assert_includes page, "](/docs/development/content-model/#campaign-fields)"
      assert_includes page, "](/docs/reference/worker-api/#routes)"
      assert_includes page, "](/docs/operations/deployment/)"
      assert_includes page, "](/docs/development/)"
      assert_includes page, "https://github.com/aindaco1/pool/blob/main/worker/src/index.js"
      assert_includes page, "Clone `your-org/your-project` for `https://site.example.com`"
      assert_includes root.join("docs/operations/worker.md").read, "https://github.com/aindaco1/pool/blob/main/worker/src/index.js"
      assert_includes root.join(SOURCE_MAP_DEST).read, "docs/WORKER_API.md"
      assert_equal "v1.2.3", JSON.parse(root.join("_data/pool.json").read).fetch("release")
      before = root.glob("docs/**/*.md").to_h { |path| [path.to_s, path.read] }
      _out, err, status = run_sync(root)
      assert status.success?, err
      assert_equal before, root.glob("docs/**/*.md").to_h { |path| [path.to_s, path.read] }
    end
  end

  def test_public_copy_omits_mailbox_names_and_links_to_the_rendered_map
    source = "Write to test.operator+team@dustwave.xyz\n\n```mermaid\nflowchart TB\n```"
    page = rewrite_copy(source, "docs/ARCHITECTURE.md")
    assert_includes page, "support@example.com"
    refute_includes page, "test.operator"
    refute_includes page, "```mermaid"
    assert_includes page, "docs/ARCHITECTURE.md#system-map"
  end

  def test_many_source_urls_are_preserved_without_placeholder_collisions
    links = 12.times.map { |number| "https://github.com/aindaco1/pool/blob/main/file#{number}.md" }
    content = links.map { |url| "[Source](#{url})" }.join("\n")
    assert_equal content, rewrite_copy(content, "README.md")
  end

  def test_public_reference_omits_unreleased_notes_and_production_follow_up
    releases = "## 1.3.0\n\n### Dashboard\n\nReleased change.\n"
    changelog = "# Changelog\n\n## Unreleased\n\n### Added\n\nPending change.\n\n" + releases
    assert_equal "# Changelog\n\n" + releases, rewrite_copy(changelog, "CHANGELOG.md")

    plans = "## Prospective Product Work\n\n- [ ] A product change.\n"
    roadmap = "# Roadmap\n\n## Production performance follow-up\n\n- [ ] Recheck the audit.\n\n" + plans
    assert_equal "# Roadmap\n\n" + plans, rewrite_copy(roadmap, "docs/ROADMAP.md")
  end

  def test_source_map_links_follow_the_imported_commit
    with_fixture do |root, pool|
      pool_git = ["git", "-C", pool.to_s]
      assert system(*pool_git, "init", "--quiet")
      assert system(*pool_git, "add", ".")
      assert system(*pool_git, "-c", "user.name=Test", "-c", "user.email=test@example.com",
                    "-c", "commit.gpgSign=false", "commit", "--quiet", "-m", "Fixture")
      revision = Open3.capture2(*pool_git, "rev-parse", "HEAD").first.strip
      _out, err, status = run_sync(root, pool)
      assert status.success?, err
      map = root.join(SOURCE_MAP_DEST).read
      assert_includes map, "/blob/#{revision}/docs/ARCHITECTURE.md"
      assert_includes map, "/tree/#{revision}/docs/release-evidence/"
    end
  end

  def test_local_configuration_stays_plain_text_in_a_clean_checkout
    links = "[_config.local.yml](_config.local.yml) and [`_config.local.yml`](./_config.local.yml)"
    assert_equal "`_config.local.yml` and `_config.local.yml`", rewrite_copy(links, "README.md")
  end

  def test_missing_source_fails_before_any_writes
    with_fixture do |root, pool|
      pool.join("docs/WORKER_API.md").delete
      _out, err, status = run_sync(root, pool)
      refute status.success?
      assert_includes err, "Missing source file:"
      assert_empty root.glob("docs/**/*.md")
    end
  end

  def test_explicit_source_overrides_default
    with_fixture do |root, pool|
      moved = pool.sub_ext("-selected")
      FileUtils.mv(pool, moved)
      _out, err, status = run_sync(root, moved)
      assert status.success?, err
      assert root.join("docs/development/architecture.md").file?
    end
  end

  def test_curated_pages_are_not_overwritten
    with_fixture do |root, pool|
      curated = root.join("docs/development/workflows.md")
      curated.dirname.mkpath
      curated.write("# Follow the new guides\n")
      _out, err, status = run_sync(root, pool)
      assert status.success?, err
      assert_equal "# Follow the new guides\n", curated.read
    end
  end
end
