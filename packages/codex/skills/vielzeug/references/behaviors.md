# Behavior-first composition (when no `ore-*` component fits)

When no Refine component fits, compose the public behavior primitives instead of hand-writing their logic. Never write your own `document` click listeners, ad-hoc `keydown` switches, focus-restoration code, or live-region markup: these primitives already handle shadow roots, stacked surfaces, and screen readers correctly.

| Need                                              | Use                                                                    |
| ------------------------------------------------- | ---------------------------------------------------------------------- |
| Popup positioning next to a trigger               | `orbit` `createPositioner` / `autoUpdate` (prefer `ore-popover` first) |
| Dismiss on outside pointer / Escape               | `focus` `createDismissal`                                              |
| List navigation with typeahead                    | `focus` `createListNavigation`                                         |
| Grid navigation                                   | `focus` `createGridNavigation`                                         |
| Return focus after a popup closes                 | `focus` `captureFocus` / `restoreFocus`                                |
| Recover focus when the focused element is removed | `focus` `rescueFocus`                                                  |
| Screen-reader announcements                       | `focus` `announce`                                                     |
| Keyboard shortcuts and chords                     | `keymap` `createKeymap`                                                |
| Reordering (pointer and keyboard)                 | `dnd` sortable                                                         |
| Virtualized rows                                  | `scroll` (prefer `ore-datagrid`/`ore-list` first)                      |
| Fuzzy search and match highlighting               | `scout`                                                                |
| Drag, pan, pinch, long-press gestures             | `gesture`                                                              |
| Element size, viewport, media state               | `sentinel`                                                             |

Every stateful primitive takes an `AbortSignal` or returns a `dispose()`; tie it to the owner's lifecycle. (`announce` is stateless and needs no cleanup.)

## Verify after composing behaviors

Before reporting a composed control as done:

1. **ARIA state:** after each transition, assert the trigger's `aria-expanded`/`aria-controls`, the active item (`aria-activedescendant` or roving `tabindex`), and `aria-selected`/`aria-checked`/`aria-disabled`. With `@vielzeug/assay`, use `within`/`queryInShadow` plus `eventually`.
2. **Interaction states:** with assay `fireKeyDown`/`fireClick`, cover open (Enter/Space/ArrowDown), Arrow/Home/End navigation, typeahead, skipped disabled items, selection, Escape closing with focus back on the trigger, outside-pointer dismissal, and no-op after `dispose()`.
3. **Automated accessibility:** run an axe scan in both closed and open states with the project's existing axe setup. Without one, mark the scan `[VERIFY]`; do not claim it passed, and do not add an axe dependency without approval.
4. **Real browser:** check that `:focus-visible`, hover, and disabled styles are visible and token-driven, and that outside dismissal works across a shadow root. jsdom cannot check these.
5. **Report:** list each command that ran and its result; mark every unchecked item `[VERIFY]` with the reason.

## Anti-patterns

- Hand-written `document` click listeners, ad-hoc `keydown` switches, manual focus restoration, or custom live-region markup instead of `focus` `createDismissal`, `createListNavigation`, `captureFocus`/`restoreFocus`, and `announce`.
