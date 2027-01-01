# ArcForge 2.1 baked animation

Import `@arcforge2/animation/baked` when a runtime needs procedural tracks or a fitted skin. The entry point has no DOM, network or rendering dependencies. Linear algebra is performed in doubles. Only the collision boundary and the final shader palette are rounded to Float32. The bundled SIMD kernel imports four standard Math operations.

## Reusable channels

```js
import { bakeChannels, bindChannels } from '@arcforge2/animation/baked'

const clip = bakeChannels({
  width: 5, steps: 256, loop: true, quaternions: [1],
  evaluate(phase, out) {
    const a = Math.PI * phase
    out.set([0.03 * Math.sin(2 * a), 0, Math.sin(a), 0, Math.cos(a)])
  }
})
const track = bindChannels(clip)
const frame = new Float64Array(5)
track.sample(1.28, frame)
```

The scalar input can be time, stride phase or any continuous parameter. List quaternion starting channels as zero-based offsets in xyzw order. Each sample has values followed by tangents in interval units. The baker unwraps quaternion signs, including a full rotation whose end is the negative of the start. Clamped clips use a one-sided endpoint derivative. Choose resolution against the actual pose error. Split discontinuities and preserve event, contact and blend state in the controller. Serialize the layout and `clip.data` separately if generating the clip before packaging.

## Pose palette

`compilePosePalette(layout, storage?, chains?)` accepts a parent-first array of rigid joints. Each entry supplies a parent index, local rest offset, column-major diagonal inverse bind with translation, and a mode.

| Mode | Data supplied for the next evaluation |
| --- | --- |
| `absolute` | Current position and orientation in model space |
| `local` | Local rotation, with the pivot from the rest offset |
| `inherit` | No live channels, rigidly follows its parent |

Write eight doubles per joint to `transforms` in the order `x y z reserved qx qy qz qw`. Call `solve()` to replace the records with absolute model-space transforms and return the contiguous Float32 skin palette. Restore local inputs before each solve. Both arrays retain their identities through arena growth. Share one solved palette between colour, motion vectors and shadows.

## Contact and articulated chains

`bakeSupportHull(points)` keeps the original indices of the planar convex boundary for each common deformation weight. Preserve the original order for ties. A point group must undergo a shared affine transform. Rebuild when a rest profile or its weights change.

`bakeContactCloud(rows)` compiles immutable records of `[x, y, z, {jointName:weight}]`, supporting one to four contributing joints. Share a chart across differently fitted copies. Bind a separate projection to each live rig using `bindContactCloud(chart, resolveJoint, sphereCount)`. A binding holds the rest origin, optional per-axis scale and a reference to a 16-element pose matrix. Call `deform(side)` then `query(spheres, floor)` for independent probes. Each sphere is an xyzw record in projected coordinates with radius in w. Results are the maximum displacement along the projected X axis, lower-bounded by the chosen floor.

For a two-link limb, bind once with `cloud.bindLimb(layout)`. The seven probe stations cover the elbow, three forearm positions, the wrist and two reach offsets. The returned function modifies the upper and lower arm orientations in place. The same binding can be part of an articulated palette when every supplied cloud joint has an integer index in the palette.

Each optional articulated pair references ten absolute-mode joints in this order.

1. Thigh, knee, knee guide, ankle and toe.
2. Upper arm, elbow, elbow guide, wrist and cuff.

Supply the hip socket, ankle target with rotation, absolute toe rotation, shoulder position and the three input arm rotations. Calibrate the local axes, lengths, floor, twist gains and angular limits in the chain layout. Per pair, write six doubles to `constraints` containing the XYZ pole, previous unwrapped forearm twist, previous-twist-valid flag and clearance freedom. Call `solve(true)` to solve both segments, refresh the projected garment field, apply the forearm twist and compute the final palette together. Retain the returned twist and valid flag for the next step. For overrides such as authored handoffs, supply the solved joints directly and call `solve()`.

Dispose each palette and projection at release. The arena recycles blocks. A palette referencing a disposed limb refuses to solve. Rebuild the bindings when proportions, garment topology or inverse binds change.

## Temporal reach

`bindReach(layout)` binds the current shoulder, previous shoulder, elbow, wrist, pole and goal references together with two segment lengths, rest rotations and angular limits. Its `solve(dt, wristSpeed)` method limits the wrist on the reachable cone, transports the elbow pole and resolves both segment rotations immediately. Copy the previous pose only after reading the result. Dispose the binding with the rig.
