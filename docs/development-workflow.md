# Music Universe Development Workflow

> Status: active engineering process
> Last updated: 2026-12-17

This workflow keeps implementation aligned with the product direction while
allowing small, reversible experiments.

## 1. Planning hierarchy

Use the documents in this order:

1. [`music-universe-roadmap.md`](music-universe-roadmap.md) defines the product
   direction, phase order, exit gates, and explicit deferrals.
2. [`../NOW.md`](../NOW.md) defines the current phase, priorities, known gaps,
   and definition of done.
3. A task or PR defines one bounded outcome and its acceptance evidence.
4. Implementation plans explain how to deliver a complex task; they do not
   redefine product priorities.

When documents disagree, the roadmap wins on direction and `NOW.md` wins on
current sequencing. Update the stale document in the same change when practical.

## 2. Before starting a task

Every feature task must answer:

```text
User outcome:
Current roadmap phase and exit gate:
Smallest end-to-end slice:
Out of scope:
Acceptance checks:
Performance / accessibility / rights impact:
Rollback or fallback:
```

Do not start normal feature work if it cannot name a current-phase exit gate.
Exceptions are:

- a production or CI failure;
- security, data-loss, licensing, or accessibility risk;
- a small enabling refactor required by an accepted current-phase task.

Place valuable but premature ideas in a future backlog. Do not partially build
future platform layers inside current runtime code.

## 3. Shape work as vertical slices

Prefer a user-visible path with its tests and failure states over completing one
technical layer across the whole product.

Good:

```text
Demo track
  -> load
  -> timeline
  -> one narrative interaction
  -> ending
  -> replay
  -> browser acceptance evidence
```

Avoid:

```text
all analysis APIs
  -> all generation adapters
  -> all publishing tables
  -> no complete listener experience
```

Keep a task small enough to review and revert. Separate behavior changes,
mechanical refactors, asset additions, and infrastructure work unless they are
inseparable for the accepted outcome.

### Whole-experience design gate

For a new authored world or a full experience redesign, use
[`music-world-experience-authoring.md`](music-world-experience-authoring.md).
Prepare the music brief, setting/story, scene sequence, spatial route, and scene
cards (conditions, player input, feedback, state, missed/early/late behavior,
audio lifecycle and accessibility) before expanding production assets/mechanics.
First prove a complete start-to-ending whitebox and music pacing; a polished
isolated mechanic does not pass this gate. Small enabling runtime spikes and
repairs may reference the relevant scene without rewriting the whole script.
Distinguish reviewed musical facts from interpretation and original fiction.
Record which story decisions remain proposals; story quality and engineering
validation have separate acceptance evidence.

## 4. Definition of ready

A task is ready when:

- its user or engineering outcome is concrete;
- it maps to the current roadmap phase;
- acceptance behavior is observable;
- dependencies and affected schemas are known;
- external assets/services have an authorization and licensing plan;
- meaningful scope exclusions are written down;
- unknowns that could invalidate the approach are handled by a bounded spike.

A spike must have a question, time/effort boundary, disposable implementation,
and decision output. A spike is not permission to merge an unfinished subsystem.

## 5. Implementation rules

### Product boundary

- Runtime features consume validated project/schema data where possible.
- Music time remains authoritative for time-synchronized world state.
- Seek and replay behavior must reconstruct state deterministically.
- AI or external services must produce editable, validated data and have a
  non-AI fallback path.
- Provider-specific world generation must stay behind adapters.

### Interaction boundary

- Do not add new interaction conditions as hard-coded component branches.
- Conditions, flags, events, and completion state must have typed semantics.
- Interactions should remain testable without rendering the full Canvas.

### Asset boundary

- Follow [`asset-pipeline.md`](asset-pipeline.md).
- Select sources using
  [`asset-library-index.zh-CN.md`](asset-library-index.zh-CN.md).
- Every accepted external asset records author, original page, license, and
  build settings in `assets/asset-manifest.json`.
- Do not bypass runtime manifest resolution with ad hoc public paths.

### Generation and paid-service boundary

Applies to any internal tool that calls a generation or other paid provider
(currently [`tripo-asset-generation.md`](tripo-asset-generation.md)):

- **Confirm before spending.** Run the tool's `--dry-run` first, state the
  input, model, and remaining budget, and generate only after the person who
  owns the spending limit confirms. One confirmation covers one stated batch;
  more seeds, models, or providers need a new confirmation. A missing or
  ambiguous confirmation is a stop, not a default.
- **One task per run.** Each run produces one atomic result. If an input is
  missing or ambiguous, stop and report it instead of guessing or batching.
- **Record before you wait.** Persist the provider task and sanitized request
  before polling, so a timeout or failed download is recovered by re-querying
  that task and never by paying for a second generation.
- **Repair locally.** Fill missing local files from recorded provenance. Do not
  start a new generation to fix a file-system problem.
- **Keep intent and result apart.** Project data stores what was wanted, the
  rights declaration, review status, and fallback. Provider task IDs, URLs, and
  parameters are provenance only; runtime code never depends on them or loads a
  temporary provider URL.
- **Keys stay local.** Credentials live in the ignored `.env` and are read only
  by local scripts. Tell the owner where to create a key; do not ask for keys to
  be pasted into a session or echo them back.
- **Generated output is a candidate.** It enters `assets/source` only through
  the asset acceptance steps and rights review in the tool's document.
- **Do not skip perceptual review.** Generated images and models are inspected
  by a person or by the documented review step; receipts and hashes prove
  provenance, not quality.

### Dependency boundary

Add a dependency only when:

- current-phase behavior needs it;
- existing stack or a small local implementation is insufficient;
- bundle and maintenance cost are understood;
- its license is compatible with the project.

Do not add a world model, backend, state machine, editor framework, or renderer
solely to anticipate a later phase.

## 6. Validation matrix

### Fast inner dev loop vs. milestone gate

To keep day-to-day iteration fast, separate routine development checks from full
release/milestone gates:

- **Inner dev loop (default during coding/tuning):**
  - Run `npm run lint` (`tsc --noEmit`) and only the targeted unit test file(s),
    e.g. `node --import tsx --test src/project/afternoonStory.test.ts`.
  - Run `npm run assets:build` once in a fresh worktree. Then run
    `npm run dev:afternoon` and open the printed rehearsal URL for 3D,
    camera, lighting, and UI edits.
  - Run `npm run test:afternoon:quick` for music transitions and playback
    lifecycle. Run `npm run test:afternoon` for the full WASD route. Both
    start Vite locally and reuse the generated assets.
  - For the browser checks, install Chromium with `npx playwright install chromium`
    or use `-- --browser=edge` / `-- --browser=chrome` with an installed browser.
    Add `--hardware` for headless GPU rendering and
    `--query="sprint=1&kite-test=packed&promise-test=newTrail"` for route variants.
    Reports and screenshots land in `output/playwright/`. To run an individual
    module, pass `-- --suite=transition`, `-- --suite=lifecycle`, `-- --suite=departure`,
    `-- --suite=creek`, `-- --suite=hands`, `-- --suite=ending`,
    `-- --suite=walk`, `-- --suite=story`, `-- --suite=profile-creek`, or
    `-- --suite=profile-home` to `npm run test:afternoon`.
- **Milestone / gate closure:**
  - Run the full repository checks (`npm test`, `npm run lint`, `npm run build`)
    and the matching browser/performance regression from the matrix below when
    closing a delivery gate, merging, or changing shared runtime/asset pipelines.

### GitHub Codespaces + Pages 在线验收

1. 打开一键入口，点击 **Create codespace**，等容器完成 `npm ci`。[Codespaces 一键入口](https://codespaces.new/CRF2004/Music_Universe_Interface_Kit?ref=main)
2. 在 Codespace 终端首次运行 `npm run assets:build`，然后运行 `npm run dev:afternoon`。在 **Ports** 面板打开 **Afternoon Dev Server (3000)**，在地址末尾加上 `?play=afternoon`。本机入口为 [《把下午带回家》](http://localhost:3000/?play=afternoon)。旧排演链接仍供开发和回归使用。
3. 在 Codespace 首次运行 `npx playwright install --with-deps chromium`，再运行 `npm run test:afternoon:quick` 检查音乐切换和播放流程。
4. 发布交接前运行 `npm run test:afternoon -- --suite=release --browser=edge --hardware`。在桌面浏览器首次打开正式链接，确认可进入故事、用键盘打开及关闭说明，并检查署名链接。模拟场景和配乐载入失败，确认可以重试或继续。
5. 记录候选提交 SHA。Pages 部署对应提交后，从线上正式入口复查一次。[Pages 部署记录](https://github.com/CRF2004/Music_Universe_Interface_Kit/actions/workflows/deploy-pages.yml) · [《把下午带回家》正式链接](https://crf2004.github.io/Music_Universe_Interface_Kit/?play=afternoon)

### Fast-path for approved micro-tasks

When a task is a bounded fix, parameter adjustment, or polish item inside an
already-approved scope (such as an open item in `NOW.md` or
`docs/design/afternoon-final-delivery.md`), skip the 7-field Direction Gate
form and skip creating a new `docs/validation/` report; summarize the change and
the exact checks run in the response.

Run validation in proportion to the change:

| Change | Minimum evidence |
|---|---|
| Pure logic/schema | focused automated tests + `npm run lint` |
| UI behavior | automated logic/component coverage where practical + keyboard/focus check |
| Audio timeline/runtime | unit tests for seek/replay + real-browser lifecycle for affected path |
| Camera/world rendering | production build + visual check at relevant cues |
| Movement/physics | movement tests + browser control/collision check |
| Asset addition | `npm run assets:validate` + `npm run assets:build` + visual/audio quality check |
| Performance-sensitive | production build sizes + target-device loading/frame-rate measurement |
| Release candidate | full test, lint, build, supported-browser journey, failure/recovery check |

Default repository checks:

```bash
npm test
npm run lint
npm run build
```

Passing automated checks is necessary but does not replace perceptual validation
for audio, camera, animation, lighting, readability, or motion comfort.

## 7. Required quality checks

For user-facing work, explicitly consider:

- loading and empty states;
- invalid input and recovery;
- pause, seek, replay, replacement, and navigation lifecycle;
- keyboard/focus and screen-readable labels;
- captions, audio control, and reduced visual effects;
- touch behavior or a clear unsupported-device message;
- low-performance quality fallback;
- object URL, audio element, Three.js geometry/material, and event cleanup;
- third-party rights, attribution, and provenance.

If a check does not apply, no implementation is required. If it applies and is
deferred, record the consequence rather than silently omitting it.

## 8. Pull request scope and handoff

Each change should communicate:

```text
Outcome:
Roadmap gate advanced:
Behavior changed:
Validation run:
Manual evidence:
Known limitations:
Follow-up intentionally deferred:
```

Before declaring a task complete:

1. inspect the working tree and preserve unrelated changes;
2. run the agreed checks;
3. update tests with behavior changes;
4. update active docs when current state, schema, workflow, or phase changes;
5. update `NOW.md` only when a current priority is completed, added, or reordered;
6. do not mark later-phase infrastructure as complete because a prototype exists.

## 9. Document ownership

| Document | Purpose | Update trigger |
|---|---|---|
| `docs/music-universe-roadmap.md` | Product direction and phase gates | Product goal, phase order, or gate changes |
| `NOW.md` | Current baseline and next priorities | Merge or decision changes current work |
| `docs/development-workflow.md` | Engineering execution rules | Repeated process failure or agreed policy change |
| `docs/creator-workflow.md` | Creator-facing product flow | Actual creator capability changes |
| Schema/runtime docs | Technical contracts | Contract or lifecycle changes |
| `docs/tripo-asset-generation.md` | Internal generation CLI contract and acceptance | CLI behavior, provider terms, or acceptance steps change |
| Historical plans/handoffs | Context only | Add status banner; do not use as task queue |

Avoid duplicating current priorities across several documents.

## 10. Direction check for new proposals

Use this quick test:

- Does it improve the listener’s complete journey?
- Does it make a world reproducible and editable?
- Does it reduce creator effort without removing control?
- Does it protect performance, accessibility, reliability, or rights?
- Is it required by the current phase?

If the first four answers are mostly “no,” reject the proposal. If only the last
answer is “no,” preserve the idea for its proper roadmap phase.
