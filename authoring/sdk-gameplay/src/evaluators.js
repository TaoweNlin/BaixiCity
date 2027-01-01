import {
  ComboPlayer,
  createMoveLibrary,
  displacement,
  frameAt,
  hit,
  inCancelWindow,
  swept,
} from '@arcforge2/controller';
export { evaluateCondition, tickBehaviorTree, stepQuestGraph, evaluateTrigger, planSpawnerWave } from '@arcforge2/gameplay/rules';

/**
 * Convert a JSON skill descriptor into @arcforge2/controller move library entries.
 */
export function compileSkillMoveLibrary(skills) {
  const list = Array.isArray(skills) ? skills : [skills];
  const lib = createMoveLibrary();
  for (const sk of list) {
    const windows = (sk.hitWindows ?? []).map((w) =>
      hit(
        w.startTick,
        w.endTick,
        w.radius,
        w.arcDeg,
        w.power,
        w.breakPower ?? 0,
        w.push ?? 0,
        w.fly ?? 0,
        w.kind ?? 'cut',
        w.direction ?? 1,
        w.offsetDeg ?? 0,
      ),
    );
    lib.move(
      sk.id,
      sk.title ?? sk.id,
      sk.ticks,
      sk.anim ?? sk.id,
      sk.frames,
      sk.drive ?? [],
      windows,
      {
        cancelWindows: sk.cancelWindows ?? [],
        link: sk.link,
        cooldown: sk.cooldown ?? 0,
        cost: sk.cost ?? null,
        hitstopFrames: sk.hitstopFrames ?? 0,
        vfxRef: sk.vfxRef ?? null,
        sfxRef: sk.sfxRef ?? null,
        cameraShakeRef: sk.cameraShakeRef ?? null,
      },
    );
  }
  return lib.finish();
}

/**
 * Real headless skill simulation using @arcforge2/controller `createMoveLibrary`,
 * `ComboPlayer`, `swept`, `displacement`, `frameAt`, and `inCancelWindow`.
 *
 * @param {object|object[]} skillOrSkills - Single skill descriptor or array (for combo chains).
 * @param {object|object[]} targetOrTargets - Target(s) `{ id, x, y?, z, radius? }`.
 * @param {object} [opts]
 */
export function simulateSkill(skillOrSkills, targetOrTargets, opts = {}) {
  const skills = Array.isArray(skillOrSkills) ? skillOrSkills : [skillOrSkills];
  const entrySkill = opts.entryId ? skills.find((s) => s.id === opts.entryId) : skills[0];
  if (!entrySkill) throw new Error('simulateSkill requires at least one valid skill.');

  const moves = compileSkillMoveLibrary(skills);
  const player = new ComboPlayer(moves, entrySkill.id);
  const targets = (Array.isArray(targetOrTargets) ? targetOrTargets : [targetOrTargets])
    .filter(Boolean)
    .map((t, i) => ({
      id: t.id ?? `target-${i}`,
      x: t.x ?? 0,
      y: t.y ?? 0,
      z: t.z ?? 0,
      radius: t.radius ?? 0.5,
    }));

  const attacker = {
    x: opts.attacker?.x ?? 0,
    y: opts.attacker?.y ?? 0,
    z: opts.attacker?.z ?? 0,
    yaw: opts.attacker?.yaw ?? 0,
    size: opts.attacker?.size ?? 1,
  };

  const resourcePool = { ...(opts.resources ?? {}) };
  if (entrySkill.cost?.resource) {
    const cur = resourcePool[entrySkill.cost.resource] ?? Infinity;
    if (cur < entrySkill.cost.amount) {
      player.dispose();
      return {
        ok: false,
        reason: 'INSUFFICIENT_RESOURCE',
        skillId: entrySkill.id,
        hits: [],
        cancelTimeline: {},
        ticksSimulated: 0,
        finalAttacker: attacker,
        resources: resourcePool,
        cooldown: entrySkill.cooldown ?? 0,
      };
    }
    if (Number.isFinite(cur)) {
      resourcePool[entrySkill.cost.resource] = cur - entrySkill.cost.amount;
    }
  }

  const hits = [];
  const cancelTimeline = {};
  const chainTicks = new Set(opts.chainPressTicks ?? []);
  const maxTicks = opts.maxTicks ?? (skills.reduce((sum, s) => sum + s.ticks + (s.hitstopFrames ?? 0), 0) + 10);

  player.begin(entrySkill.id);
  let ticksSimulated = 0;

  for (let step = 0; step < maxTicks; step++) {
    if (chainTicks.has(step)) {
      player.press(entrySkill.inputBufferFrames ?? 12);
    }
    const activeMove = player.current;
    const activeTick = player.tick;
    if (activeMove) {
      for (const cw of activeMove.cancelWindows ?? []) {
        if (inCancelWindow(activeMove, activeTick, cw.name)) {
          if (!cancelTimeline[cw.name]) cancelTimeline[cw.name] = [];
          cancelTimeline[cw.name].push({ skillId: activeMove.id, tick: activeTick });
        }
      }
    }

    const sample = player.advance(attacker, targets, (hitEvent) => {
      hits.push({
        skillId: hitEvent.sample.id,
        tick: hitEvent.sample.tick,
        targetId: hitEvent.target.id,
        windowIndex: hitEvent.index,
        power: hitEvent.window.power,
        breakPower: hitEvent.window.breakPower,
        push: hitEvent.window.push,
        fly: hitEvent.window.fly,
        kind: hitEvent.window.kind,
        attackerPos: [attacker.x, attacker.y, attacker.z],
      });
      const hitMove = moves[hitEvent.sample.id];
      if (hitMove?.hitstopFrames > 0) {
        player.hitstop(hitMove.hitstopFrames);
      }
    });

    ticksSimulated++;
    if (sample) {
      attacker.x += Math.sin(attacker.yaw) * sample.distance;
      attacker.z += Math.cos(attacker.yaw) * sample.distance;
    } else if (!player.current && player.freeze <= 0) {
      break;
    }
  }

  player.dispose();
  return {
    ok: true,
    skillId: entrySkill.id,
    hits,
    hitCount: hits.length,
    cancelTimeline,
    ticksSimulated,
    finalAttacker: attacker,
    resources: resourcePool,
    cooldown: entrySkill.cooldown ?? 0,
    vfxRef: entrySkill.vfxRef ?? null,
    sfxRef: entrySkill.sfxRef ?? null,
    cameraShakeRef: entrySkill.cameraShakeRef ?? null,
  };
}

/**
 * Semantic cross-reference validation across a gameplay bundle.
 */
export function validateGameplayBundleSemantics(bundle) {
  const errors = [];
  const warnings = [];
  const err = (code, path, message) => errors.push({ code, path, message, severity: 'error' });
  const warn = (code, path, message) => warnings.push({ code, path, message, severity: 'warning' });

  const triggerIds = new Set((bundle.triggers ?? []).map((t) => t.id));
  const btIds = new Set((bundle.behaviorTrees ?? []).map((b) => b.id));
  const skillIds = new Set((bundle.skills ?? []).map((s) => s.id));

  (bundle.interactables ?? []).forEach((it, i) => {
    if (it.triggerId && !triggerIds.has(it.triggerId)) {
      err('DANGLING_TRIGGER', `$.interactables[${i}].triggerId`, `Interactable "${it.id}" references missing trigger "${it.triggerId}".`);
    }
  });

  (bundle.spawners ?? []).forEach((sp, i) => {
    (sp.waves ?? []).forEach((w, j) => {
      (w.entries ?? []).forEach((e, k) => {
        if (e.btId && !btIds.has(e.btId)) {
          err('DANGLING_BT', `$.spawners[${i}].waves[${j}].entries[${k}].btId`, `Spawner "${sp.id}" references missing behavior tree "${e.btId}".`);
        }
      });
    });
  });

  // Validate skills via real @arcforge2/controller move library
  if ((bundle.skills ?? []).length > 0) {
    try {
      compileSkillMoveLibrary(bundle.skills);
    } catch (e) {
      err('INVALID_SKILL_LIBRARY', '$.skills', e.message);
    }
    (bundle.skills ?? []).forEach((sk, i) => {
      if (sk.link && !skillIds.has(sk.link)) {
        err('DANGLING_SKILL_LINK', `$.skills[${i}].link`, `Skill "${sk.id}" links to missing skill "${sk.link}".`);
      }
    });
  }

  // Validate quest graphs
  (bundle.quests ?? []).forEach((q, i) => {
    const nIds = new Set((q.nodes ?? []).map((n) => n.id));
    if (!nIds.has(q.initialNode)) {
      err('DANGLING_INITIAL_NODE', `$.quests[${i}].initialNode`, `Quest "${q.id}" initialNode "${q.initialNode}" not in nodes[].`);
    }
    (q.transitions ?? []).forEach((tr, j) => {
      if (!nIds.has(tr.from)) {
        err('DANGLING_TRANSITION_FROM', `$.quests[${i}].transitions[${j}].from`, `Missing source node "${tr.from}".`);
      }
      if (!nIds.has(tr.to)) {
        err('DANGLING_TRANSITION_TO', `$.quests[${i}].transitions[${j}].to`, `Missing target node "${tr.to}".`);
      }
    });
    const hasTerminal = (q.nodes ?? []).some((n) => n.type === 'complete' || n.type === 'fail');
    if (!hasTerminal) {
      warn('NO_TERMINAL_NODE', `$.quests[${i}].nodes`, `Quest "${q.id}" has no complete/fail node.`);
    }
  });

  return { ok: errors.length === 0, errors, warnings };
}

export { swept, inCancelWindow, displacement, frameAt };
