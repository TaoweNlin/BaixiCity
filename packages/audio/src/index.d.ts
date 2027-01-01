export function makeImpulse(
  ctx: BaseAudioContext,
  opts?: { seed?: number; pitch?: number; length?: number; body?: number; spark?: number; tail?: number },
): AudioBuffer;

export function createImpulseResponse(
  ctx: BaseAudioContext,
  opts?: { duration?: number; decay?: number; seed?: number; damping?: number; channels?: number },
): AudioBuffer;

export function playSample(
  audio: { active: boolean; ctx: BaseAudioContext; sfx: AudioNode },
  buffer: AudioBuffer,
  opts?: { volume?: number; pan?: number; delay?: number; pitch?: number },
): AudioBufferSourceNode | null;

export interface SynthOptions {
  muted?: boolean;
  fxVolume?: number;
  musicVolume?: number;
  volume?: number;
  seed?: number;
  context?: BaseAudioContext;
  AudioContextCtor?: new (opts?: any) => AudioContext;
  useConvolver?: boolean;
  impulseOptions?: Parameters<typeof createImpulseResponse>[1];
}

export class Synth {
  opts: SynthOptions;
  active: boolean;
  phase: string;
  index: number;
  combo: number;
  volume: number;
  ctx: BaseAudioContext | null;
  master: GainNode | null;
  sfx: GainNode | null;
  music: GainNode | null;
  noise: AudioBuffer | null;
  score?: () => void;
  constructor(opts?: SynthOptions);
  wake(existingContext?: BaseAudioContext): BaseAudioContext | null;
  apply(): void;
  envelope(n: AudioNode, bus: AudioNode, t: number, len: number, amp: number, attack?: number, pan?: number): void;
  tone(
    hz: number,
    end: number,
    len: number,
    amp: number,
    type?: OscillatorType,
    delay?: number,
    pan?: number,
    bus?: AudioNode,
    attack?: number,
  ): OscillatorNode | null;
  wash(
    hz: number,
    end: number,
    len: number,
    amp: number,
    type?: BiquadFilterType,
    q?: number,
    delay?: number,
    pan?: number,
    bus?: AudioNode,
    attack?: number,
  ): AudioBufferSourceNode | null;
  step(opts: { speed: number; side?: number; brake?: boolean }): void;
  tap(): void;
  dispose(): void;
}

export const clamp: (v: number, a?: number, b?: number) => number;
export const smooth: (t: number) => number;
export const ramp: (from: number, to: number, x: number) => number;
export const chase: (v: number, target: number, dt: number, tau: number) => number;
export const referenceRPM: number;

export interface SoundBank {
  exhaust: AudioBuffer | null;
  intake: AudioBuffer | null;
  air: AudioBuffer | null;
  rotor: AudioBuffer | null;
  clutch: AudioBuffer | null;
  valve: AudioBuffer | null;
  joint: AudioBuffer | null;
  latch: AudioBuffer | null;
  hiss: AudioBuffer | null;
  wash: AudioBuffer | null;
  [key: string]: AudioBuffer | null;
}

export function patches(
  host: { sampleRate: number; createBuffer(channels: number, length: number, sampleRate: number): AudioBuffer },
  opts?: { seed?: number; noise?: AudioBuffer },
): SoundBank;

export interface AudioGraphHandle {
  traffic: BiquadFilterNode;
  road: BiquadFilterNode;
  loop(
    name: string,
    to: AudioNode,
    kind: BiquadFilterType,
    hz: number,
    q: number,
    offset?: number,
  ): (time: number, amount: number, cut: number, rate: number, lag?: number) => void;
  pan(to: AudioNode, x?: number): { input: AudioNode; set: (value: number, time: number, lag?: number) => void };
  inside(time: number, cut: number, street: number): void;
  hit(kind: string, t: number, level: number, pitch?: number): void;
  strikes: Record<string, number>;
  setVolume(value: number, time: number, lag?: number): void;
  hush(time: number): void;
  dispose(): void;
  stats(): { loops: number; oneShots: number; nodes: number };
}

export function createAudioGraph(ctx: BaseAudioContext, output: AudioNode, buffer: SoundBank, volume?: number): AudioGraphHandle;
export const graph: typeof createAudioGraph;

export interface AudioListenerState {
  x?: number;
  y?: number;
  z?: number;
  vx?: number;
  vz?: number;
  yaw?: number;
  speed?: number;
  cabin?: number;
}

export interface AudioEmitterState {
  id?: string | number;
  kind?: 'combustion' | 'electric' | 'heavy' | 'rail' | 'coastalRail' | 'watercraft' | string;
  x?: number;
  y?: number;
  z?: number;
  yaw?: number;
  speed?: number;
  vx?: number;
  vz?: number;
  throttle?: number;
  brake?: boolean;
  gear?: number | string;
  rpm?: number;
  maxRpm?: number;
  slip?: number;
  turnRate?: number;
  doorOpen?: number;
  cabin?: number;
  cruise?: boolean;
  railSpacing?: number;
  referenceSpeed?: number;
  visible?: boolean;
  weight?: number;
  isSelf?: boolean;
}

export interface PassersHandle {
  update(frame: {
    listener?: AudioListenerState;
    emitters?: ReadonlyArray<AudioEmitterState & { x: number; z: number }>;
    exclude?: ReadonlyArray<any>;
    time: number;
    night?: boolean;
    cabin?: number;
    indoor?: boolean;
    maxDistance?: number;
    speedOfSound?: number;
  }): void;
  clear(): void;
  readonly count: number;
}

export function createPassers(audioGraph: AudioGraphHandle, maxVoices?: number): PassersHandle;
export const passers: typeof createPassers;

export interface TransportSoundHandle {
  update(
    dt?: number,
    state?: {
      emitter?: AudioEmitterState | null;
      listener?: AudioListenerState;
      emitters?: ReadonlyArray<AudioEmitterState & { x: number; z: number }>;
      indoor?: boolean;
      night?: boolean;
      at?: number;
    },
  ): void;
  setEnabled(on?: boolean, at?: number): void;
  stats(): Record<string, any>;
  dispose(): void;
}

export function createTransportSound(
  ctx: BaseAudioContext,
  output: AudioNode,
  options?: { seed?: number; volume?: number; noise?: AudioBuffer; maxPassers?: number },
): TransportSoundHandle;

export interface AmbienceFrameState {
  listener?: AudioListenerState;
  weather?: { rain?: number; wet?: number; covered?: boolean; umbrella?: number };
  indoor?: boolean;
  night?: boolean;
  waterSources?: ReadonlyArray<{
    x: number;
    y?: number;
    z: number;
    yaw?: number;
    halfWidth?: number;
    halfLength?: number;
    cornerRadius?: number;
  }>;
  shoreline?: { axis?: 'x' | 'z'; coord: number; sign?: 1 | -1; elevation?: number; attenuate?: number } | null;
  flocks?: ReadonlyArray<{ x: number; y?: number; z: number; airborne?: number }>;
  canopies?: ReadonlyArray<{ x: number; y?: number; z: number }>;
  at?: number;
}

export interface AmbienceHandle {
  update(dt?: number, frame?: AmbienceFrameState): void;
  setEnabled(value: boolean, t?: number): void;
  setVolume(v: number, t?: number): void;
  stats(): Record<string, any>;
  dispose(): void;
}

export function createAmbience(
  ctx: BaseAudioContext,
  output: AudioNode,
  options?: { noise?: AudioBuffer; seed?: number; volume?: number; rainGain?: number; waterGain?: number; birdGain?: number },
): AmbienceHandle;
export const createCityAmbience: typeof createAmbience;
