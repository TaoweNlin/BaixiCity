import fs from 'node:fs';
import { createIssue } from './envelope.js';
import { seedHash, stableId } from './hash.js';
import { assertValid } from './schema.js';

export const DESIGN_INTENT_SCHEMA = JSON.parse(
  fs.readFileSync(new URL('../schemas/design-intent.schema.json', import.meta.url), 'utf8'),
);

const DEFAULT_DISTRICT_STYLE = Object.freeze({
  density: 'medium',
  palette: 'coastal-modern',
  walkable: true,
});

/**
 * Compile a declarative DesignIntent (produced from natural language by an Agent)
 * into a deterministic structured authoring plan with explicit gap diagnostics.
 * Never silently swallows underspecified requirements.
 *
 * @param {any} intent
 */
export function compileDesignIntent(intent) {
  assertValid(intent, DESIGN_INTENT_SCHEMA, 'design-intent');

  const seed = intent.seed ?? seedHash('intent', intent.projectId ?? intent.title);
  const gaps = [];
  const warnings = [];

  if (!intent.seed) {
    gaps.push(
      createIssue('INTENT_DEFAULT_SEED', 'No explicit seed supplied; derived deterministic seed from projectId/title', {
        path: '/seed',
        hint: 'Set an explicit integer or string seed for reproducible builds across renames',
        severity: 'warning',
      }),
    );
  }

  const rawDistricts = Array.isArray(intent.districts) ? intent.districts : [];
  if (rawDistricts.length === 0) {
    gaps.push(
      createIssue('INTENT_NO_DISTRICTS', 'No districts specified; world generation will emit a single default block', {
        path: '/districts',
        hint: 'Add at least one entry in districts[] with id, purpose, and target counts',
        severity: 'warning',
      }),
    );
  }

  const districts = rawDistricts.map((d, idx) => {
    const id = d.id || stableId('dst', `${d.name ?? idx}`, seed);
    if (!d.style) {
      gaps.push(
        createIssue('INTENT_DEFAULT_STYLE', `District "${id}" omitted style; applied "${DEFAULT_DISTRICT_STYLE.palette}"`, {
          path: `/districts/${idx}/style`,
          severity: 'info',
        }),
      );
    }
    const shopCount = d.targetShops ?? (d.purpose === 'commercial' ? 3 : 0);
    const walkInCount = d.walkInShops ?? (shopCount > 0 ? 1 : 0);
    if (walkInCount > shopCount) {
      warnings.push(
        createIssue(
          'INTENT_WALKIN_CLAMPED',
          `District "${id}" requested walkInShops=${walkInCount} > targetShops=${shopCount}; clamped to ${shopCount}`,
          { path: `/districts/${idx}/walkInShops`, severity: 'warning' },
        ),
      );
    }
    return {
      id,
      name: d.name ?? id,
      purpose: d.purpose,
      density: d.density ?? DEFAULT_DISTRICT_STYLE.density,
      style: d.style ?? DEFAULT_DISTRICT_STYLE.palette,
      targetShops: shopCount,
      walkInShops: Math.min(walkInCount, shopCount),
      targetBuildings: d.targetBuildings ?? Math.max(shopCount, 3),
      hasPlaza: d.hasPlaza ?? (d.purpose === 'commercial' || d.purpose === 'civic'),
      connectors: Array.isArray(d.connectors) ? [...d.connectors] : ['road', 'sidewalk'],
      interactions: Array.isArray(d.interactions) ? [...d.interactions] : [],
      locked: Boolean(d.locked),
    };
  });

  const actions = (intent.actions ?? []).map((a, idx) => ({
    id: a.id || stableId('act', a.name ?? idx, seed),
    name: a.name ?? a.id,
    kind: a.kind,
    durationSec: a.durationSec ?? 0.6,
    cancelWindows: Array.isArray(a.cancelWindows) ? structuredClone(a.cancelWindows) : [],
    rootMotion: Boolean(a.rootMotion),
  }));

  const interactions = (intent.interactions ?? []).map((it, idx) => ({
    id: it.id || stableId('int', `${it.kind}_${idx}`, seed),
    kind: it.kind,
    label: it.label ?? it.kind,
    targetId: it.targetId ?? null,
    prompt: it.prompt ?? `Interact (${it.kind})`,
  }));

  const locks = districts
    .filter((d) => d.locked)
    .map((d) => ({ targetId: d.id, reason: 'locked-in-design-intent' }));

  const summary = {
    projectId: intent.projectId ?? stableId('prj', intent.title, seed),
    title: intent.title,
    seed,
    prompt: intent.prompt ?? null,
    style: intent.style ?? DEFAULT_DISTRICT_STYLE.palette,
    districts,
    actions,
    interactions,
    constraints: {
      offlineSingleHtml: intent.constraints?.offlineSingleHtml ?? true,
      webgpuOnly: true,
      noEngineCodeEdits: intent.constraints?.noEngineCodeEdits ?? true,
      maxFootprintM: intent.constraints?.maxFootprintM ?? [240, 240],
      requiredQaChecks: intent.constraints?.requiredQaChecks ?? ['collision', 'clearance', 'reachability'],
    },
    locks,
    gaps,
    warnings,
  };

  return summary;
}
