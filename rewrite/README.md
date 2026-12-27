# KartBlitz 3D

Use Node 24 in this directory. Run `npm ci`, then `npm run dev` locally. For validation, install Chromium via `npx playwright install chromium` on Linux or use Edge on Windows, then run `npm run check`. Only dist/ is public.

The branch workflow validates pushes and pull requests. Only a push to kartblitz-3d can publish. Create a separate Cloudflare Pages direct upload project kartblitz-3d with production branch kartblitz-3d. Set GitHub Actions secrets CLOUDFLARE_ACCOUNT_ID and KARTBLITZ_PREVIEW_TOKEN (Pages edit for the preview account). Do not reuse the Worker deployment token. Without preview access, CI retains a downloadable artifact and reports a warning. Roll back through the preview project's deployment history. Keep main, production bindings and legacy player records separate.
