# Change Log - @vielzeug/stage

This log was last generated on Thu, 24 Dec 2026 03:43:29 GMT and should not be manually modified.

## 26.12.3

Thu, 24 Dec 2026 03:43:29 GMT

### Minor changes

- feat: paint a costly layer over several frames when its paint is a generator, with a placeholder and invalidate(id, { discard })
## 26.12.2

Wed, 16 Dec 2026 07:49:43 GMT

### Patches

- chore: align with CalVer lockstep trains: no code change this train
## 26.12.1

Fri, 11 Dec 2026 04:09:52 GMT

### Minor changes

- feat: `onTransform: 'reuse'` keeps a costly layer's bitmap while the transform changes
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

- use Promise.withResolvers for deferred promises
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

### Minor changes

- toBlob gains region and scale options for cropped, high-resolution export on both main-thread and worker stages
## 26.11.23

Wed, 18 Nov 2026 09:39:29 GMT

### Minor changes

- feat(stage): retained-mode layered canvas engine (cached per-layer surfaces, dirty repaints, DPR-aware world transforms, flushing toBlob) plus a worker subpath (createWorkerStage/serveStage over a transferred OffscreenCanvas with a typed scene channel and a shared StageController type)
