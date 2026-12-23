# Browser checks for projects

The browser tests use a temporary server on 127.0.0.1 with an automatically assigned port. They serve the existing `dist/`, block external requests and close the server on exit. Pull requests, pushes to `main` and manual validation workflows run these checks after the build. Run them before release as well, because hosting can start before push checks finish. The deployment build has no browser dependency.

Use Node 24, npm 11, Python 3 and the PDF packages described in the main README. The package lock pins Playwright 1.58.2, which uses Chromium revision 1208 and Firefox revision 1509. Install missing operating system libraries with the Playwright installer on a suitable development machine if necessary.

```bash
npm ci
npm run build
npx playwright install chromium firefox
npm run test:browser
```

To test one engine against an existing loopback server, specify the actual port and keep the trailing slash.

```bash
BROWSER=firefox node tests/browse-projects.cjs http://127.0.0.1:8080/
```

The hero checks activate the skill labels and orbit links and verify that the preview keeps the page in place. The experience checks cover all five roles with and without scripts, the concurrent role, direct links, the keyboard, artwork and floating controls. The gallery checks exercise the gallery and featured carousel at desktop and phone widths, all active filters, case notes, keyboard scrolling from the dialog and close button, wraparound, deep links, Escape, focus return, history traversal, late fragment scrolling during Back and reduced motion. The no-argument run uses Chromium and Firefox. With the matching WebKit runtime installed, use `BROWSER=webkit npm run test:browser` for a separate run. Set `CHROMIUM_PATH` or `FIREFOX_PATH` to point to the correct Playwright executable for that engine. The single-engine run also accepts `BROWSER_PATH`.

## Firefox setup on Ubuntu 24.04 x64

If the standard installer hangs after downloading Firefox and leaves a partial browser directory, use an isolated directory for the matching official build. The following fallback was checked with Firefox 146.0.1. The digest is specific to this archive and Playwright revision.

```bash
set -e
browser_dir=$(mktemp -d)
curl -fL 'https://cdn.playwright.dev/dbazure/download/playwright/builds/firefox/1509/firefox-ubuntu-24.04.zip' -o "$browser_dir/firefox.zip"
echo "8690bdaf3614f2b311dd711536675508d62a0ac4ce13dd380807494d1a13cf87  $browser_dir/firefox.zip" | sha256sum -c -
unzip -q "$browser_dir/firefox.zip" -d "$browser_dir"
FIREFOX_PATH="$browser_dir/firefox/firefox" npm run test:browser
```

## Earlier review environment

The earlier Firefox 131 checks used Playwright 1.48.0 and Firefox revision 1465. For a historical comparison, run these commands from a clean, built v5.29.1 checkout with the loopback server already running. The newer checkout has its own pinned dependency.

```bash
legacy=$(mktemp -d)
npm install --prefix "$legacy" --ignore-scripts --no-audit --no-fund playwright@1.48.0
PLAYWRIGHT_BROWSERS_PATH="$legacy/browsers" "$legacy/node_modules/.bin/playwright" install firefox
NODE_PATH="$legacy/node_modules" PLAYWRIGHT_BROWSERS_PATH="$legacy/browsers" BROWSER=firefox node tests/browse-projects.cjs http://127.0.0.1:8080/
```

These tests exercise desktop browser engines with resized viewports. Physical phones and assistive technology require separate checks.
