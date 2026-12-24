# Change Log - @vielzeug/ripple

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

- preserve error cause in export verification failures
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

### Major changes

- Replace isolated runtimes with scopes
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

- Computeds are now lazy and glitch-free: a write marks them stale and they derive on read, at most once per flush, never from a stale source. Derivation errors are cached and reported by the reading effect or listener; RippleErrorContext drops the 'computed' kind. An effect's returned cleanup runs before its onCleanup callbacks, and work created inside a cleanup is disposed immediately. Subscribing to a disposed fromSubscribable bridge throws RippleDisposedError. Effects depend on a source from the moment they read it (an effect that reads and writes one signal is reported as a runaway on its first run), parents rerun before the child effects they created, and reruns keep the effect's creation scope. Resource loaders and fromSubscribable sources are no longer tracked.

### Minor changes

- add onCleanup(fn): registers a callback on the active scope or effect run and runs it, newest first, when that owner is disposed.
## 26.11.9

Tue, 10 Nov 2026 21:47:05 GMT

### Patches

- lazy effect-run ownership scopes, lazy disposal AbortControllers, and dependency-set reuse cut allocations on reactive hot paths
## 26.11.8
Mon, 09 Nov 2026 05:44:57 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
## 26.11.7
Sun, 08 Nov 2026 08:30:51 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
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

- chore: align with CalVer lockstep trains: no code change this train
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

- greenfield API reduction: remove tap()/RippleEvent/errorPolicy in favor of a single onError option; collapse error classes to RippleError/RippleCycleError/RippleDisposedError; report flush-loop breaches through onError instead of throwing from the write site; throw RippleDisposedError from peek() on a never-evaluated disposed computed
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
## 26.10.4

Wed, 07 Oct 2026 14:13:11 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
## 26.10.3

Wed, 07 Oct 2026 11:33:21 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
## 26.10.2

Wed, 07 Oct 2026 10:50:06 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
## 26.10.1

Wed, 07 Oct 2026 07:25:55 GMT

### Patches

- Standardize package text punctuation
## 26.10.0

Fri, 02 Oct 2026 18:01:51 GMT

### Minor changes

- Remove EffectOptions.scheduler; effects coalesce through batch() flush-batching only
- remove watch() once option; dispose the returned handle for one-shot watching; subscribe() listeners now fire once per registration per flush instead of collapsing subscriptions that share a callback

### Patches

- fix: unify error naming on new.target.name
## 3.0.0

Wed, 09 Sep 2026 22:15:14 GMT

### Breaking changes

- refactor!: add disposable structural bridges and runtime tracing while preserving isolated graph correctness and ownership

## 2.3.0

Sun, 30 Aug 2026 13:16:08 GMT

### Minor changes

- refactor: Ripple extends Disposable. Add disposalSignal and [Symbol.dispose] to Ripple interface. Remove redundant disposed flag in resource (use stop.disposed). Document computed peek behavior.

## 2.2.4

Wed, 26 Aug 2026 17:29:55 GMT

### Patches

- chore: add sideEffects: false for tree-shaking.

## 2.2.3

Fri, 21 Aug 2026 16:02:58 GMT

### Patches

- fix: resolve TypeScript type errors in test files

## 2.2.2

Wed, 19 Aug 2026 06:57:36 GMT

### Patches

- fix: computed nodes recover from first-run derivation failures: collect() commits partial dependencies when observer.dependencies is empty so a later source change can trigger refresh; ComputedNode.get value tracks itself before refresh so a consumer that reads a failing computed still depends on it and re-runs when the computed recovers

## 2.2.1

Sun, 16 Aug 2026 09:15:39 GMT

### Patches

- fix: recognize Signals, computed values, and Resources across duplicate Ripple module graphs

## 2.2.0

Sat, 15 Aug 2026 06:26:02 GMT

### Minor changes

- refactor: collapse subpaths to root export, remove Store primitive (signal.update replaces it), simplify Resource disposal, remove dead isSignal/isComputed

## 2.1.0

Mon, 10 Aug 2026 21:21:35 GMT

### Minor changes

- refactor: make isolated graph disposal terminal: writes, subscriptions, graph factories, and batch/untrack now throw RippleDisposedRuntimeError after dispose; Ripple exposes disposed

## 2.0.1

Thu, 06 Aug 2026 07:20:49 GMT

### Patches

- publish clean export metadata and classic TypeScript subpath mappings

## 2.0.0

Wed, 05 Aug 2026 16:48:52 GMT

### Breaking changes

- refactor!: redesign reactive runtime and public API

### Minor changes

- fix: fix sub-path export packaging, add disposalSignal lifecycle contract, deep-freeze store state, redesign SSR provider API, compile-time lens path validation

## 1.3.0

Sun, 26 Jul 2026 06:43:54 GMT

### Minor changes

- refactor(ripple): move storeWithHistory to /history sub-path; tighten readonly()/resource() typing

## 1.2.3

Fri, 24 Jul 2026 05:28:41 GMT

### Patches

- chore: bump engines.node to >=22 to match .nvmrc/CLAUDE.md's Node 22 requirement

## 1.2.2

Fri, 17 Jul 2026 14:17:07 GMT

### Patches

- fix(ripple): correct disposed state for top-level store lenses

## 1.2.1

Tue, 07 Jul 2026 09:20:39 GMT

### Patches

- chore: declare minimum supported Node.js version (>=18) in package.json engines
- docs: align devtools.ts header comment style with the rest of the ecosystem

## 1.2.0

Sun, 05 Jul 2026 06:22:27 GMT

### Minor changes

- feat(ripple): store.replace()/reset() now remove omitted keys instead of nulling them, add resource().refresh() for manual refetch

## 1.1.0

Fri, 03 Jul 2026 06:00:47 GMT

### Minor changes

- feat(ripple): fix store patch/replace atomicity, resource() auto-dispose, SSR scheduling isolation, and add watch() multi-source support

### Patches

- chore(ripple): rename internal _warn.ts to _dev.ts

## 1.0.0

Wed, 01 Jul 2026 16:10:37 GMT

### Breaking changes

- Initial public release
