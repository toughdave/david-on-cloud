# David on Cloud

[Portfolio](https://davidoncloud.com/) · [All projects](https://davidoncloud.com/projects.html) · [Public résumé](docs/T-David-Matthew-Resume.pdf) · [Version](VERSION)

I’m Tope David Matthew. I work in application and systems support. I trace faults, test fixes and write instructions people can use the next time a problem occurs. I’m based in Toronto and open to relocation.

## Selected work

- [From a support email to a resolved ticket](projects/support-ticket-workflow.html) shows how I handled assignment, triage and reply review in the support queue I built.
- [When two clients book the same slot](projects/booking-conflict-prevention-postgresql.html) shows why an availability check alone could let two requests through and how I tested the PostgreSQL safeguard.
- [A guide for each coaching role](projects/role-based-documentation-system.html) explains how I organized user documentation and checked links across the guides.
- [From a results backlog to same-day processing](projects/student-records-reconciliation-hub.html) covers the move from SMARTY to Gradent and the checks I used to reconcile records.
- [Checking a recurring report](projects/operational-reporting-automation-pipeline.html) covers preparing academic reports and reviewing exceptions. The [sample scripts](https://github.com/toughdave/scripting) use example data.

Each case identifies the kind of work, the period it covers and how the example is presented today. The site pairs a searchable skills and tools section with code examples, direct case links and an optional Fun Lab. The professional view works without enabling the effects.

## Build and preview

Use Node.js 24, npm and Python 3.12 with a virtual environment. From the repository root in Ubuntu or WSL, run

```bash
python3 -m venv /tmp/david-on-cloud-audit
source /tmp/david-on-cloud-audit/bin/activate
python3 -m pip install pypdf==5.1.0
npm ci
npm run build
node scripts/check-live.js --local
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Follow the [browser test instructions](tests/README.md) before release. The validation workflow also tests Chromium and Firefox after the build on pull requests, manual runs and pushes to `main`. Check direct links, reloads and ordinary card returns before approving a release. A push check alone cannot prevent an earlier automatic deployment.

The temporary `htmlhint` override scopes glob 14.0.9 to HTMLHint 1.9.2. Revisit it when HTMLHint supports a patched release directly. Avoid overriding glob across the tree because legacy rimraf expects its older API.

Open [the local site](http://127.0.0.1:8080/). The built site retains the real form endpoint. Use the mocked contact tests for local checks.

The full build compiles Tailwind, validates HTML, JavaScript, CMS data and references, runs regression tests and the content audit, then copies public files into `dist/`. Commit the compiled `css/utilities.css` after changing utility classes. CI checks that it matches the source. The full audit parses the CMS YAML, checks public PDFs for text and links, and tests the single-page résumé. The PDF regression test also checks structure and reading order.

## Content and generated files

Decap CMS uses [admin/cms-config.yml](admin/cms-config.yml) and the data in `js/*.json`. Each project has a stable ID. Keep its work type, period, original context, current implementation, cover, tags and notes consistent. The library opens `projects.html?project=<id>` and each case has its own permanent page at `projects/<id>.html`. The page generator also produces the sitemap. Social previews use JPG or PNG, while the gallery can use smaller WebP files.

After editing CMS content manually, regenerate and check the derived files.

```bash
node scripts/generate_home_fallback.js
npm run generate:llm-docs
npm run generate:pages
npm run build
node scripts/check-live.js --local
```

- `scripts/generate_home_fallback.js` keeps first-paint text, the portrait and links, education, role stories, contact fields and headline figures in `index.html` aligned with the JSON. It also generates the case directories in both `index.html` and `projects.html`. It checks its template anchors so a layout change cannot silently drop an editable field.
- `scripts/generate_llm_docs.js` produces `llms.txt`, `index.html.md` and `projects.html.md`. Include generated files with the source edits. The CMS workflow regenerates them after a CMS publish.
- `scripts/fact-lock.json` records the approved titles, periods, wording limits and content floors. Change those rules only when the underlying facts change. `npm run audit:snapshot` and `npm run audit:compare` can track changes in a local editing session.
- Keep machine paths and private review lists outside the repository. The optional `~/.config/davidoncloud/review-rules.json` contains string arrays named `phrases`, `experiencePatterns` and `resumePhrases`. If present, the audit also checks those local rules without echoing the matching terms. Clean builds enforce the shared facts, employment details, document and delivery checks.
- Only add approved public testimonials to the CMS. The section defaults to off and the empty list cannot be enabled. The repository is publicly visible even when a section is hidden.
- For public PDF edits, run `python3 scripts/build_resume.py` with ReportLab and licensed Arial fonts. Set `ARIAL_DIR` to a directory containing `arial.ttf` and `arialbd.ttf`. Recheck the résumé and the five printable case notes after generation. Keep the existing résumé URL to preserve previously shared links.
- `scripts/optimize_images.py` creates web-sized copies and keeps original images. The audit checks first-load assets, deferred embeds, share images and links to local files.

## Hosting and release checks

Vercel builds from `main` and serves only `dist/`. Its [build configuration](vercel.json) regenerates the CMS mirrors, checks references, runs `node scripts/audit.js --web` and Node regression tests, and checks the resulting release files. An unsupported claim in a CMS edit stops this build before the output is copied. The host runs every Node-only test suite, including the mocked contact form and delivery checks. Its dependency-free build checks PDF file markers and CMS references. Lint requires the npm development packages, and the PDF structure test requires Python and pypdf. Run `npm run lint` and `npm run build` locally for those checks and the full YAML audit. GitHub Actions also runs them. Complete the local checks before submitting changes to `main` because automatic hosting can start before CI finishes.

The build includes only images referenced by public content. Keep image URLs literal in CMS data, markup or styles, including any small and dark variants. A runtime-only filename assembled from parts will not be discovered. Unused originals remain in the checkout for recovery. The local release check rejects missing and unreferenced images under `dist/img/`.

DNS and email routing are separate from the site deployment. The canonical host is `davidoncloud.com`, with `www` redirecting to it. The login proxy for the CMS is a separate project. The public content policy blocks embedded frames and permits the configured analytics and form endpoints. HTML, content data, PDFs and unversioned case styles revalidate. Versioned CSS and JavaScript have long-lived caches, so bump their version with each release.

Before any authorized release, compare the reviewed commit with the current `main` branch. The CMS also writes to `main`. If either changed, reconcile the changes and repeat the build and review. Coordinate a pause in CMS edits during the final release window. Review validation and CodeQL results before updating `main`. Fast-forward to the exact tested version commit so its tag stays on the published history. The version commit’s `Auto ` prefix prevents a second CMS bump. Push only the approved release tag by name. Other local tags may belong to unrelated work.

Use `npm run deploy:staging` for a local dry run. After committing a reviewed batch, prepare its version commit and tag locally with the appropriate bump type.

```bash
printf 'Y\n' | bash scripts/bump_version.sh --type minor --local-only
```

The separate `npm run deploy` command publishes from a clean `main` and verifies the public release. A live check includes the HTTP status and content for a missing URL. The local Python server serves its own 404 for unknown routes. Check the custom error page locally at [404.html](http://127.0.0.1:8080/404.html).

For rollback, restore a previously verified host deployment if available. Revert the affected change and version commits on `main` and run the release checks before publishing the revert. Preserve the previous release tags. Website rollback leaves DNS, mail and third-party accounts unchanged.

## Contact

[Email](mailto:matthewtopedavid@gmail.com) · [LinkedIn](https://www.linkedin.com/in/tope-david-m-48076969) · [GitHub](https://github.com/toughdave)

## Licence

All rights reserved. David on Cloud.
