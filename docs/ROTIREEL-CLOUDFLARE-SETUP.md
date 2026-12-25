# RotiReel Cloudflare setup

RotiReel's media-share API runs as a separate Worker. It does not depend on the upstream OpenReel cloud Worker or its R2 buckets.

## One-time setup

Run these commands from the repository root after authenticating Wrangler with the Cloudflare account that owns video.dtplay.site:

    pnpm --filter cloud exec wrangler login
    pnpm --filter cloud exec wrangler r2 bucket create rotireel-shares
    pnpm --filter cloud exec wrangler r2 bucket create rotireel-shares-preview
    pnpm --filter cloud deploy:share
    pnpm --filter cloud deploy:share:preview

The production Worker is named rotireel-share. The preview Worker is named rotireel-share-preview. Production and preview use separate R2 buckets.

## Pages project

Create or select the Cloudflare Pages project named rotireel, connected to atevans1/rotireel. Keep main as the production branch. Preview deployments use the preview share Worker through the Wrangler service binding in apps/web/wrangler.toml.

Build and publish a preview from the development branch:

    pnpm install --frozen-lockfile
    pnpm deploy:preview

Before attaching video.dtplay.site, verify that the preview can open the editor, create and recover a project, import media, play the timeline, export a video, and create/open a 24-hour share link.

## Production cutover

Only after preview validation:
1. Confirm the Pages production service binding points to rotireel-share.
2. Deploy the Pages production build from main.
3. Attach video.dtplay.site to the Pages project and verify its certificate and routing.
4. Keep the existing production site untouched until the new host passes the smoke tests.

Do not copy the original OpenReel account's API tokens, R2 identifiers, or service bindings into RotiReel. Provision RotiReel resources in the account that owns the target domain.
