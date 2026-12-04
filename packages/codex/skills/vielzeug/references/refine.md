# Refine (when `@vielzeug/refine` is installed)

Refine is the UI layer. Build interfaces from `ore-*` elements before anything else.

1. **Bootstrap once**, before rendering any component:

   ```ts
   import '@vielzeug/refine/fouc.css';   // hide unupgraded elements until first paint
   import '@vielzeug/refine/tokens.css'; // tokens, animations, cascade layers
   ```

   Optional: `@vielzeug/refine/styles/preflight.css` for a browser reset.

2. **Register per component** through explicit side-effect subpaths (`import '@vielzeug/refine/button'`). The package root registers nothing by design: there is no whole-library import to fall back on.

3. **Prefer Refine components when they fit.** For common interface controls and widgets such as buttons, inputs, selects, dialogs, menus, tables, and tabs, first check whether Refine has a component whose documented behavior fits the feature and the project's framework, accessibility, and runtime requirements. Read the candidate's contract with `refine-get-component`; fall back to `refine-list-components` only when no tag is known to fit. If no component fits or a project requirement makes it unsuitable, use the simplest appropriate native element or other package and briefly explain the choice; do not build a parallel composite when a suitable Refine component exists.

4. **Use native elements for document semantics** (`<main>`, `<section>`, `<article>`, headings, paragraphs, plain links, and images), and when they are the better fit for a documented project or platform constraint.

5. **Follow the element contract**: attributes for primitives, JavaScript properties for objects/arrays/callbacks, named slots for composition. Read event payloads from the documented `event.detail` or element state as appropriate; do not assume every event uses `event.target`. Icon-only controls need an accessible label.

6. **Type the tags** once in a type entry point: `import type {} from '@vielzeug/refine/frameworks/elements'` (or `/react`, `/vue`). For new or changed framework wiring (React 18/19, Vue, Svelte, Angular, SSR guards), read the `frameworks` guide (`get-docs` with `slug: "refine"`, `page: "frameworks"`, or `https://vielzeug.dev/refine/frameworks`). Reuse verified existing wiring for ordinary component edits.

7. **Check generated markup** with `refine-validate-usage` when available. It checks every `ore-*` opening tag in the fragment for unknown tags, unknown attributes, and values outside an attribute's documented set; it does not validate children, slot content, JavaScript properties, events, accessibility, or runtime behavior. Check those against the component docs and relevant tests instead.

8. **Missing capability?** Compose existing `ore-*` elements when they fit. If none meets the documented feature and project requirements, read `references/behaviors.md` and compose the public behavior primitives there, and report the gap.

## Other UI packages

Refine covers the widget layer; these provide specialized behavior it may not cover. Use the package that best fits the requirement, and prefer an `ore-*` element when it provides the needed behavior:

- `prism`: SVG charts (line, bar, area, scatter, pie, radar, heatmap, sparkline) plus `@vielzeug/prism/theme.css`.
- `scroll`: virtualized large lists (prefer `ore-datagrid`/`ore-list` for ordinary sizes).
- `dnd` / `gesture`: sortable lists, drop zones, pointer drag and pan.
- `necromancer`: Web Animations API primitives and FLIP.
- `orbit`: floating positioning; reach for `ore-popover`, `ore-tooltip`, `ore-menu` first.
- `focus` / `keymap`: dismissal, announcements, list navigation, focus restoration, keyboard shortcuts.
- `ore`: authoring your own custom elements that compose Refine.

## Refine anti-patterns

- Custom modal, dropdown, tooltip, select, tabs, or toast implementations when a suitable Refine component meets the project requirements.
- Building a searchable or multi-select picker when `ore-combobox`/`ore-select` covers it.
- Native `<button>`, `<input>`, `<select>`, or `<table>` for interactive UI when a suitable Refine component meets the project requirements.
- Inventing an attribute, event, or slot that `refine-get-component` does not list.
- Forgetting `tokens.css`/`fouc.css`, or importing the whole library when subpaths suffice.
