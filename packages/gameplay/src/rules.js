import { clamp, rng } from '@arcforge2/core';

/**
 * Evaluate a comparison condition against a blackboard dictionary.
 */
export function evaluateCondition(cond, blackboard = {}) {
  if (!cond) return true;
  const val = blackboard[cond.key];
  switch (cond.op) {
    case 'exists':
      return val !== undefined;
    case 'truthy':
      return Boolean(val);
    case 'falsy':
      return !val;
    case 'eq':
      return val === cond.value;
    case 'neq':
      return val !== cond.value;
    case 'gt':
      return Number(val) > Number(cond.value);
    case 'gte':
      return Number(val) >= Number(cond.value);
    case 'lt':
      return Number(val) < Number(cond.value);
    case 'lte':
      return Number(val) <= Number(cond.value);
    default:
      return false;
  }
}

/**
 * Real headless-tickable Behavior Tree evaluator.
 * Supports: `selector`, `sequence`, `parallel`, `inverter`, `condition`, `action`.
 * Running action timers are persisted under `blackboard.__btTimers` so repeated ticks
 * advance deterministically until completion.
 *
 * @param {object} bt - Behavior tree descriptor `{ id, root }` or direct node.
 * @param {Record<string, any>} [blackboard={}]
 * @param {number} [dt=1/60]
 * @param {Record<string, Function>} [handlers={}] - Optional custom action/condition callbacks.
 * @returns {{ status: 'success'|'failure'|'running', trace: Array<{ id: string, type: string, status: string }>, blackboard: Record<string, any> }}
 */
export function tickBehaviorTree(bt, blackboard = {}, dt = 1 / 60, handlers = {}) {
  const root = bt?.root ?? bt;
  if (!root || typeof root !== 'object') {
    throw new Error('tickBehaviorTree requires a valid behavior tree with a root node.');
  }
  const bb = blackboard;
  if (!bb.__btTimers || typeof bb.__btTimers !== 'object') {
    Object.defineProperty(bb, '__btTimers', {
      value: {},
      writable: true,
      enumerable: false,
      configurable: true,
    });
  }
  const timers = bb.__btTimers;
  const trace = [];
  const stepDt = Math.max(0, Number(dt) || 0);

  function evalNode(node) {
    let status = 'failure';

    if (node.type === 'selector') {
      const children = node.children ?? [];
      for (const child of children) {
        const res = evalNode(child);
        if (res === 'success' || res === 'running') {
          status = res;
          break;
        }
      }
    } else if (node.type === 'sequence') {
      const children = node.children ?? [];
      status = 'success';
      for (const child of children) {
        const res = evalNode(child);
        if (res === 'failure' || res === 'running') {
          status = res;
          break;
        }
      }
    } else if (node.type === 'parallel') {
      const children = node.children ?? [];
      const successPolicy = node.successPolicy ?? 'all';
      const failurePolicy = node.failurePolicy ?? 'any';
      let succ = 0;
      let fail = 0;
      let run = 0;
      for (const child of children) {
        const res = evalNode(child);
        if (res === 'success') succ++;
        else if (res === 'failure') fail++;
        else run++;
      }
      if (failurePolicy === 'any' && fail > 0) status = 'failure';
      else if (failurePolicy === 'all' && fail === children.length && children.length > 0) status = 'failure';
      else if (successPolicy === 'any' && succ > 0) status = 'success';
      else if (successPolicy === 'all' && succ === children.length) status = 'success';
      else if (run > 0) status = 'running';
      else status = fail > 0 ? 'failure' : 'success';
    } else if (node.type === 'inverter') {
      const child = node.child ?? (node.children?.[0]);
      if (!child) {
        status = 'failure';
      } else {
        const res = evalNode(child);
        status = res === 'success' ? 'failure' : res === 'failure' ? 'success' : 'running';
      }
    } else if (node.type === 'condition') {
      const fn = node.action && handlers[node.action];
      if (typeof fn === 'function') {
        status = fn(bb, node.params ?? {}, stepDt) ? 'success' : 'failure';
      } else {
        status = evaluateCondition(node, bb) ? 'success' : 'failure';
      }
    } else if (node.type === 'action') {
      const fn = node.action && handlers[node.action];
      if (typeof fn === 'function') {
        const out = fn(bb, node.params ?? {}, stepDt);
        status = out === 'running' || out === 'failure' || out === 'success'
          ? out
          : out === false
            ? 'failure'
            : 'success';
      } else if (Number.isFinite(node.duration) && node.duration > 0) {
        const prev = Number(timers[node.id] ?? 0);
        const next = prev + stepDt;
        if (next + 1e-9 < node.duration) {
          timers[node.id] = next;
          status = 'running';
        } else {
          delete timers[node.id];
          if (node.setKey) bb[node.setKey] = node.setValue !== undefined ? node.setValue : true;
          if (node.action) bb.lastAction = node.action;
          status = 'success';
        }
      } else {
        if (node.setKey) bb[node.setKey] = node.setValue !== undefined ? node.setValue : true;
        if (node.action) bb.lastAction = node.action;
        status = 'success';
      }
    }

    trace.push({ id: node.id, type: node.type, status });
    return status;
  }

  const status = evalNode(root);
  return { status, trace, blackboard: bb };
}

/**
 * Step a Quest State Graph over a sequence of gameplay events.
 * Supports both:
 *   - `stepQuestGraph(quest, eventsArray)`
 *   - `stepQuestGraph(quest, stateObj, eventsArray, blackboard)`
 */
export function stepQuestGraph(quest, stateOrEvents, maybeEvents, maybeBlackboard) {
  if (!quest || !Array.isArray(quest.nodes)) {
    throw new Error('stepQuestGraph requires a valid quest descriptor.');
  }
  const nodeMap = new Map(quest.nodes.map((n) => [n.id, n]));
  const isTwoArg = Array.isArray(stateOrEvents);
  const events = isTwoArg ? stateOrEvents : (maybeEvents ?? []);
  const blackboard = isTwoArg ? (maybeEvents ?? {}) : (maybeBlackboard ?? {});

  const state = isTwoArg || !stateOrEvents
    ? {
      questId: quest.id,
      currentNode: quest.initialNode,
      status: 'active',
      visited: [quest.initialNode],
      counts: {},
      rewards: {},
      history: [],
    }
    : {
      questId: stateOrEvents.questId ?? quest.id,
      currentNode: stateOrEvents.currentNode ?? quest.initialNode,
      status: stateOrEvents.status ?? 'active',
      visited: [...(stateOrEvents.visited ?? [quest.initialNode])],
      counts: { ...(stateOrEvents.counts ?? {}) },
      rewards: { ...(stateOrEvents.rewards ?? {}) },
      history: [...(stateOrEvents.history ?? [])],
    };

  const startNode = nodeMap.get(state.currentNode);
  if (startNode?.type === 'complete') state.status = 'completed';
  else if (startNode?.type === 'fail') state.status = 'failed';

  for (const rawEv of events) {
    if (state.status !== 'active') break;
    const evName = typeof rawEv === 'string' ? rawEv : rawEv?.type ?? rawEv?.event;
    const evData = typeof rawEv === 'object' && rawEv !== null ? rawEv : {};
    const mergedBlackboard = { ...blackboard, ...evData };
    if (!evName) continue;

    const outgoing = (quest.transitions ?? []).filter(
      (tr) => tr.from === state.currentNode && tr.event === evName,
    );
    for (const tr of outgoing) {
      if (tr.condition && !evaluateCondition(tr.condition, mergedBlackboard)) continue;
      const countKey = tr.id ?? `${tr.from}:${tr.event}:${tr.to}`;
      const required = tr.requiredCount ?? 1;
      const nextCount = (state.counts[countKey] ?? 0) + (Number(evData.count) || 1);
      state.counts[countKey] = nextCount;
      if (nextCount < required) continue;

      const targetNode = nodeMap.get(tr.to);
      if (!targetNode) continue;

      state.history.push({ from: state.currentNode, to: tr.to, event: evName });
      state.currentNode = tr.to;
      if (!state.visited.includes(tr.to)) state.visited.push(tr.to);
      if (targetNode.rewards) {
        Object.assign(state.rewards, targetNode.rewards);
      }
      if (targetNode.type === 'complete') {
        state.status = 'completed';
        if (quest.rewards) Object.assign(state.rewards, quest.rewards);
      } else if (targetNode.type === 'fail') {
        state.status = 'failed';
      }
      break;
    }
  }

  return state;
}

/**
 * Evaluate point-in-trigger volume containment and edge events (`onEnter`/`onStay`/`onExit`/`onInteract`).
 */
export function evaluateTrigger(trigger, actorPos, prevState = {}, { interact = false, blackboard = {} } = {}) {
  if (!trigger || trigger.enabled === false) {
    return { inside: false, firedEvents: [], state: { ...prevState, inside: false } };
  }
  const [ax, ay, az] = Array.isArray(actorPos) ? actorPos : [actorPos.x ?? 0, actorPos.y ?? 0, actorPos.z ?? 0];
  const [cx, cy, cz] = trigger.shape.center;
  const dx = ax - cx;
  const dy = ay - cy;
  const dz = az - cz;

  let inside = false;
  if (trigger.shape.kind === 'box') {
    const [hx, hy, hz] = trigger.shape.halfExtents ?? [1, 1, 1];
    inside = Math.abs(dx) <= hx && Math.abs(dy) <= hy && Math.abs(dz) <= hz;
  } else if (trigger.shape.kind === 'sphere') {
    const r = trigger.shape.radius ?? 1;
    inside = dx * dx + dy * dy + dz * dz <= r * r;
  } else if (trigger.shape.kind === 'cylinder' || trigger.shape.kind === 'capsule') {
    const r = trigger.shape.radius ?? 1;
    const h = trigger.shape.height ?? 2;
    if (trigger.shape.kind === 'capsule') {
      const cap = Math.max(0, Math.abs(dy) - Math.max(0, h * 0.5 - r));
      inside = dx * dx + dz * dz + cap * cap <= r * r;
    } else inside = dx * dx + dz * dz <= r * r && Math.abs(dy) <= h * 0.5;
  }

  const wasInside = Boolean(prevState.inside);
  const alreadyConsumed = Boolean(prevState.consumed);
  const condOk = (trigger.conditions ?? []).every((c) => evaluateCondition(c, blackboard));
  const firedEvents = [];
  if (condOk && !alreadyConsumed) {
    if (inside && !wasInside && trigger.events.includes('onEnter')) firedEvents.push('onEnter');
    if (inside && wasInside && trigger.events.includes('onStay')) firedEvents.push('onStay');
    if (!inside && wasInside && trigger.events.includes('onExit')) firedEvents.push('onExit');
    if (inside && interact && trigger.events.includes('onInteract')) firedEvents.push('onInteract');
  }
  const consumed = alreadyConsumed || (Boolean(trigger.once) && firedEvents.length > 0);
  return {
    inside,
    firedEvents,
    actions: firedEvents.length > 0 ? (trigger.actions ?? []) : [],
    state: { inside, consumed },
  };
}

/**
 * Deterministic wave spawner placement avoiding existing occupied positions.
 */
export function planSpawnerWave(spawner, waveIndex = 0, occupiedPoints = [], seedOverride = undefined) {
  const wave = spawner.waves?.[waveIndex];
  if (!wave) throw new Error(`Spawner "${spawner.id}" has no wave at index ${waveIndex}.`);
  const rand = rng((seedOverride ?? spawner.seed ?? 1) + waveIndex * 997);
  const [cx, cy, cz] = spawner.region.center;
  const maxR = spawner.region.radius;
  const minR = clamp(spawner.region.minRadius ?? 0, 0, maxR);
  const avoidR = spawner.avoidRadius ?? 0;
  const placed = [];
  const allOccupied = occupiedPoints.map((p) => (Array.isArray(p) ? p : [p.x ?? 0, p.y ?? 0, p.z ?? 0]));

  for (const entry of wave.entries) {
    for (let i = 0; i < entry.count; i++) {
      let chosen = null;
      for (let attempt = 0; attempt < 32; attempt++) {
        const angle = rand.next() * Math.PI * 2;
        const r = minR + Math.sqrt(rand.next()) * (maxR - minR);
        const cand = [cx + Math.cos(angle) * r, cy, cz + Math.sin(angle) * r];
        const ok = avoidR <= 0 || allOccupied.every((o) => Math.hypot(o[0] - cand[0], o[2] - cand[2]) >= avoidR);
        if (ok) {
          chosen = cand;
          break;
        }
      }
      if (!chosen) {
        const angle = (placed.length / Math.max(1, entry.count)) * Math.PI * 2;
        chosen = [cx + Math.cos(angle) * maxR, cy, cz + Math.sin(angle) * maxR];
      }
      allOccupied.push(chosen);
      placed.push({
        archetype: entry.archetype,
        btId: entry.btId ?? null,
        position: chosen,
      });
    }
  }
  return { spawnerId: spawner.id, waveId: wave.id, spawns: placed };
}
