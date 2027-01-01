// Motion Matching Database (.mmdb) index baker & deterministic binary codec.
// Produces the exact 56-field Int16Array stride layout consumed by
// @arcforge2/animation (move-library.js / motion-match.js):
//   [0..28]  29 semantic pose channels * 100
//   [29..33] extra stride channels (travelZ, travelX, roll, sprint, meta) * 100
//   [34..45] 3 future trajectory forecasts at steps [6,13,24] ticks (dx, dz, sinYaw, cosYaw) * 1000
//   [46..51] 6 foot velocity channels (footR xyz, footL xyz) in cm/s
//   [52]     foot contact bitmask (1=R, 2=L, 3=both)
//   [53]     normalized phase * 10000
//   [54..55] root velocity (vx, vz) * 1000

import {
  DEFAULT_RIG_PROFILE,
  createRetargeter,
  evaluateClip,
  resolveRigProfile,
} from '@arcforge2/animation';
import { canonicalJson, sha256Hex } from '@arcforge2/sdk-core';

export const MMDB_MAGIC = 'MMDB';
export const MMDB_VERSION = 1;
export const MMDB_STRIDE = 56;
export const MMDB_STEPS = Object.freeze([6, 13, 24]);

function clampInt16(v) {
  if (!Number.isFinite(v)) return 0;
  return Math.max(-32767, Math.min(32767, Math.round(v)));
}

/**
 * Bake an array or map of declarative JSON clips into a quantized Motion Matching database.
 * Uses @arcforge2/animation's evaluateClip and createRetargeter directly (zero solver edits).
 *
 * @param {Array<object> | Record<string, object>} clipsInput
 * @param {string | object} [rigInput]
 * @param {{ fps?: number; sourceRig?: string | object; contactLiftThresholdCm?: number }} [options]
 */
export function bakeMmdb(clipsInput, rigInput = DEFAULT_RIG_PROFILE, options = {}) {
  const fps = Math.max(10, Math.min(120, Number(options.fps ?? 60)));
  const dt = 1 / fps;
  const liftThreshold = Number(options.contactLiftThresholdCm ?? 1.5);
  const dstRig = resolveRigProfile(rigInput);
  const srcRig = options.sourceRig ? resolveRigProfile(options.sourceRig) : null;
  const retargeter = srcRig && srcRig.id !== dstRig.id ? createRetargeter(srcRig, dstRig) : null;

  const rawList = Array.isArray(clipsInput)
    ? clipsInput
    : Object.values(clipsInput ?? {});
  // Deterministic clip ordering by id
  const clipList = rawList
    .filter((c) => c && Array.isArray(c.keys) && c.keys.length > 0)
    .slice()
    .sort((a, b) => String(a.id).localeCompare(String(b.id)));

  if (clipList.length === 0) {
    throw new Error('bakeMmdb requires at least one clip with keyframes');
  }

  const metaClips = [];
  const rows = [];

  for (const rawClip of clipList) {
    const clip = retargeter ? retargeter.retargetClip(rawClip) : rawClip;
    const duration = Math.max(dt, Number(clip.duration) || dt);
    const loop = Boolean(clip.loop);
    const frameCount = Math.max(2, Math.round(duration * fps));
    const type = clip.type === 'cycle' || clip.type === 'start' || clip.type === 'stop' || clip.type === 'cut'
      ? clip.type
      : loop ? 'cycle' : 'action';
    const begin = rows.length;

    // Sample all frames first so finite-difference velocities & forecasts are exact
    const sampled = [];
    for (let i = 0; i < frameCount; i++) {
      const t = (i / (loop ? frameCount : Math.max(1, frameCount - 1))) * duration;
      const prevT = i === 0 ? (loop ? t - dt : 0) : ((i - 1) / (loop ? frameCount : Math.max(1, frameCount - 1))) * duration;
      const ev = evaluateClip(clip, t, { loop, prevTime: Math.max(0, prevT) });
      sampled.push({
        t,
        phase: loop ? (i / frameCount) : (i / Math.max(1, frameCount - 1)),
        channels: ev.channels,
        rootMotion: ev.rootMotion,
      });
    }

    // Compute per-frame root velocity (m/s)
    const rootVel = sampled.map((s) => ({
      vx: s.rootMotion.dx / dt,
      vz: s.rootMotion.dz / dt,
      dyaw: s.rootMotion.dyaw / dt,
    }));

    // Average speed across clip
    let speedSum = 0;
    for (const rv of rootVel) speedSum += Math.hypot(rv.vx, rv.vz);
    const avgSpeed = clip.speed !== undefined ? Number(clip.speed) : speedSum / Math.max(1, rootVel.length);

    metaClips.push({
      id: clip.id,
      name: clip.name ?? clip.id,
      type,
      begin,
      count: frameCount,
      duration,
      loop,
      speed: Math.round(avgSpeed * 1000) / 1000,
      heading: Number(clip.heading ?? 0),
      turn: Number(clip.turn ?? 0),
      lead: Number(clip.lead ?? 0),
    });

    for (let i = 0; i < frameCount; i++) {
      const s = sampled[i];
      const row = new Int16Array(MMDB_STRIDE);

      // [0..28] semantic pose channels * 100
      for (let c = 0; c < 29; c++) {
        row[c] = clampInt16(s.channels[c] * 100);
      }

      // [29..33] extra stride channels * 100
      row[29] = clampInt16((s.rootMotion.dz * 100) * 100);
      row[30] = clampInt16((s.rootMotion.dx * 100) * 100);
      row[31] = clampInt16(s.channels[4] * 100); // roll proxy
      row[32] = clampInt16(Math.min(1, avgSpeed / 5.5) * 100); // sprint factor
      row[33] = 0;

      // [34..45] 3 trajectory forecasts at steps [6,13,24] ticks
      const rv = rootVel[i];
      for (let k = 0; k < MMDB_STEPS.length; k++) {
        const tickOffset = MMDB_STEPS[k];
        const futureIdx = loop
          ? (i + tickOffset) % frameCount
          : Math.min(frameCount - 1, i + tickOffset);
        const dtFuture = (tickOffset / fps);
        const drag = (1 - Math.exp(-19 * dtFuture)) / 19;
        const frv = rootVel[futureIdx];
        const fx = frv.vx * dtFuture + (rv.vx - frv.vx) * drag;
        const fz = frv.vz * dtFuture + (rv.vz - frv.vz) * drag;
        const fYaw = frv.dyaw * dtFuture;
        const base = 34 + k * 4;
        row[base] = clampInt16(fx * 1000);
        row[base + 1] = clampInt16(fz * 1000);
        row[base + 2] = clampInt16(Math.sin(fYaw) * 1000);
        row[base + 3] = clampInt16(Math.cos(fYaw) * 1000);
      }

      // [46..51] 6 foot velocity channels (footR [7,8,9], footL [13,14,15]) in cm/s
      const prevIdx = loop ? (i - 1 + frameCount) % frameCount : Math.max(0, i - 1);
      const nextIdx = loop ? (i + 1) % frameCount : Math.min(frameCount - 1, i + 1);
      const spanSec = (nextIdx === prevIdx ? dt : (loop ? 2 * dt : (nextIdx - prevIdx) * dt));
      const pBefore = sampled[prevIdx].channels;
      const pAfter = sampled[nextIdx].channels;
      const footFields = [7, 8, 9, 13, 14, 15];
      for (let f = 0; f < 6; f++) {
        const idx = footFields[f];
        row[46 + f] = clampInt16((pAfter[idx] - pBefore[idx]) / spanSec);
      }

      // [52] contact bitmask: bit0 = right foot planted, bit1 = left foot planted
      const rContact = s.channels[9] <= liftThreshold ? 1 : 0;
      const lContact = s.channels[15] <= liftThreshold ? 2 : 0;
      row[52] = rContact | lContact;

      // [53] normalized phase * 10000
      row[53] = clampInt16(s.phase * 10000);

      // [54..55] root velocity (vx, vz) * 1000
      row[54] = clampInt16(rv.vx * 1000);
      row[55] = clampInt16(rv.vz * 1000);

      rows.push(row);
    }
  }

  const buffer = new Int16Array(rows.length * MMDB_STRIDE);
  for (let i = 0; i < rows.length; i++) {
    buffer.set(rows[i], i * MMDB_STRIDE);
  }

  const bank = {
    version: MMDB_VERSION,
    rigId: dstRig.id,
    rigHeight: dstRig.height,
    fps,
    stride: MMDB_STRIDE,
    steps: [...MMDB_STEPS],
    count: rows.length,
    clips: metaClips,
  };

  const rawBytes = Buffer.from(buffer.buffer, buffer.byteOffset, buffer.byteLength);
  const sha256 = sha256Hex(Buffer.concat([Buffer.from(canonicalJson(bank), 'utf8'), rawBytes]));

  return { bank, buffer, sha256 };
}

/**
 * Find the closest matching frame in a baked MMDB database by trajectory features
 * and optional contact mask.
 */
export function queryMmdbNearest(baked, query = {}) {
  const { bank, buffer } = baked;
  const stride = bank.stride;
  const targetFeatures = query.features ?? [];
  const targetVx = query.vx ?? 0;
  const targetVz = query.vz ?? 0;
  const contactMask = query.contact ?? 0;

  let bestScore = Infinity;
  let bestFrame = 0;

  for (let f = 0; f < bank.count; f++) {
    const ix = f * stride;
    let score = 0;
    for (let i = 0; i < Math.min(12, targetFeatures.length); i++) {
      const err = buffer[ix + 34 + i] * 0.001 - targetFeatures[i];
      score += err * err * (i % 4 < 2 ? 2.6 : 1.04);
    }
    const dx = buffer[ix + 54] * 0.001 - targetVx;
    const dz = buffer[ix + 55] * 0.001 - targetVz;
    score += (dx * dx + dz * dz) * 0.059;
    if (contactMask && buffer[ix + 52] && !(contactMask & buffer[ix + 52])) {
      score += 0.48;
    }
    if (score < bestScore) {
      bestScore = score;
      bestFrame = f;
    }
  }

  const ix = bestFrame * stride;
  const channels = new Array(29);
  for (let c = 0; c < 29; c++) channels[c] = buffer[ix + c] * 0.01;
  const clip = bank.clips.find((c) => bestFrame >= c.begin && bestFrame < c.begin + c.count) ?? bank.clips[0];

  return {
    frame: bestFrame,
    clipId: clip?.id ?? null,
    localFrame: clip ? bestFrame - clip.begin : bestFrame,
    score: bestScore,
    contact: buffer[ix + 52],
    phase: buffer[ix + 53] * 0.0001,
    channels,
  };
}

/**
 * Serialize a baked MMDB into a deterministic binary Buffer (magic 'MMDB' + SHA-256).
 */
export function packMmdbBinary(baked) {
  const metaBytes = Buffer.from(canonicalJson(baked.bank), 'utf8');
  const metaPaddedLen = (metaBytes.length + 3) & ~3;
  const metaPadded = Buffer.alloc(metaPaddedLen, 0);
  metaBytes.copy(metaPadded);

  const dataBytes = Buffer.from(baked.buffer.buffer, baked.buffer.byteOffset, baked.buffer.byteLength);
  const digest = sha256Hex(Buffer.concat([metaPadded, dataBytes]));

  const header = Buffer.alloc(80, 0);
  header.write(MMDB_MAGIC, 0, 'ascii');
  header.writeUInt32LE(MMDB_VERSION, 4);
  header.writeUInt32LE(metaBytes.length, 8);
  header.writeUInt32LE(baked.bank.count, 12);
  header.write(digest, 16, 'ascii');

  return { bytes: Buffer.concat([header, metaPadded, dataBytes]), sha256: digest };
}

/**
 * Deserialize and SHA-256 verify a binary MMDB Buffer.
 */
export function unpackMmdbBinary(input) {
  const buf = Buffer.isBuffer(input) ? input : Buffer.from(input);
  if (buf.length < 80) throw new Error('Invalid .mmdb: buffer too small');
  const magic = buf.toString('ascii', 0, 4);
  if (magic !== MMDB_MAGIC) throw new Error(`Invalid .mmdb magic: "${magic}"`);
  const version = buf.readUInt32LE(4);
  if (version !== MMDB_VERSION) throw new Error(`Unsupported .mmdb version: ${version}`);
  const metaLen = buf.readUInt32LE(8);
  const count = buf.readUInt32LE(12);
  const expectedHash = buf.toString('ascii', 16, 80);

  const metaPaddedLen = (metaLen + 3) & ~3;
  const body = buf.subarray(80);
  const actualHash = sha256Hex(body);
  if (actualHash !== expectedHash) {
    throw new Error(`.mmdb SHA-256 mismatch: expected ${expectedHash}, got ${actualHash}`);
  }

  const bank = JSON.parse(body.toString('utf8', 0, metaLen));
  const dataOffset = 80 + metaPaddedLen;
  const expectedBytes = count * bank.stride * 2;
  if (dataOffset + expectedBytes > buf.length) {
    throw new Error('.mmdb truncated frame buffer');
  }
  const aligned = Buffer.from(buf.subarray(dataOffset, dataOffset + expectedBytes));
  const buffer = new Int16Array(aligned.buffer, aligned.byteOffset, count * bank.stride);

  return { bank, buffer, sha256: expectedHash };
}
