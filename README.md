# RotiReel Studio

**Professional video editing and AI creative studio**  
Production target: **[video.dtplay.site](https://video.dtplay.site)**

RotiReel Studio is a branded browser-based video editor built on the OpenReel Video editing engine. It is designed to make professional video editing, social-video production, captions, creative templates, and AI-assisted workflows accessible from one workspace.

> This repository is a derivative work of [OpenReel Video](https://github.com/Augani/openreel-video). The upstream MIT licence and copyright notices are retained. See [LICENSE](LICENSE).

## Current foundation

The current codebase retains the upstream editor engine and its existing capabilities, including:

- Multi-track video, audio, image, text, and graphics timelines.
- Frame-accurate editing, trimming, splitting, transitions, and keyframes.
- GPU-accelerated preview paths using WebGPU with browser-compatible fallbacks.
- Audio processing, mixing, effects, and waveform workflows.
- Color tools, LUT support, text animation, and subtitle workflows.
- Local project persistence, undo/redo, recovery, and export tools.
- AI editing integrations already present in the upstream codebase.

RotiReel-specific product development is being introduced incrementally so the underlying editing and recovery flows remain stable.

## Product direction

The roadmap includes the following RotiReel product areas:

1. **RotiReel Editor** — the professional multi-track editing workspace.
2. **AI Studio** — a timeline-aware assistant with validated, undoable edit actions.
3. **Caption Studio** — editable subtitles, timing controls, caption styles, and subtitle import/export.
4. **Media Library** — searchable project media and reusable creative assets.
5. **Template Studio** — reusable layouts for vertical, landscape, and square video.
6. **Brand Kit** — logos, colors, fonts, watermarks, and lower thirds.
7. **Export Centre** — device-aware output settings and social-video presets.

Roadmap items are not represented as shipped features until implemented and tested.

## Brand

- Purple: `#6A0DAD`
- Gold: `#F0C419`
- Near-black: `#060607`

## Development

Requirements: Node.js 18+ and pnpm (the repository pins a pnpm package manager version).

```bash
git clone https://github.com/atevans1/rotireel.git
cd rotireel
pnpm install
pnpm dev
```

Build and verify:

```bash
pnpm build
pnpm typecheck
pnpm test
pnpm lint
```

The editor uses browser media APIs and WebAssembly. The web build must retain the cross-origin isolation headers configured in `apps/web/public/_headers`:

- `Cross-Origin-Opener-Policy: same-origin`
- `Cross-Origin-Embedder-Policy: require-corp`

## Deployment

The intended production host is `video.dtplay.site`. The Cloudflare Pages project is configured as `rotireel` in `apps/web/wrangler.toml` and the web package deployment scripts.

Do not switch production DNS or production traffic until a preview deployment has passed build, editor-load, media-import, project-recovery, and export smoke tests. The existing share-service binding must also be provisioned for the RotiReel Cloudflare environment before relying on cloud share endpoints.

## Architecture notes

See [docs/ROTIREEL-ARCHITECTURE.md](docs/ROTIREEL-ARCHITECTURE.md) for product boundaries, AI security requirements, proposed cloud services, deployment constraints, and staged delivery.

## Upstream attribution

RotiReel builds upon OpenReel Video by Augustus Otu and contributors. The original MIT licence is included in this repository. Existing upstream copyright notices and third-party notices must remain intact in derivative distributions.
