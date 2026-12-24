# Change Log - @vielzeug/ore

This log was last generated on Thu, 24 Dec 2026 03:43:29 GMT and should not be manually modified.

## 26.12.3

Thu, 24 Dec 2026 03:43:29 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
## 26.12.2

Wed, 16 Dec 2026 07:49:43 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
## 26.12.1

Fri, 11 Dec 2026 04:09:52 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
## 26.12.0

Fri, 04 Dec 2026 08:16:58 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
## 26.11.33

Mon, 23 Nov 2026 09:37:21 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
## 26.11.32

Mon, 23 Nov 2026 06:45:32 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
## 26.11.31

Sun, 22 Nov 2026 21:23:30 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
## 26.11.30

Sun, 22 Nov 2026 06:11:08 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
## 26.11.29

Sat, 21 Nov 2026 18:46:32 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
## 26.11.28

Fri, 20 Nov 2026 09:18:31 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
## 26.11.27

Thu, 19 Nov 2026 21:35:32 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
## 26.11.26

Thu, 19 Nov 2026 20:05:01 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
## 26.11.25

Thu, 19 Nov 2026 09:06:34 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
## 26.11.24

Wed, 18 Nov 2026 14:27:22 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
## 26.11.23

Wed, 18 Nov 2026 09:39:29 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
## 26.11.22

Tue, 17 Nov 2026 07:34:49 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
## 26.11.21

Mon, 16 Nov 2026 17:10:57 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
## 26.11.20

Mon, 16 Nov 2026 15:20:18 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
## 26.11.19

Sun, 15 Nov 2026 10:17:59 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
## 26.11.18

Sun, 15 Nov 2026 09:34:00 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
## 26.11.17

Fri, 13 Nov 2026 19:37:26 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
## 26.11.16

Fri, 13 Nov 2026 06:00:21 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
## 26.11.15

Thu, 12 Nov 2026 23:04:49 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
## 26.11.14

Thu, 12 Nov 2026 20:00:45 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
## 26.11.13

Thu, 12 Nov 2026 15:13:50 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
## 26.11.12

Wed, 11 Nov 2026 21:47:10 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
## 26.11.11

Wed, 11 Nov 2026 18:02:30 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
## 26.11.10

Wed, 11 Nov 2026 13:20:56 GMT

### Major changes

- watchEffect() (and onElement()) now throw OreApiError outside setup instead of creating an unowned effect; bind() with an explicit target still works outside setup and returns its disposer.
- attribute bindings to a child's registered prop now go through one write path: null/undefined/false reset to the prop's parsed default, strings are parsed, and other values (objects, functions, numbers) pass through unchanged.
- renderHook() runs setup inside a generated define() host (exposed as element), so hooks behave exactly as in components; cleanups run one microtask after dispose(). New { formAssociated } option enables useField() and onFormReset().
- html`` results are opaque and single-use: HTMLResult no longer exposes mount(), and rendering or interpolating the same result twice throws OreApiError. Call the template function again for another copy.
- remove live() and LiveBinding: use model() for two-way form bindings, which keeps the stale-write guard; plain attribute bindings to form controls always write.

### Minor changes

- onEvent() accepts custom event names with a plain Event listener.
- define() infers prop types from props without an explicit generic; raw PropDef objects are first-class and every invalid prop definition is reported in one OreApiError.

### Patches

- template listeners and per-render teardown register on the active ripple scope instead of a separate cleanup list
- each() fallback content stays reactive across an empty-to-empty list update; prop state survives a full disconnect/reconnect; component lifecycle reduced to one per-connection context.
## 26.11.9

Tue, 10 Nov 2026 21:47:05 GMT

### Minor changes

- same-turn node moves preserve component state (deferred disconnect teardown), each() reconciles with minimal node moves and detached single-connect item creation, slot observers skip non-slot mutations, attribute writes use cached per-name plans
## 26.11.8
Mon, 09 Nov 2026 05:44:57 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
## 26.11.7
Sun, 08 Nov 2026 08:30:51 GMT

### Patches

- Track reactive node-slot bindings through their source so nested template bindings dispose exactly when the slot's nodes are replaced
## 26.11.6

Fri, 06 Nov 2026 13:25:51 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
## 26.11.5

Thu, 05 Nov 2026 21:44:45 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
## 26.11.4

Wed, 04 Nov 2026 16:49:50 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
## 26.11.3

Wed, 04 Nov 2026 05:52:43 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
## 26.11.2

Tue, 03 Nov 2026 18:42:43 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
## 26.11.1

Tue, 03 Nov 2026 17:00:37 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
## 26.11.0

Tue, 03 Nov 2026 16:30:26 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
## 26.10.22

Fri, 30 Oct 2026 19:07:28 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
## 26.10.21

Tue, 27 Oct 2026 08:39:39 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
## 26.10.20

Sun, 25 Oct 2026 05:13:02 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
## 26.10.19

Sat, 24 Oct 2026 19:56:28 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
## 26.10.18

Fri, 23 Oct 2026 14:23:06 GMT

### Patches

- Block URL scheme bypass via embedded control characters and reject raw-HTML property bindings (.innerHTML/.outerHTML/.srcdoc) at compile time
## 26.10.17

Fri, 23 Oct 2026 07:29:16 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
## 26.10.16

Wed, 21 Oct 2026 07:30:45 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
## 26.10.15

Mon, 19 Oct 2026 10:13:34 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
## 26.10.14

Sun, 18 Oct 2026 09:46:30 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
## 26.10.13

Sat, 17 Oct 2026 06:46:08 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
## 26.10.12

Sat, 17 Oct 2026 05:06:33 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
## 26.10.11

Thu, 15 Oct 2026 13:45:48 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
## 26.10.10

Thu, 15 Oct 2026 05:00:39 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
## 26.10.9

Wed, 14 Oct 2026 21:26:14 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
## 26.10.8

Tue, 13 Oct 2026 07:49:18 GMT

### Minor changes

- add model() two-way binding, .prop= property bindings, event modifiers, indeterminate checkbox binding, and transactional each() reconcile rollback; add prop.oneOf() runtime union parsing; consolidate useField validity into a single FormFieldValidity signal; remove prop.string/prop.number type parameters and the testing form-internals polyfill (now assay installFormInternalsPolyfill)
## 26.10.7

Mon, 12 Oct 2026 20:24:11 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
## 26.10.6

Mon, 12 Oct 2026 18:44:06 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
## 26.10.5

Thu, 08 Oct 2026 07:48:38 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
## 26.10.1

Wed, 07 Oct 2026 07:25:55 GMT

### Patches

- Standardize package text punctuation
- Clarify context diagnostics
## 26.10.0

Fri, 02 Oct 2026 18:01:51 GMT

### Minor changes

- useEmit dispatches composed:true (crosses nested shadow roots); define() returns its class; dead ore:connect/ore:disconnect events removed; MaybeReactive exported
## 3.0.1

Wed, 23 Sep 2026 03:47:55 GMT

### Patches

- fix: keep multi-node items in place during each directive reconcile

## 3.0.0

Wed, 09 Sep 2026 22:15:14 GMT

### Breaking changes

- Simplify component authoring, IDs, host binding types, context identity, and testing APIs while preserving valid keyed-list DOM on duplicate-key updates.

## 2.2.0

Sun, 30 Aug 2026 13:16:08 GMT

### Minor changes

- refactor: remove redundant PropDef/HostBindFn re-exports from define.ts (already exported from source modules). Move OreTimeoutError from errors.ts to testing/flush.ts (testing-only error). Inline unsafeHtml function case to remove recursive call.

## 2.1.1

Fri, 28 Aug 2026 07:44:01 GMT

_Version update only_

## 2.1.0

Wed, 26 Aug 2026 17:29:55 GMT

### Minor changes

- feat: remove static is() type guard from base error class; add sideEffects: false for tree-shaking.

## 2.0.11

Fri, 21 Aug 2026 16:02:58 GMT

### Patches

- fix: widen MountOptions.container to accept ShadowRoot

## 2.0.10

Thu, 20 Aug 2026 10:12:48 GMT

### Patches

- fix: registerProp reads existing PropMeta signal on reconnect instead of host property overwritten by defineFieldValue; restores ore-number-input value on cart/checkout

## 2.0.9

Wed, 19 Aug 2026 09:25:42 GMT

### Patches

- fix: provide() now registers onCleanup to delete its key from the context registry on disconnect: prevents stale context keys leaking to descendants across reconnect and eliminates spurious 'key already provided' dev warnings when setup() runs again on the same element

## 2.0.8

Wed, 19 Aug 2026 06:57:36 GMT

_Version update only_

## 2.0.7

Sun, 16 Aug 2026 09:15:40 GMT

_Version update only_

## 2.0.6

Sat, 15 Aug 2026 10:39:54 GMT

### Patches

- refactor: remove reusable-tag optimization in mount.ts, flatten nested onMounted scheduling into single microtask, move compiler.ts import to top

## 2.0.5

Sat, 15 Aug 2026 06:26:02 GMT

### Patches

- fix: update signal.test.ts ripple import from /watch subpath to root after ripple 3.0 subpath collapse

## 2.0.4

Fri, 14 Aug 2026 09:10:58 GMT

### Patches

- fix: reuse ElementInternals when a form-associated host reconnects

## 2.0.3

Mon, 10 Aug 2026 21:21:35 GMT

_Version update only_

## 2.0.2

Mon, 10 Aug 2026 15:11:23 GMT

### Patches

- fix test fixture resource retention

## 2.0.1

Thu, 06 Aug 2026 07:20:49 GMT

### Patches

- publish clean export metadata and classic TypeScript subpath mappings

## 2.0.0

Wed, 05 Aug 2026 16:48:52 GMT

### Breaking changes

- refactor!: consolidate runtime APIs at the root; remove subpaths, model(), form-controller policy, onError recovery, and colon bindings; require synchronous setup and explicit unsafeHtml()

### Minor changes

- chore(ore): remove aria() (use bind({ aria }, { target })); live() now returns a per-binding wrapper (no global signal registry); HTMLResult public surface is mount-only; EmitFn is strictly typed (no string escape hatch); FormFieldHandle.setValidity removed (use setCustomValidity/internals); testing install() is now install(afterEach, { formInternals: true }) opt-in; assay moved to optional peer dependency. Also: single Symbol.for branding, namespaced template markers (data-ore-b / <!--ore:N-->), production dev-gate baked into dist build, unified form-control sync path, dev warnings for unknown event modifiers / non-spread in-tag interpolations / null listen targets

## 1.3.0

Sun, 26 Jul 2026 06:43:54 GMT

### Minor changes

- refactor(ore): extract query/event/wait testing primitives into new @vielzeug/assay dependency (waitFor/waitForEvent now throw AssayTimeoutError instead of OreTimeoutError), move OreTimeoutError and debugFlush() to @vielzeug/ore/testing (remove ./devtools entirely), make testing/flush() deterministic via pending-work tracking instead of a fixed microtask-turn guess (FLUSH_DEEP/maxTurns removed), let Fixture extend QueryScope, merge aria attributes into bind()'s HostBindConfig (aria() now delegates through bind()), rename resetIdCounter() to resetStableIdCounter(), fix useSlots() creating a duplicate MutationObserver when called from onMounted(), move each/when/classMap/styleMap/model to the main entry point, and open the custom-directive authoring API (createDirectiveResult/createSpreadObject) from @vielzeug/ore/directives

### Patches

- refactor(ore): derive vite external list from package.json via readWorkspaceDeps() instead of hand-listing dependencies

## 1.2.3

Fri, 24 Jul 2026 05:28:41 GMT

### Patches

- chore: bump engines.node to >=22 to match .nvmrc/CLAUDE.md's Node 22 requirement
- fix: attach orphaned custom-prop JSDoc to normalizePropDefinition() instead of floating unattached

## 1.2.2

Fri, 17 Jul 2026 14:17:07 GMT

### Patches

- fix(ore): guard against silent template/test-utility failure states

## 1.2.1

Tue, 14 Jul 2026 06:12:09 GMT

### Patches

- fix: rewrite workspace:* deps to real semver on publish (was shipping literal 'workspace:*' to npm, breaking installs outside this monorepo)

## 1.2.0

Sat, 11 Jul 2026 19:22:05 GMT

### Minor changes

- feat: useEmit()'s emit() now returns dispatchEvent()'s boolean result (false when a listener calls preventDefault()), instead of void; add onFormReset() lifecycle hook and useField() validity/validationMessage/onReset options wired to ElementInternals.setValidity() for native constraint-validation support in form-associated components
- feat(testing): @vielzeug/ore/testing gains installFormInternalsPolyfill()/walkFlatTree() -- ElementInternals/FormData/form.reset() jsdom polyfills for form-associated components, wired automatically into install()

## 1.1.0

Wed, 08 Jul 2026 09:22:31 GMT

### Minor changes

- chore: remove SetupContextBag: setup(props) takes only props; lifecycle hooks (onMounted/onCleanup/onEvent/onElement/watchEffect), host bindings (bind/aria), context (inject/injectStrict/provide), and per-instance factories (useEmit/useSlots/getHost) are now free functions imported from @vielzeug/ore. Form helpers (useField/createFormContext) moved to @vielzeug/ore/forms. define()/ComponentDefinition dropped the Emits/SlotNames generics in favor of useEmit<Emits>()/useSlots<SlotNames>().
- refactor: consolidate lifecycle-guard errors, dedupe bind()/aria() attribute writing, remove each() dev-time keyFn probe, add axeCheck test helper, and harden internal invariants (compiled-template lookups, anchor parentNode) via a new OreInternalError. BREAKING: html`` now throws OreApiError immediately for an invalid dynamic tag name in every build (previously warned and skipped only the one slot): matches each()'s duplicate-key guard, which already always throws.

### Patches

- fix: add an IIFE-only aggregate entry (src/iife.ts) merging directives/forms/observers onto window.Ore: without it, downstream IIFE consumers that don't externalize every ore sub-path inline a second, disconnected copy of ore's runtime state

## 1.0.5

Tue, 07 Jul 2026 09:20:39 GMT

### Patches

- chore: declare minimum supported Node.js version (>=18) in package.json engines

## 1.0.4

Sun, 05 Jul 2026 21:33:33 GMT

### Patches

- fix(ore): parse string prop values assigned via pre-upgrade or post-upgrade property paths

## 1.0.3

Sun, 05 Jul 2026 06:22:27 GMT

_Version update only_

## 1.0.2

Sun, 05 Jul 2026 05:52:18 GMT

### Patches

- fix(ore): fix XSS gaps in setAttr, matchMedia test env, dead code cleanup, test coverage, and docs accuracy

## 1.0.1

Fri, 03 Jul 2026 06:00:47 GMT

### Patches

- chore(ore): rename internal _warn.ts to _dev.ts

## 1.0.0

Wed, 01 Jul 2026 16:10:37 GMT

### Breaking changes

- Initial public release
