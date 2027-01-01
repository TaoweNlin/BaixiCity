# `@arcforge2/physics`

ArcForge 2.0 Level 3 physics subsystem providing:

- **`Space`**: Analytic OBB/sphere/floor collision queries (`ray`, `cast`, `rayBox`, `raySphere`, `penetration`, `queryCapsule`) and substepped swept character movement (`move`) with optional `groundHeight(x, z)` callback.
- **`ClothSheet`**: Rectangular XPBD cloth solver in SI units with structural stretch, diagonal shear, discrete curvature bending, aerodynamic pressure/drag, strain limiting, self-separation, and tapered capsule collision.
- **`ClothShell`**: Layered angular-heightfield collision shell for flared garments.
- **`ActiveBody` / `ActiveBodyDriver` / `ActivePilot`**: Parameterized 17-node XPBD active ragdolls supporting custom bone lengths, masses, radii, motor frequencies/damping, `groundHeight(x, z)` callbacks, impulse injection, free-fall knockdown (`release()`), and smooth motor recovery (`recover()`).

## Capability Status

| Capability | Status |
| --- | --- |
| Analytic `Space` collision & swept movement | `已完整实现` (`implemented`) |
| XPBD `ClothSheet` | `已完整实现` (`implemented`) |
| Layered `ClothShell` | `已完整实现` (`implemented`) |
| 17-node XPBD `ActiveBody` / `ActivePilot` | `已完整实现` (`implemented`) |
| General 3D rigid-body dynamics engine | **`未来规划`** (`future-plan`) |
| Continuous collision detection (CCD) | **`未来规划`** (`future-plan`) |

## Quick Example

```js
import { Space, ClothSheet, ActiveBody, createActiveBodyProfile, createRestPose } from '@arcforge2/physics';

const space = new Space({ boxes: [{ id: 'wall', x: 3, z: 0, w: 1, h: 2, d: 4 }] });
const hit = space.ray({ x: 0, y: 1, z: 0 }, { x: 1, y: 0, z: 0 });

const profile = createActiveBodyProfile({ scale: 1.05 });
const ragdoll = new ActiveBody({ profile, groundHeight: () => 0 });
const rest = createRestPose(profile);
const pose = ragdoll.step({ id: 'a1', x: 0, y: 0, z: 0, hp: 100, life: 1, broken: 6 }, rest, 1 / 60);

ragdoll.dispose();
space.dispose();
```
