# Running this portfolio

## Project Summary
I manage this site’s publishing and domain setup. My release checks catch broken project links, missing images and outdated résumé downloads.

## Work Context
Personal portfolio, 2025–2026. I maintain this site from the content editor through to the public pages. A change to one project can affect its gallery card, case page and links from the homepage.

## Release checks
I regenerate the pages and check that the sitemap, images and résumé match the reviewed build. A short test from the homepage to the case and back catches broken navigation that a file check can miss.

## How it works
Decap CMS stores edits in GitHub. Vercel serves the generated site. I manage DNS and mail forwarding through Porkbun, separately from website releases.

## A closer look
The main site and the CMS sign-in service run separately. A public page can load even if an editor cannot sign in. These two paths need separate checks after a release.

## Related material
https://github.com/toughdave/david-on-cloud
