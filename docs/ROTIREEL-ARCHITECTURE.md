# RotiReel Studio — Product Architecture

**Product:** RotiReel Studio  
**Production host:** https://video.dtplay.site  
**Repository:** https://github.com/atevans1/rotireel  
**Upstream engine:** OpenReel Video  
**Status:** Foundation planning

## Product direction

RotiReel is a branded, browser-based professional video editor built on the OpenReel editing engine. The fork retains the upstream engine and its MIT licence obligations while introducing a distinct product identity, workflows, and AI services.

The initial release prioritizes desktop Chrome and Edge. Mobile users may access the dashboard and project library, but professional timeline editing is capability-gated by device/browser performance.

## Brand system

- Purple: `#6A0DAD`
- Gold: `#F0C419`
- Near-black: `#060607`
- Product name: RotiReel Studio
- Product descriptor: Professional Video Editing & AI Studio

Use semantic CSS variables rather than scattering brand hex values through components. Keep contrast accessible and preserve clear focus states.

## Product modules

### 1. Editor

Retain the existing OpenReel timeline, preview, media pipeline, effects, audio processing, undo/redo, local persistence, and export engine. Rebrand UI surfaces without rewriting the editing core.

### 2. AI Studio

Build a provider-independent AI orchestration layer. AI should understand project metadata and timeline structure, propose edit operations, and only apply validated operations through the existing action system.

Security requirements:
- Never expose server-side provider credentials in browser bundles.
- Validate model-generated tool arguments against strict schemas.
- Require user confirmation for destructive, costly, or privacy-sensitive actions.
- Keep edits undoable and log AI job metadata without storing secrets.
- Apply per-user rate and cost limits when authenticated AI services are introduced.

### 3. Caption Studio

Plan for transcription, editable subtitles, timing adjustment, word highlighting, caption presets, and SRT/VTT import/export. Nigerian English support should be tested with real speech samples before being marketed as accurate.

### 4. Media Library

Support local media import first. Cloud media storage is an optional later capability; large media blobs must not be stored in relational database rows.

### 5. Templates and Brand Kit

Provide reusable social-video layouts, intros/outros, title treatments, lower thirds, brand colors, fonts, logos, and watermark settings.

### 6. Export Centre

Retain the current export engine. Provide tested presets for vertical 9:16, landscape 16:9, and square 1:1 output. Make codec and resolution availability dependent on browser capabilities and device resources.

## Architecture boundaries

- **Editing engine:** Existing `packages/core`; preserve upstream attribution and avoid broad refactors.
- **Web application:** Existing `apps/web`; product identity and workflow additions live here.
- **AI orchestration:** Add a separate adapter/service boundary; do not couple UI components directly to a single model provider.
- **Local projects:** Continue using the existing IndexedDB/project serialization flow.
- **Cloud metadata:** Supabase may later provide authentication, project metadata, user settings, and job records.
- **Cloud media:** Cloudflare R2 may later hold optional uploaded/exported assets. Keep storage provider interfaces abstract.
- **Hosting:** Cloudflare Pages is the target because the project already uses Wrangler and requires cross-origin isolation headers for media processing.

Supabase and R2 are architectural recommendations only. No project, credentials, bucket, database, or production binding is configured by this document.

## Deployment requirements

Target Cloudflare Pages project name: `rotireel`  
Target custom domain: `video.dtplay.site`

Preserve these headers in production:
- `Cross-Origin-Opener-Policy: same-origin`
- `Cross-Origin-Embedder-Policy: require-corp`

They are required for browser features used by the editor, including SharedArrayBuffer-based processing. Validate all media-worker, WASM, and cross-origin asset behavior after deployment.

Do not point DNS or change production traffic until a successful preview build and smoke test have been completed.

## Delivery sequence

1. Establish RotiReel identity and isolated deployment configuration.
2. Audit editor entry points, routes, localization, and existing branding.
3. Add a branded project dashboard without disturbing editor state or save behavior.
4. Integrate and test existing editor routes and local project recovery.
5. Add AI Studio behind a secure provider adapter with schema-validated actions.
6. Build caption, templates, media library, and brand kit workflows incrementally.
7. Run typecheck, lint, unit tests, production build, and browser smoke tests.
8. Configure Cloudflare Pages and the custom domain only after preview validation.

## Performance and product claims

Treat 1080p as the baseline target. 4K performance depends on GPU, browser, memory, codecs, and layer count. Do not promise uniform 4K performance across devices. Prefer proxy workflows or reduced preview resolution where needed.

## Upstream licence and provenance

This repository is derived from OpenReel Video. Preserve the original MIT `LICENSE` and copyright notices in source files and third-party notices. Product rebranding does not remove upstream attribution or licence obligations.
