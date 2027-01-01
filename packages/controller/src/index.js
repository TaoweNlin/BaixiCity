export * from './geometry.js';
export * from './input.js';
export * from './shoulder-camera.js';
export * from './chase-camera.js';
export * from './combat/index.js';
export * from './ui.js';

import { Input } from './input.js';
import { ChaseCamera } from './chase-camera.js';
import { ShoulderCamera } from './shoulder-camera.js';

/**
 * Convenience controller bundle with unified lifecycle disposal.
 * `allowPointerLock` defaults to `false`.
 */
export function createControllerSystem({
  bindings = {},
  allowPointerLock = false,
  cameraMode = 'chase',
  camera = null,
  probe = null,
  cameraOptions = {},
} = {}) {
  const input = new Input({ bindings, allowPointerLock });
  const cam = cameraMode === 'shoulder'
    ? new ShoulderCamera(cameraOptions)
    : camera
      ? new ChaseCamera(camera, probe, cameraOptions)
      : null;

  return {
    input,
    camera: cam,
    dispose() {
      input.dispose();
      cam?.dispose?.();
    },
  };
}
