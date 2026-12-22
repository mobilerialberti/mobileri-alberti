# Individual product pages
The public build uses admin/catalog-data.json and admin/templates.json. Every
visible product in a visible category receives an AL and EN static HTML page.
The persistent product ID determines the address, so editing its name, code,
or category does not break links. The admin preview includes these pages.
Hidden/deleted products are removed at the next build. New ones are included
automatically, along with reciprocal hreflang and sitemap entries.

No separate database, runtime service, or paid plan is required for this feature.
Netlify hosting remains subject to the limits of the team's plan.

## Future .al domain
Register the domain separately, connect it to the existing Netlify project and
verify HTTPS. Set the build environment variable PUBLIC_SITE_URL to the new
production HTTPS origin (no path), then deploy once. The build updates canonical,
hreflang, sitemap, robots and structured-data URLs; relative catalogue links stay
intact. Check Identity callbacks and allowed URLs, Google Search Console, and
redirects from the old public domain separately. Do not set the variable to a
preview URL. No domain or account settings are modified by this change.
