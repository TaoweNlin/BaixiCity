# `@arcforge2/sdk-gameplay` — API Reference

Tier 2 Authoring SDK for Gameplay built on `@arcforge2/controller` (`createMoveLibrary`, `hit`, `swept`, `ComboPlayer`, `inCancelWindow`, `displacement`, `frameAt`) and `@arcforge2/sdk-core`.

## Capability Matrix (Honest Status)
| Capability | Status | Notes |
| --- | --- | --- |
| Volume triggers (`box`/`sphere`/`cylinder`/`capsule`) | `已完整实现` | `onEnter`/`onStay`/`onExit`/`onInteract` + conditions + `once` |
| Interactables (`door`/`counter`/`seat`/`lift`/`terminal`/`pickup`/`switch`/`custom`) | `已完整实现` | Supports `walkIn`, prompts, quest/VFX/SFX hooks |
| Behavior Tree evaluator (`tickBehaviorTree`) | `已完整实现` | Real headless ticker for `selector`/`sequence`/`parallel`/`inverter`/`condition`/`action` |
| Skill/Move library & swept combat simulation (`simulateSkill`) | `已完整实现` | Uses real `@arcforge2/controller` `ComboPlayer`, `swept`, `inCancelWindow`, cooldown & resource checks |
| Wave spawner placement (`planSpawnerWave`) | `已完整实现` | Deterministic seeded ring placement with `avoidRadius` |
| Quest state graph evaluator (`stepQuestGraph`) | `已完整实现` | Multi-step node/transition progression, counts, conditions, rewards |

## Schemas (`schemas/`)
- `trigger.schema.json`
- `interactable.schema.json`
- `behavior-tree.schema.json`
- `skill.schema.json`
- `spawner.schema.json`
- `quest.schema.json`
- `gameplay-bundle.schema.json`

## Key Exports
- `compileCampaign(definition)` validates level goals, clock rules, prerequisites and graph reachability, then returns an immutable runtime program. The same function is exported by [the gameplay package](../../packages/gameplay/README.md). Game code imports from `@arcforge2/gameplay`. The authoring package and its CLI stay in the toolchain.
- `createGameplayProject(initial?, opts?)` / `GameplayProject`
  - CRUD: `upsert*`/`get*`/`remove*` for `Trigger`, `Interactable`, `BehaviorTree`, `Skill`, `Spawner`, `Quest`
  - Batch & Locks: `patch(ops, opts)`, `lock(targetId, opts)`, `unlock(targetId, opts)`, `regen(nextDoc)`
  - Versioning: `commit(label)`, `snapshots()`, `diff(idA, idB?)`, `rollback(idOrPrefix)`
  - Evaluators: `tickBt(id, blackboard, dt, handlers)`, `stepQuest(id, events, blackboard)`, `simulate(skillId, target, opts)`
  - Compilation: `validate()`, `compile(opts)` (incremental `BuildDag`)
- Standalone evaluators: `tickBehaviorTree`, `stepQuestGraph`, `simulateSkill`, `compileSkillMoveLibrary`, `evaluateTrigger`, `planSpawnerWave`, `evaluateCondition`, `validateGameplayBundleSemantics`
- CLI: `runGameplayCli(argv, io)` — subcommands: `trigger`, `interactable`, `bt`, `skill`, `spawner`, `quest`, `simulate`, `compile`, `validate`, `diff`, `rollback`.
