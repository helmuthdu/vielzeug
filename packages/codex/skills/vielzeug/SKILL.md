---
name: vielzeug
description: 'Use when a project depends on any @vielzeug/* package: pick the owning package instead of hand-rolling, and use Refine components, tokens, and theme whenever @vielzeug/refine is installed. Applies to features, fixes, refactors, and UI work in consuming apps.'
---

# Vielzeug

Vielzeug is a monorepo of independently published TypeScript packages. "Zero dependency" refers to external (non-`@vielzeug`) runtime dependencies; `@vielzeug/*` dependencies are encouraged when they reduce duplication. This skill keeps an agent working _with_ the installed packages: discover what exists, use the owning package, and build UI from Refine when it is present.

## Detect

1. Read `package.json` (`dependencies`, `devDependencies`, `peerDependencies`) and list every `@vielzeug/*` entry, resolving each installed version from `node_modules/@vielzeug/<pkg>/package.json` when present, otherwise from the package-manager lockfile. When codex's MCP server is connected, its server instructions report the snapshot version its answers describe: compare it with the installed versions before recommending APIs, and treat the installed package as authoritative when they differ.
2. Note whether `@vielzeug/refine` is installed. If it is, read `references/refine.md` and `references/theme.md` before any UI work; when no `ore-*` component fits, also read `references/behaviors.md`.
3. Read the project's own agent contract (`AGENTS.md`, `.github/copilot-instructions.md`) first: project rules win over this skill. Also load the nearest subtree `AGENTS.md` before editing inside it (index at the end of root `AGENTS.md`).

## Discover, don't recall

Never guess exports, attributes, events, slots, or token names. Look them up:

| Question                                                    | MCP tool (`@vielzeug/codex`)                                   | Offline fallback                                                                                         |
| ----------------------------------------------------------- | -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Which package solves X?                                     | `search`, `list-packages`                                      | the package list below                                                                                   |
| How do I use package X?                                     | `get-docs` (`slug`, `page`, optional `section`)                | `node_modules/@vielzeug/<pkg>/README.md`                                                                 |
| Exact signature of an export                                | `get-type-signature` (`symbol`, optional `slug`)               | the declaration file named by the installed manifest's matching export                                   |
| Runnable example                                            | `get-package` (example ids), `get-example`                     | package README; `docs/<pkg>/examples/` when the Vielzeug repository is checked out                       |
| Which Refine components exist?                              | `refine-list-components` (tags + summaries)                    | `rg '"tagName"' node_modules/@vielzeug/refine/dist/custom-elements.json`                                 |
| Attributes, properties, events, slots, CSS parts of `ore-*` | `refine-get-component`                                         | extract the matching `tagName` declaration from the manifest with a JSON parser                          |
| Component CSS custom properties                             | `refine-get-component` (`cssProperties` field)                 | extract the component's `cssProperties` from the manifest                                                |
| Global design tokens                                        | `refine-get-tokens`, or targeted search in installed theme CSS | `node_modules/@vielzeug/refine/dist/styles/theme.css` or checkout `packages/refine/src/styles/theme.css` |
| Are component tags, attributes, and values valid?           | `refine-validate-usage`                                        | compare against the manifest                                                                             |

Look each thing up once, from the smallest source that answers it: reuse a lookup already in this task while its version and relevant inputs remain unchanged; read one component with `refine-get-component` instead of listing the whole catalog; pass the narrowest known prefix (prefer an exact token name when known) to `refine-get-tokens`; fetch the one `get-docs` page (or single `section` of it) that answers the question. Verified installed declarations or checkout source are sufficient evidence without an additional docs fetch. Offline, use targeted searches to locate source or CSS; extract a component declaration from the JSON manifest with a structured parser rather than dumping the manifest.

`refine-get-tokens` reads the theme custom properties from `theme.css`. For an exact token name, pass it as `filter`; an empty result means the token does not exist in the theme.

Codex serves a versioned snapshot, which may not match the versions installed in the project. The server instructions carry the snapshot version: compare it with the installed `@vielzeug/*` versions. When they differ, treat the installed package's declarations, docs, and runtime as authoritative; do not use newer snapshot APIs unless the dependency is deliberately updated. Treat the generated package list as a discovery aid, not proof that no other package exists.

`get-docs` serves every bundled docs page by path (`index`, `api`, `usage`, and extras such as Refine's `frameworks`, `theming`, `accessibility`, and `components/<name>`); `get-package` lists a package's pages. Offline, read the same pages from `https://vielzeug.dev/<pkg>/<page>` or the checkout's `docs/<pkg>/`.

If MCP is unavailable, use the offline fallback first. Check installed packages and the lockfile when the generated package list has no match. If the needed information is still unavailable and MCP setup would help, ask before running `npx -y @vielzeug/codex` or changing MCP configuration; setup details are in `node_modules/@vielzeug/codex/mcp-setup.json`. Keep the installed skill current with `npx -y @vielzeug/codex skills install --check`.

## Use the owning package

If a need matches a package below, use that package. Do not reimplement signals, fetch wrappers, validation, routing, i18n, DI, date math, storage, or event buses by hand, and do not add a third-party library for a need an installed `@vielzeug/*` package already covers. Prefer installing the matching `@vielzeug/*` package over a third-party one when the project already uses Vielzeug, but ask before adding a dependency.

<!-- GENERATED:skill-packages:BEGIN -->

- `@vielzeug/archive`: Community content publishing for Cloudflare Workers + D1: a hardened Worker core over per-collection payload schemas
- `@vielzeug/arsenal`: Non-trivial TypeScript utilities: retry, cancellation, cache, safe-path, serialization, prototype-pollution-guarded collections
- `@vielzeug/assay`: Framework-agnostic DOM testing primitives: scoped queries, event dispatch, async waiting
- `@vielzeug/atlas`: Spatial math, camera, and indexing primitives for 2D canvases
- `@vielzeug/bard`: Lifecycle-owned Web Audio mixing: buses with ducking, buffered SFX and sprites, procedural synth, streamed tracks, and crossfading music decks
- `@vielzeug/beacon`: Guided onboarding and contextual product tours for web applications
- `@vielzeug/clockwork`: Framework-neutral finite state machines with pure transitions and actors
- `@vielzeug/coins`: Currency formatting and exchange utilities for monetary arithmetic
- `@vielzeug/conduit`: Typed dependency injection container
- `@vielzeug/courier`: Typed HTTP client with bounded structured-key caching, prefetching, immutable middleware, and structured errors
- `@vielzeug/dnd`: Drag-and-drop: drop zones and sortable lists
- `@vielzeug/familiar`: Web Worker pool with tasks, timeouts, cancellation
- `@vielzeug/flux`: Minimal push streams with explicit ownership, bounded buffering, and structural bridges
- `@vielzeug/focus`: Framework-neutral dismissal, live-region announcements, list navigation and focus restoration primitives
- `@vielzeug/forge`: Typed form state, validation, submission
- `@vielzeug/gesture`: Framework-neutral pointer drag, pan, pinch, and wheel recognition with lifecycle-owned handles
- `@vielzeug/herald`: Typed synchronous event bus with wildcard subscriptions, one-shot waits, and lifecycle tracing
- `@vielzeug/illusionist`: Typed, deterministic, locale-aware fake data generator with seeded PRNG
- `@vielzeug/ink`: Causal stroke stabilization, smoothing, speed-based width profiling, and SVG path output
- `@vielzeug/keymap`: Headless keyboard shortcut manager with chord sequences
- `@vielzeug/ledger`: Serialized reversible command history with atomic framework-neutral state and cancellation ownership
- `@vielzeug/lingua`: Typed i18n with pluralization and lazy locale loading
- `@vielzeug/mesh`: Backendless peer-to-peer session transport over WebRTC data channels with manual pairing and host-authoritative star topology
- `@vielzeug/necromancer`: Lifecycle-owned Web Animations API primitives with native access, per-handle groups, and additive FLIP
- `@vielzeug/orbit`: Floating UI positioning with lifecycle-owned geometry and middleware
- `@vielzeug/ore`: Functional web-component authoring on top of ripple
- `@vielzeug/palette`: Color parsing, conversion, mixing, and contrast for design tools
- `@vielzeug/patchwork`: RFC 6902 JSON Patch: structural diff, immutable apply, and guarded tryApply for sync protocols.
- `@vielzeug/postmaster`: Typed durable job outbox with leased processing, retries, and dead-letter recovery
- `@vielzeug/prism`: Responsive SVG charts with explicit updates: line, bar, area, scatter, pie, radar, heatmap, sparkline
- `@vielzeug/pulse`: Typed WebSocket client with channels, rooms, presence, reconnect
- `@vielzeug/refine`: Accessible, themeable web components built on ore
- `@vielzeug/ripple`: Reactive runtime primitives: signals, derived values, effects, scopes, watchers, and async resources
- `@vielzeug/rune`: Structured scoped logger with remote transport
- `@vielzeug/sandbox`: Sandboxed iframe runtime with typed postMessage state bridge
- `@vielzeug/scout`: Trigram fuzzy-search index with highlighting and reactive layer
- `@vielzeug/scribe`: Safe Markdown prose: deterministic parser, XSS-safe DOM and HTML renderers, outline and plain-text extraction.
- `@vielzeug/scroll`: Virtual list engine for large datasets
- `@vielzeug/sentinel`: Subscribable snapshots for external browser environment state
- `@vielzeug/sigil`: QR code generation and scanning: pure matrix encoder, SVG and canvas renderers, native BarcodeDetector scanning
- `@vielzeug/sourcerer`: Reactive collection sources with local, page, cursor, and infinite pagination
- `@vielzeug/spell`: Zero-dependency schema validation with Standard Schema interoperability
- `@vielzeug/stage`: Retained-mode 2D canvas stage engine with DPR-aware layers, dirty repaints, and PNG export
- `@vielzeug/tabula`: Typed CSV and TSV: RFC 4180 parser with schema-validated rows, streaming reader, and safe serializer.
- `@vielzeug/tandem`: Offline-first sync engine with rev baselines, tombstoned deletions, and idle-batched pushes
- `@vielzeug/tavern`: Table sessions over mesh: host-owned state replication with guest command forwarding
- `@vielzeug/tempo`: Temporal-powered date utilities
- `@vielzeug/vault`: Adapter-free typed storage core with focused browser and SQLite subpaths
- `@vielzeug/ward`: Ordered authorization rules with immutable policies and typed decisions
- `@vielzeug/wayfinder`: Client-side router with middleware and guards
- `@vielzeug/wire`: Edge routing and graph ordering for node editors

<!-- GENERATED:skill-packages:END -->

Common compositions (verify unfamiliar APIs from the smallest applicable source above before writing code):

- **State**: `ripple` signals/derived/effects; `clockwork` when state is a finite machine; `ledger` for undo/redo.
- **Data**: `courier` for HTTP with caching and structured errors; `sourcerer` for paged/cursor/infinite collections; `vault` for storage; `postmaster` for durable jobs; `scout` for fuzzy search; `mesh` for backendless peer sessions on a LAN; `sigil` for QR generation/scanning: prefer `ore-qr-code` / `ore-qr-scanner` when Refine is installed.
- **Forms**: `forge` for form state, validation, and submission; `spell` for schemas; render fields with Refine inputs when Refine is installed.
- **App shell**: `wayfinder` routing; `conduit` DI; `herald` events; `lingua` i18n; `rune` logging; `ward` authorization; `keymap` shortcuts.
- **Dates**: `tempo` for date utilities; do not hand-roll date math.
- **Own cleanup** for every stateful handle or subscription whose API documents disposal or unsubscription, and tie it to the owner's lifecycle. Pure functions and value-returning APIs need no cleanup; verify the specific API contract rather than assuming it returns a disposable.

## Anti-patterns

- Hand-rolled signals, fetch wrappers, validators, routers, i18n, or DI when the package is installed.
- Leaking effects, subscriptions, or clients past their owner's lifetime.

## Done when

- Every new capability maps to an installed `@vielzeug/*` package or is justified as out of scope.
- No parallel implementation of something an installed package provides.
- With Refine installed: component choice follows `references/refine.md`; theme rules from `references/theme.md`; composed controls follow `references/behaviors.md` when no `ore-*` component fit.
- Every API that documents an owned resource or cleanup operation is integrated with the owning lifecycle; pure and value-returning APIs are not given invented cleanup.
- Claims about package APIs were verified from an applicable lookup, installed declarations, or checkout source, not recalled; completion does not require repeating unchanged evidence.
