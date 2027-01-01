/**
 * @arcforge2/materials — Opt-in Architectural Material Plugin Family
 *
 * Exports raw selectors/helpers, parameterized WGSL builders, safe generic
 * default tables, and MaterialPlugin factories adhering to the ArcForge 2.0
 * MaterialRegistry contract.
 */

export { beadWidth, gasketWidth, glazingWGSL } from './glazing.js';
export { opticalCoreWGSL, signalMaterial } from './luminaries.js';
export { crowns } from './crown-field.js';
export { blockField, stoneNormal } from './lithology.js';
export {
  DEFAULT_SURVEY_BOUNDS,
  createSurveySlopeWGSL,
  createUplandLightWGSL,
  surveySlope,
  uplandLight,
} from './landform.js';
export { roofServices } from './roof-services.js';
export { shorelineWGSL, quayOptics, flyoverWGSL } from './quays.js';
export { streetWGSL } from './streets.js';
export { highlands } from './highlands.js';
export {
  DEFAULT_EDGE_GRADE,
  DEFAULT_NEIGHBORHOODS,
  DEFAULT_REGION_FIELD,
  createRegionSoilWGSL,
  createGardensWGSL,
  regionSoil,
  gardens,
} from './gardens.js';
export {
  DEFAULT_PROFILES,
  DEFAULT_FITTINGS,
  DEFAULT_ECHO_BOUNDS,
  createLuminaireTable,
  curtainData,
  createFacadeWGSL,
  createFacadeModule,
  facadeWGSL,
} from './facade.js';
export { createCurtainWGSL, curtainWGSL, selectTower } from './curtains.js';
export {
  trimWGSL,
  createMetroWGSL,
  metroWGSL,
  printWGSL,
  selectMetro,
} from './metropolis.js';
export { MineralBank } from './mineral.js';
export {
  DEFAULT_FINISH_CONFIG,
  DEFAULT_STREET_LAMP_WGSL,
  createPavementWGSL,
  paveWGSL,
  createMineralSelector,
  selectMineral,
} from './pavement.js';
export {
  createDefaultPatinaTexture,
  shopNormals,
  enamelLayersWGSL,
  enamelVitreousWGSL,
  selectEnamel,
} from './enamel.js';

import { facadeWGSL, createFacadeWGSL, curtainData } from './facade.js';
import { curtainWGSL, createCurtainWGSL, selectTower } from './curtains.js';
import { metroWGSL, trimWGSL, createMetroWGSL, selectMetro } from './metropolis.js';
import { MineralBank } from './mineral.js';
import { paveWGSL, createPavementWGSL, createMineralSelector } from './pavement.js';
import { enamelLayersWGSL, enamelVitreousWGSL, selectEnamel } from './enamel.js';
import { glazingWGSL } from './glazing.js';
import { gardens, regionSoil, createGardensWGSL, createRegionSoilWGSL } from './gardens.js';
import { highlands } from './highlands.js';
import { streetWGSL } from './streets.js';
import { roofServices } from './roof-services.js';
import { quayOptics } from './quays.js';
import { signalMaterial } from './luminaries.js';

/**
 * Create the opt-in Metropolis / Facade / Quay / Trim MaterialPlugin.
 * @param {object} [options]
 * @returns {import('@arcforge2/types').MaterialPlugin}
 */
export function createMetroPlugin(options = {}) {
  const wgsl =
    options.facadeWGSL ||
    options.profileTable ||
    options.sectionData ||
    options.windowLight ||
    options.fittings ||
    options.echoBounds ||
    options.edgeGrade ||
    options.siteImprint ||
    options.regionField ||
    options.neighborhoods ||
    options.regionSoil
      ? createMetroWGSL(options)
      : metroWGSL;

  const activeFacade =
    options.facadeWGSL ??
    (options.profileTable || options.sectionData || options.windowLight || options.fittings || options.echoBounds
      ? createFacadeWGSL(options)
      : facadeWGSL);

  const activeGardens =
    options.edgeGrade || options.siteImprint || options.regionField || options.neighborhoods
      ? createGardensWGSL(options)
      : gardens;

  const activeSoil =
    options.edgeGrade || options.siteImprint || options.regionField || options.neighborhoods
      ? createRegionSoilWGSL(options)
      : regionSoil;

  const cachedData = options.profileTable || options.sectionData
    ? curtainData(options)
    : undefined;

  return {
    id: options.id ?? 'arch.metro',
    priority: options.priority ?? 90,
    wgslChunks: {
      'arch.glazing': glazingWGSL,
      'arch.facade': activeFacade,
      'arch.metro': wgsl,
      'arch.trim': trimWGSL,
      'arch.roofServices': roofServices,
      'arch.streets': streetWGSL,
      'arch.highlands': highlands,
      'arch.gardens': activeGardens,
      'arch.regionSoil': activeSoil,
      'arch.quay': quayOptics.wgsl,
      'arch.signal': signalMaterial.wgsl,
    },
    match(object, material, _context) {
      if (!material) return null;
      const trim = !!object?.userData?.bxTrim || !!object?.userData?.archTrim;
      const desc = selectMetro(material, trim, options);
      if (!desc) return null;
      if (desc.id === 'arch.metro' && cachedData) {
        return { ...desc, facadeData: cachedData };
      }
      return desc;
    },
  };
}

/**
 * Create the opt-in Curtain-Wall Tower MaterialPlugin.
 * @param {object} [options]
 * @returns {import('@arcforge2/types').MaterialPlugin}
 */
export function createTowerPlugin(options = {}) {
  const wgsl =
    options.windowLight || options.fittings || options.luminaireTable
      ? createCurtainWGSL(options)
      : curtainWGSL;

  return {
    id: options.id ?? 'arch.office',
    priority: options.priority ?? 85,
    wgslChunks: {
      'arch.curtain': wgsl,
    },
    match(_object, material, _context) {
      if (!material?.userData?.curtain) return null;
      return { id: 'arch.office', wgsl, shade: 2 };
    },
  };
}

/**
 * Create the opt-in Enamel / Panel Micro-Relief MaterialPlugin.
 * @param {object} [options]
 * @returns {import('@arcforge2/types').MaterialPlugin}
 */
export function createEnamelPlugin(options = {}) {
  return {
    id: options.id ?? 'arch.enamel',
    priority: options.priority ?? 70,
    wgslChunks: {
      'arch.enamel': enamelLayersWGSL,
      'arch.enamelGlass': enamelVitreousWGSL,
    },
    match(object, material, _context) {
      return selectEnamel(object, material, options);
    },
  };
}

/**
 * Create the opt-in Pavement / Road / Masonry MaterialPlugin.
 * @param {object} [options]
 * @returns {import('@arcforge2/types').MaterialPlugin}
 */
export function createPavementPlugin(options = {}) {
  const selector = createMineralSelector(options);
  const wgsl =
    options.roadBeams || options.streetLampWGSL ? createPavementWGSL(options) : paveWGSL;

  return {
    id: options.id ?? 'arch.pavement',
    priority: options.priority ?? 55,
    wgslChunks: {
      'arch.pavement': wgsl,
    },
    match(_object, material, _context) {
      return selector(material);
    },
  };
}

/**
 * Create the opt-in MineralBank / Stone Surface MaterialPlugin.
 * Owns an optional compute-baked MineralBank created lazily via ensureBank().
 * @param {object} [options]
 * @returns {import('@arcforge2/types').MaterialPlugin & { getBank(): MineralBank | null, ensureBank(device: any, bank: any, size?: number, tracker?: any): MineralBank }}
 */
export function createMineralPlugin(options = {}) {
  const selector = createMineralSelector(options);
  const wgsl =
    options.roadBeams || options.streetLampWGSL ? createPavementWGSL(options) : paveWGSL;
  let mineralBank = options.mineralBank ?? null;
  let ownsBank = !options.mineralBank;

  return {
    id: options.id ?? 'arch.mineral',
    priority: options.priority ?? 50,
    wgslChunks: {
      'arch.mineral': wgsl,
    },
    getBank() {
      return mineralBank;
    },
    ensureBank(device, bank, size = options.size ?? 1024, tracker = options.tracker ?? null) {
      if (!mineralBank) {
        mineralBank = new MineralBank(device, bank, size, tracker);
        ownsBank = true;
      }
      return mineralBank;
    },
    match(_object, material, _context) {
      if (!material) return null;
      return selector(material);
    },
    dispose() {
      if (ownsBank && mineralBank) {
        mineralBank.dispose();
        mineralBank = null;
      }
    },
  };
}

/**
 * Create the ordered array of all architectural MaterialPlugins.
 * @param {object} [options]
 * @returns {ReadonlyArray<import('@arcforge2/types').MaterialPlugin>}
 */
export function createArchPlugins(options = {}) {
  return [
    createMetroPlugin(options.metro ?? options),
    createTowerPlugin(options.tower ?? options),
    createEnamelPlugin(options.enamel ?? options),
    createPavementPlugin(options.pavement ?? options),
    createMineralPlugin(options.mineral ?? options),
  ];
}
