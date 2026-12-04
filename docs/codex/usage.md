---
title: 'Codex: Usage Guide'
description: Install, connect, develop, and debug the Vielzeug MCP server.
---

[[toc]]

## Basic Usage

Run local stdio server:

```sh
npx -y @vielzeug/codex
```

Use shipped `mcp-setup.json` for machine-readable generic configuration. Client-specific configuration must use its documented MCP format.

## HTTP Mode

HTTP uses Streamable HTTP and binds loopback only:

```sh
npx -y @vielzeug/codex --port=3100
curl http://127.0.0.1:3100/health
```

Response includes snapshot version. Runtime bind validation and Host/Origin allowlists restrict access to localhost; no remote host mode exists. Programmatic HTTP hosting takes a `createServer` factory that returns a fresh, unconnected server with its request handlers registered. Dispose the host asynchronously and observe `disposed` when coordinating shutdown.

## Agent Skill

Codex ships a `vielzeug` agent skill: a `SKILL.md` that tells an AI agent working in _your_ project to discover packages through the MCP tools instead of guessing, to use the owning `@vielzeug/*` package instead of hand-rolling, and to build UI from Refine components, tokens, and theme whenever `@vielzeug/refine` is installed. Install it into the project:

```sh
npx -y @vielzeug/codex skills install
npx -y @vielzeug/codex skills install --target=.claude/skills
npx -y @vielzeug/codex skills install --force   # overwrite an existing copy
npx -y @vielzeug/codex skills install --check   # exit 1 when the installed copy is missing or stale
```

Without `--target`, the first existing directory among `.agents/skills`, `.github/skills`, and `.claude/skills` is used; when none exists, `.agents/skills` is created. The command refuses to overwrite an installed skill unless `--force` is passed. Install stamps `metadata.codex-version` into the skill frontmatter; rerun with `--force` after upgrading codex, or use `--check` in CI to catch a stale copy. Refine-, theme-, and behavior guidance lives in `references/` beside the installed skill and loads only when needed. The skill pairs with the MCP server: its lookups (`get-docs`, `refine-get-component`, `refine-validate-usage`, …) assume codex is connected, and it documents `node_modules` fallbacks for when it is not.

This installs only the **vielzeug consumer** skill (package discovery, Refine lookups). It does **not** install klugzeug workflow skills (`plan`, `build`, `test`, `review`, `docs`, `deliver`, `pipeline`, `onboard`). In the Vielzeug monorepo, workflow procedure lives under `~/.agents/skills/`; repo policy and validation gates live in root `AGENTS.md`.

## Local Development

Requires Node 22+ and root setup:

```sh
bun install
cd packages/codex
bun run test:unit
bun run test:integration
bun run dev
```

`test:unit` uses fixtures only. `test:integration` regenerates a current snapshot then checks real monorepo inputs.

`bun run dev` watches documentation and package inputs, regenerates `.dev/` through a staging swap, and restarts the server against it.

## Debugging

```sh
bun run dev
node src/cli.ts --port=3100 --debug
curl http://127.0.0.1:3100/health
```

`--debug` logs tool durations and expected catalog errors to stderr. Build `@vielzeug/refine` before generating snapshot when component metadata changes.

## Programmatic Usage

```ts
import { createCodexServer } from '@vielzeug/codex';
import { StdioServerTransport } from '@modelcontextprotocol/server/stdio';

const server = createCodexServer();

await server.connect(new StdioServerTransport());
```

`createCodexServer` loads the bundled snapshot by default and also registers the `refine-*`
component tools whenever the snapshot carries Refine components; there is nothing to opt into.
Pass `snapshot` (a path or an already-loaded snapshot object) to serve a different one.

## Best Practices

- Use `search` for capability discovery before loading broad docs; `get-docs` with a `section` returns one heading's slice instead of a whole page.
- Use `get-type-signature` before loading full docs: signatures are the real declaration text with JSDoc, resolved by the TypeScript checker at generate time.
- The server `instructions` carry the snapshot version. Compare it with the `@vielzeug/*` versions installed in the project before recommending APIs — the snapshot may lag the install.
- `--snapshot` points at a single `snapshot.json` (or its directory). Parsing is the expensive step: load once and pass the object to every server you create.
- Return a fresh configured server from `startHttpHost`'s `createServer` factory.
- Keep HTTP local. Use stdio for normal client integration.
- Run `bun run test:unit` before `bun run test:integration`.
