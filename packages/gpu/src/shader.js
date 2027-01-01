/**
 * Shader module compilation helper with asynchronous getCompilationInfo() diagnostics.
 */

const diagnosticComplaints = new WeakSet();

export const screenVtx = /* wgsl */ `
struct Quad {
  @builtin(position) pos: vec4f,
  @location(0) uv: vec2f,
}
@vertex fn screen(@builtin(vertex_index) id: u32) -> Quad {
  let uv = vec2f(f32((id << 1u) & 2u), f32(id & 2u));
  return Quad(vec4f(uv * vec2f(2., -2.) + vec2f(-1., 1.), 0., 1.), uv);
}
`;

/**
 * Create a WGSL shader module and asynchronously log compilation errors with source lines.
 * @param {GPUDevice} device
 * @param {string} label
 * @param {string} code
 * @param {{ disableDerivativeUniformity?: boolean, onError?: (message: string) => void }} [opts]
 * @returns {GPUShaderModule}
 */
export function shader(device, label, code, opts = {}) {
  const disableDerivativeUniformity = opts.disableDerivativeUniformity !== false;
  const prefix = disableDerivativeUniformity ? 'diagnostic(off, derivative_uniformity);\n' : '';
  const source = prefix + code;
  const module = device.createShaderModule({ label, code: source });

  if (typeof module.getCompilationInfo === 'function') {
    module
      .getCompilationInfo()
      .then((info) => {
        const errors = info?.messages?.filter((msg) => msg.type === 'error') ?? [];
        if (errors.length === 0) return;
        const lines = source.split('\n');
        const lineOffset = disableDerivativeUniformity ? 1 : 0;
        const formatted = errors
          .slice(0, 10)
          .map((err) => {
            const reported = err.lineNum ?? 1;
            const userLine = Math.max(1, reported - lineOffset);
            const snippet = lines[reported - 1] ?? '';
            return `${userLine}: ${err.message}  ${snippet}`;
          })
          .join('\n');
        if (opts.onError) {
          opts.onError(`[shader:${label}] ${formatted}`);
        } else {
          console.error(`Shader compilation error (${label}):\n${formatted}`);
        }
      })
      .catch((err) => {
        // Compilation diagnostics also reject on device loss.
        if (!diagnosticComplaints.has(device)) {
          diagnosticComplaints.add(device);
          console.warn(`Shader diagnostic unavailable (${label}):`, err);
        }
      });
  }

  return module;
}
