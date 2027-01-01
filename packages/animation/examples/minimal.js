import {
  DEFAULT_RIG_PROFILE,
  getFormProfile,
  createRetargeter,
  createAnimStateMachine,
  dispose,
} from '@arcforge2/animation';

const slim = getFormProfile('slim-162');
const athletic = getFormProfile('athletic-188');
const retargeter = createRetargeter(slim, athletic);

const baseClip = {
  id: 'attack',
  duration: 0.4,
  loop: false,
  keys: [
    { t: 0, pose: { pelvis: { height: 93 }, handR: { pos: [-30, -35, 22] } } },
    { t: 0.2, pose: { pelvis: { height: 87 }, handR: { pos: [-18, -10, 48] } } },
    { t: 0.4, pose: { pelvis: { height: 93 }, handR: { pos: [-30, -35, 22] } } },
  ],
  rootMotion: [{ t: 0.2, dz: 0.35 }],
  events: [{ t: 0.18, type: 'hit-start' }],
  cancelWindows: [{ id: 'dodge', start: 0.22, end: 0.38, tags: ['dodge'] }],
};

const retargetedClip = retargeter.retargetClip(baseClip);

const fsm = createAnimStateMachine({
  id: 'demo',
  initial: 'idle',
  states: {
    idle: { pose: { pelvis: { height: DEFAULT_RIG_PROFILE.height * 55 } }, loop: true },
    attack: { clip: retargetedClip, loop: false },
  },
  transitions: [
    { from: 'idle', to: 'attack', trigger: 'attack', duration: 0.1 },
    { from: 'attack', to: 'idle', exitTime: 1.0, duration: 0.12 },
  ],
}, { profile: athletic });

fsm.trigger('attack');
const step = fsm.step(0.02);
console.log({
  state: step.state,
  inTransition: step.inTransition,
  headY: Number(step.solved.head.y.toFixed(3)),
  heightRatio: Number(retargeter.ratios.height.toFixed(3)),
});

fsm.dispose();
dispose();
