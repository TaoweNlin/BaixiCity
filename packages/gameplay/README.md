# @arcforge2/gameplay

A deterministic Level 4 runtime for single-player mission graphs, objective checks, replayable scenes and local saves. The only package dependency is `@arcforge2/core`. Rendering, controls, world coordinates, actor definitions, text and sound remain in each game. Authoring tools share the graph evaluator and compiler.

## Minimal playable rule

```js
import {compileCampaign, createCampaign} from '@arcforge2/gameplay'

const program = compileCampaign({
  id: 'demo',
  revision: 1,
  hz: 60,
  targets: ['startPoint', 'finishPoint'],
  missions: [{
    id: 'dash',
    record: 'time',
    reward: {first: 25, repeat: 5},
    stages: [
      {id: 'start', goals: [{id: 'go', on: 'launch', target: 'startPoint'}]},
      {id: 'run', checkpoint: true, timer: {limit: 600, expiry: 'fail'},
        goals: [{id: 'finish', on: 'cross', target: 'finishPoint'}]}
    ]
  }]
})
const campaign = createCampaign(program)
campaign.on(event => {
  if (event.type === 'completed') console.log(event.paid, event.ticks)
})
campaign.accept('dash')
campaign.signal({type: 'launch', target: 'startPoint'})
campaign.tick(350)
campaign.signal({type: 'cross', target: 'finishPoint'})
```

A game normally calls `tick()` once after each unpaused simulation step. Batched ticks are useful in tests. Render-only frames, screenshots, user interface redraws and tab suspension must not advance the clock.

## Add content

1. Name each objective, stage, mission and persistent target with a stable identifier. The compiler rejects unknown destinations and targets, dependency cycles, duplicate IDs, invalid clocks and disconnected stages.
2. Stage goals use `mode: 'all'` by default. Each goal can require a count and conditions. Use `mode: 'any'` for alternatives. Omitting `next` advances in array order. For branches use an ordered array of `{to, when}` entries ending with an unconditional `{to}`. The reserved destination `done` pays the result.
3. Use `requires` for completed prerequisite missions and `isAvailable(id)` to display locks. `reward.first`, `repeat` and `bonus` are independent integer amounts. A bonus may have a list of `when` conditions. Timers start on entry and carry across later stages until another timer replaces them. Expiry mode `bonus` forfeits the bonus while `fail` ends the attempt.
4. Add or remove run-local objects using stage `items` deltas. A negative final quantity rejects the entire transition. Conditions see event facts, metrics, `item.<id>`, `age`, `elapsed` and `inTime`. Declare per-event numeric deltas in `add` to commit score, objective and reward together.
5. Record facts after successful simulation actions. A prompt or input alone should not transfer inventory. Keep `{instance: campaign.run.instance, epoch: campaign.epoch}` when starting async work, then pass both on the signal. Stale and duplicate events return false. `key` deduplicates the latest 1,024 receipts. Use graph goals for durable one-shot rules.
6. Register temporary resources with `campaign.scope`. The scope closes on completion, failure, replacement, retry, import, abandonment and disposal. Use `onCleanupError` to report a failing disposer. The new state is durable before listeners receive a successful transition when the write adapter succeeds.

## World and scene adapters

| Interface | Integration |
| --- | --- |
| `WorldRegistry` | Define a stable fallback and bind live objects with their stream or run scope. Disposing an old binding preserves a newer one. |
| `TriggerSet` | Sample active sphere, cylinder, box or vertical capsule volumes after movement. Heights use the full vertical span. Explicit interactions are separate from enter and exit edges. |
| `GateCourse` | Sample the actor's swept segment against the active plane. Set a realistic maximum displacement per tick. Reset the previous position after warps. `approach` supplies a return point on the entry side. |
| `InstanceHost` | Prepare with an abortable factory. Mount synchronously once ready. A scoped scene provides its own physics, renderer root, input policy and lifetime. Leave restores the captured parent. Late async results are discarded. |
| `prepareVisibility`, `probeVisibility` | Optional WebGPU helper. Use the same frame's depth view and projection, matching near and far device-depth bounds. The returned 16-byte summary measures occluded, in-band and background samples. The query tests a depth band. Object identity stays with the scene adapter. |

For a room factory, put expensive immutable prototype data in a bounded shared cache. Keep attempt-specific state in the factory result. Register cleanup immediately after acquiring each temporary resource.

```js
import {InstanceHost} from '@arcforge2/gameplay'
const host = new InstanceHost({capture: savePlayer, restore: restorePlayer})
host.register('trial', async ({signal, payload}) => {
  const room = await prepareRoom(payload.seed, signal)
  return {
    mount({scope}) {
      activateRoom(room)
      scope.defer(() => deactivateRoom(room))
    },
    dispose() { room.dispose() }
  }
})
campaign.scope.defer(() => host.leave())
await host.enter('trial', {seed: campaign.run.instance})
```

## Save boundary

Pass a synchronous `getItem/setItem` storage adapter, or omit storage for a memory-only campaign. A two-slot journal retains the previous complete record. `persistence.mode` reports storage errors. Call `flush()` on page hide. `exportData()` and `importData(text)` support portable saves.

The journal validates identifiers, graph position, timers, bounded counters and image payloads. Its integrity check protects against interrupted writes. It provides no protection against a user deliberately editing a local save. Each record has a 2 MiB character budget and each image data URL has a 128,000 character limit. Keep only thumbnails in the album.

Keep the campaign identifier stable, bump `revision` on an incompatible change and supply `migrate(previous, targetRevision)`. `recovery: 'checkpoint'` rewinds active trials on reload. `saveEach` advances checkpoints on partial progress. The runtime keeps one active mission per campaign. Use separate campaign IDs for independent journals.

## Verification

Run `node --test --test-concurrency=1 packages/gameplay/tests/*.test.js authoring/sdk-gameplay/tests/*.test.js` in the engine workspace. Public types and a typed integration example live in `src/index.d.ts` and `tests/interface.spec.ts`. No authoring tools or test assets are needed in a shipping game.
