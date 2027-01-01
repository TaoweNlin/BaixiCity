/**
 * Render graph debugging and resource inspection helper.
 * Exposes standard debug view metadata matching 17.0 and lets callers inspect
 * any logical resource handle produced by any pass in the RenderGraph.
 */

export const DEBUG_MODES = Object.freeze([
  Object.freeze({ id: 0, name: 'final', label: 'Final HDR / Tone Mapped' }),
  Object.freeze({ id: 1, name: 'albedo', label: 'G-Buffer Albedo' }),
  Object.freeze({ id: 2, name: 'normal', label: 'Octahedral World Normal' }),
  Object.freeze({ id: 3, name: 'orm', label: 'Roughness / Metalness / AO' }),
  Object.freeze({ id: 4, name: 'emission', label: 'Linear HDR Emission' }),
  Object.freeze({ id: 5, name: 'directAO', label: 'Direct Ambient Occlusion' }),
  Object.freeze({ id: 6, name: 'flow', label: 'Screen-Space Velocity' }),
  Object.freeze({ id: 7, name: 'depth', label: 'Reverse-Z Depth' }),
  Object.freeze({ id: 8, name: 'directHDR', label: 'Direct Lighting HDR' }),
  Object.freeze({ id: 17, name: 'bloom', label: 'Bloom Buffer' }),
]);

export class DebugInspector {
  /**
   * @param {import('./graph.js').RenderGraph} graph
   */
  constructor(graph) {
    this.graph = graph;
    this._mode = 0;
    this._inspectedResource = null;
  }

  get mode() {
    return this._mode;
  }

  setMode(modeId) {
    this._mode = modeId;
    return this;
  }

  listModes() {
    return DEBUG_MODES;
  }

  getModeMeta(modeId = this._mode) {
    return DEBUG_MODES.find((m) => m.id === modeId) ?? DEBUG_MODES[0];
  }

  /**
   * Inspect any logical resource handle produced by a live pass.
   */
  inspectResource(resourceId, desc) {
    this._inspectedResource = resourceId;
    return this.graph.inspectResource(resourceId, desc);
  }

  /**
   * Return lifetime and physical aliasing metadata for a logical resource.
   */
  inspectAllocation(resourceId) {
    return this.graph.inspectAllocation(resourceId);
  }

  /**
   * Return current graph execution order, culled passes, and transient pool stats.
   */
  stats() {
    const compiled = this.graph.compiled;
    if (!compiled) {
      return {
        compiled: false,
        mode: this.getModeMeta(),
        inspectedResource: this._inspectedResource,
        activePasses: [],
        culledPasses: [],
        pool: null,
      };
    }
    return {
      compiled: true,
      mode: this.getModeMeta(),
      inspectedResource: this._inspectedResource,
      activePasses: [...compiled.order],
      culledPasses: [...compiled.culled],
      pool: { ...compiled.pool },
    };
  }
}
